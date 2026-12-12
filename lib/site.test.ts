import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { DEFAULT_SITE_URL, getBaseUrl } from './site'

describe('getBaseUrl', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
    delete process.env.NEXT_PUBLIC_SITE_URL
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL
    delete process.env.VERCEL_URL
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('defaults to grub.singhof.dev', () => {
    expect(getBaseUrl()).toBe(DEFAULT_SITE_URL)
    expect(DEFAULT_SITE_URL).toBe('https://grub.singhof.dev')
  })

  it('prefers NEXT_PUBLIC_SITE_URL over the Vercel production domain', () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'grub-fyi.vercel.app'
    expect(getBaseUrl()).toBe('https://grub-fyi.vercel.app')
    process.env.NEXT_PUBLIC_SITE_URL = 'https://example.com'
    expect(getBaseUrl()).toBe('https://example.com')
  })

  it('ignores per-deployment URLs', () => {
    process.env.VERCEL_URL = 'grub-fyi-abc123.vercel.app'
    expect(getBaseUrl()).toBe(DEFAULT_SITE_URL)
  })
})
