export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival'] as const
export type Category = (typeof CATEGORIES)[number]

export interface User {
  id: number
  name: string
  email: string
  role: 'user' | 'admin'
}

export interface EventItem {
  id: number
  code: string
  name: string
  venue: string
  category: Category
  description: string
  startsAt: string
  price: number
  seatsAvailable: number
}

export type EventInput = Omit<EventItem, 'id'>

export interface Booking {
  id: number
  eventId: number
  tickets: number
  totalPrice: number
  status: 'confirmed' | 'cancelled'
  bookedAt: string
  cancelledAt: string | null
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>
}

export interface EventSearch {
  name?: string
  venue?: string
  category?: string
  from?: string
  to?: string
  minPrice?: string
  maxPrice?: string
}
