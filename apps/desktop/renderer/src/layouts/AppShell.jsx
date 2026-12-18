import { Logo } from '@/components/Logo';
import { cn } from '@/lib/utils';
import { sections } from './sections';
import { StatusBar } from './StatusBar';

export function AppShell({ activeId, onNavigate, backendStatus, children }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Main" className="w-[76px] shrink-0 overflow-y-auto p-1.5 [scrollbar-width:none]">
          <div className="flex h-12 items-center justify-center" title={`Reqo ${backendStatus?.version ? `v${backendStatus.version}` : ''}`.trim()}>
            <Logo className="size-8 drop-shadow-sm" />
          </div>
          <ul className="space-y-1">
            {sections.map(({ id, label, short, icon: Icon }, index) => {
              const active = id === activeId;
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-label={label}
                    aria-current={active ? 'page' : undefined}
                    title={`${label} (Ctrl+${index + 1})`}
                    onClick={() => onNavigate(id)}
                    className={cn(
                      'flex h-13 w-full flex-col items-center justify-center gap-1 rounded-lg text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                      active && 'bg-primary/12 font-medium text-primary hover:bg-primary/12 hover:text-primary',
                    )}
                  >
                    <Icon className="size-[18px]" />
                    {short}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
      <StatusBar status={backendStatus} />
    </div>
  );
}

/** A section other than the API client: a titled panel on the canvas. */
export function Page({ title, actions, children }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col pr-2">
      <header className="flex h-11 shrink-0 items-center justify-between pl-2">
        <h1 className="text-sm font-semibold">{title}</h1>
        {actions}
      </header>
      <div className="min-h-0 flex-1 overflow-auto rounded-xl border bg-background">{children}</div>
    </div>
  );
}
