import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { fail, installWorkspaceBridge, SHOP } from '@/test/fakeBridge';

// Dragging on the canvas needs a real layout. End-to-end tests cover it.
const DATA = {
  projects: [SHOP],
  collections: [{ id: 'orders', name: 'Orders' }],
  requests: [{ id: 'login', collectionId: 'orders', name: 'Log in', definition: { method: 'POST' } }],
  workflows: [
    {
      id: 'flow',
      name: 'Order flow',
      nodes: [{ id: 'a', name: '', x: 0, y: 0, config: { type: 'HTTP_REQUEST', requestId: 'login' } }],
      edges: [],
      problems: [],
    },
  ],
};

describe('Workflows page', () => {
  let user;
  beforeEach(() => {
    user = userEvent.setup();
  });

  const start = async (data) => {
    const bridge = installWorkspaceBridge(data);
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Workflow Builder' }));
    await screen.findByRole('navigation', { name: 'Workflows' }, { timeout: 5000 });
    return bridge;
  };
  const openFlow = async () => user.click(await screen.findByRole('button', { name: 'Order flow' }));
  const palette = () => within(screen.getByRole('list', { name: 'Steps' }));
  const settings = () => within(screen.getByRole('complementary', { name: 'Step settings' }));
  const saved = (bridge) => bridge.state.workflows[0];

  it('creates a workflow and adds connected steps', async () => {
    const bridge = await start({ ...DATA, workflows: [] });
    await user.click(await screen.findByRole('button', { name: 'Create a workflow' }));
    await user.type(screen.getByLabelText('Name'), 'Checkout');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create workflow' }));
    expect(await screen.findByLabelText('Workflow name')).toHaveValue('Checkout');

    await user.click(palette().getByRole('button', { name: 'Request' }));
    await user.selectOptions(settings().getByLabelText('Request'), 'POST Log in');
    await user.click(palette().getByRole('button', { name: 'Extract' }));
    expect(settings().getByLabelText('Response of')).toHaveTextContent('Log in');
    await user.type(settings().getByLabelText('Variable name'), 'token');

    await waitFor(() => expect(saved(bridge).nodes?.[1]?.config.variables[0].name).toBe('token'));
    const { nodes, edges } = saved(bridge);
    expect(nodes[0].config).toEqual({ type: 'HTTP_REQUEST', requestId: 'login' });
    expect(edges).toEqual([{ source: nodes[0].id, target: nodes[1].id, branch: null }]);
  });

  it('edits checks, conditions and numbers', async () => {
    const bridge = await start(DATA);
    await openFlow();
    await user.click(palette().getByRole('button', { name: 'Check' }));
    await user.click(settings().getByRole('button', { name: 'Add check' }));
    const second = within(settings().getByRole('group', { name: 'Check 2' }));
    await user.selectOptions(second.getByLabelText('Part of the response'), 'Header');
    await user.type(second.getByLabelText('Header name'), 'ETag');
    await user.click(settings().getByRole('button', { name: 'Remove check 1' }));
    await user.click(palette().getByRole('button', { name: 'Wait' }));
    await user.clear(settings().getByLabelText('Wait (ms)'));
    await user.type(settings().getByLabelText('Wait (ms)'), '2x50');

    await waitFor(() =>
      expect(saved(bridge).nodes.map(({ config }) => config).slice(1)).toEqual([
        { type: 'ASSERTION', from: '', checks: [{ source: 'HEADER', path: 'ETag', operator: 'EXISTS', expected: '' }] },
        { type: 'DELAY', milliseconds: 250 },
      ]),
    );
  });

  it('adds steps with the number keys, but not while typing', async () => {
    const bridge = await start(DATA);
    await openFlow();
    await user.keyboard('5');
    await waitFor(() => expect(saved(bridge).nodes[1]?.config.type).toBe('DELAY'));
    await user.type(settings().getByLabelText('Name'), '123');
    await waitFor(() => expect(saved(bridge).nodes[1].name).toBe('123'));
    expect(saved(bridge).nodes).toHaveLength(2);

    await user.keyboard('{Escape}3');
    await waitFor(() => expect(saved(bridge).nodes[2]?.config.type).toBe('ASSERTION'));
    expect(saved(bridge).edges).toHaveLength(1); // after the step that was being edited
  });

  it('deletes a step and undoes it, but leaves undo in text fields alone', async () => {
    const bridge = await start(DATA);
    await openFlow();
    await user.click(palette().getByRole('button', { name: 'Wait' }));
    await user.click(settings().getByRole('button', { name: 'Delete step' }));
    expect(screen.queryByRole('complementary', { name: 'Step settings' })).not.toBeInTheDocument();

    await user.click(screen.getByLabelText('Workflow name'));
    await user.keyboard('{Control>}z{/Control}');
    await waitFor(() => expect(saved(bridge).nodes).toHaveLength(1));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(saved(bridge).nodes).toHaveLength(2));
  });

  it('says what is missing, and what could not be saved', async () => {
    const bridge = await start(DATA);
    await openFlow();
    bridge.workflows.update.mockResolvedValueOnce({
      ok: true,
      data: { ...saved(bridge), problems: [{ nodeId: 'a', message: 'Choose a request.' }] },
    });
    await user.type(screen.getByLabelText('Workflow name'), '!');
    expect(await screen.findByText(/1 step needs attention/)).toBeInTheDocument();

    bridge.workflows.update.mockResolvedValueOnce(fail('The request is not valid.', { name: 'Enter a workflow name.' }));
    await user.clear(screen.getByLabelText('Workflow name'));
    expect(await screen.findByText(/Not saved\. Enter a workflow name\./)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Workflow name'), 'Fixed');
    await waitFor(() => expect(saved(bridge).name).toBe('Fixed'));
    expect(screen.getByRole('button', { name: 'Fixed' })).toBeInTheDocument();
  });

  it('saves the last change before the window closes, and asks only if that fails', async () => {
    const bridge = await start(DATA);
    const close = vi.spyOn(window, 'close').mockImplementation(() => {});
    const closeWindow = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
    await openFlow();
    expect(closeWindow()).toBe(true);

    await user.type(screen.getByLabelText('Workflow name'), ' 2');
    expect(closeWindow()).toBe(false);
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(saved(bridge).name).toBe('Order flow 2');
    expect(closeWindow()).toBe(true);

    bridge.workflows.update.mockResolvedValue(fail('The backend is not running.'));
    await user.type(screen.getByLabelText('Workflow name'), '3');
    expect(closeWindow()).toBe(false);
    await user.click(await screen.findByRole('button', { name: 'Close anyway' }));
    expect(close).toHaveBeenCalledTimes(2);
    expect(closeWindow()).toBe(true);
  });

  it('deletes a workflow after asking', async () => {
    const bridge = await start(DATA);
    await openFlow();
    await user.click(screen.getByRole('button', { name: 'Options for Order flow' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await user.click(await screen.findByRole('button', { name: 'Delete workflow' }));
    await waitFor(() => expect(bridge.state.workflows).toEqual([]));
    expect(screen.queryByLabelText('Workflow name')).not.toBeInTheDocument();
  });
});
