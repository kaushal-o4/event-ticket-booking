import type { ReactNode } from 'react'
import { Logo } from './Layout'

/** Split-screen frame for the login and register pages: gradient hero + form card. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-600 via-rose-700 to-slate-950 p-12 lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" className="absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-orange-400/20 blur-3xl" />
        <div className="relative">
          <Logo />
        </div>
        <div className="relative max-w-md space-y-4">
          <h2 className="text-4xl font-bold leading-tight tracking-tight text-white">
            Concerts, comedy, conferences. Your next night out starts here.
          </h2>
          <p className="text-rose-100/80">Browse upcoming events, grab seats in seconds and manage every booking in one place.</p>
        </div>
        <p className="relative text-sm text-rose-100/60">© Showtime</p>
      </aside>

      <main className="flex items-center justify-center bg-[radial-gradient(ellipse_at_top,rgba(244,63,94,0.15),transparent_60%)] px-4 py-12 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <div className="rounded-2xl bg-slate-900/80 p-6 shadow-2xl shadow-black/40 ring-1 ring-slate-800 backdrop-blur sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
            <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </main>
    </div>
  )
}

/** Inline validation message under a field. */
export function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null
  return (
    <p id={id} className="text-xs text-red-300">
      {children}
    </p>
  )
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
