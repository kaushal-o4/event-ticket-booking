import type { Booking, EventInput, EventItem, EventSearch, User } from './types'

/** Error carrying the API's message and HTTP status. */
export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const TOKEN_KEY = 'showtime.token'
const BASE_URL = import.meta.env.VITE_API_URL ?? ''

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  const res = await fetch(`${BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })

  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`)
  return data as T
}

type AuthResponse = { token: string; user: User }

/** One function per backend endpoint. */
export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/api/auth/register', { method: 'POST', body }),
  login: (body: { email: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body }),
  me: () => request<{ user: User }>('/api/auth/me'),

  listEvents: () => request<{ events: EventItem[] }>('/api/events').then((r) => r.events),
  searchEvents: (query: EventSearch) => {
    const params = new URLSearchParams(
      Object.entries(query).filter((entry): entry is [string, string] => Boolean(entry[1])),
    )
    return request<{ events: EventItem[] }>(`/api/events/search?${params}`).then((r) => r.events)
  },
  createEvent: (body: EventInput) =>
    request<{ event: EventItem }>('/api/events', { method: 'POST', body }).then((r) => r.event),
  updateEvent: (id: number, body: Partial<EventInput>) =>
    request<{ event: EventItem }>(`/api/events/${id}`, { method: 'PUT', body }).then((r) => r.event),
  deleteEvent: (id: number) => request<void>(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) =>
    request<{ event: EventItem }>(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }).then(
      (r) => r.event,
    ),

  book: (eventId: number, tickets: number) =>
    request<{ booking: Booking }>(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets } }).then(
      (r) => r.booking,
    ),
  myBookings: () => request<{ bookings: Booking[] }>('/api/bookings/me').then((r) => r.bookings),
  cancelBooking: (id: number) =>
    request<{ booking: Booking }>(`/api/bookings/${id}/cancel`, { method: 'POST' }).then((r) => r.booking),
}
