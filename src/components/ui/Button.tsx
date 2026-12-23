import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "icon";

const variants: Record<ButtonVariant, string> = {
  primary: "min-h-11 rounded-xl bg-olive px-4 font-semibold text-on-brand hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60",
  secondary: "min-h-11 rounded-xl bg-muted px-4 font-semibold text-olive hover:bg-sage-surface",
  tertiary: "min-h-11 rounded-lg px-2 font-semibold text-olive hover:bg-muted",
  icon: "min-h-11 min-w-11 rounded-xl text-olive hover:bg-muted",
};

const shared = "inline-flex shrink-0 items-center justify-center gap-2 text-sm transition-colors duration-150 focus-visible:outline-offset-2 active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; children: ReactNode };
type ButtonLinkProps = { href: string; variant?: ButtonVariant; className?: string; children: ReactNode; "aria-label"?: string };

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return <button className={`${shared} ${variants[variant]} ${className}`} type={type} {...props} />;
}

export function ButtonLink({ href, variant = "primary", className = "", children, ...props }: ButtonLinkProps) {
  return <Link className={`${shared} ${variants[variant]} whitespace-nowrap ${className}`} href={href} {...props}>{children}</Link>;
}
