import type { ReactNode } from "react";

interface ActionLinkProps {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
}

export function ActionLink({ href, children, variant = "primary" }: ActionLinkProps) {
  return <a href={href} className={`action action--${variant}`}>{children}</a>;
}
