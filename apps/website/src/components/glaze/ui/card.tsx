import type { ReactNode } from 'react';

// Glaze's Experiment block uses a single shell with a flush working surface.
export function Card({
  children,
  className,
  variant = 'default',
}: {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'code';
}) {
  return (
    <div className={className ? `shell ${className}` : 'shell'}>
      <div className={variant === 'code' ? 'panel code-surface' : 'panel'}>
        {children}
      </div>
    </div>
  );
}
