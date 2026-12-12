import { ChefHat } from 'lucide-react'

export function Footer() {
  return (
    <footer className="bg-linear-to-b from-muted/30 to-muted/50 lg:border-t lg:border-border">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-1 px-4 py-8 text-center text-xs text-muted-foreground sm:px-6">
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
    </footer>
  )
}
