import type { ButtonHTMLAttributes, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "gold" | "success";
type Size = "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary: "bg-bordeaux text-white hover:bg-bordeaux-700",
  secondary: "border border-line bg-white text-ink hover:bg-cream",
  ghost: "bg-transparent text-ink hover:bg-black/5",
  danger: "bg-status-red text-white hover:bg-[#861919]",
  gold: "bg-gold text-ink hover:bg-gold-700 hover:text-white",
  success: "bg-status-green text-white hover:bg-[#18633e]",
};

const sizes: Record<Size, string> = {
  md: "min-h-11 px-3.5 text-sm",
  lg: "min-h-12 px-4 text-base",
};

export function Button({
  variant = "primary",
  size = "lg",
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}
