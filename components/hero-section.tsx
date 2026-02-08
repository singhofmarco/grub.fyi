'use client'

import { motion } from 'framer-motion'
import { ChefHat, Leaf, RefreshCw, Sparkles } from 'lucide-react'

export function HeroSection() {
  return (
    <section className="mx-auto max-w-4xl px-4 pt-6 pb-4 sm:px-6 sm:pt-8 sm:pb-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
        className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-accent/5 p-6 shadow-sm sm:p-8"
      >
        {/* Subtle animated background gradient */}
        <motion.div
          className="absolute inset-0 opacity-30"
          animate={{
            background: [
              'radial-gradient(circle at 20% 50%, hsl(var(--primary) / 0.08) 0%, transparent 50%)',
              'radial-gradient(circle at 80% 50%, hsl(var(--primary) / 0.08) 0%, transparent 50%)',
              'radial-gradient(circle at 20% 50%, hsl(var(--primary) / 0.08) 0%, transparent 50%)',
            ],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: 'linear',
          }}
        />

        <div className="relative z-10">
          <div className="mb-3 flex items-center gap-2">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10"
            >
              <ChefHat className="h-5 w-5 text-primary" />
            </motion.div>
            <h1 className="font-serif text-xl font-semibold text-foreground sm:text-2xl">
              Daily Recipe Inspiration
            </h1>
          </div>

          <p className="mb-4 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-relaxed">
            Can&apos;t decide what to cook? Fresh recipes delivered every day—breakfast, lunch,
            dinner, and snacks. Come back daily for new ideas that spark your creativity in the
            kitchen.
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground sm:text-sm">
            <div className="flex items-center gap-1.5">
              <Leaf className="h-4 w-4 text-primary" />
              <span>Vegetarian & Vegan options</span>
            </div>
            <div className="flex items-center gap-1.5">
              <RefreshCw className="h-4 w-4 text-primary" />
              <span>New recipes daily</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>AI-powered variety</span>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  )
}
