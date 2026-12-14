import { cn } from '@/lib/utils';

const fieldClasses =
  'w-full rounded-md border border-input bg-field px-2.5 text-foreground select-text placeholder:text-muted-foreground aria-invalid:border-destructive disabled:opacity-50';

export function Input({ className, ...props }) {
  return <input className={cn(fieldClasses, 'h-8', className)} {...props} />;
}

export function Textarea({ className, ...props }) {
  return <textarea className={cn(fieldClasses, 'min-h-20 resize-y py-1.5', className)} {...props} />;
}

export function Select({ className, ...props }) {
  return <select className={cn(fieldClasses, 'h-8 pr-2', className)} {...props} />;
}
