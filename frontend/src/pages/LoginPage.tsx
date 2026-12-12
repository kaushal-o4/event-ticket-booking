import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AuthShell, EMAIL_PATTERN, FieldError } from '../components/AuthShell'
import { Button, ErrorMessage, Field, Input } from '../components/ui'

type Errors = Partial<Record<'email' | 'password', string>>

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@example.com', password: 'admin123' },
  { label: 'User', email: 'user@example.com', password: 'user1234' },
]

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={from} replace />

  function validate(): Errors {
    const next: Errors = {}
    if (!email.trim()) next.email = 'Email is required'
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Enter a valid email address'
    if (!password) next.password = 'Password is required'
    return next
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    setApiError('')
    if (Object.keys(found).length) return
    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setApiError(err instanceof ApiError ? err.message : 'Could not sign in. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to book tickets and manage your bookings.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field label="Email" htmlFor="login-email">
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
          />
          <FieldError id="login-email-error">{errors.email}</FieldError>
        </Field>
        <Field label="Password" htmlFor="login-password">
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
          />
          <FieldError id="login-password-error">{errors.password}</FieldError>
        </Field>

        <ErrorMessage>{apiError}</ErrorMessage>

        <Button type="submit" className="w-full py-2.5" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="mt-6 rounded-xl bg-slate-950/60 p-4 text-sm ring-1 ring-slate-800">
        <p className="mb-2 font-medium text-slate-300">Demo accounts</p>
        <ul className="space-y-1.5">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.email} className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-slate-400">
                {a.email} / {a.password}
              </span>
              <button
                type="button"
                className="text-xs font-semibold text-brand-400 hover:text-brand-500"
                aria-label={`Fill in the ${a.label.toLowerCase()} demo account`}
                onClick={() => {
                  setEmail(a.email)
                  setPassword(a.password)
                  setErrors({})
                }}
              >
                Use {a.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-6 text-center text-sm text-slate-400">
        New to Showtime?{' '}
        <Link to="/register" state={location.state} className="font-semibold text-brand-400 hover:text-brand-500">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}
