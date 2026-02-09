'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { getTimeUntilMidnight, areRecipesDelayed } from '@/lib/date-utils'

interface CountdownTimerProps {
  /**
   * Optional date key (YYYY-MM-DD) from the recipes payload.
   * Used to detect if recipes are delayed.
   */
  dateKey?: string
}

export function CountdownTimer({ dateKey }: CountdownTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState(() => getTimeUntilMidnight())
  const isDelayed = areRecipesDelayed(dateKey)

  useEffect(() => {
    // Update every second for smooth countdown
    const interval = setInterval(() => {
      setTimeRemaining(getTimeUntilMidnight())
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  const { hours, minutes, seconds } = timeRemaining
  const totalMinutes = hours * 60 + minutes
  const isUnderOneHour = totalMinutes < 60

  // If recipes are delayed, show different messaging
  if (isDelayed) {
    return (
      <motion.div
        className="flex items-center gap-1.5 text-xs text-muted-foreground sm:text-sm"
        animate={{ opacity: [1, 0.7, 1] }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <span>New recipes are being prepared. Check back soon.</span>
      </motion.div>
    )
  }

  // Format the display for normal countdown
  let displayText: string
  if (hours > 0) {
    displayText = `New recipes in ${hours}h ${minutes}m`
  } else if (minutes > 0) {
    displayText = `New recipes in ${minutes}m ${seconds}s`
  } else {
    displayText = `New recipes in ${seconds}s`
  }

  return (
    <motion.div
      className="flex items-center gap-1.5 text-xs text-muted-foreground sm:text-sm"
      animate={isUnderOneHour ? { opacity: [1, 0.7, 1] } : {}}
      transition={
        isUnderOneHour
          ? {
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }
          : {}
      }
    >
      <span>{displayText}</span>
    </motion.div>
  )
}
