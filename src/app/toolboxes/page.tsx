import type { Metadata } from 'next'
import { TOOLBOXES } from './toolbox-data'

export const metadata: Metadata = {
  title: 'MATLAB Toolbox to Python Mapping',
  description:
    'Function mapping tables for 11 MATLAB toolboxes: Signal Processing, Statistics, Image Processing, Optimization, Control Systems, Symbolic Math, Curve Fitting, Wavelets, Deep Learning, Parallel Computing, and Database. Eight are auto-converted; three are hand-migration guides.',
}

export default function ToolboxesPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="mb-12">
        <h1 className="tracking-tight text-3xl font-bold text-ink mb-3">
          MATLAB Toolbox to Python Mapping
        </h1>
        <p className="text-muted max-w-2xl leading-relaxed">
          Each MATLAB toolbox has a Python equivalent. These pages map the most-used
          functions to their Python counterparts with the correct import statement and
          usage notes. Toolboxes marked <span className="text-success">Auto-converted</span> are
          transformed by the engine; those marked <span className="text-warning">Migration guide</span> have
          no 1:1 mapping — the converter flags them and points you here.
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {TOOLBOXES.map((tb) => (
          <a
            key={tb.slug}
            href={`/toolboxes/${tb.slug}`}
            className="group p-6 bg-panel border border-rule rounded-sm hover:border-accent/50 transition-colors"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="text-ink font-semibold text-base group-hover:text-accent transition-colors">
                {tb.name}
              </h2>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  tb.autoConverted
                    ? 'bg-success/10 text-success border border-success/30'
                    : 'bg-warning/10 text-warning border border-warning/30'
                }`}
              >
                {tb.autoConverted ? 'Auto-converted' : 'Migration guide'}
              </span>
            </div>
            <div className="text-accent text-xs font-mono mb-3">
              {tb.pythonLib}
            </div>
            <p className="text-muted text-sm mb-3">{tb.description}</p>
            <div className="text-muted text-xs">
              {tb.autoConverted
                ? `${tb.mappings.length} functions mapped`
                : `${tb.mappings.length} equivalents documented — not auto-converted`}
            </div>
          </a>
        ))}
      </div>

      <div className="mt-10 p-5 bg-panel border border-rule rounded-sm">
        <h2 className="text-ink font-semibold mb-2 text-sm">Not seeing your toolbox?</h2>
        <p className="text-muted text-sm leading-relaxed">
          The converter also detects Wavelets (PyWavelets), Bioinformatics (Biopython),
          and many less-common toolbox functions. If your code uses an unmapped function,
          the converter flags it with a <code className="text-accent text-xs"># TODO:</code> comment
          pointing to the right Python library — you&apos;ll never get silently broken code.
        </p>
      </div>
    </div>
  )
}
