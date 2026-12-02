'use client'

import Link from 'next/link'
import { useState, useCallback } from 'react'
import JSZip from 'jszip'
import { useUser } from '@clerk/nextjs'
import { telemetryFields } from '@/lib/telemetry/client'

interface BatchFile {
  name: string
  status: 'pending' | 'converting' | 'done' | 'error'
  message?: string
  lineCount?: number
  flagCount?: number
}

export function BatchWidget() {
  const { isSignedIn, user } = useUser()
  const plan = (user?.publicMetadata as Record<string, unknown>)?.plan as string | undefined
  const isTeam = plan === 'team'

  const [files, setFiles] = useState<File[]>([])
  const [progress, setProgress] = useState<BatchFile[]>([])
  const [running, setRunning] = useState(false)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)
  const [summary, setSummary] = useState<string | null>(null)

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || [])
    const mFiles = selected.filter(f => f.name.toLowerCase().endsWith('.m'))
    if (mFiles.length === 0) {
      alert('No .m files selected. Use Ctrl-click or Shift-click to select multiple.')
      return
    }
    setFiles(mFiles)
    setProgress(mFiles.map(f => ({ name: f.name, status: 'pending' })))
    setDownloadUrl(null)
    setSummary(null)
  }, [])

  const handleConvertAll = useCallback(async () => {
    if (!isSignedIn || !isTeam || files.length === 0 || running) return
    setRunning(true)
    setDownloadUrl(null)
    setSummary(null)

    const zip = new JSZip()
    const convertedDir = zip.folder('converted')!
    const reportRows: string[] = [
      '# Batch Conversion Report',
      '',
      `Total files: ${files.length}`,
      '',
      '| File | Status | Lines (MATLAB → Python) | Flags |',
      '|---|---|---|---|',
    ]

    let passCount = 0

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      setProgress(prev => {
        const next = [...prev]
        next[i] = { ...next[i], status: 'converting' }
        return next
      })

      const text = await file.text()
      let pyOutput = ''
      let flagCount = 0
      let lineCount = 0
      let status: BatchFile['status'] = 'done'
      let errorMsg = ''

      try {
        const res = await fetch('/api/convert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: text, mode: 'batch', ...telemetryFields(true) }),
        })
        const data = await res.json()
        if (!res.ok) {
          status = 'error'
          errorMsg = data.message || data.error || 'conversion failed'
        } else {
          pyOutput = data.python
          flagCount = data.report?.flagged?.length ?? data.report?.flags?.length ?? 0
          lineCount = pyOutput.split('\n').length
          passCount++
        }
      } catch (err) {
        status = 'error'
        errorMsg = (err as Error).message
      }

      const pyName = file.name.replace(/\.m$/i, '.py')
      if (status === 'done') {
        convertedDir.file(pyName, pyOutput)
      }
      const matlabLineCount = text.split('\n').length
      reportRows.push(
        `| \`${file.name}\` | ${status === 'done' ? 'OK' : 'FAIL'} | ${matlabLineCount} → ${lineCount} | ${flagCount} |`,
      )

      setProgress(prev => {
        const next = [...prev]
        next[i] = {
          name: file.name,
          status,
          message: errorMsg || undefined,
          lineCount,
          flagCount,
        }
        return next
      })
    }

    reportRows.push('')
    reportRows.push(`**${passCount}/${files.length} files converted successfully.**`)
    reportRows.push('')
    reportRows.push('Review any file with non-zero flags before running in production — the converter emits `# TODO`, `# INDEX`, and `# WARNING` markers where human judgment is needed.')

    zip.file('REPORT.md', reportRows.join('\n'))

    const blob = await zip.generateAsync({ type: 'blob' })
    const url = URL.createObjectURL(blob)
    setDownloadUrl(url)
    setSummary(`${passCount} of ${files.length} files converted. Click to download.`)
    setRunning(false)
  }, [files, isSignedIn, isTeam, running])

  if (!isSignedIn) {
    return (
      <div className="rounded-sm border border-rule bg-panel p-8 text-center">
        <p className="text-muted mb-4">Batch conversion requires a Team-tier account.</p>
        <Link
          href="/sign-in?redirect_url=/convert"
          className="inline-block px-6 py-2 bg-accent text-white rounded-sm hover:bg-accent-hover"
        >
          Sign in
        </Link>
      </div>
    )
  }

  if (!isTeam) {
    return (
      <div className="rounded-sm border border-accent/50 bg-highlight p-8 text-center">
        <h3 className="font-semibold text-ink mb-2">Batch conversion is a Team-tier feature</h3>
        <p className="text-muted mb-4">
          Upload a folder of .m files and get a zip of converted .py files back, with a per-file
          conversion report. $79/month for up to 100,000 lines.
        </p>
        <Link
          href="/pricing"
          className="inline-block px-6 py-2 bg-accent text-white rounded-sm hover:bg-accent-hover"
        >
          See pricing
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="rounded-sm border border-dashed border-rule-strong bg-panel p-8 text-center">
        <label className="inline-block cursor-pointer">
          <span className="px-6 py-2 bg-accent text-white rounded-sm hover:bg-accent-hover">
            Select .m files
          </span>
          <input
            type="file"
            accept=".m"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
        </label>
        <p className="text-xs text-muted mt-3">
          Select multiple files with Ctrl-click (Cmd-click on Mac). Each file goes through the
          converter one at a time, counted against your Team-tier line quota.
        </p>
      </div>

      {progress.length > 0 && (
        <div className="rounded-sm border border-rule overflow-hidden">
          <div className="px-4 py-2 bg-panel-header text-sm font-medium text-ink flex items-center justify-between">
            <span>Files ({progress.length})</span>
            <button
              onClick={handleConvertAll}
              disabled={running || files.length === 0}
              className="px-3 py-1 bg-accent text-white text-sm rounded disabled:opacity-40 hover:bg-accent-hover"
            >
              {running ? 'Converting…' : 'Convert all'}
            </button>
          </div>
          <ul className="divide-y divide-rule max-h-80 overflow-auto bg-white">
            {progress.map((p, i) => (
              <li key={i} className="px-4 py-2 flex items-center justify-between text-sm">
                <span className="font-mono truncate text-ink">{p.name}</span>
                <span className="ml-4 shrink-0">
                  {p.status === 'pending' && <span className="text-muted">queued</span>}
                  {p.status === 'converting' && <span className="text-warning">converting…</span>}
                  {p.status === 'done' && (
                    <span className="text-success">
                      {p.lineCount} lines · {p.flagCount} flags
                    </span>
                  )}
                  {p.status === 'error' && (
                    <span className="text-danger" title={p.message}>
                      error
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {downloadUrl && summary && (
        <div className="rounded-sm border border-success/40 bg-success-soft p-4 flex items-center justify-between">
          <span className="text-sm text-success">{summary}</span>
          <a
            href={downloadUrl}
            download="matlab-to-python-batch.zip"
            className="px-4 py-2 bg-success text-white text-sm rounded hover:bg-success"
          >
            Download zip
          </a>
        </div>
      )}
    </div>
  )
}
