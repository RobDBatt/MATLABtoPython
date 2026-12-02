import type { Metadata } from 'next'
import { EXAMPLES } from '@/content/examples'

export const metadata: Metadata = {
  title: 'MATLAB to Python Examples: Real NumPy and SciPy Conversions',
  description:
    'Compare MATLAB source with converter-generated Python for FFT, ODE45, filters, linear algebra, statistics, and more. Each example explains what changed. Try the free 50-line converter.',
}

export default function ExamplesPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <div className="mb-12">
        <h1 className="tracking-tight text-3xl font-bold text-ink mb-3">
          MATLAB to Python Conversion Examples
        </h1>
        <p className="text-muted max-w-2xl leading-relaxed">
          Real MATLAB snippets converted to Python by the same engine that powers
          the <a href="/convert" className="text-accent hover:text-accent transition-colors">live converter</a>.
          Each example shows the MATLAB source, the converter&apos;s Python output,
          and notes on what changed and why.
        </p>
        <a
          href="/convert"
          className="mt-5 inline-block px-5 py-2.5 bg-accent text-white text-sm font-medium rounded-sm hover:bg-accent-hover transition-colors"
        >
          Try the free converter →
        </a>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {EXAMPLES.map(ex => (
          <a
            key={ex.slug}
            href={`/examples/${ex.slug}`}
            className="group block p-6 bg-panel border border-rule rounded-sm hover:border-accent/50 transition-colors"
          >
            <h2 className="text-ink font-semibold text-base mb-2 group-hover:text-accent transition-colors">
              {ex.title}
            </h2>
            <p className="text-muted text-sm mb-3">{ex.summary}</p>
            <div className="flex flex-wrap gap-1.5">
              {ex.tags.map(tag => (
                <span
                  key={tag}
                  className="px-2 py-0.5 bg-paper border border-rule-strong rounded text-xs text-muted font-mono"
                >
                  {tag}
                </span>
              ))}
            </div>
          </a>
        ))}
      </div>

      <div className="mt-12">
        <a
          href="/convert"
          className="inline-block px-6 py-3 bg-accent text-white font-medium rounded-sm hover:bg-accent-hover transition-colors"
        >
          Convert your own code
        </a>
        <p className="text-muted text-xs mt-2">
          Free for 50 lines. No account required.
        </p>
      </div>
    </div>
  )
}
