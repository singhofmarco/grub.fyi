'use client'

import { motion } from 'framer-motion'
import { Bot, Zap, Target, Globe, ChefHat, ArrowRight } from 'lucide-react'
import { TASTEBUDS_URL } from '@/lib/constants'
import { Link } from 'react-aria-components'

export function TastebudsCta() {
  return (
    <footer className="lg:border-t lg:border-border bg-linear-to-b from-muted/30 to-muted/50">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        {/* Main CTA Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
          className="relative overflow-hidden rounded-2xl border border-primary/20 bg-linear-to-br from-primary/5 via-primary/10 to-primary/5 p-8 shadow-lg sm:p-10"
        >
          {/* Animated background */}
          <div className="absolute inset-0 overflow-hidden opacity-30">
            <motion.div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, var(--color-primary) 0%, transparent 50%)',
                opacity: 0.15,
              }}
              animate={{
                x: ['-40%', '40%', '-40%'],
                y: ['-40%', '40%', '-40%'],
              }}
              transition={{
                duration: 8,
                repeat: Infinity,
                ease: 'linear',
              }}
            />
          </div>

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
              <a
                href={TASTEBUDS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary underline decoration-primary/30 underline-offset-2 transition-colors hover:decoration-primary"
              >
                Tastebuds AI
              </a>{' '}
              lets you generate any recipe you can imagine. Customize ingredients, dietary
              preferences, cooking time, and more.
            </p>

            <div className="mx-auto max-w-md">
              <Link
                href={TASTEBUDS_URL}
                className={`
                  inline-flex items-center justify-center gap-2 rounded-lg bg-primary 
                  font-semibold text-primary-foreground shadow-lg shadow-primary/20 
                  transition-all
                  hover:shadow-xl hover:shadow-primary/30 hover:scale-[1.02]
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
                  disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100
                  px-6 py-3
                `}
              >
                <span>Check it out</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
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
        <div className="mt-8 flex flex-col items-center gap-1 text-center text-xs text-muted-foreground">
          <p className="flex items-center justify-center gap-1.5">
            <ChefHat className="h-3.5 w-3.5 text-primary" aria-hidden />
            Cooked up by{' '}
            <a
              href="https://singhof.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
            >
              Marco Singhof
            </a>
          </p>
          <p className="text-[10px] opacity-80">No AI was harmed in the making of this grub.</p>
        </div>
      </div>
    </footer>
  )
}
