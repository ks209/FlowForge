import { Tabs as TabsPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }) {
  return <TabsPrimitive.List className={cn('flex shrink-0 gap-4 border-b px-4', className)} {...props} />;
}

/** `count` shows a number beside the label, and `marked` a dot for a part that is in use. */
export function TabsTrigger({ className, count = 0, marked = false, children, ...props }) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        '-mb-px inline-flex h-10 items-center gap-1.5 border-b-2 whitespace-nowrap border-transparent text-muted-foreground hover:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground',
        className,
      )}
      {...props}
    >
      {children}
      {count > 0 && <span className="text-xs text-primary tabular-nums">{count}</span>}
      {marked && <span className="size-1.5 rounded-full bg-primary" />}
    </TabsPrimitive.Trigger>
  );
}

export function TabsContent({ className, ...props }) {
  return <TabsPrimitive.Content className={cn('min-h-0 flex-1 overflow-auto', className)} {...props} />;
}
