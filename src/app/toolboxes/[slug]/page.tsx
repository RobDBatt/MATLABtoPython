import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { TOOLBOXES, getToolbox } from '../toolbox-data'

export function generateStaticParams() {
  return TOOLBOXES.map((tb) => ({ slug: tb.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const tb = getToolbox(slug)
  if (!tb) return { title: 'Toolbox Not Found' }
  const url = `https://mtopython.com/toolboxes/${slug}`
  return {
    title: `${tb.matlabName} to ${tb.pythonLib}`,
    description: tb.autoConverted
      ? `Function mapping from MATLAB ${tb.matlabName} to Python ${tb.pythonLib}. ${tb.mappings.length} of the most-used functions, auto-converted with the correct imports.`
      : `Migration guide from MATLAB ${tb.matlabName} to Python ${tb.pythonLib}. ${tb.mappings.length} hand-mapped equivalents — flagged by the converter, not auto-converted.`,
    alternates: { canonical: url },
    openGraph: { type: 'article', title: `${tb.matlabName} to ${tb.pythonLib}`, url },
  }
}

export default async function ToolboxPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const tb = getToolbox(slug)
  if (!tb) notFound()

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      {/* Header */}
      <div className="mb-8">
        <Link href="/toolboxes" className="text-muted text-sm hover:text-ink transition-colors mb-4 inline-block">
          Toolboxes
        </Link>
        <div className="flex items-center gap-3 mb-2 flex-wrap">
          <h1 className="tracking-tight text-3xl font-bold text-ink">
            {tb.matlabName} → {tb.pythonLib}
          </h1>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
              tb.autoConverted
                ? 'bg-success-soft text-success border border-success/30'
                : 'bg-warning-soft text-warning border border-warning/35'
            }`}
          >
            {tb.autoConverted ? 'Auto-converted' : 'Migration guide'}
          </span>
        </div>
        <p className="text-muted max-w-2xl">{tb.description}</p>
        {!tb.autoConverted && (
          <p className="text-muted max-w-2xl mt-3 text-sm bg-warning-soft border border-warning/35 rounded-sm p-3">
            <strong className="text-warning">Not auto-converted.</strong> These constructs
            have no 1:1 Python equivalent, so the converter won&apos;t rewrite them — it flags
            each one with a <code className="text-warning">{`# TODO:`}</code> comment pointing
            to the equivalents below. Use this page as a hand-migration reference.
          </p>
        )}
      </div>

      {/* Install */}
      <div className="mb-8 p-4 bg-panel border border-rule rounded-sm">
        <div className="text-muted text-xs mb-1">Install</div>
        <code className="text-accent font-mono text-sm">
          {tb.installCmd}
        </code>
      </div>

      {/* CTA */}
      <div className="mb-8">
        <Link
          href="/convert"
          className="inline-block px-5 py-2 bg-accent text-white text-sm font-medium rounded-sm hover:bg-accent-hover transition-colors"
        >
          {tb.autoConverted ? `Convert ${tb.name} code now` : 'Convert your MATLAB code'}
        </Link>
      </div>

      {/* Mapping Table */}
      <div className="border border-rule rounded-sm overflow-x-auto">
        <table className="w-full min-w-[34rem] text-sm">
          <thead>
            <tr className="bg-panel text-left">
              <th className="px-4 py-3 text-muted font-medium">MATLAB</th>
              <th className="px-4 py-3 text-muted font-medium">Python</th>
              <th className="px-4 py-3 text-muted font-medium">Note</th>
            </tr>
          </thead>
          <tbody>
            {tb.mappings.map((m, i) => (
              <tr
                key={i}
                className="border-t border-rule hover:bg-panel"
              >
                <td className="px-4 py-2.5 font-mono text-warning text-xs">
                  {m.matlab}
                </td>
                <td className="px-4 py-2.5 font-mono text-success text-xs">
                  {m.python}
                </td>
                <td className="px-4 py-2.5 text-muted text-xs">
                  {m.note || ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom CTA */}
      <div className="mt-12 text-center">
        <p className="text-muted mb-4">
          {tb.autoConverted
            ? `The converter automatically detects ${tb.name} functions and adds the correct imports.`
            : `The converter flags ${tb.name} constructs with a # TODO comment and links here, so you always know exactly what needs a hand-port — never silently broken code.`}
        </p>
        <Link
          href="/convert"
          className="inline-block px-6 py-2.5 bg-accent text-white text-sm font-medium rounded-sm hover:bg-accent-hover transition-colors"
        >
          Try the converter
        </Link>
      </div>
    </div>
  )
}
