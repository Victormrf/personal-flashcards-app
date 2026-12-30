package domain

import (
	"time"

	"github.com/google/uuid"
)

type Card struct {
	ID           uuid.UUID `json:"id"`
	DeckID       uuid.UUID `json:"deck_id"`
	Front        string    `json:"front"`
	Back         string    `json:"back"`
	EaseFactor   float64   `json:"ease_factor"`
	IntervalDays int       `json:"interval_days"`
	Repetitions  int       `json:"repetitions"`
	DueAt        time.Time `json:"due_at"`
	CreatedAt    time.Time `json:"created_at"`
}

// DeckDueCount is how many cards of a deck are due for review.
type DeckDueCount struct {
	DeckID   uuid.UUID `json:"deck_id"`
	DueCount int       `json:"due_count"`
}

type DeckSource struct {
    Label string `json:"label"`
    URL   string `json:"url,omitempty"`
}

type Deck struct {
	ID          uuid.UUID    `json:"id"`
	UserID      uuid.UUID    `json:"user_id"`
	ParentID    *uuid.UUID 	 `json:"parent_id,omitempty"`
	Name        string       `json:"name"`
	Description string       `json:"description"`
	Category    string       `json:"category"`
	Sources     []DeckSource `json:"sources"`
	CreatedAt   time.Time    `json:"created_at"`
}

type ReviewLog struct {
	ID           uuid.UUID `json:"id"`
	CardID       uuid.UUID `json:"card_id"`
	UserID       uuid.UUID `json:"user_id"`
	Rating       int       `json:"rating"`
	IntervalDays int       `json:"interval_days"`
	EaseFactor   float64   `json:"ease_factor"`
	ResponseMs   int       `json:"response_ms"`
	ReviewedAt   time.Time `json:"reviewed_at"`
}

type StudySession struct {
    ID        uuid.UUID    `json:"id"`
    UserID    uuid.UUID    `json:"user_id"`
    Name      string       `json:"name"`
    DeckIDs   []uuid.UUID  `json:"deck_ids"`
    CreatedAt time.Time    `json:"created_at"`
}

type User struct {
	ID           uuid.UUID `json:"id"`
	Email        string    `json:"email"`
	Name         string    `json:"name"`
	PasswordHash string    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
}