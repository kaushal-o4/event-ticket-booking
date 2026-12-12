import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AuthShell, EMAIL_PATTERN, FieldError } from '../components/AuthShell'
import { Button, ErrorMessage, Field, Input } from '../components/ui'

type Errors = Partial<Record<'name' | 'email' | 'password' | 'confirm', string>>

export function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={from} replace />

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  function validate(): Errors {
    const next: Errors = {}
    if (!form.name.trim()) next.name = 'Name is required'
    if (!form.email.trim()) next.email = 'Email is required'
    else if (!EMAIL_PATTERN.test(form.email.trim())) next.email = 'Enter a valid email address'
    if (form.password.length < 6) next.password = 'Password must be at least 6 characters'
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match'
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
      await register(form.name.trim(), form.email.trim(), form.password)
      navigate(from, { replace: true })
    } catch (err) {
      setApiError(err instanceof ApiError ? err.message : 'Could not create your account. Please try again.')
      setSubmitting(false)
    }
  }

  const fields: { key: keyof typeof form; label: string; type: string; autoComplete: string }[] = [
    { key: 'name', label: 'Full name', type: 'text', autoComplete: 'name' },
    { key: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
    { key: 'password', label: 'Password', type: 'password', autoComplete: 'new-password' },
    { key: 'confirm', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
  ]

  return (
    <AuthShell title="Create your account" subtitle="It takes less than a minute. Then grab your seats.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {fields.map(({ key, label, type, autoComplete }) => (
          <Field key={key} label={label} htmlFor={`register-${key}`}>
            <Input
              id={`register-${key}`}
              type={type}
              autoComplete={autoComplete}
              value={form[key]}
              onChange={set(key)}
              aria-invalid={Boolean(errors[key])}
              aria-describedby={errors[key] ? `register-${key}-error` : undefined}
            />
            <FieldError id={`register-${key}-error`}>{errors[key]}</FieldError>
          </Field>
        ))}

        <ErrorMessage>{apiError}</ErrorMessage>

        <Button type="submit" className="w-full py-2.5" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className="font-semibold text-brand-400 hover:text-brand-500">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
