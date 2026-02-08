'use client'

import { motion } from 'framer-motion'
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
              className="mb-4 text-4xl"
            >
              🤖
            </motion.div>

            <h2 className="mb-3 font-serif text-2xl font-semibold text-foreground sm:text-3xl">
              Want more control over your recipes?
            </h2>

            <p className="mb-6 text-sm leading-relaxed text-muted-foreground sm:text-base">
              <span className="font-medium text-foreground">Tastebuds AI</span> lets you generate
              any recipe you can imagine. Customize ingredients, dietary preferences, cooking time,
              and more. Launch date:{' '}
              <span className="font-semibold text-primary">February 16, 2026</span>
            </p>

            <motion.a
              href={TASTEBUDS_URL}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-shadow hover:shadow-xl hover:shadow-primary/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span>Get Early Access</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-5 w-5"
              >
                <path
                  fillRule="evenodd"
                  d="M5 10a.75.75 0 01.75-.75h6.638L10.23 7.29a.75.75 0 111.04-1.08l3.5 3.25a.75.75 0 010 1.08l-3.5 3.25a.75.75 0 11-1.04-1.08l2.158-1.96H5.75A.75.75 0 015 10z"
                  clipRule="evenodd"
                />
              </svg>
            </motion.a>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <span className="text-base">⚡</span>
                <span>Instant generation</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-base">🎯</span>
                <span>Fully customizable</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-base">🌍</span>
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
