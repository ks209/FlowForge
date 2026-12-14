import { Background, Controls, ReactFlow, ReactFlowProvider, useReactFlow } from '@xyflow/react';
import { Play, Redo2, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createAutosave } from './autosave';
import './canvas.css';
import { editorReducer, openWorkflow, STEP_HEIGHT, STEP_WIDTH, toWorkflow } from './editorState';
import { connectionProblem } from './graph';
import { StepContext, StepNode } from './StepNode';
import { StepPalette, STEP_DRAG_TYPE } from './StepPalette';
import { StepSettings } from './StepSettings';
import { STEP_TYPES } from './stepTypes';

const NODE_TYPES = { step: StepNode };
const centred = ({ x, y }) => ({ x: x - STEP_WIDTH / 2, y: y - STEP_HEIGHT / 2 });
const FIT = { maxZoom: 1, padding: '40px' };

export function WorkflowEditor(props) {
  return (
    <ReactFlowProvider>
      <Editor {...props} />
    </ReactFlowProvider>
  );
}

/**
 * Edits one workflow, and saves it while doing so. Give it the workflow's id as key.
 *
 * @param workflow  the workflow as loaded
 * @param active    whether the page is shown. Keys do nothing otherwise.
 * @param save      stores the workflow and gives it back with its problems
 * @param saverRef  receives { flush, settled }, to save right away
 * @param workspace the project's collections and requests, or null while loading
 */
function Editor({ workflow, active, save, saverRef, workspace }) {
  const [state, dispatch] = useReducer(editorReducer, workflow, openWorkflow);
  const { name, nodes, edges } = state;
  const act = (type, action) => dispatch({ type, at: Date.now(), ...action });
  const [status, setStatus] = useState({ state: 'saved' });
  const [problems, setProblems] = useState(workflow.problems);
  const [hint, setHint] = useState(null); // why a connection was refused
  const canvas = useRef(null);
  const { screenToFlowPosition, fitView } = useReactFlow();

  const [autosave] = useState(() =>
    createAutosave(save, (next, detail) => {
      setStatus({ state: next, error: next === 'failed' ? (Object.values(detail.fields ?? {})[0] ?? detail.message) : null });
      if (next === 'saved') setProblems(detail.problems);
    }),
  );
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });
  useEffect(() => {
    if (state.version > 0) autosave.change(toWorkflow(latest.current));
  }, [state.version, autosave]);
  useEffect(() => {
    saverRef.current = autosave;
    return () => {
      autosave.flush();
      saverRef.current = null;
    };
  }, [autosave, saverRef]);

  // Requests may have been renamed or deleted while another section was open.
  const problemsOf = workflow.problems;
  useEffect(() => setProblems(problemsOf), [problemsOf]);

  useEffect(() => {
    if (!hint) return undefined;
    const timer = setTimeout(() => setHint(null), 3000);
    return () => clearTimeout(timer);
  }, [hint]);

  const requests = useMemo(() => new Map(workspace?.requests.map((request) => [request.id, request])), [workspace]);
  const problemMap = useMemo(() => new Map(problems.map(({ nodeId, message }) => [nodeId, message])), [problems]);
  const context = useMemo(() => ({ requests, problems: problemMap }), [requests, problemMap]);

  const addStep = (step, position) => {
    const { left, top, width, height } = canvas.current.getBoundingClientRect();
    const middle = screenToFlowPosition({ x: left + width / 2, y: top + height / 2 });
    const id = crypto.randomUUID();
    act('add', { id, step, position, fallback: centred(middle) });
    if (!position) setTimeout(() => fitView({ ...FIT, duration: 200 })); // once it is measured
  };
  useEditorKeys(active, act, (step) => addStep(step));
  const onDrop = (event) => {
    const step = event.dataTransfer.getData(STEP_DRAG_TYPE);
    if (!step) return;
    event.preventDefault();
    addStep(step, centred(screenToFlowPosition({ x: event.clientX, y: event.clientY })));
  };

  const selected = nodes.filter((node) => node.selected);
  const step = selected.length === 1 ? selected[0] : null;
  const select = (id) => dispatch({ type: 'select', id });

  return (
    <section aria-label="Workflow" className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 shrink-0 items-center gap-1 border-b px-3">
          <Input
            aria-label="Workflow name"
            className="h-8 w-auto max-w-80 min-w-32 field-sizing-content border-transparent bg-transparent px-1.5 font-medium hover:border-input"
            maxLength={120}
            value={name}
            onChange={(event) => act('rename', { name: event.target.value })}
          />
          <SaveStatus status={status} problemCount={problems.length} onRetry={autosave.flush} />
          <span className="ml-auto" />
          <Button variant="ghost" size="icon" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={state.past.length === 0} onClick={() => act('undo')}>
            <Undo2 />
          </Button>
          <Button variant="ghost" size="icon" title="Redo (Ctrl+Y)" aria-label="Redo" disabled={state.future.length === 0} onClick={() => act('redo')}>
            <Redo2 />
          </Button>
          <span title="Running workflows is planned for Milestone 4.">
            <Button variant="outline" disabled>
              <Play /> Run (not built yet)
            </Button>
          </span>
        </div>
        <div className="flex min-h-0 flex-1">
          <StepPalette onAdd={(type) => addStep(type)} />
          <div
            ref={canvas}
            className="relative min-w-0 flex-1"
            onDragOver={(event) => event.dataTransfer.types.includes(STEP_DRAG_TYPE) && event.preventDefault()}
            onDrop={onDrop}
          >
            <StepContext value={context}>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={NODE_TYPES}
                onNodesChange={(changes) => act('nodes-changed', { changes })}
                onEdgesChange={(changes) => act('edges-changed', { changes })}
                onConnect={(connection) => act('connect', { connection })}
                isValidConnection={(connection) => !connectionProblem(connection, edges)}
                onConnectEnd={(_event, { isValid, fromNode, fromHandle, toNode, toHandle }) => {
                  if (isValid !== false || !toNode) return;
                  const forwards = fromHandle.type === 'source';
                  setHint(
                    connectionProblem(
                      {
                        source: forwards ? fromNode.id : toNode.id,
                        target: forwards ? toNode.id : fromNode.id,
                        sourceHandle: forwards ? fromHandle.id : toHandle?.id,
                      },
                      edges,
                    ),
                  );
                }}
                deleteKeyCode={active ? ['Delete', 'Backspace'] : null}
                fitView={nodes.length > 0}
                fitViewOptions={FIT}
                minZoom={0.2}
                onlyRenderVisibleElements
              >
                <Background gap={20} />
                <Controls showInteractive={false} />
              </ReactFlow>
            </StepContext>
            {nodes.length === 0 && (
              <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-muted-foreground">
                Click a step on the left, or press its number.
              </p>
            )}
            {hint && (
              <p role="alert" className="absolute top-3 left-1/2 -translate-x-1/2 rounded-md border bg-popover px-3 py-1.5 shadow-md">
                {hint}
              </p>
            )}
          </div>
        </div>
      </div>
      {step && (
        <div className="w-80 shrink-0 border-l">
          <StepSettings
            key={step.id}
            step={step}
            nodes={nodes}
            edges={edges}
            workspace={workspace}
            requests={requests}
            problem={problemMap.get(step.id)}
            onChange={(data) => act('edit', { id: step.id, data })}
            onDelete={() => act('remove', { id: step.id })}
            onClose={() => select(null)}
          />
        </div>
      )}
    </section>
  );
}

function SaveStatus({ status, problemCount, onRetry }) {
  if (status.state === 'failed') {
    return (
      <p role="alert" className="flex min-w-0 items-center gap-1 text-destructive">
        <span className="truncate" title={status.error}>
          Not saved. {status.error}
        </span>
        <Button variant="ghost" className="h-7 px-2" onClick={onRetry}>
          Try again
        </Button>
      </p>
    );
  }
  return (
    <p role="status" className="shrink-0 px-1 text-muted-foreground">
      {status.state === 'saving' ? 'Saving…' : 'Saved'}
      {problemCount > 0 && (
        <span className="text-warning">
          {' · '}
          {problemCount} {problemCount === 1 ? 'step needs' : 'steps need'} attention
        </span>
      )}
    </p>
  );
}

/** Undo and redo, and a number key for each kind of step. Text fields keep these keys for themselves. */
function useEditorKeys(active, act, addStep) {
  const run = useRef(null);
  useEffect(() => {
    run.current = { act, addStep };
  });
  useEffect(() => {
    if (!active) return undefined;
    const onKeyDown = (event) => {
      if (event.altKey || event.target.closest?.('input, textarea, select, [role="menu"], [role="dialog"], [role="alertdialog"]')) return;
      const key = event.key.toLowerCase();
      if (event.ctrlKey || event.metaKey) {
        const type = key === 'y' || (key === 'z' && event.shiftKey) ? 'redo' : key === 'z' ? 'undo' : null;
        if (!type) return;
        event.preventDefault();
        run.current.act(type);
      } else if (!event.repeat) {
        const step = /^[1-9]$/.test(key) && Object.keys(STEP_TYPES)[key - 1];
        if (step) run.current.addStep(step);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active]);
}
