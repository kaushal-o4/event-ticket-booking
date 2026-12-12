import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Button } from './ui'

/** Ticket-shaped logo mark plus the "Showtime" wordmark. */
export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 text-sm font-black text-white shadow-lg shadow-brand-500/30"
      >
        ★
      </span>
      <span className="text-lg font-bold tracking-tight text-white">Showtime</span>
    </span>
  )
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-brand-500/15 text-brand-400' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
  }`

export function Layout() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const links = (
    <>
      <NavLink to="/" end className={linkClass} onClick={() => setMenuOpen(false)}>
        Events
      </NavLink>
      <NavLink to="/bookings" className={linkClass} onClick={() => setMenuOpen(false)}>
        My Bookings
      </NavLink>
      {user?.role === 'admin' && (
        <NavLink to="/admin" className={linkClass} onClick={() => setMenuOpen(false)}>
          Admin
        </NavLink>
      )}
    </>
  )

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <NavLink to="/" aria-label="Showtime home">
            <Logo />
          </NavLink>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {links}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <span className="text-sm text-slate-400">
              {user?.name}
              {user?.role === 'admin' && <span className="ml-1.5 text-xs text-brand-400">(admin)</span>}
            </span>
            <Button variant="secondary" onClick={logout}>
              Log out
            </Button>
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <div id="mobile-menu" className="border-t border-slate-800 px-4 pb-4 pt-2 md:hidden">
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {links}
            </nav>
            <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3">
              <span className="text-sm text-slate-400">{user?.name}</span>
              <Button variant="secondary" onClick={logout}>
                Log out
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  )
}
