export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Event {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  description: string;
  /** ISO-8601 UTC date and time the event starts. */
  startsAt: string;
  /**
   * Ticket price in the smallest currency unit (paise). Money is kept as an
   * integer so totals never pick up floating-point rounding errors.
   */
  priceCents: number;
  seatsAvailable: number;
  createdAt: string;
}

/** Shape returned by the API: price in rupees instead of paise. */
export interface EventDto extends Omit<Event, 'priceCents'> {
  price: number;
}

export const toEventDto = ({ priceCents, ...event }: Event): EventDto => ({
  ...event,
  price: priceCents / 100,
});

export const toCents = (amount: number) => Math.round(amount * 100);
