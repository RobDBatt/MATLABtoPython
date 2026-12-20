import { describe, it, expect } from 'vitest'
import { isJustPaid, unlockCta } from '../post-checkout'

describe('isJustPaid', () => {
  it('is true on the Stripe success redirect', () => {
    expect(isJustPaid('?upgraded=true')).toBe(true)
    expect(isJustPaid('?upgraded=true&plan=pro&session_id=cs_1')).toBe(true)
  })
  it('is false otherwise', () => {
    expect(isJustPaid('')).toBe(false)
    expect(isJustPaid('?upgraded=false')).toBe(false)
    expect(isJustPaid('?plan=pro')).toBe(false)
  })
})

describe('unlockCta', () => {
  it('sends a signed-out buyer who just paid to sign in, not to pricing', () => {
    const cta = unlockCta({ justPaid: true, isLoaded: true, isSignedIn: false })
    expect(cta.paidSignIn).toBe(true)
    expect(cta.href).toBe('/sign-in?redirect_url=/convert')
    expect(cta.label).toMatch(/sign in/i)
  })
  it('keeps the upgrade path for an ordinary signed-out visitor', () => {
    const cta = unlockCta({ justPaid: false, isLoaded: true, isSignedIn: false })
    expect(cta.paidSignIn).toBe(false)
    expect(cta.href).toBe('/pricing')
  })
  it('keeps the upgrade path for a signed-in visitor', () => {
    const cta = unlockCta({ justPaid: true, isLoaded: true, isSignedIn: true })
    expect(cta.paidSignIn).toBe(false)
    expect(cta.href).toBe('/pricing')
  })
  it('does not flip to sign-in before Clerk has loaded', () => {
    const cta = unlockCta({ justPaid: true, isLoaded: false, isSignedIn: undefined })
    expect(cta.paidSignIn).toBe(false)
  })
})
