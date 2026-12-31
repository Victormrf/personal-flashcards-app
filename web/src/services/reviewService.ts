import api from "@/lib/api";
import { Card } from "@/types";

export interface SubmitReviewParams {
  cardId: string;
  rating: number;
  responseMs: number;
}

export const reviewService = {
  // The API answers with the card after SM-2 ran, so `due_at` is the next review date
  submitReview: ({ cardId, rating, responseMs }: SubmitReviewParams): Promise<Card> =>
    api
      .post(`/cards/${cardId}/review`, {
        rating,
        response_ms: responseMs,
      })
      .then((r) => r.data),
};
