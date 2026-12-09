import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/** Buttons in the night-calm system: aqua for the primary action, outline and ghost for the rest. */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aqua disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-aqua text-night-900 hover:bg-aqua-dim font-semibold",
        outline: "border border-line bg-night-700/60 text-mist hover:border-aqua/60 hover:bg-night-600/60",
        ghost: "text-mist-soft hover:bg-night-700 hover:text-mist",
        danger: "bg-alert text-night-900 hover:bg-alert/85 font-semibold",
      },
      size: {
        default: "min-h-11 px-5 py-2",
        sm: "min-h-9 px-3.5 text-[13px]",
        lg: "min-h-13 px-7 text-base",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
)

export function Button({ className, variant, size, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size, className }))} {...props} />
}
export { buttonVariants }
