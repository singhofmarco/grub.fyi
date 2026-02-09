'use client'

import { useState, useEffect } from 'react'
import {
  formatCurrentDate,
  formatDateKey,
  isToday,
  isYesterday,
  areRecipesDelayed,
} from '@/lib/date-utils'

interface CurrentDayProps {
  /**
   * Optional date key (YYYY-MM-DD) from the recipes payload.
   * If provided, will show whether recipes are from today or yesterday.
   */
  dateKey?: string
}

export function CurrentDay({ dateKey }: CurrentDayProps) {
  const [currentDate, setCurrentDate] = useState(() => formatCurrentDate())

  // Update date when date changes (handles day transitions)
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentDate(formatCurrentDate())
    }, 60000) // Update every minute to catch day transitions

    return () => clearInterval(interval)
  }, [])

  // Determine the label based on whether we have dateKey and if it matches today
  let label: string
  let variant: 'today' | 'yesterday' | 'delayed' | 'default' = 'default'
  const isDelayed = areRecipesDelayed(dateKey)

  if (dateKey) {
    if (isToday(dateKey)) {
      label = "Today's Recipes"
      variant = 'today'
    } else if (isDelayed) {
      label = "Yesterday's Recipes"
      variant = 'delayed'
    } else if (isYesterday(dateKey)) {
      label = "Yesterday's Recipes"
      variant = 'yesterday'
    } else {
      label = formatDateKey(dateKey)
    }
  } else {
    label = currentDate
  }

  return (
    <div className="flex items-center gap-2">
      <time
        dateTime={dateKey || new Date().toISOString().split('T')[0]}
        className={`font-serif text-sm font-medium sm:text-base ${
          variant === 'today'
            ? 'text-primary'
            : variant === 'delayed'
              ? 'text-muted-foreground'
              : variant === 'yesterday'
                ? 'text-muted-foreground'
                : 'text-foreground'
        }`}
      >
        {label}
      </time>
      {variant === 'today' && (
        <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
      )}
      {variant === 'delayed' && (
        <span
          className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse"
          aria-hidden="true"
          title="New recipes are being prepared"
        />
      )}
    </div>
  )
}
