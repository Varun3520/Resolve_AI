import * as React from "react"
import { cn } from "../../lib/utils"

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, id, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-unit w-full">
        {label && (
          <label htmlFor={id} className="font-label-caps text-label-caps text-on-surface uppercase block">
            {label}
          </label>
        )}
        <textarea
          id={id}
          className={cn(
            "w-full bg-surface-container-lowest border border-taupe rounded-xl py-4 px-5 font-body-md text-body-md text-primary placeholder:text-outline-variant focus:border-champagne focus:ring-0 focus:outline-none transition-all resize-none",
            className
          )}
          ref={ref}
          {...props}
        />
      </div>
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
