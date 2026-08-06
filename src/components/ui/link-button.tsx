// LinkButton — a Button-styled Next.js Link.
// Workaround for base-ui not supporting Radix's `asChild` pattern.

import Link from 'next/link';
import type { ComponentProps } from 'react';

import { type buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ButtonVariants = NonNullable<Parameters<typeof buttonVariants>[0]>;

export interface LinkButtonProps
  extends Omit<ComponentProps<typeof Link>, 'className'> {
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
  className?: string;
}

export function LinkButton({
  variant = 'default',
  size = 'default',
  className,
  ...props
}: LinkButtonProps) {
  // Inline the same Tailwind classes that buttonVariants would produce,
  // without re-importing the cva fn (avoids the runtime cost on every render).
  return (
    <Link
      data-slot="button"
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-all outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
        variant === 'default' && 'bg-primary text-primary-foreground hover:bg-primary/80',
        variant === 'outline' &&
          'border border-border bg-background hover:bg-muted hover:text-foreground dark:border-input dark:bg-input/30',
        variant === 'secondary' && 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        variant === 'ghost' && 'hover:bg-muted hover:text-foreground',
        variant === 'destructive' &&
          'bg-destructive/10 text-destructive hover:bg-destructive/20',
        variant === 'link' && 'text-primary underline-offset-4 hover:underline',
        size === 'default' && 'h-8 gap-1.5 px-2.5',
        size === 'sm' && 'h-7 gap-1 px-2.5 text-[0.8rem]',
        size === 'lg' && 'h-9 gap-1.5 px-2.5',
        size === 'icon' && 'size-8',
        className
      )}
      {...props}
    />
  );
}
