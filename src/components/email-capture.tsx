'use client'

import { useState, useCallback } from 'react'
import { track } from '@vercel/analytics'

interface Props {
  source: string
  variant?: 'inline' | 'card' | 'footer'
  headline?: string
  sub?: string
  cta?: string
}

export function EmailCapture({
  source,
  variant = 'card',
  headline = 'MATLAB-to-Python tips, once a week',
  sub = 'New toolbox mappings, migration gotchas, and release notes from the converter. No spam, unsubscribe any time.',
  cta = 'Subscribe',
}: Props) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [msg, setMsg] = useState<string | null>(null)

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (!email.trim() || state === 'submitting') return
      setState('submitting')
      setMsg(null)
      try {
        const res = await fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), source }),
        })
        const data = await res.json()
        if (res.ok && data.ok) {
          setState('success')
          setMsg(data.duplicate ? "You're already subscribed. Thanks!" : "Thanks — you're on the list.")
          track('email_subscribe', { source, duplicate: !!data.duplicate })
          setEmail('')
        } else {
          setState('error')
          setMsg(
            data.error === 'invalid_email'
              ? 'That email address looks off — double-check and try again.'
              : 'Something went wrong saving your email. Try again in a minute.',
          )
        }
      } catch {
        setState('error')
        setMsg('Network issue — please try again.')
      }
    },
    [email, source, state],
  )

  if (variant === 'inline' || variant === 'footer') {
    return (
      <form onSubmit={handleSubmit} className="flex items-center gap-2 text-sm flex-wrap">
        <input
          type="email"
          aria-label="Email address"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="you@company.com"
          disabled={state === 'submitting' || state === 'success'}
          className="px-3 py-1.5 border border-rule-strong rounded-sm bg-editor text-ink placeholder:text-muted w-44 max-w-full focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <button
          type="submit"
          disabled={state === 'submitting' || state === 'success'}
          className="px-3 py-1.5 bg-accent text-white rounded hover:bg-accent-hover disabled:opacity-40 shrink-0 transition-colors text-sm"
        >
          {state === 'submitting' ? '…' : state === 'success' ? '✓' : cta}
        </button>
        {msg && (
          <span role="status" className={`text-xs ${state === 'success' ? 'text-success' : 'text-danger'}`}>
            {msg}
          </span>
        )}
      </form>
    )
  }

  // card variant
  return (
    <div className="rounded-sm border border-rule bg-panel p-6">
      <h3 className="tracking-tight text-lg font-semibold text-ink mb-1">
        {headline}
      </h3>
      <p className="text-sm text-muted mb-4 leading-relaxed">{sub}</p>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="email"
          aria-label="Email address"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="you@company.com"
          disabled={state === 'submitting' || state === 'success'}
          className="flex-1 min-w-0 px-4 py-2 border border-rule-strong bg-editor rounded-sm text-ink placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <button
          type="submit"
          disabled={state === 'submitting' || state === 'success'}
          className="px-5 py-2 bg-accent text-white rounded hover:bg-accent-hover disabled:opacity-40 font-medium transition-colors"
        >
          {state === 'submitting' ? 'Saving…' : state === 'success' ? 'Done ✓' : cta}
        </button>
      </form>
      {msg && (
        <p className={`mt-3 text-sm ${state === 'success' ? 'text-success' : 'text-danger'}`}>
          {msg}
        </p>
      )}
    </div>
  )
}
