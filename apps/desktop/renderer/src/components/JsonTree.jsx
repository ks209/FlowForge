import { ChevronRight, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const SHOWN_AT_FIRST = 100; // children of one object or array, until asked for more
const OPEN_DEPTH = 2;

/**
 * Parses JSON into a tree, keeping each value as its text, so large numbers stay exactly as received. Gives null if the
 * text is not valid JSON.
 *
 * A node is { kind: 'object' | 'array', children: [{ key, node }] } or { kind: 'string' | 'number' | 'literal', text }.
 */
export function parseJsonTree(text) {
  const tokens = [...text.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:"]+/g)].map(([token]) => token);
  let at = 0;
  const value = () => {
    const token = tokens[at++];
    if (token === '{' || token === '[') {
      const object = token === '{';
      const children = [];
      if (tokens[at] === (object ? '}' : ']')) {
        at += 1;
        return { kind: object ? 'object' : 'array', children };
      }
      for (;;) {
        let key = children.length;
        if (object) {
          key = JSON.parse(tokens[at++]);
          if (tokens[at++] !== ':') throw new Error();
        }
        children.push({ key, node: value() });
        const next = tokens[at++];
        if (next === (object ? '}' : ']')) return { kind: object ? 'object' : 'array', children };
        if (next !== ',') throw new Error();
      }
    }
    if (token?.startsWith('"')) return { kind: 'string', text: token };
    if (token === 'true' || token === 'false' || token === 'null') return { kind: 'literal', text: token };
    if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(token ?? '')) return { kind: 'number', text: token };
    throw new Error();
  };
  try {
    JSON.parse(text); // the same answer as everywhere else on what is valid
    const root = value();
    return at === tokens.length ? root : null;
  } catch {
    return null;
  }
}

/** A path to a value, as the workflow's Extract step takes it, such as $.orders[0].id. */
function childPath(path, key) {
  if (typeof key === 'number') return `${path}[${key}]`;
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`;
}

/** What copying a value gives: strings without their quotes, everything else as JSON. */
function copyText(node) {
  if (node.kind === 'string') return JSON.parse(node.text);
  if (node.kind === 'number' || node.kind === 'literal') return node.text;
  const json = (n) =>
    n.kind === 'object'
      ? `{${n.children.map(({ key, node: child }) => `${JSON.stringify(key)}:${json(child)}`).join(',')}}`
      : n.kind === 'array'
        ? `[${n.children.map(({ node: child }) => json(child)).join(',')}]`
        : n.text;
  return json(node);
}

/** The paths of every value and key that has the text, and of everything above them. */
function findMatches(root, query) {
  const matches = new Set();
  const above = new Set();
  if (!query) return { matches, above };
  const visit = (node, path, key) => {
    const hit =
      (key !== undefined && String(key).toLowerCase().includes(query)) ||
      (!node.children && node.text.toLowerCase().includes(query));
    if (hit) matches.add(path);
    let inside = false;
    for (const child of node.children ?? []) {
      if (visit(child.node, childPath(path, child.key), child.key)) inside = true;
    }
    if (inside) above.add(path);
    return hit || inside;
  };
  visit(root, '$');
  return { matches, above };
}

/** A JSON value as a tree to open and close, with search and copying. Mount it with the text as its key. */
export function JsonTree({ tree, label }) {
  const [query, setQuery] = useState('');
  const [opened, setOpened] = useState(() => new Map()); // path → whether a person opened or closed it
  const [copied, setCopied] = useState(null);
  const search = query.trim().toLowerCase();
  const { matches, above } = useMemo(() => findMatches(tree, search), [tree, search]);

  const isOpen = (path, depth) => opened.get(path) ?? (search ? above.has(path) : depth < OPEN_DEPTH);
  const toggle = (path, depth) => setOpened(new Map(opened).set(path, !isOpen(path, depth)));
  const copy = (what, text) =>
    navigator.clipboard.writeText(text).then(
      () => setCopied(`Copied ${what}`),
      () => setCopied('Copying did not work'),
    );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b px-3 py-1.5">
        <Input
          aria-label={`Search the ${label.toLowerCase()}`}
          className="h-7 w-56"
          placeholder="Search keys and values"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {search && (
          <span role="status" className="text-xs text-muted-foreground">
            {matches.size === 0 ? 'Nothing found' : `${matches.size.toLocaleString()} found`}
          </span>
        )}
        {copied && (
          <span role="status" className="ml-auto text-xs text-muted-foreground">
            {copied}
          </span>
        )}
      </div>
      <div role="tree" aria-label={label} className="min-h-0 flex-1 overflow-auto py-1 font-mono text-xs select-text">
        <Node node={tree} path="$" depth={0} tree={{ isOpen, toggle, copy, matches }} />
      </div>
    </div>
  );
}

function Node({ node, path, depth, name, tree, last = true }) {
  const [shownCount, setShownCount] = useState(SHOWN_AT_FIRST);
  const branch = Boolean(node.children);
  const open = branch && tree.isOpen(path, depth);
  const [start, end] = node.kind === 'array' ? ['[', ']'] : ['{', '}'];
  const comma = last ? '' : ',';
  const children = node.children ?? [];

  return (
    <div role="treeitem" aria-expanded={branch ? open : undefined} aria-selected={false}>
      <div
        className={cn('group flex items-center gap-1 pr-3 hover:bg-accent', tree.matches.has(path) && 'bg-warning/15')}
        style={{ paddingLeft: 8 + depth * 16 }}
      >
        {branch ? (
          <button
            type="button"
            aria-label={`${open ? 'Close' : 'Open'} ${name ?? 'the value'}`}
            className="flex size-4 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground"
            onClick={() => tree.toggle(path, depth)}
          >
            <ChevronRight className={cn('size-3.5 transition-transform', open && 'rotate-90')} />
          </button>
        ) : (
          <span className="size-4 shrink-0" />
        )}
        <span className="min-w-0 truncate">
          {name !== undefined && (
            <span className={typeof name === 'number' ? 'text-muted-foreground' : 'text-primary'}>
              {typeof name === 'number' ? name : JSON.stringify(name)}
              <span className="text-muted-foreground">: </span>
            </span>
          )}
          {branch ? (
            open ? (
              <span className="text-muted-foreground">{children.length === 0 ? `${start}${end}${comma}` : start}</span>
            ) : (
              <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => tree.toggle(path, depth)}>
                {start} {children.length.toLocaleString()} {node.kind === 'array' ? 'items' : 'keys'} {end}
                {comma}
              </button>
            )
          ) : (
            <span className={VALUE_COLORS[node.kind]}>
              {node.text}
              <span className="text-muted-foreground">{comma}</span>
            </span>
          )}
        </span>
        <span className="ml-auto flex shrink-0 gap-0.5 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
          <CopyButton label={`Copy the path of ${name ?? 'the value'}`} onClick={() => tree.copy('the path', path)}>
            $.
          </CopyButton>
          <CopyButton label={`Copy ${name ?? 'the value'}`} onClick={() => tree.copy('the value', copyText(node))}>
            <Copy className="size-3" />
          </CopyButton>
        </span>
      </div>
      {open && children.length > 0 && (
        <div role="group">
          {children.slice(0, shownCount).map(({ key, node: child }, index) => (
            <Node
              // By position, because an object can repeat a key.
              key={index}
              node={child}
              name={key}
              path={childPath(path, key)}
              depth={depth + 1}
              tree={tree}
              last={index === children.length - 1}
            />
          ))}
          {children.length > shownCount && (
            <button
              type="button"
              className="text-primary hover:underline"
              style={{ paddingLeft: 28 + (depth + 1) * 16 }}
              onClick={() => setShownCount(children.length)}
            >
              Show the other {(children.length - shownCount).toLocaleString()}
            </button>
          )}
          <div className="text-muted-foreground" style={{ paddingLeft: 28 + depth * 16 }}>
            {end}
            {comma}
          </div>
        </div>
      )}
    </div>
  );
}

const VALUE_COLORS = { string: 'text-success', number: 'text-info', literal: 'text-violet' };

function CopyButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className="flex h-5 min-w-5 items-center justify-center rounded px-1 text-[10px] text-muted-foreground hover:bg-background hover:text-foreground"
      onClick={onClick}
    >
      {children}
    </button>
  );
}
