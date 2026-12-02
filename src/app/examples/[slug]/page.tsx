import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { EXAMPLES, getExample, getAllExampleSlugs } from '@/content/examples'
import { convert } from '@/lib/converter'
import { EmailCapture } from '@/components/email-capture'

export function generateStaticParams() {
  return getAllExampleSlugs().map(slug => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const example = getExample(slug)
  if (!example) return { title: 'Not Found' }
  const isOde45 = slug === 'ode45-differential-equation'
  return {
    title: isOde45
      ? 'MATLAB ode45 to Python: SciPy solve_ivp'
      : `${example.title} — MATLAB to Python example`,
    description: isOde45
      ? 'Convert MATLAB ode45 to Python with scipy.integrate.solve_ivp. See the side-by-side damped-oscillator example and the differences in solver output.'
      : example.summary,
    alternates: { canonical: `https://mtopython.com/examples/${slug}` },
  }
}

export default async function ExamplePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const example = getExample(slug)
  if (!example) return notFound()

  // Run the source through the same converter the public uses, at build
  // time. Any converter improvement flows into the example automatically.
  const result = convert(example.matlab)

  // Find neighboring examples for pagination-style nav
  const currentIdx = EXAMPLES.findIndex(e => e.slug === example.slug)
  const prevExample = currentIdx > 0 ? EXAMPLES[currentIdx - 1] : null
  const nextExample =
    currentIdx < EXAMPLES.length - 1 ? EXAMPLES[currentIdx + 1] : null

  const matlabLineCount = example.matlab.split('\n').length
  const pythonLineCount = result.python.split('\n').length
  const flagCount = result.report.flags.length

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <nav className="text-xs text-muted mb-6">
        <Link href="/examples" className="hover:text-accent">← All examples</Link>
      </nav>

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {example.tags.map(tag => (
            <span
              key={tag}
              className="px-2 py-0.5 bg-panel-header border border-rule rounded text-xs text-muted font-mono"
            >
              {tag}
            </span>
          ))}
        </div>
        <h1 className="tracking-tight text-3xl font-bold text-ink mb-3 leading-tight">
          {example.title}
        </h1>
        <p className="text-muted">{example.summary}</p>
      </header>

      <section className="mb-8 text-sm text-ink leading-relaxed">
        <p>{example.context}</p>
      </section>

      {/* Side-by-side */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {/* MATLAB */}
        <div className="rounded-sm border border-rule bg-editor overflow-hidden">
          <div className="px-3 py-2 bg-panel-header text-ink text-xs font-mono flex items-center justify-between">
            <span>MATLAB source</span>
            <span className="text-muted">{matlabLineCount} lines</span>
          </div>
          <pre className="p-4 text-sm text-ink overflow-x-auto font-mono whitespace-pre-wrap">
            {example.matlab}
          </pre>
        </div>
        {/* Python */}
        <div className="rounded-sm border border-rule bg-editor overflow-hidden">
          <div className="px-3 py-2 bg-panel-header text-ink text-xs font-mono flex items-center justify-between">
            <span>Python output (converter-generated)</span>
            <span className="text-muted">
              {pythonLineCount} lines · {flagCount} flag{flagCount === 1 ? '' : 's'}
            </span>
          </div>
          <pre className="p-4 text-sm text-ink overflow-x-auto font-mono whitespace-pre-wrap">
            {result.python}
          </pre>
        </div>
      </div>

      {/* Flags (if any) */}
      {result.report.flags.length > 0 && (
        <div className="mb-8 rounded-sm border border-warning/35 bg-warning-soft p-4 text-sm">
          <div className="text-ink font-medium mb-2">
            Converter flags ({result.report.flags.length})
          </div>
          <ul className="space-y-2 text-ink">
            {result.report.flags.slice(0, 8).map((flag, i) => (
              <li key={i} className="flex gap-2">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase bg-warning-soft text-warning shrink-0 h-fit">
                  {flag.type}
                </span>
                <span>
                  Line {flag.originalLine}: {flag.message}
                </span>
              </li>
            ))}
            {result.report.flags.length > 8 && (
              <li className="text-xs text-muted">
                ...and {result.report.flags.length - 8} more.
              </li>
            )}
          </ul>
        </div>
      )}

      {/* Notes */}
      {example.notes && (
        <div className="mb-10 p-4 rounded-sm border border-rule bg-panel text-sm text-ink">
          <div className="font-medium text-ink mb-1">Implementation notes</div>
          {example.notes}
        </div>
      )}

      {example.slug === 'ode45-differential-equation' && (
        <p className="-mt-6 mb-10 text-xs text-muted">
          References:{' '}
          <a href="https://www.mathworks.com/help/matlab/ref/ode45.html" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
            MathWorks ode45 documentation
          </a>
          {' · '}
          <a href="https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.solve_ivp.html" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
            SciPy solve_ivp documentation
          </a>
        </p>
      )}

      {/* CTA */}
      <div className="my-10 text-center">
        <Link
          href="/convert"
          className="inline-block px-6 py-3 bg-accent text-white font-medium rounded-sm hover:bg-accent-hover transition-colors"
        >
          Try it on your own MATLAB
        </Link>
        <p className="text-muted text-xs mt-2">
          Free for 50 lines. Same converter that produced the Python above.
        </p>
      </div>

      {/* Prev / Next */}
      <div className="grid grid-cols-2 gap-3 border-t border-rule pt-6 mt-12">
        <div>
          {prevExample && (
            <a
              href={`/examples/${prevExample.slug}`}
              className="block p-4 rounded-sm border border-rule hover:border-accent transition-colors"
            >
              <div className="text-xs text-muted mb-1">← Previous example</div>
              <div className="text-ink font-medium text-sm">{prevExample.title}</div>
            </a>
          )}
        </div>
        <div>
          {nextExample && (
            <a
              href={`/examples/${nextExample.slug}`}
              className="block p-4 rounded-sm border border-rule hover:border-accent transition-colors text-right"
            >
              <div className="text-xs text-muted mb-1">Next example →</div>
              <div className="text-ink font-medium text-sm">{nextExample.title}</div>
            </a>
          )}
        </div>
      </div>

      {/* Email capture */}
      <div className="mt-12">
        <EmailCapture
          source={`example-${slug}`}
          headline="More examples like this, once a week"
          sub="New canonical conversions and release notes from the converter. One email, no spam."
        />
      </div>
    </div>
  )
}
