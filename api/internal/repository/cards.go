package repository

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/Victormrf/personal-flashcards-app/internal/domain"
)

type CardRepository interface {
	FindByID(ctx context.Context, id uuid.UUID) (*domain.Card, error)
	FindByDeck(ctx context.Context, deckID uuid.UUID) ([]domain.Card, error)
	FindDue(ctx context.Context, params FindDueParams) ([]domain.Card, error)
	FindDueByDecks(ctx context.Context, params FindDueByDecksParams) ([]domain.Card, error)
	CountDueByDeck(ctx context.Context, userID uuid.UUID, before time.Time) ([]domain.DeckDueCount, error)
	Create(ctx context.Context, card domain.Card) (*domain.Card, error)
	CreateMany(ctx context.Context, cards []domain.Card) error
	UpdateScheduling(ctx context.Context, params UpdateSchedulingParams) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type FindDueParams struct {
	UserID uuid.UUID
	DeckID *uuid.UUID // nil means all decks
	Before time.Time
	Limit  int32
}

type FindDueByDecksParams struct {
    DeckIDs []uuid.UUID
    Before  time.Time
    Limit   int32
}

type UpdateSchedulingParams struct {
	ID           uuid.UUID
	IntervalDays int
	Repetitions  int
	EaseFactor   float64
	DueAt        time.Time
}