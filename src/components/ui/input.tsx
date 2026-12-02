import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  density?: "default" | "compact";
}

export function Input({
  className,
  error,
  hint,
  id,
  label,
  density = "default",
  ...props
}: InputProps) {
  const descriptionId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="grid gap-2">
      <label className="text-sm font-semibold text-foreground" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        aria-describedby={descriptionId}
        aria-invalid={Boolean(error)}
        className={cn(
          "w-full rounded-sm border border-border bg-surface text-foreground placeholder:text-muted transition-colors focus:border-accent focus:outline-2 focus:outline-offset-2 focus:outline-accent disabled:cursor-not-allowed disabled:opacity-50",
          density === "compact"
            ? "min-h-11 px-3 text-base sm:min-h-10 sm:text-sm"
            : "min-h-11 px-3.5 text-base",
          error && "border-error",
          className,
        )}
        {...props}
      />
      {error ? (
        <p id={descriptionId} className="text-sm text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={descriptionId} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
