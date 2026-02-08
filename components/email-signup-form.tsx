'use client'

import { useState, FormEvent } from 'react'
import { Button, TextField, Input, Label } from 'react-aria-components'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react'

interface EmailSignupFormProps {
  size?: 'default' | 'compact'
  className?: string
}

type FormState = 'idle' | 'loading' | 'success' | 'error'

export function EmailSignupForm({ size = 'default', className = '' }: EmailSignupFormProps) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<FormState>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!email || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address')
      setState('error')
      return
    }

    setState('loading')
    setErrorMessage('')

    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (response.ok) {
        setState('success')
        setEmail('')
        // Reset success message after 5 seconds
        setTimeout(() => setState('idle'), 5000)
      } else {
        setErrorMessage(data.error || 'Something went wrong. Please try again.')
        setState('error')
        // Reset error state after 3 seconds
        setTimeout(() => setState('idle'), 3000)
      }
    } catch (error) {
      console.error('Signup error:', error)
      setErrorMessage('Network error. Please check your connection.')
      setState('error')
      setTimeout(() => setState('idle'), 3000)
    }
  }

  const isCompact = size === 'compact'

  return (
    <div className={className}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <TextField
            isDisabled={state === 'loading' || state === 'success'}
            className="group"
            isInvalid={state === 'error'}
          >
            <Label className="sr-only">Email address</Label>
            <div className={`flex ${isCompact ? 'flex-row gap-2' : 'flex-col gap-2 sm:flex-row'}`}>
              <div className="relative flex-1">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className={`
                    w-full rounded-lg border border-input bg-background px-4 
                    text-foreground placeholder:text-muted-foreground
                    transition-colors
                    focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20
                    disabled:cursor-not-allowed disabled:opacity-50
                    group-data-[invalid]:border-destructive group-data-[invalid]:focus:ring-destructive/20
                    ${isCompact ? 'py-2 text-sm' : 'py-3'}
                  `}
                />
              </div>
              <Button
                type="submit"
                isDisabled={state === 'loading' || state === 'success' || !email}
                className={`
                  inline-flex items-center justify-center gap-2 rounded-lg bg-primary 
                  font-semibold text-primary-foreground shadow-lg shadow-primary/20 
                  transition-all
                  hover:shadow-xl hover:shadow-primary/30 hover:scale-[1.02]
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
                  disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100
                  ${isCompact ? 'px-4 py-2 text-sm' : 'px-6 py-3'}
                `}
              >
                {state === 'loading' ? (
                  <>
                    <Loader2 className={`${isCompact ? 'h-4 w-4' : 'h-5 w-5'} animate-spin`} />
                    <span>Joining...</span>
                  </>
                ) : state === 'success' ? (
                  <>
                    <CheckCircle2 className={`${isCompact ? 'h-4 w-4' : 'h-5 w-5'}`} />
                    <span>Joined!</span>
                  </>
                ) : (
                  <>
                    <span>Join Waitlist</span>
                    <ArrowRight className={`${isCompact ? 'h-4 w-4' : 'h-5 w-5'}`} />
                  </>
                )}
              </Button>
            </div>
          </TextField>
        </div>

        <AnimatePresence mode="wait">
          {state === 'success' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400"
            >
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              <span>Success! You&apos;ll be the first to know when Tastebuds AI launches.</span>
            </motion.div>
          )}
          {state === 'error' && errorMessage && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 text-sm text-destructive"
            >
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {isCompact && (
        <p className="mt-2 text-xs text-muted-foreground">
          Be the first to know when Tastebuds AI launches
        </p>
      )}
    </div>
  )
}
