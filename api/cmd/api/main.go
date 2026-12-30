package main

import (
	"database/sql"
	"fmt"
	"log"
	"net/http"
	"context"
    "os/signal"
    "syscall"
	

	"github.com/go-chi/chi/v5"
	chimiddleware "github.com/go-chi/chi/v5/middleware"
	_ "github.com/lib/pq"
	"github.com/google/uuid"

	"github.com/Victormrf/personal-flashcards-app/config"
	db "github.com/Victormrf/personal-flashcards-app/db"
	"github.com/Victormrf/personal-flashcards-app/internal/handler"
	"github.com/Victormrf/personal-flashcards-app/internal/middleware"
	"github.com/Victormrf/personal-flashcards-app/internal/repository/postgres"
	"github.com/Victormrf/personal-flashcards-app/internal/service"
	"github.com/Victormrf/personal-flashcards-app/internal/cache"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"github.com/Victormrf/personal-flashcards-app/internal/email"
    "github.com/Victormrf/personal-flashcards-app/internal/scheduler"
)

func main() {
	// 1. Load config
	cfg := config.Load()

	// 2. Connect to database
	conn, err := sql.Open("postgres", cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("failed to open database: %v", err)
	}
	defer conn.Close()

	if err := conn.Ping(); err != nil {
		log.Fatalf("failed to ping database: %v", err)
	}
	log.Println("database connected")

	// 3. Init sqlc queries
	queries := db.New(conn)

	redisCache := cache.NewRedisCache(cfg.RedisURL)
	if err := redisCache.Ping(context.Background()); err != nil {
		log.Fatalf("failed to connect to redis: %v", err)
	}
	log.Println("redis connected")

	// 4. Wire repositories
	cardRepo   := postgres.NewCardRepository(queries)
	deckRepo   := postgres.NewDeckRepository(queries)
	reviewRepo := postgres.NewReviewRepository(queries)
	userRepo   := postgres.NewUserRepository(queries)
	sessionRepo := postgres.NewSessionRepository(queries)

	// 5. Wire services
	cardSvc   := service.NewCardService(cardRepo, deckRepo)
	deckSvc   := service.NewDeckService(deckRepo)
	sessionSvc  := service.NewSessionService(sessionRepo, cardRepo)
	reviewSvc := service.NewReviewService(cardRepo, reviewRepo, redisCache)
	authSvc   := service.NewAuthService(userRepo, cfg.JWTSecret)

	// Wire weekly summary (optional — only if config is provided)
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	var summarySvc *service.SummaryService
	userID, err := uuid.Parse(cfg.SummaryUserID)

	if err != nil {
		log.Println("weekly summary disabled: invalid SUMMARY_USER_ID")
	} else if cfg.ResendAPIKey != "" && cfg.SummaryEmail != "" {
		mailer     := email.NewClient(cfg.ResendAPIKey)
		summarySvc = service.NewSummaryService(queries, mailer, cfg.SummaryEmail, userID)
		sched      := scheduler.New(summarySvc, cfg.SummaryCronHour)
		sched.Start(ctx)
	} else {
		log.Println("weekly summary disabled: RESEND_API_KEY or SUMMARY_EMAIL not set")
	}

	// 6. Wire handlers
	cardH   := handler.NewCardHandler(cardSvc)
	deckH   := handler.NewDeckHandler(deckSvc)
	sessionH    := handler.NewSessionHandler(sessionSvc)
	reviewH := handler.NewReviewHandler(reviewSvc)
	authH   := handler.NewAuthHandler(authSvc)

	// 7. Set up router
	r := chi.NewRouter()
	r.Use(chimiddleware.Logger)
	r.Use(chimiddleware.Recoverer)
	r.Use(middleware.CORS(cfg.CORSOrigin))
	r.Use(middleware.PrometheusMiddleware)

	// Public routes — no JWT required
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"status":"ok"}`))
	})
	r.Handle("/metrics", promhttp.Handler())
	r.Post("/api/v1/auth/register", authH.Register)
	r.Post("/api/v1/auth/login",    authH.Login)
	// Debug only
	if cfg.Env == "development" {
		r.Post("/debug/summary", func(w http.ResponseWriter, r *http.Request) {
			if summarySvc == nil {
				http.Error(w, "weekly summary service is not configured", http.StatusBadRequest)
				return
			}
			if err := summarySvc.Send(r.Context()); err != nil {
				http.Error(w, err.Error(), http.StatusInternalServerError)
				return
			}
			w.WriteHeader(http.StatusOK)
			w.Write([]byte("summary sent"))
		})
	}

	// Protected routes — JWT required
	r.Group(func(r chi.Router) {
		r.Use(middleware.Auth(cfg.JWTSecret))

		r.Get("/api/v1/study",                       reviewH.GetDueCards)
		r.Get("/api/v1/study/counts",                reviewH.GetDueCounts)
		r.Post("/api/v1/cards/{cardID}/review",      reviewH.SubmitReview)
		r.Delete("/api/v1/cards/{cardID}",           cardH.Delete)

		r.Get("/api/v1/decks",                       deckH.List)
		r.Post("/api/v1/decks",                      deckH.Create)
		r.Delete("/api/v1/decks/{deckID}",           deckH.Delete)
		r.Post("/api/v1/decks/{deckID}/cards",       cardH.Create)
		r.Post("/api/v1/decks/{deckID}/cards/batch", cardH.CreateMany)
		r.Get("/api/v1/decks/{deckID}",             deckH.GetByID)
		r.Get("/api/v1/decks/{deckID}/cards",       cardH.GetByDeck)
		r.Put("/api/v1/decks/{deckID}/sources", deckH.UpdateSources)
		r.Get("/api/v1/categories", 				deckH.GetCategories)
		r.Get("/api/v1/sessions",                        sessionH.List)
		r.Get("/api/v1/sessions/{sessionID}",            sessionH.GetByID)
		r.Post("/api/v1/sessions",                       sessionH.Create)
		r.Delete("/api/v1/sessions/{sessionID}",         sessionH.Delete)
		r.Put("/api/v1/sessions/{sessionID}/name",       sessionH.UpdateName)
		r.Put("/api/v1/sessions/{sessionID}/decks",      sessionH.ReplaceDecks)
		r.Get("/api/v1/sessions/{sessionID}/study",      sessionH.GetDueCards)
	})

	// 8. Start server
	addr := fmt.Sprintf(":%s", cfg.Port)
	log.Printf("server listening on %s", addr)
	if err := http.ListenAndServe(addr, r); err != nil {
		log.Fatalf("server error: %v", err)
	}
}