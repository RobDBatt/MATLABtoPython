import Link from 'next/link'
import { EmailCapture } from '@/components/email-capture'
import { TOOLBOXES } from './toolboxes/toolbox-data'
import { IndexExample, ResearchExample } from './research-example'
import styles from './research.module.css'

const homeJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'MATLABtoPython',
  description:
    'Deterministic MATLAB to Python converter. Rule-based, no AI, toolbox-aware. Flags ambiguous constructs instead of silently producing wrong output.',
  url: 'https://mtopython.com',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Any',
  offers: [
    { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'USD' },
    { '@type': 'Offer', name: 'Individual Pro', price: '19.99', priceCurrency: 'USD' },
    { '@type': 'Offer', name: 'Team', price: '79', priceCurrency: 'USD' },
  ],
  featureList: [
    '8 MATLAB toolboxes auto-converted, 3 migration guides',
    'Deterministic output',
    'Toolbox-aware function substitution',
    'File upload and batch conversion',
    'Compatibility report with honest flags',
    'Runtime compatibility package on PyPI',
  ],
}

// Single source of truth for the FAQ: the visible copy below earns the
// body-keyword value, the JSON-LD (built from the same array) earns the rich
// snippet. Questions are drawn from the GSC query list + buyer objections.
const faqs = [
  {
    q: 'How do I convert MATLAB code to Python?',
    a: 'Paste your MATLAB into the converter and it returns Python with NumPy and SciPy mappings and a compatibility report. The rule-based engine maps supported syntax, indexing, and toolbox functions and flags constructs that need review.',
  },
  {
    q: 'Does this MATLAB to Python converter use AI?',
    a: 'No. It is a deterministic, rule-based converter: the same MATLAB input always produces the same Python output. Unlike generic AI translators, it never hallucinates code — when a construct is ambiguous or unsupported, it flags it for review instead of producing silently wrong output.',
  },
  {
    q: 'Is the MATLAB to Python converter free?',
    a: 'You can run one free conversion of up to 50 lines per email address, with no account required. Paid plans add file upload, batch conversion, and larger limits.',
  },
  {
    q: 'Which MATLAB toolboxes does it support?',
    a: 'It auto-converts functions from eight toolboxes — including Signal Processing (to scipy.signal), Statistics (scipy.stats), Image Processing (scikit-image), Optimization (scipy.optimize), and Wavelets (PyWavelets) — injecting the correct Python imports for you. Three more (Deep Learning, Parallel Computing, Database) have no faithful 1:1 mapping, so the converter flags them and links to a hand-migration guide instead of guessing.',
  },
  {
    q: 'Does it convert MATLAB to NumPy and SciPy?',
    a: 'Yes. Matrix operations, indexing, and math map to NumPy; toolbox functions map to SciPy and other standard libraries, with imports added for you.',
  },
  {
    q: 'Is my MATLAB code uploaded or stored?',
    a: 'Conversion runs server-side and your source is not retained. Determinism means the tool is auditable — you can re-run the same input and get the same, reviewable output.',
  },
]

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(f => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
}

const featuredToolboxes = ['signal-processing', 'statistics', 'optimization'].map(
  slug => TOOLBOXES.find(toolbox => toolbox.slug === slug)!,
)

export default function Home() {
  return (
    <div className={`research-home ${styles.home}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <section className={styles.hero} aria-labelledby="homepage-title">
        <div>
          <p className={styles.eyebrow}>MATLAB → NumPy / SciPy</p>
          <h1 id="homepage-title">Your research.<br />A new runtime.</h1>
          <p className={styles.heroSummary}>
            Convert MATLAB into reviewable Python. Inspect the mappings and see what needs attention.
          </p>
          <div className={styles.actions}>
            <Link className={styles.button} href="/convert">Convert MATLAB code</Link>
            <a href="#signal-example">Explore an example</a>
          </div>
          <p className={styles.availability}>50 lines free · Email required, no account needed</p>
        </div>
        <IndexExample />
      </section>

      <ResearchExample />

      <section className={styles.toolboxSection} aria-labelledby="toolbox-heading">
        <div>
          <h2 id="toolbox-heading">Bring your toolboxes with you.</h2>
          <p>Explore supported mappings and migration guides for your MATLAB toolboxes.</p>
          <Link href="/toolboxes">See all toolbox pages</Link>
        </div>
        <ul className={styles.toolboxList}>
          {featuredToolboxes.map(({ slug, name, pythonLib }) => (
            <li key={slug}>
              <Link href={`/toolboxes/${slug}`}>
                <span>{name}</span><span aria-hidden="true">→</span><code>{pythonLib}</code>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.coverage} aria-labelledby="coverage-heading">
        <div>
          <h2 id="coverage-heading">Conversion coverage</h2>
          <p>We benchmarked 1,062 MATLAB scripts from public research repositories.</p>
          <p>Review the translated code and compare numerical results before relying on it.</p>
        </div>
        <dl>
          <div><dt>Compiled as Python</dt><dd>94.9%</dd></div>
          <div><dt>Compiled without converter flags</dt><dd>66.7%</dd></div>
        </dl>
      </section>

      <section className={styles.faq} aria-labelledby="faq-heading">
        <h2 id="faq-heading">MATLAB to Python converter FAQ</h2>
        <div>
          {faqs.map(({ q, a }) => (
            <section key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </section>
          ))}
        </div>
      </section>

      <section className={styles.newsletter} aria-labelledby="newsletter-heading">
        <h2 id="newsletter-heading">MATLAB-to-Python tips, once a week</h2>
        <p>New toolbox mappings, migration tips, and release notes.</p>
        <EmailCapture source="homepage-cta" variant="inline" />
      </section>
    </div>
  )
}
