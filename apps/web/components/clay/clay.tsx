'use client';

import * as React from 'react';
import { cn } from '../../lib/utils';

/* Slot helper for asChild prop */
const Slot = React.forwardRef<any, { children?: React.ReactNode; className?: string; [key: string]: any }>(
  ({ children, className, ...props }, ref) => {
    if (React.isValidElement(children)) {
      return React.cloneElement(children, {
        ...props,
        ...(children.props as any),
        ref: ref || (children as any).ref,
        className: cn(className, (children.props as any)?.className),
      });
    }
    return <>{children}</>;
  }
);
Slot.displayName = 'Slot';

/* ClayCard — soft raised surface */
export function ClayCard({
  className,
  interactive,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        'clay p-6',
        interactive &&
          'transition-transform duration-300 hover:-translate-y-1 focus-within:-translate-y-1',
        className
      )}
      {...props}
    />
  );
}

export { ScaleCarousel, type ScaleCarouselProps } from '../ui/ScaleCarousel';
export {
  ScrollStack,
  ScrollStackItem,
  type ScrollStackProps,
  type ScrollStackItemProps,
} from '../ui/ScrollStack';
export { default as Stack, type StackRef, type StackProps } from '../ui/Stack';

/* ClayButton */
export interface ClayButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'gold' | 'soft' | 'outline' | 'ghost' | 'whatsapp';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  asChild?: boolean;
}

export const ClayButton = React.forwardRef<HTMLButtonElement, ClayButtonProps>(
  ({ className, variant = 'primary', size = 'md', asChild, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';

    const baseStyles =
      'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold cursor-pointer transition-all duration-200 active:translate-y-0.5 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0';

    const variantStyles = {
      primary: 'clay-maroon hover:brightness-110',
      gold: 'clay-gold hover:brightness-105',
      soft: 'clay-sm text-primary hover:text-primary-glow',
      outline: 'border-2 border-gold bg-transparent text-primary hover:bg-gold-soft',
      ghost: 'text-primary hover:bg-secondary',
      whatsapp: 'bg-success text-success-foreground shadow-[var(--shadow-clay-sm)] hover:brightness-110',
    }[variant];

    const sizeStyles = {
      sm: 'h-9 px-4 text-sm',
      md: 'h-11 px-6 text-sm',
      lg: 'h-14 px-8 text-base',
      icon: 'h-11 w-11',
    }[size];

    return (
      <Comp
        ref={ref}
        className={cn(baseStyles, variantStyles, sizeStyles, className)}
        {...props}
      />
    );
  }
);
ClayButton.displayName = 'ClayButton';

/* Form fields */
const fieldBase =
  'clay-pressed w-full rounded-xl border border-transparent px-4 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-gold focus:outline-none focus:ring-4 focus:ring-gold/25 aria-[invalid=true]:border-destructive';

export const ClayInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(fieldBase, 'h-12', className)} {...props} />
));
ClayInput.displayName = 'ClayInput';

export const ClayTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(fieldBase, 'min-h-28 py-3', className)} {...props} />
));
ClayTextarea.displayName = 'ClayTextarea';

export const ClaySelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(fieldBase, 'h-12 cursor-pointer appearance-none pr-10', className)}
    style={{
      backgroundImage:
        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23800020' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'right 1rem center',
      backgroundSize: '16px',
    }}
    {...props}
  >
    {children}
  </select>
));
ClaySelect.displayName = 'ClaySelect';

export function ClayField({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: string | undefined;
  error?: string | undefined;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-2', className)}>
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-foreground text-center">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-destructive text-center">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground text-center">{hint}</p>
      ) : null}
    </div>
  );
}

/* ClayBadge */
export interface ClayBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: 'maroon' | 'gold' | 'cream' | 'success' | 'warning' | 'info' | 'danger';
}

export function ClayBadge({ className, tone = 'cream', ...props }: ClayBadgeProps) {
  const toneStyles = {
    maroon: 'clay-maroon',
    gold: 'clay-gold',
    cream: 'clay-sm text-primary',
    success: 'bg-success/15 text-success ring-1 ring-success/30',
    warning: 'bg-warning/25 text-warning-foreground ring-1 ring-warning/50',
    info: 'bg-info/12 text-info ring-1 ring-info/30',
    danger: 'bg-destructive/12 text-destructive ring-1 ring-destructive/30',
  }[tone];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
        toneStyles,
        className
      )}
      {...props}
    />
  );
}

/* ClayIcon — tactile icon container */
export function ClayIcon({
  children,
  tone = 'maroon',
  className,
}: {
  children: React.ReactNode;
  tone?: 'maroon' | 'gold' | 'cream';
  className?: string;
}) {
  const t =
    tone === 'maroon' ? 'clay-maroon' : tone === 'gold' ? 'clay-gold' : 'clay-sm text-primary';
  return (
    <span
      className={cn(
        'inline-flex h-14 w-14 items-center justify-center rounded-2xl [&_svg]:size-6',
        t,
        className
      )}
    >
      {children}
    </span>
  );
}

/* ClaySectionHeader */
export function ClaySectionHeader({
  eyebrow,
  title,
  description,
  align = 'center',
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: 'center' | 'left';
  className?: string;
}) {
  return (
    <div className={cn('max-w-2xl mx-auto text-center', className)}>
      {eyebrow && (
        <span className="mb-2 sm:mb-4 inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-gold/60 bg-gold-soft/60 px-3.5 py-0.5 sm:px-4 sm:py-1 text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] sm:tracking-[0.18em] text-primary text-center">
          <span className="h-1.5 w-1.5 rounded-full bg-gold" />
          {eyebrow}
        </span>
      )}
      <h2 className="text-2xl sm:text-3xl md:text-5xl font-semibold leading-tight text-foreground text-center">{title}</h2>
      {description && <p className="mt-2 sm:mt-4 text-xs sm:text-base text-muted-foreground md:text-lg text-center">{description}</p>}
    </div>
  );
}

/* ClayStatCard */
export function ClayStatCard({
  label,
  value,
  icon,
  trend,
  tone = 'cream',
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  trend?: string;
  tone?: 'cream' | 'maroon' | 'gold';
}) {
  const surface = tone === 'maroon' ? 'clay-maroon' : tone === 'gold' ? 'clay-gold' : 'clay';
  const sub = tone === 'cream' ? 'text-muted-foreground' : 'opacity-80';
  return (
    <div className={cn('rounded-3xl p-5 text-center', surface)}>
      <div className="flex items-center justify-between gap-3">
        <p className={cn('text-xs font-semibold uppercase tracking-wider', sub)}>{label}</p>
        {icon && <span className="[&_svg]:size-5 opacity-80">{icon}</span>}
      </div>
      <p className="mt-3 font-display text-3xl font-semibold text-center">{value}</p>
      {trend && <p className={cn('mt-1 text-xs text-center', sub)}>{trend}</p>}
    </div>
  );
}

/* ClayServiceCard */
export function ClayServiceCard({
  icon,
  title,
  description,
  tag,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  tag?: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'group clay relative flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center transition-all duration-300 hover:-translate-y-1.5 cursor-pointer',
        active && 'ring-2 ring-gold ring-offset-4 ring-offset-background'
      )}
    >
      <ClayIcon tone={active ? 'gold' : 'maroon'}>{icon}</ClayIcon>
      <div>
        <h3 className="text-xl font-semibold text-center">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-center">{description}</p>
      </div>
      {tag && <ClayBadge tone="cream" className="mt-auto">{tag}</ClayBadge>}
    </button>
  );
}

/* ClayTable — readable, minimal clay */
export function ClayTable({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="clay overflow-x-auto p-2 text-center">
      <table className={cn('w-full min-w-[640px] border-separate border-spacing-0 text-sm text-center', className)} {...props} />
    </div>
  );
}

export function ClayTh({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        'bg-secondary px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-secondary-foreground first:rounded-l-xl last:rounded-r-xl',
        className
      )}
      {...props}
    />
  );
}

export function ClayTd({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('border-b border-border/70 px-4 py-3.5 text-center', className)} {...props} />;
}

