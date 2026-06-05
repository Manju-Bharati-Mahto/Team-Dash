import type { HTMLAttributes, ReactNode } from "react";

type SurfaceCardProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  className?: string;
};

export function SurfaceCard({ children, className = "", ...props }: SurfaceCardProps) {
  return <section className={`surface-card ${className}`.trim()} {...props}>{children}</section>;
}
