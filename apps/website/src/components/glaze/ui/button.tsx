import Link from 'next/link';
import type { ComponentProps } from 'react';

const variants = {
  primary: 'glaze-button glass glass-ink',
  secondary: 'glaze-button flat',
  ghost: 'glaze-button ghost',
};
type Variant = keyof typeof variants;

type ButtonLinkProps = Omit<ComponentProps<'a'>, 'className' | 'href'> & {
  href: string;
  variant?: Variant;
  icon?: boolean;
};

export function ButtonLink({
  variant = 'secondary',
  icon = false,
  href,
  ...props
}: ButtonLinkProps) {
  const attributes = {
    ...props,
    href,
    'data-slot': 'button',
    className: variants[variant],
    'data-icon': icon || undefined,
  };
  // Native fragments emit hashchange for the preset controller.
  return href.startsWith('/') ? (
    <Link {...attributes} />
  ) : (
    <a {...attributes} />
  );
}
