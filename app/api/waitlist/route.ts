import { Resend } from 'resend'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const resend = new Resend(process.env.RESEND_API_KEY)

const emailSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
})

export async function POST(request: NextRequest) {
  try {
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
    if (!process.env.RESEND_API_KEY) {
      console.error('RESEND_API_KEY is not configured')
      return NextResponse.json({ error: 'Email service is not configured' }, { status: 500 })
    }

    if (!process.env.RESEND_SEGMENT_ID) {
      console.error('RESEND_SEGMENT_ID is not configured')
      return NextResponse.json({ error: 'Audience configuration is missing' }, { status: 500 })
    }

    // Add contact to Resend audience
    const response = await resend.contacts.create({
      email,
      segments: [{ id: process.env.RESEND_SEGMENT_ID }],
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
