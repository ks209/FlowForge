import { connectionProblem } from './graph';
import { STEP_TYPES } from './stepTypes';

const MAX_UNDO = 100;
// Changes of the same kind in quick succession, such as typing or dragging, are undone together.
const SAME_CHANGE_MS = 1000;
export const STEP_WIDTH = 208;
export const STEP_HEIGHT = 56;
const COLUMN = 250;
const ROW = 100;

/** Gives React Flow's nodes and edges for a saved workflow. A branch is kept as the handle that an edge leaves from. */
export function openWorkflow({ name, nodes, edges }) {
  return {
    name,
    nodes: nodes.map(({ id, name: title, x, y, config }) => toNode(id, title, { x, y }, config)),
    edges: edges.map(({ source, target, branch }) => toEdge({ source, target, sourceHandle: branch })),
    past: [],
    future: [],
    lastKind: null,
    lastAt: 0,
    version: 0, // grows with every change that has to be saved
  };
}

/** The workflow as the backend stores it. */
export function toWorkflow({ name, nodes, edges }) {
  return {
    name,
    nodes: nodes.map(({ id, position, data }) => ({
      id,
      name: data.name,
      x: Math.round(position.x),
      y: Math.round(position.y),
      config: data.config,
    })),
    edges: edges.map(({ source, target, sourceHandle }) => ({ source, target, branch: sourceHandle ?? null })),
  };
}

/** `at` is the time of the action. */
export function editorReducer(state, { type, at = 0, ...action }) {
  switch (type) {
    case 'rename':
      return { ...state, name: action.name, version: state.version + 1 };

    case 'nodes-changed': {
      const nodes = action.changes.applyTo(state.nodes);
      const kinds = new Set(action.changes.toArray().map((change) => change.type));
      const kind = kinds.has('remove') ? 'remove' : kinds.has('position') ? 'move' : null;
      // Selecting and measuring are not changes to the workflow.
      return kind ? change(state, kind, at, { nodes }) : { ...state, nodes };
    }

    case 'edges-changed': {
      const edges = action.changes.applyTo(state.edges);
      return action.changes.getByType('remove').length > 0 ? change(state, 'remove', at, { edges }) : { ...state, edges };
    }

    case 'connect': {
      if (connectionProblem(action.connection, state.edges)) return state;
      return change(state, null, at, { edges: [...state.edges, toEdge(action.connection)] });
    }

    /** Adds a step at a position, or else below the selected step and connected to it. */
    case 'add': {
      const selected = state.nodes.filter((node) => node.selected);
      const previous = action.position || selected.length !== 1 ? null : selected[0];
      const wanted = action.position ?? (previous ? { x: previous.position.x, y: previous.position.y + ROW } : action.fallback);
      const node = { ...toNode(action.id, '', freePlace(wanted, state.nodes), newConfig(action.step)), selected: true };
      const branch = previous && freeBranch(previous, state.edges);
      return change(state, null, at, {
        nodes: [...state.nodes.map((other) => (other.selected ? { ...other, selected: false } : other)), node],
        edges:
          previous && branch !== undefined
            ? [...state.edges, toEdge({ source: previous.id, target: node.id, sourceHandle: branch })]
            : state.edges,
      });
    }

    case 'edit':
      return change(state, `edit ${action.id}`, at, {
        nodes: state.nodes.map((node) => (node.id === action.id ? { ...node, data: { ...node.data, ...action.data } } : node)),
      });

    /** Selects one step, or none. */
    case 'select':
      return { ...state, nodes: state.nodes.map((node) => ({ ...node, selected: node.id === action.id })) };

    case 'remove':
      return change(state, null, at, {
        nodes: state.nodes.filter(({ id }) => id !== action.id),
        edges: state.edges.filter(({ source, target }) => source !== action.id && target !== action.id),
      });

    case 'undo':
      return travel(state, 'past', 'future');
    case 'redo':
      return travel(state, 'future', 'past');
    default:
      throw new Error(`Unknown action ${type}`);
  }
}

function change(state, kind, at, changes) {
  const continues = kind !== null && kind === state.lastKind && at - state.lastAt < SAME_CHANGE_MS;
  return {
    ...state,
    ...changes,
    past: continues ? state.past : [...state.past.slice(1 - MAX_UNDO), { nodes: state.nodes, edges: state.edges }],
    future: [],
    lastKind: kind,
    lastAt: at,
    version: state.version + 1,
  };
}

function travel(state, from, to) {
  if (state[from].length === 0) return state;
  return {
    ...state,
    ...state[from].at(-1),
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], { nodes: state.nodes, edges: state.edges }],
    lastKind: null,
    version: state.version + 1,
  };
}

// The size is fixed and known, so that a step can take part in the layout before it has been drawn.
const toNode = (id, name, position, config) => ({
  id,
  type: 'step',
  position,
  width: STEP_WIDTH,
  height: STEP_HEIGHT,
  data: { name, config },
});

function toEdge({ source, target, sourceHandle }) {
  const branch = sourceHandle ?? null;
  return {
    id: `${source}-${branch}-${target}`,
    source,
    target,
    sourceHandle: branch,
    label: branch === null ? undefined : branch === 'TRUE' ? 'True' : 'False',
  };
}

const newConfig = (type) => ({ type, ...structuredClone(STEP_TYPES[type].config) });

/** The next unused way out of a step: null for most, TRUE or FALSE for a condition, undefined if both are used. */
function freeBranch({ id, data }, edges) {
  if (data.config.type !== 'CONDITION') return null;
  return ['TRUE', 'FALSE'].find((branch) => !edges.some((edge) => edge.source === id && edge.sourceHandle === branch));
}

function freePlace({ x, y }, nodes) {
  const taken = (left) => nodes.some(({ position }) => Math.abs(position.x - left) < COLUMN - 30 && Math.abs(position.y - y) < ROW - 20);
  let left = x;
  while (taken(left)) left += COLUMN;
  return { x: left, y };
}
