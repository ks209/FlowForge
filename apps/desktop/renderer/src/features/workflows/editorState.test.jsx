import { NodeChangeset } from '@xyflow/system';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAutosave } from './autosave';
import { editorReducer, openWorkflow, toWorkflow } from './editorState';
import { connectionProblem, upstream } from './graph';

const step = (id, config, x = 0) => ({ id, name: '', x, y: 0, config });
const wait = (id, x) => step(id, { type: 'DELAY', milliseconds: 1 }, x);
const WORKFLOW = {
  name: 'Flow',
  nodes: [wait('a', 0), wait('b', 300), step('if', { type: 'CONDITION', left: 'x', operator: 'EXISTS', right: '' }, 600)],
  edges: [
    { source: 'a', target: 'b', branch: null },
    { source: 'b', target: 'if', branch: null },
  ],
};

describe('workflow editor state', () => {
  let state;
  let time;
  const act = (type, action) => {
    time += 5000;
    state = editorReducer(state, { type, at: time, ...action });
  };
  const links = () => toWorkflow(state).edges.map(({ source, branch, target }) => [source, branch, target].filter(Boolean).join(' '));
  beforeEach(() => {
    time = 0;
    state = openWorkflow(WORKFLOW);
  });

  it('gives back what it opened', () => {
    expect(toWorkflow(state)).toEqual(WORKFLOW);
  });

  it('refuses loops and repeated connections', () => {
    const { edges } = state;
    expect(connectionProblem({ source: 'if', target: 'a', sourceHandle: 'TRUE' }, edges)).toMatch(/loop/);
    expect(connectionProblem({ source: 'a', target: 'a' }, edges)).toMatch(/loop/);
    expect(connectionProblem({ source: 'a', target: 'b', sourceHandle: null }, edges)).toMatch(/already/);
    expect(connectionProblem({ source: 'a', target: 'if' }, edges)).toBeNull();
    expect([...upstream('if', edges)].sort()).toEqual(['a', 'b']);

    act('connect', { connection: { source: 'if', target: 'a', sourceHandle: 'TRUE' } });
    expect(links()).toEqual(['a b', 'b if']);
    expect(state.version).toBe(0);
  });

  it('adds a step after the selected one, using both ways out of a condition', () => {
    for (const id of ['yes', 'no', 'third']) {
      act('select', { id: 'if' });
      act('add', { id, step: 'DELAY', fallback: { x: 0, y: 0 } });
    }
    expect(links().slice(2)).toEqual(['if TRUE yes', 'if FALSE no']);
    const places = toWorkflow(state).nodes.map(({ x, y }) => `${x} ${y}`);
    expect(new Set(places).size).toBe(6); // none on top of another
    expect(state.nodes.filter(({ selected }) => selected).map(({ id }) => id)).toEqual(['third']);
  });

  it('removes a step with its connections, and brings both back', () => {
    act('remove', { id: 'b' });
    expect(toWorkflow(state)).toMatchObject({ nodes: [{ id: 'a' }, { id: 'if' }], edges: [] });
    act('undo');
    expect(toWorkflow(state)).toEqual(WORKFLOW);
    act('redo');
    expect(links()).toEqual([]);
  });

  it('undoes typing and dragging as one change', () => {
    for (let i = 1; i <= 5; i += 1) {
      const config = { type: 'DELAY', milliseconds: i };
      state = editorReducer(state, { type: 'edit', at: 1000 + i, id: 'a', data: { config } });
    }
    for (let i = 1; i <= 5; i += 1) {
      const changes = new NodeChangeset([{ id: 'a', type: 'position', position: { x: i, y: i } }]);
      state = editorReducer(state, { type: 'nodes-changed', at: 1100 + i, changes });
    }
    expect(toWorkflow(state).nodes[0]).toMatchObject({ x: 5, config: { milliseconds: 5 } });
    act('undo');
    expect(toWorkflow(state).nodes[0]).toMatchObject({ x: 0, config: { milliseconds: 5 } });
    act('undo');
    expect(toWorkflow(state)).toEqual(WORKFLOW);
  });

  it('does not count selecting as a change', () => {
    act('nodes-changed', { changes: new NodeChangeset([{ id: 'a', type: 'select', selected: true }]) });
    expect(state.nodes[0].selected).toBe(true);
    expect([state.version, state.past.length]).toEqual([0, 0]);
  });
});

describe('autosave', () => {
  beforeEach(() => vi.useFakeTimers());

  it('saves the latest value once, and one save at a time', async () => {
    let finish;
    const save = vi.fn(() => new Promise((resolve) => (finish = resolve)));
    const onStatus = vi.fn();
    const autosave = createAutosave(save, onStatus);
    autosave.change(1);
    autosave.change(2);
    await vi.advanceTimersByTimeAsync(500);
    expect(save.mock.calls).toEqual([[2]]);

    autosave.change(3);
    const flushed = autosave.flush();
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(1);
    expect(autosave.settled()).toBe(false);
    finish();
    await vi.advanceTimersByTimeAsync(0);
    finish();
    expect(await flushed).toBe(true);
    expect(save.mock.calls).toEqual([[2], [3]]);
    expect(autosave.settled()).toBe(true);
    expect(onStatus.mock.calls.filter(([status]) => status === 'saved')).toHaveLength(1);
  });

  it('keeps a change that could not be saved, for the next try', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValue('ok');
    const autosave = createAutosave(save, vi.fn());
    autosave.change(1);
    expect(await autosave.flush()).toBe(false);
    expect(autosave.settled()).toBe(false);
    expect(await autosave.flush()).toBe(true);
    expect(save).toHaveBeenLastCalledWith(1);
  });
});
