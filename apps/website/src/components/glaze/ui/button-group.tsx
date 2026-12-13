import type { ReactNode } from 'react';

export function ButtonGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <nav className="button-group" aria-label={label}>
      {children}
    </nav>
  );
}
