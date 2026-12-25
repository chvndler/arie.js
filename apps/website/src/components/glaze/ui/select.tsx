'use client';

import type { ComponentProps } from 'react';

/** Platform select on the Glaze field pill. Used where a popup Select is not vendored. */
export function NativeSelect({
  size = 'default',
  className,
  ...props
}: Omit<ComponentProps<'select'>, 'size'> & {
  size?: 'sm' | 'default';
}) {
  return (
    <select
      data-slot="native-select"
      data-size={size}
      className={className ? `native-select ${className}` : 'native-select'}
      {...props}
    />
  );
}
