import React from "react";

export default function AuthLayout({
  icon: Icon,
  title,
  subtitle,
  footer,
  children,
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <span className="font-display text-2xl font-extrabold">B</span>
          </div>

          <h1 className="font-display text-xl font-extrabold tracking-tight text-foreground">
            BYV AGRI AI
          </h1>

          <p className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">
            Agriculture Intelligence Platform
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-8">
          {Icon && (
            <div className="mb-5 flex justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>
          )}

          <div className="mb-6 text-center">
            {title && (
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                {title}
              </h2>
            )}

            {subtitle && (
              <p className="mt-2 text-sm text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>

          <div>{children}</div>

          {footer && (
            <div className="mt-6 border-t border-border pt-5 text-center text-sm">
              {footer}
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          BYV AGRI AI · Secure Agriculture Management
        </p>
      </div>
    </div>
  );
}
