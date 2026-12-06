import * as React from "react"
import { cn } from "../../lib/utils"

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'default' | 'sm' | 'lg' | 'icon'
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'default', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-champagne disabled:pointer-events-none disabled:opacity-50",
          "font-label-caps uppercase tracking-widest text-label-caps",
          {
            'bg-primary-container text-surface-container-lowest hover:bg-primary': variant === 'primary',
            'border border-primary-container text-primary-container hover:bg-surface-container-low': variant === 'secondary',
            'text-champagne hover:text-secondary-fixed-dim': variant === 'ghost',
            'h-11 px-6 py-3': size === 'default',
            'h-9 px-4 py-2': size === 'sm',
            'h-12 px-8 py-4': size === 'lg',
            'h-11 w-11': size === 'icon',
          },
          className
        )}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button }
