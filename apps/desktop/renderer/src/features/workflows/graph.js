/** The ids of every step that can be reached from one, following the connections forwards or backwards. */
function reach(id, edges, from, to) {
  const next = new Map();
  for (const edge of edges) {
    if (!next.has(edge[from])) next.set(edge[from], []);
    next.get(edge[from]).push(edge[to]);
  }
  const found = new Set();
  const open = [id];
  while (open.length > 0) {
    for (const other of next.get(open.pop()) ?? []) {
      if (!found.has(other)) {
        found.add(other);
        open.push(other);
      }
    }
  }
  return found;
}

/** Every step that runs before the given one. */
export const upstream = (id, edges) => reach(id, edges, 'target', 'source');

/** Why two steps cannot be connected, or null if they can. The backend refuses the same when saving. */
export function connectionProblem({ source, target, sourceHandle }, edges) {
  if (source === target || reach(target, edges, 'source', 'target').has(source)) return 'That would make a loop.';
  const exists = edges.some(
    (edge) => edge.source === source && edge.target === target && (edge.sourceHandle ?? null) === (sourceHandle ?? null),
  );
  return exists ? 'These steps are already connected.' : null;
}
