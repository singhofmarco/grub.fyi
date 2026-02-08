import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { verifyCronSecret } from '../lib/cron-auth'

describe('verifyCronSecret', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('returns false when CRON_SECRET is not set', () => {
    delete process.env.CRON_SECRET
    const request = new Request('https://example.com', {
      headers: { authorization: 'Bearer my-secret' },
    })
    expect(verifyCronSecret(request)).toBe(false)
  })

  it('returns false when Authorization header is missing', () => {
    process.env.CRON_SECRET = 'my-secret'
    const request = new Request('https://example.com')
    expect(verifyCronSecret(request)).toBe(false)
  })

  it('returns false when Authorization is not Bearer', () => {
    process.env.CRON_SECRET = 'my-secret'
    const request = new Request('https://example.com', {
      headers: { authorization: 'Basic xyz' },
    })
    expect(verifyCronSecret(request)).toBe(false)
  })

  it('returns false when token length does not match secret length', () => {
    process.env.CRON_SECRET = 'secret123'
    const request = new Request('https://example.com', {
      headers: { authorization: 'Bearer secret12' },
    })
    expect(verifyCronSecret(request)).toBe(false)
  })

  it('returns true when Bearer token matches CRON_SECRET', () => {
    process.env.CRON_SECRET = 'my-cron-secret'
    const request = new Request('https://example.com', {
      headers: { authorization: 'Bearer my-cron-secret' },
    })
    expect(verifyCronSecret(request)).toBe(true)
  })

  it('returns false when Bearer token does not match CRON_SECRET', () => {
    process.env.CRON_SECRET = 'correct-secret'
    const request = new Request('https://example.com', {
      headers: { authorization: 'Bearer wrong-secret' },
    })
    expect(verifyCronSecret(request)).toBe(false)
  })
})
