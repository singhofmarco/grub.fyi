import { Resend } from 'resend'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const resend = new Resend(process.env.RESEND_API_KEY || 're_test_key')

const emailSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
})

// Simple in-memory rate limiter
const rateLimiter = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT_WINDOW = 60 * 1000 // 1 minute
const MAX_REQUESTS = 3 // 3 requests per minute per IP

function getRateLimitKey(request: NextRequest): string {
  // Use IP address or fallback to a default for local development
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  )
}

function checkRateLimit(key: string): boolean {
  const now = Date.now()
  const record = rateLimiter.get(key)

  if (!record || now > record.resetAt) {
    rateLimiter.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW })
    return true
  }

  if (record.count >= MAX_REQUESTS) {
    return false
  }

  record.count++
  return true
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting check
    const rateLimitKey = getRateLimitKey(request)
    if (!checkRateLimit(rateLimitKey)) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again in a minute.' },
        { status: 429 }
      )
    }

    const body = await request.json()

    // Validate email
    const result = emailSchema.safeParse(body)
    if (!result.success) {
      const firstError = result.error.issues?.[0]
      return NextResponse.json(
        { error: firstError?.message || 'Invalid email address' },
        { status: 400 }
      )
    }

    const { email } = result.data

    // Check if required environment variables are set
    if (!process.env.RESEND_API_KEY && process.env.VERCEL_ENV === 'production') {
      console.error('RESEND_API_KEY is not configured')
      return NextResponse.json({ error: 'Email service is not configured' }, { status: 500 })
    }

    if (!process.env.RESEND_SEGMENT_ID && process.env.VERCEL_ENV === 'production') {
      console.error('RESEND_SEGMENT_ID is not configured')
      return NextResponse.json({ error: 'Audience configuration is missing' }, { status: 500 })
    }

    // Add contact to Resend audience
    const response = await resend.contacts.create({
      email,
      segments: [{ id: process.env.RESEND_SEGMENT_ID || '' }],
    })

    if (response.error) {
      console.error('Resend API error:', response.error)

      // Handle duplicate email gracefully
      if (response.error.message?.includes('already exists')) {
        return NextResponse.json(
          { error: 'This email is already on the waitlist' },
          { status: 409 }
        )
      }

      return NextResponse.json({ error: 'Failed to add email to waitlist' }, { status: 500 })
    }

    return NextResponse.json(
      { success: true, message: 'Successfully added to waitlist' },
      { status: 200 }
    )
  } catch (error) {
    console.error('Waitlist signup error:', error)
    return NextResponse.json({ error: 'An unexpected error occurred' }, { status: 500 })
  }
}
