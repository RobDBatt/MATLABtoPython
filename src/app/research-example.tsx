import Image from 'next/image'
import signalPlot from './research-signal.webp'
import styles from './research.module.css'

const matlab = [
  't = linspace(0, 1, 500);',
  'y = sin(2 * pi * 5 * t);',
  'plot(t, y);',
]

const python = [
  'import numpy as np',
  'import matplotlib.pyplot as plt',
  '',
  't = np.linspace(0, 1, 500)',
  'y = np.sin(2 * np.pi * 5 * t)',
  'plt.plot(t, y)',
]

function CodePane({ id, filename, lines, sampleLine }: {
  id: string
  filename: string
  lines: string[]
  sampleLine: number
}) {
  return (
    <section className={styles.codePane} aria-labelledby={id}>
      <h3 id={id}>{filename}</h3>
      <pre tabIndex={0} aria-labelledby={id}><code>{lines.map((line, index) => (
        <span className={styles.codeLine} key={index}>
          <span className={styles.lineNumber} aria-hidden="true">{index + 1}</span>
          <span className={index === sampleLine ? styles.highlight : undefined}>{line}</span>
          {index < lines.length - 1 ? '\n' : null}
        </span>
      ))}</code></pre>
    </section>
  )
}

export function IndexExample() {
  return (
    <figure className={styles.indexExample}>
      <figcaption>MATLAB starts at 1. NumPy starts at 0.</figcaption>
      <div className={styles.indexBody}>
        <span aria-hidden="true">A =</span>
        <div className={styles.matrix} aria-hidden="true">
          <span>1.0</span><span className={styles.matrixSelected}>2.0</span><span>3.0</span>
          <span>4.0</span><span>5.0</span><span>6.0</span>
          <span>7.0</span><span>8.0</span><span>9.0</span>
        </div>
        <code aria-label="MATLAB A at row 1, column 2 becomes NumPy A at row 0, column 1">
          A(1, 2) → A[0, 1]
        </code>
      </div>
    </figure>
  )
}

export function ResearchExample() {
  return (
    <section className={styles.workbench} id="signal-example" aria-labelledby="signal-heading">
      <fieldset>
        <legend className="sr-only">Signal example view</legend>
        <div className={styles.workbenchBar}>
          <h2 id="signal-heading">Signal generation</h2>
          <div className={styles.options}>
            <label><input type="radio" name="signal-view" value="code" defaultChecked />Code</label>
            <label><input type="radio" name="signal-view" value="notes" />Migration notes</label>
          </div>
        </div>
        <div className={styles.codeView}>
          <CodePane id="matlab-sample" filename="MATLAB / signal.m" lines={matlab} sampleLine={0} />
          <CodePane id="python-sample" filename="Python / signal.py" lines={python} sampleLine={3} />
        </div>
        <div className={styles.notesView}>
          <h3>What the conversion preserves</h3>
          <p>NumPy generates the same 500 samples from 0 to 1 second, including both endpoints. The 5 Hz sine calculation maps to <code>np.sin</code> and <code>np.pi</code>. The plot uses Matplotlib.</p>
          <p>When migrating a larger script, compare numerical outputs, array shapes, and solver tolerances against your original MATLAB results.</p>
        </div>
      </fieldset>
      <div className={styles.results}>
        <figure className={styles.plot}>
          <figcaption>Illustrative signal</figcaption>
          <Image src={signalPlot} alt="A 5 Hz sine wave with an amplitude of 1 and five cycles from 0 to 1 second." unoptimized />
        </figure>
        <aside className={styles.review}>
          <span className={styles.eyebrow}>Review note</span>
          <h3>Translation is a starting point.</h3>
          <p>Validate numerical outputs, array shapes, and solver settings against your original MATLAB results.</p>
        </aside>
      </div>
    </section>
  )
}
