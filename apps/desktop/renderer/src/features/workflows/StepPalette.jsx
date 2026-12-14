import { STEP_TYPES } from './stepTypes';

export const STEP_DRAG_TYPE = 'application/x-flowforge-step';

/** The steps that can be added, by clicking, by their number key or by dragging them onto the canvas. */
export function StepPalette({ onAdd }) {
  return (
    <ul aria-label="Steps" className="w-40 shrink-0 space-y-0.5 overflow-auto border-r p-1.5">
      {Object.entries(STEP_TYPES).map(([type, { label, description, icon: Icon, color }], index) => (
        <li key={type}>
          <button
            type="button"
            draggable
            title={`${description} (${index + 1})`}
            aria-label={label}
            aria-keyshortcuts={String(index + 1)}
            onClick={() => onAdd(type)}
            onDragStart={(event) => {
              event.dataTransfer.setData(STEP_DRAG_TYPE, type);
              event.dataTransfer.effectAllowed = 'copy';
            }}
            className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left hover:bg-accent"
          >
            <Icon className={`size-4 shrink-0 ${color}`} />
            <span className="min-w-0 flex-1 truncate">{label}</span>
            <kbd className="font-mono text-[11px] text-muted-foreground">{index + 1}</kbd>
          </button>
        </li>
      ))}
    </ul>
  );
}
