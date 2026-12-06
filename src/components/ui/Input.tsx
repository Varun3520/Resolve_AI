import * as React from "react"
import { cn } from "../../lib/utils"

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, label, id, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-unit w-full">
        {label && (
          <label htmlFor={id} className="font-label-caps text-label-caps text-on-surface uppercase block">
            {label}
          </label>
        )}
        <input
          id={id}
          type={type}
          className={cn(
            "w-full bg-surface-container-lowest border border-taupe rounded px-4 py-3 font-body-md text-body-md text-primary placeholder:text-outline-variant focus:border-champagne focus:ring-0 focus:outline-none transition-all",
            className
          )}
          ref={ref}
          {...props}
        />
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input }
