import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';

/** Heads a sidebar with the current project. `projects` is null while loading. */
export function ProjectPicker({ projects, project, onSelect, onNew }) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-1">
      {project ? (
        <Select
          aria-label="Project"
          className="min-w-0 border-transparent bg-transparent px-2 font-semibold hover:bg-accent"
          value={project.id}
          onChange={(event) => onSelect(event.target.value)}
        >
          {projects.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      ) : (
        <p className="min-w-0 flex-1 px-2 font-semibold">{projects ? 'No projects yet' : 'Loading…'}</p>
      )}
      <Button variant="ghost" size="icon" title="New project" aria-label="New project" disabled={!projects} onClick={onNew}>
        <Plus />
      </Button>
    </div>
  );
}
