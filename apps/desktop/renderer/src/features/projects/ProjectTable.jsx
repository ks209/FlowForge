const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function ProjectTable({ projects, onOpen }) {
  return (
    <table className="w-full table-fixed text-left">
      <thead className="border-b text-xs text-muted-foreground">
        <tr>
          <th className="w-[32%] py-2 pr-4 pl-6 font-medium">Name</th>
          <th className="py-2 pr-4 font-medium">Description</th>
          <th className="w-48 py-2 pr-6 font-medium">Created</th>
        </tr>
      </thead>
      <tbody>
        {projects.map((project) => (
          <tr key={project.id} className="relative border-b border-border/60 hover:bg-muted/50">
            <td className="truncate py-2.5 pr-4 pl-6 font-medium" title={project.name}>
              {/* The button's ::after covers the row, so the whole row opens the project. */}
              <button type="button" className="after:absolute after:inset-0" onClick={() => onOpen(project)}>
                {project.name}
              </button>
            </td>
            <td className="truncate py-2.5 pr-4 text-muted-foreground" title={project.description}>
              {project.description}
            </td>
            <td className="py-2.5 pr-6 text-muted-foreground tabular-nums">
              <time dateTime={project.createdAt}>{dateFormat.format(new Date(project.createdAt))}</time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
