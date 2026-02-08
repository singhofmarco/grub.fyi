'use client'

import { motion } from 'framer-motion'
import { Bot, Zap, Target, Globe } from 'lucide-react'
import { EmailSignupForm } from './email-signup-form'
import { TASTEBUDS_URL } from '@/lib/constants'

export function TastebudsCta() {
  return (
    <footer className="lg:border-t lg:border-border bg-gradient-to-b from-muted/30 to-muted/50">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        {/* Main CTA Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
          className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-primary/10 to-primary/5 p-8 shadow-lg sm:p-10"
        >
          {/* Animated background */}
          <motion.div
            className="absolute inset-0 opacity-30"
            animate={{
              background: [
                'radial-gradient(circle at 0% 0%, hsl(var(--primary) / 0.15) 0%, transparent 50%)',
                'radial-gradient(circle at 100% 100%, hsl(var(--primary) / 0.15) 0%, transparent 50%)',
                'radial-gradient(circle at 0% 0%, hsl(var(--primary) / 0.15) 0%, transparent 50%)',
              ],
            }}
            transition={{
              duration: 8,
              repeat: Infinity,
              ease: 'linear',
            }}
          />

          <div className="relative z-10 text-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="mb-6 flex justify-center"
            >
              <div className="rounded-2xl bg-primary/10 p-4">
                <Bot className="h-8 w-8 text-primary sm:h-10 sm:w-10" />
              </div>
            </motion.div>

            <h2 className="mb-3 font-serif text-2xl font-semibold text-foreground sm:text-3xl">
              Want more control over your recipes?
            </h2>

            <p className="mb-8 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <span className="font-medium text-foreground">Tastebuds AI</span> lets you generate
              any recipe you can imagine. Customize ingredients, dietary preferences, cooking time,
              and more. Launch date:{' '}
              <span className="font-semibold text-primary">February 16, 2026</span>
            </p>

            <div className="mx-auto max-w-md">
              <EmailSignupForm />
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                <span>Instant generation</span>
              </div>
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                <span>Fully customizable</span>
              </div>
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                <span>Any cuisine</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Footer credits */}
        <div className="mt-8 text-center text-xs text-muted-foreground">
          <p>
            Made with care by the{' '}
            <a
              href={TASTEBUDS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
            >
              Tastebuds AI
            </a>{' '}
            team
          </p>
        </div>
      </div>
    </footer>
  )
}
