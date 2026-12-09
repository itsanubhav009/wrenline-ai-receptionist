import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", {
  variants: {
    tone: {
      aqua: "bg-aqua/15 text-aqua",
      neutral: "bg-night-600/70 text-mist-soft",
      warn: "bg-warn/15 text-warn",
      alert: "bg-alert/15 text-alert",
      quiet: "border border-line text-mist-dim",
    },
  },
  defaultVariants: { tone: "neutral" },
})

export function Badge({ className, tone, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone, className }))} {...props} />
}
