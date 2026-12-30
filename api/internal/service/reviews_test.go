package service

import (
	"context"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/Victormrf/personal-flashcards-app/internal/domain"
	"github.com/Victormrf/personal-flashcards-app/internal/repository"
)

// Embedding the interface means we only write the method under test.
// Any other call would panic, which is what we want.
type fakeCardRepo struct {
	repository.CardRepository
	gotUser   uuid.UUID
	gotBefore time.Time
	counts    []domain.DeckDueCount
}

func (f *fakeCardRepo) CountDueByDeck(_ context.Context, userID uuid.UUID, before time.Time) ([]domain.DeckDueCount, error) {
	f.gotUser, f.gotBefore = userID, before
	return f.counts, nil
}

func TestGetDueCounts(t *testing.T) {
	userID, deckID := uuid.New(), uuid.New()
	repo := &fakeCardRepo{counts: []domain.DeckDueCount{{DeckID: deckID, DueCount: 47}}}
	svc := NewReviewService(repo, nil, nil)

	start := time.Now()
	counts, err := svc.GetDueCounts(context.Background(), userID)
	if err != nil {
		t.Fatal(err)
	}
	if repo.gotUser != userID {
		t.Fatalf("queried user %s, want %s", repo.gotUser, userID)
	}
	if repo.gotBefore.Before(start) || repo.gotBefore.After(time.Now()) {
		t.Fatalf("cut-off should be now, got %s", repo.gotBefore)
	}
	if len(counts) != 1 || counts[0].DeckID != deckID || counts[0].DueCount != 47 {
		t.Fatalf("unexpected counts: %+v", counts)
	}
}
