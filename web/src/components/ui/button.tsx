import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7C5B]/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 min-h-[40px]",
  {
    variants: {
      variant: {
        default:
          "bg-ink text-white shadow-registry hover:bg-[#1D2939]",
        accent:
          "bg-emerald text-white shadow-registry hover:bg-[#0B6B4E]",
        destructive:
          "border border-slate-300 bg-transparent text-ink hover:bg-slate-100",
        outline:
          "border border-line bg-white shadow-registry hover:bg-[#F9FAFB] text-ink",
        secondary:
          "bg-[#F2F4F7] text-ink hover:bg-[#EAECF0]",
        ghost: "hover:bg-[#F2F4F7] hover:text-ink text-ink2",
        link: "text-ink underline-offset-4 hover:underline min-h-0",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-[8px] px-3 text-[13px] min-h-[32px]",
        lg: "h-11 rounded-[10px] px-6",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
