'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useUser } from '@clerk/nextjs'
import { track } from '@vercel/analytics'
import type { ConversionResult } from '@/lib/converter'
import { BatchWidget } from './batch-widget'
import { ConsentToggle } from '@/components/ConsentToggle'
import { EmailCapture } from '@/components/email-capture'
import { telemetryFields, logClientEvent } from '@/lib/telemetry/client'
import { CONSENT_VERSION } from '@/lib/telemetry/types'
import { isJustPaid, unlockCta } from '@/lib/post-checkout'

const FREE_LINE_LIMIT = 50

/** /api/convert answers an over-limit free-tier file with a preview: the
 *  first lines of Python plus the full-file report (see lib/freePreview). */
type ConvertResponse = ConversionResult & { truncated?: boolean; totalLines?: number }
const EMAIL_STORAGE_KEY = 'mtp_convert_email'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Props {
  exampleCode: string
}

export function ConverterWidget({ exampleCode }: Props) {
  const { isSignedIn, isLoaded, user } = useUser()
  const plan = (user?.publicMetadata as Record<string, unknown>)?.plan as string | undefined
  const hasPaidPlan = plan === 'pro' || plan === 'team'

  // A guest buyer comes back from Stripe signed out; their plan is on the
  // account for the email they gave at checkout. Until they sign in, every
  // unlock button must say so rather than ask them to pay again.
  const [justPaid, setJustPaid] = useState(false)
  useEffect(() => { setJustPaid(isJustPaid(window.location.search)) }, [])
  const cta = unlockCta({ justPaid, isLoaded, isSignedIn })

  const [mode, setMode] = useState<'paste' | 'upload' | 'batch'>('paste')
  const [input, setInput] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [result, setResult] = useState<ConvertResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Anonymous free-tier conversions require an email. Remembered locally so
  // returning visitors on the same browser don't have to retype it.
  const [email, setEmail] = useState('')
  useEffect(() => {
    if (typeof window === 'undefined') return
    const saved = window.localStorage.getItem(EMAIL_STORAGE_KEY)
    if (saved) setEmail(saved)
  }, [])
  const emailValid = EMAIL_RE.test(email.trim())

  const lineCount = input.split('\n').filter(l => l.trim() !== '').length

  // Funnel: the first paid-plan gate this visitor runs into. Fired once per
  // mount on purpose -- lineCount changes on every keystroke, and a row per
  // keystroke would drown the table this is meant to make readable.
  const paywallLoggedRef = useRef(false)
  const overFreeLimit = lineCount > FREE_LINE_LIMIT && !hasPaidPlan
  const uploadGated = mode === 'upload' && !hasPaidPlan
  useEffect(() => {
    if (paywallLoggedRef.current) return
    if (!overFreeLimit && !uploadGated) return
    paywallLoggedRef.current = true
    logClientEvent('paywall_shown', !!isSignedIn)
  }, [overFreeLimit, uploadGated, isSignedIn])

  const handleConvert = useCallback(async () => {
    if (!input.trim()) return
    if (!isSignedIn && !emailValid) {
      setError('Enter a valid email to convert on the free tier.')
      return
    }
    setLoading(true)
    setError(null)
    setResult(null)
    const lines = input.split('\n').length

    try {
      const res = await fetch('/api/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: input,
          mode,
          ...(!isSignedIn ? { email: email.trim() } : {}),
          ...telemetryFields(!!isSignedIn),
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.message || data.error || 'Conversion failed')
        track('conversion_failed', { lines, reason: data.error || 'unknown' })
        return
      }

      if (!isSignedIn && typeof window !== 'undefined') {
        window.localStorage.setItem(EMAIL_STORAGE_KEY, email.trim())
      }

      setResult(data)
      if (data.truncated) {
        // The free-tier preview is the paywall moment for a real file.
        logClientEvent('paywall_shown', !!isSignedIn)
        track('conversion_preview', { lines, totalLines: data.totalLines || 0 })
      }
      track('conversion_succeeded', {
        lines,
        mode,
        flagCount: data.report?.flags?.length || 0,
        conversionRate: data.report?.conversionRate || 0,
      })
    } catch {
      setError('Network error — please try again')
      track('conversion_failed', { lines, reason: 'network' })
      // Network failures never reach the server-side telemetry mirror — post
      // the failure to the standalone sink so Supabase sees them too.
      // Consent-gated; vocabulary-only payload; failures here are swallowed.
      const tf = telemetryFields(!!isSignedIn)
      if (tf.telemetry_consent) {
        const lines_bucket =
          lines <= 100 ? '1-100' : lines <= 500 ? '101-500' : lines <= 2000 ? '501-2000' : lines <= 5000 ? '2001-5000' : '5000+'
        fetch('/api/telemetry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: tf.session_id,
            event_type: 'convert_failure',
            target: mode,
            lines_bucket,
            features_hit: [],
            warnings_emitted: [{ id: 'network', count: 1 }],
            consent_version: CONSENT_VERSION,
          }),
        }).catch(() => { /* telemetry is never load-bearing */ })
      }
    } finally {
      setLoading(false)
    }
  }, [input, mode, isSignedIn, email, emailValid])

  const handleCopy = useCallback(async () => {
    if (!result?.python) return
    await navigator.clipboard.writeText(result.python)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result?.python) return
    const pyFileName = fileName ? fileName.replace(/\.m$/i, '.py') : 'converted.py'
    const blob = new Blob([result.python], { type: 'text/x-python;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = pyFileName
    a.click()
    URL.revokeObjectURL(url)
  }, [result, fileName])

  const handleClear = useCallback(() => {
    setInput('')
    setFileName(null)
    setResult(null)
    setError(null)
  }, [])

  const handleLoadExample = useCallback(() => {
    setInput(exampleCode)
    setFileName(null)
    setResult(null)
    setError(null)
    setMode('paste')
  }, [exampleCode])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith('.m')) {
      setError('Only .m files are supported')
      return
    }

    setFileName(file.name)
    setError(null)
    setResult(null)

    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      setInput(text)
    }
    reader.readAsText(file)
  }, [])

  return (
    <div>
      {/* Tab bar */}
      <div className="flex flex-wrap items-center gap-1">
        {(['paste', 'upload', 'batch'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`px-3 sm:px-4 py-1.5 text-sm rounded-t-sm transition-colors ${
              mode === m
                ? 'bg-panel-header text-accent border border-b-0 border-rule'
                : 'text-muted hover:text-ink'
            }`}
          >
            {m === 'paste' ? 'Paste Code' : m === 'upload' ? 'Upload .m File' : 'Batch (Team)'}
          </button>
        ))}
      </div>

      {mode === 'batch' && (
        <div className="rounded-b-sm rounded-tr-sm border border-rule bg-panel p-6">
          <BatchWidget />
          <ConsentToggle className="mt-3" />
        </div>
      )}

      {mode !== 'batch' && (
        <>
          {/* Editor panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 border border-rule rounded-b-sm rounded-tr-sm overflow-hidden">
            {/* MATLAB input */}
            <div className="relative border-b lg:border-b-0 lg:border-r border-rule">
              <div className="flex items-center justify-between px-4 py-2 bg-panel-header border-b border-rule">
                <span className="text-xs font-medium text-muted uppercase tracking-wider font-mono">
                  {fileName ? fileName : 'MATLAB'}
                </span>
                <span className={`text-xs font-mono ${lineCount > FREE_LINE_LIMIT && !hasPaidPlan ? 'text-danger' : 'text-muted'}`}>
                  {lineCount} lines
                </span>
              </div>

              {mode === 'paste' ? (
                <textarea
                  value={input}
                  aria-label="MATLAB input"
                  onChange={e => { setInput(e.target.value); setFileName(null) }}
                  placeholder="Paste your MATLAB code here..."
                  className="code-editor code-panel w-full h-64 lg:h-[400px] bg-editor text-ink px-4 py-3 placeholder:text-muted"
                  spellCheck={false}
                />
              ) : (
                <div className="w-full h-64 lg:h-[400px] bg-editor flex items-center justify-center">
                  {!isSignedIn || !hasPaidPlan ? (
                    <div className="text-center px-8">
                      <div className="text-muted text-sm mb-3">
                        {cta.paidSignIn
                          ? 'Payment received. Sign in to use file upload.'
                          : 'File upload requires a paid plan'}
                      </div>
                      <a
                        href={cta.paidSignIn ? cta.href : isSignedIn ? '/pricing' : '/sign-up?redirect_url=/pricing'}
                        onClick={() => cta.paidSignIn ? track('paid_signin_click', { from: 'upload' }) : logClientEvent('upgrade_clicked', !!isSignedIn)}
                        className="px-4 py-2 bg-accent text-white text-sm rounded-sm hover:bg-accent-hover transition-colors"
                      >
                        {cta.paidSignIn ? 'Sign in' : isSignedIn ? 'View plans' : 'Sign up to upgrade'}
                      </a>
                    </div>
                  ) : fileName ? (
                    <div className="text-center px-8">
                      <div className="text-success text-sm mb-1">{fileName}</div>
                      <div className="text-muted text-xs mb-4">{lineCount} lines loaded</div>
                      <button
                        onClick={() => { setInput(''); setFileName(null); if (fileInputRef.current) fileInputRef.current.value = '' }}
                        className="text-xs text-muted hover:text-ink transition-colors"
                      >
                        Remove file
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer text-center px-8">
                      <div className="border-2 border-dashed border-rule-strong rounded-sm px-12 py-8 hover:border-accent/50 transition-colors">
                        <div className="text-muted text-sm mb-1">
                          Drop a .m file here or click to browse
                        </div>
                        <div className="text-muted text-xs">
                          Accepts .m files only
                        </div>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".m"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}
            </div>

            {/* Python output */}
            <div className="relative">
              <div className="flex items-center justify-between px-4 py-2 bg-panel-header border-b border-rule">
                <span className="text-xs font-medium text-muted uppercase tracking-wider font-mono">
                  Python
                </span>
                {result && !result.truncated && (
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleCopy}
                      className="text-xs text-muted hover:text-ink transition-colors"
                    >
                      {copied ? '✓ Copied' : 'Copy'}
                    </button>
                    <button
                      onClick={handleDownload}
                      className="text-xs text-accent hover:text-accent-hover transition-colors"
                    >
                      Download .py
                    </button>
                  </div>
                )}
              </div>
              <pre className="code-editor code-panel w-full h-64 lg:h-[400px] bg-editor text-ink px-4 py-3 overflow-auto whitespace-pre">
                {result?.python || (
                  <span className="text-muted">
                    Python output will appear here...
                  </span>
                )}
              </pre>
              {result?.truncated && (
                <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-editor via-editor/90 to-transparent flex flex-col items-center justify-end pb-4">
                  <p className="text-xs text-muted mb-2">
                    Showing the first {result.python.split('\n').length} of {(result.totalLines ?? 0).toLocaleString()} lines
                  </p>
                  <Link
                    href={cta.href}
                    onClick={() => {
                      if (cta.paidSignIn) { track('paid_signin_click', { from: 'output' }); return }
                      logClientEvent('upgrade_clicked', !!isSignedIn); track('preview_unlock_click', { from: 'output' })
                    }}
                    className="px-4 py-2 bg-accent text-white text-sm font-medium rounded-sm hover:bg-accent-hover transition-colors"
                  >
                    {cta.label}
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Anonymous free-tier email gate */}
          {!isSignedIn && (
            <div className="mt-4 flex items-center gap-2 text-sm">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="px-3 py-1.5 border border-rule-strong rounded bg-paper text-ink placeholder:text-muted w-56 focus:outline-none focus:ring-1 focus:ring-accent"
              />
              <span className="text-xs text-muted">Email required for free conversions</span>
            </div>
          )}

          {/* Action bar */}
          <div className="flex items-center gap-3 mt-4">
            <button
              onClick={handleConvert}
              disabled={loading || !input.trim() || (!isSignedIn && !emailValid)}
              className="px-6 py-2.5 bg-accent text-white text-sm font-medium rounded-sm hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Converting...' : 'Convert →'}
            </button>
            <button
              onClick={handleClear}
              className="px-4 py-2.5 text-muted text-sm hover:text-muted transition-colors"
            >
              Clear
            </button>
            {!input && mode === 'paste' && (
              <button
                onClick={handleLoadExample}
                className="px-4 py-2.5 text-muted text-sm hover:text-muted transition-colors"
              >
                Load example
              </button>
            )}
            {!result && overFreeLimit && mode === 'paste' && (
              <span className="text-xs text-muted">
                {/* A template literal, not JSX text: the build dropped the space
                    after {FREE_LINE_LIMIT} and rendered "Over 50lines". */}
                {`Over ${FREE_LINE_LIMIT} lines: you'll get the full compatibility report and a preview of the Python.`}
              </span>
            )}
            {result && (
              <span className="ml-auto text-xs text-muted font-mono">
                {result.processingMs}ms
              </span>
            )}
          </div>

          {/* Anonymous, consent-gated telemetry toggle */}
          <ConsentToggle className="mt-3" />

          {/* Error */}
          {error && (
            <div className="mt-4 px-4 py-3 border-l-4 border-danger bg-danger-soft text-danger text-sm rounded-r-lg">
              {error}
            </div>
          )}

          {/* Conversion Stats */}
          {result && <ConversionStats result={result} inputLines={lineCount} />}

          {/* Post-conversion capture — fires at peak intent (just got a working
              conversion + saw "hours saved"). Anonymous users only; signed-in
              users already have an account. This is the high-intent moment the
              funnel was leaking 100% of. */}
          {/* Preview of an over-limit file: the whole file was converted and
              the report below covers all of it; only the Python is cut. */}
          {result?.truncated && (
            <div className="mt-4 rounded-sm border border-accent/40 bg-panel px-4 py-4 sm:flex sm:items-center sm:justify-between sm:gap-6">
              <div className="text-sm">
                <div className="text-ink font-medium">
                  Your whole file converted. This is a preview.
                </div>
                <div className="mt-1 text-muted">
                  {cta.paidSignIn ? (
                    <>
                      Your payment went through. Sign in with the email you gave at checkout (we send
                      a code to it) and the full Python unlocks. You don&apos;t need to pay again.
                    </>
                  ) : (
                    <>
                      The report below covers all {lineCount.toLocaleString()} lines. Individual Pro unlocks the full
                      Python and the .py download, for files up to 5,000 lines.
                      {!isSignedIn && ' Previews don\'t use your free conversion.'}
                    </>
                  )}
                </div>
              </div>
              <Link
                href={cta.href}
                onClick={() => {
                  if (cta.paidSignIn) { track('paid_signin_click', { from: 'panel' }); return }
                  logClientEvent('upgrade_clicked', !!isSignedIn); track('preview_unlock_click', { from: 'panel' })
                }}
                className="mt-3 sm:mt-0 inline-block shrink-0 px-5 py-2.5 bg-accent text-white text-sm font-medium rounded-sm hover:bg-accent-hover transition-colors"
              >
                {cta.paidSignIn ? 'Sign in →' : 'See plans →'}
              </Link>
            </div>
          )}

          {result && !result.truncated && !isSignedIn && (
            <div className="mt-4">
              <EmailCapture
                source="convert_success"
                headline={`Nice — that's ~${Math.round((lineCount * 2) / 6) / 10}h of manual rewriting saved.`}
                sub="Get the changelog the moment conversion history, batch mode, and 500-line files ship — plus a weekly MATLAB→Python migration tip. No spam, unsubscribe any time."
                cta="Keep me posted"
              />
              <p className="mt-2 text-center text-xs text-muted">
                or{' '}
                <Link
                  href="/sign-up?redirect_url=/convert"
                  className="text-accent hover:text-accent-hover transition-colors"
                >
                  create a free account
                </Link>{' '}
                to save your history and convert bigger files.
              </p>
            </div>
          )}

          {/* Compatibility Report */}
          {result && <CompatibilityReport report={result.report} />}
        </>
      )}
    </div>
  )
}

// ── Conversion Stats ─────────────────────────────────────

function ConversionStats({ result, inputLines }: { result: ConversionResult; inputLines: number }) {
  const { report, processingMs } = result
  const manualMinutes = Math.round(inputLines * 2)
  const hoursSaved = Math.round(manualMinutes / 6) / 10
  const reviewItems = report.flags.filter(f => f.type === 'WARNING' || f.type === 'TODO').length
  const reviewMinutes = reviewItems * 5

  return (
    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="bg-panel border border-rule rounded-sm px-3 py-2.5">
        <div className="text-success font-mono text-lg font-bold">
          {report.conversionRate}%
        </div>
        <div className="text-muted text-xs">Converted cleanly</div>
      </div>
      <div className="bg-panel border border-rule rounded-sm px-3 py-2.5">
        <div className="text-accent font-mono text-lg font-bold">
          ~{hoursSaved}h
        </div>
        <div className="text-muted text-xs">Dev time saved</div>
      </div>
      <div className="bg-panel border border-rule rounded-sm px-3 py-2.5">
        <div className="text-ink font-mono text-lg font-bold">
          {reviewItems > 0 ? `~${Math.round(reviewMinutes / 60 * 10) / 10}h` : '0h'}
        </div>
        <div className="text-muted text-xs">
          {reviewItems > 0 ? `${reviewItems} items to review` : 'Nothing to review'}
        </div>
      </div>
      <div className="bg-panel border border-rule rounded-sm px-3 py-2.5">
        <div className="text-ink font-mono text-lg font-bold">
          {processingMs < 1000 ? `${Math.round(processingMs)}ms` : `${(processingMs / 1000).toFixed(1)}s`}
        </div>
        <div className="text-muted text-xs">Processing time</div>
      </div>
    </div>
  )
}

// ── Compatibility Report ─────────────────────────────────

function groupFlags(flags: ConversionResult['report']['flags']): Array<{ type: string; message: string; lines: number[] }> {
  const groups = new Map<string, { type: string; message: string; lines: number[] }>()
  for (const flag of flags) {
    const key = `${flag.type}:${flag.message}`
    const existing = groups.get(key)
    if (existing) {
      existing.lines.push(flag.originalLine)
    } else {
      groups.set(key, { type: flag.type, message: flag.message, lines: [flag.originalLine] })
    }
  }
  return Array.from(groups.values())
}

function CompatibilityReport({ report }: { report: ConversionResult['report'] }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="mt-4 border border-rule rounded-sm overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="w-full flex items-center justify-between px-4 py-3 bg-panel hover:bg-panel-header transition-colors"
      >
        <div className="flex items-center gap-4 text-sm">
          <span className="text-success">
            {report.convertedCount} converted
          </span>
          {report.flaggedCount > 0 && (
            <span className="text-warning">
              {report.flaggedCount} flagged
            </span>
          )}
          {report.unsupportedCount > 0 && (
            <span className="text-danger">
              {report.unsupportedCount} unsupported
            </span>
          )}
          <span className="text-muted">
            {report.conversionRate}% converted
          </span>
        </div>
        <span className="text-muted text-xs">
          {expanded ? 'Hide' : 'Show'} details
        </span>
      </button>

      {expanded && (
        <div className="px-4 py-3 space-y-3 text-sm bg-paper">
          {report.detectedToolboxes.length > 0 && (
            <div>
              <span className="text-muted">Detected toolboxes: </span>
              <span className="text-muted">
                {report.detectedToolboxes.join(', ')}
              </span>
            </div>
          )}

          {report.imports.length > 0 && (
            <div>
              <span className="text-muted">Imports added: </span>
              <span className="text-accent font-mono text-xs">
                {report.imports.join(', ')}
              </span>
            </div>
          )}

          {report.flags.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-rule">
              {groupFlags(report.flags).map((group, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <FlagBadge type={group.type} />
                  <div>
                    <span className="text-muted">
                      {group.lines.length === 1
                        ? `Line ${group.lines[0]}: `
                        : `Lines ${group.lines.join(', ')}: `}
                    </span>
                    <span className="text-muted">{group.message}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function FlagBadge({ type }: { type: string }) {
  const styles: Record<string, string> = {
    WARNING: 'bg-warning-soft text-warning border border-warning',
    INDEX:   'bg-index/10 text-index border border-index',
    TOOLBOX: 'bg-highlight text-accent border border-accent',
    TODO:    'bg-rule/50 text-muted border border-rule-strong',
    UNSUPPORTED: 'bg-danger-soft text-danger border border-danger',
  }

  return (
    <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium uppercase whitespace-nowrap ${styles[type] || styles.TODO}`}>
      {type}
    </span>
  )
}
