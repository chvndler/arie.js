import type { ReactNode } from 'react';

// Glaze's Experiment block uses a single shell with a flush working surface.
export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <div className="panel">{children}</div>
    </div>
  );
}
