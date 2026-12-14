import { DropdownMenu as MenuPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;

export function DropdownMenuContent({ className, ...props }) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        align="start"
        sideOffset={4}
        className={cn('z-50 min-w-36 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg', className)}
        {...props}
      />
    </MenuPrimitive.Portal>
  );
}

export function DropdownMenuItem({ className, ...props }) {
  return (
    <MenuPrimitive.Item
      className={cn('flex h-7 cursor-default items-center rounded-sm px-2 outline-none data-[highlighted]:bg-accent', className)}
      {...props}
    />
  );
}
