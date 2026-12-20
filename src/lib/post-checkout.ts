/**
 * Guest checkout leaves the buyer signed out. Stripe sends them back to
 * /convert?upgraded=true, the webhook has already put the plan on the Clerk
 * account for the email they gave Stripe, and they reach it by signing in with
 * that address. Until they do, the converter treats them as a free visitor and
 * every unlock button says "pricing" — so a customer who has just paid is asked
 * to pay again. (Observed Dec 2026: paid at 11:38, pasted a file at 11:40, got
 * the free preview and the upgrade prompt.)
 *
 * These helpers decide when the converter should point at sign-in instead.
 */

/** True on the Stripe success redirect. `search` is `location.search`. */
export function isJustPaid(search: string): boolean {
  return new URLSearchParams(search).get('upgraded') === 'true'
}

export const PAID_SIGN_IN_HREF = '/sign-in?redirect_url=/convert'

export interface UnlockCta {
  href: string
  label: string
  /** True when this CTA is the "you already paid, sign in" variant. */
  paidSignIn: boolean
}

/**
 * The call to action for any "unlock the full output" button. A signed-out
 * visitor who has just paid is sent to sign in; everyone else keeps the
 * pricing path. Waits for Clerk to load so a signed-in buyer never sees the
 * sign-in variant flash up.
 */
export function unlockCta(opts: {
  justPaid: boolean
  isLoaded: boolean
  isSignedIn: boolean | undefined
}): UnlockCta {
  if (opts.justPaid && opts.isLoaded && !opts.isSignedIn) {
    return { href: PAID_SIGN_IN_HREF, label: 'Already paid? Sign in to unlock →', paidSignIn: true }
  }
  return { href: '/pricing', label: 'Unlock the full file →', paidSignIn: false }
}
