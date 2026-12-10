import { cva, type VariantProps } from "class-variance-authority";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4",
  {
    variants: {
      variant: {
        default: "bg-[#c0fb8c] text-[#092e28] hover:bg-[#adeb76]",
        outline: "border border-white/30 text-white hover:bg-white/10",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function buttonClass(variant?: VariantProps<typeof buttonVariants>["variant"], ...extras: ClassValue[]) {
  return twMerge(clsx(buttonVariants({ variant }), extras));
}
