import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/cn";
import { Container } from "@/components/ui/container";

interface SectionProps extends ComponentProps<"section"> {
  eyebrow?: string;
  title?: string;
  description?: string;
  action?: ReactNode;
  contentClassName?: string;
}

export function Section({
  action,
  children,
  className,
  contentClassName,
  description,
  eyebrow,
  title,
  ...props
}: SectionProps) {
  return (
    <section className={cn("py-10 sm:py-12 lg:py-16", className)} {...props}>
      <Container className={contentClassName}>
        {(eyebrow || title || description || action) && (
          <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              {eyebrow && <p className="eyebrow">{eyebrow}</p>}
              {title && (
                <h2 className="mt-1.5 font-display text-2xl font-bold uppercase leading-none tracking-[0.025em] text-foreground sm:text-3xl lg:text-4xl">
                  {title}
                </h2>
              )}
              {description && (
                <p className="mt-2.5 max-w-xl text-sm leading-6 text-foreground-secondary sm:text-base">
                  {description}
                </p>
              )}
            </div>
            {action}
          </div>
        )}
        {children}
      </Container>
    </section>
  );
}
