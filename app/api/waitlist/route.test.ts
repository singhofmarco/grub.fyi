import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'
import { NextRequest } from 'next/server'

// Hoist the mock function so it can be used in the mock factory
const mockCreate = vi.hoisted(() => vi.fn())

// Mock Resend
vi.mock('resend', () => {
  return {
    Resend: class {
      contacts = {
        create: mockCreate,
      }
    },
  }
})

describe('POST /api/waitlist', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCreate.mockResolvedValue({ data: { id: 'test-id' }, error: null })
    process.env.RESEND_API_KEY = 'test-api-key'
    process.env.RESEND_SEGMENT_ID = 'test-audience-id'
  })

  it('should return 400 for invalid email', async () => {
    const request = new NextRequest('http://localhost:3000/api/waitlist', {
      method: 'POST',
      body: JSON.stringify({ email: 'invalid-email' }),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('Please enter a valid email address')
  })

  it('should return 400 for missing email', async () => {
    const request = new NextRequest('http://localhost:3000/api/waitlist', {
      method: 'POST',
      body: JSON.stringify({}),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBeTruthy()
    expect(data.error).toMatch(/invalid|required|expected/i)
  })

  it('should return 500 if RESEND_API_KEY is missing', async () => {
    delete process.env.RESEND_API_KEY
    process.env.VERCEL_ENV = 'production'

    const request = new NextRequest('http://localhost:3000/api/waitlist', {
      method: 'POST',
      body: JSON.stringify({ email: 'test@example.com' }),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.error).toBe('Email service is not configured')
  })

  it('should return 500 if RESEND_SEGMENT_ID is missing', async () => {
    delete process.env.RESEND_SEGMENT_ID
    process.env.VERCEL_ENV = 'production'

    const request = new NextRequest('http://localhost:3000/api/waitlist', {
      method: 'POST',
      headers: { 'x-forwarded-for': 'segment-test' },
      body: JSON.stringify({ email: 'test@example.com' }),
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.error).toBe('Audience configuration is missing')
  })
})
