import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-16" aria-labelledby="not-found-heading">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 id="not-found-heading" className="mt-2 text-3xl font-bold tracking-tight">
        Page unavailable
      </h1>
      <p className="mt-3 text-muted">Check the address or return to the homepage.</p>
      <Link href="/" className="mt-6 inline-block bg-accent px-4 py-2 font-medium text-white hover:bg-accent-hover">
        Return to homepage
      </Link>
    </section>
  )
}
