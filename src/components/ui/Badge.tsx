import * as React from "react"
import { cn } from "../../lib/utils"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'urgent' | 'high' | 'medium' | 'low' | 'resolved';
  className?: string;
  children?: React.ReactNode;
}

function Badge({ className, variant = 'medium', children, ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-[2px] px-2 py-1 font-label-caps text-[10px] uppercase tracking-wider",
        {
          'bg-[#FDF3F5] text-[#4A0E1A]': variant === 'urgent' || variant === 'high',
          'bg-surface-container-high text-on-surface-variant': variant === 'medium',
          'bg-surface-container text-on-surface-variant': variant === 'low',
          'bg-[#F2F5F0] text-[#2D3A24]': variant === 'resolved',
        },
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export { Badge }
