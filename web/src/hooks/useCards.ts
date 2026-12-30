import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { cardService, CreateCardParams } from "@/services/cardService";
import { Card, DeckDueCount } from "@/types";

export const cardKeys = {
  all: () => ["cards"] as const,
  deck: (deckId: string) => ["cards", deckId] as const,
  due: (deckId?: string) => (deckId ? ["due-cards", deckId] as const : ["due-cards"] as const),
  // Under "due-cards" on purpose: invalidating cardKeys.due() refreshes the counts too
  dueCounts: () => ["due-cards", "counts"] as const,
};

export function useCards(deckId: string) {
  return useQuery<Card[]>({
    queryKey: cardKeys.deck(deckId),
    queryFn: () => cardService.getByDeckId(deckId),
    enabled: !!deckId,
  });
}

export function useDueCards(deckId?: string) {
  return useQuery<Card[]>({
    queryKey: cardKeys.due(deckId),
    queryFn: () => cardService.getDue(deckId),
  });
}

// [{ deck_id, due_count }] → { [deck_id]: due_count }
const toCountByDeck = (rows: DeckDueCount[]): Record<string, number> =>
  Object.fromEntries(rows.map((r) => [r.deck_id, r.due_count]));

export function useDueCounts() {
  return useQuery({
    queryKey: cardKeys.dueCounts(),
    queryFn: cardService.getDueCounts,
    select: toCountByDeck,
  });
}

export function useCreateCard(deckId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: CreateCardParams) => cardService.create(deckId, params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cardKeys.deck(deckId) });
      queryClient.invalidateQueries({ queryKey: cardKeys.due() });
    },
  });
}

export function useBatchCreateCards(deckId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: CreateCardParams[]) => cardService.batchCreate(deckId, params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cardKeys.deck(deckId) });
      queryClient.invalidateQueries({ queryKey: cardKeys.due() });
    },
  });
}

export function useDeleteCard(deckId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (cardId: string) => cardService.delete(cardId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cardKeys.deck(deckId) });
      queryClient.invalidateQueries({ queryKey: cardKeys.due() });
    },
  });
}
