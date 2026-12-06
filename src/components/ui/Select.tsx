import * as React from "react"
import { cn } from "../../lib/utils"

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'options'> {
  label?: string;
  options?: { value: string; label: string }[];
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, id, children, options, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-unit w-full">
        {label && (
          <label htmlFor={id} className="font-label-caps text-label-caps text-on-surface uppercase block">
            {label}
          </label>
        )}
        <div className="relative">
          <select
            id={id}
            className={cn(
              "w-full bg-surface-container-lowest border border-taupe rounded px-4 py-3 font-body-md text-body-md text-primary placeholder:text-outline-variant focus:border-champagne focus:ring-0 focus:outline-none transition-all appearance-none",
              className
            )}
            ref={ref}
            {...props}
          >
            {options ? options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            )) : children}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-on-surface-variant">
            <span className="material-symbols-outlined text-[18px]">expand_more</span>
          </div>
        </div>
      </div>
    )
  }
)
Select.displayName = "Select"

export { Select }
