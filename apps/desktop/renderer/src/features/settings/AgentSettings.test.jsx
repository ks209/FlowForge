import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/App';
import { installWorkspaceBridge, SHOP } from '@/test/fakeBridge';

describe('AI assistants', () => {
  let user;
  beforeEach(() => {
    user = userEvent.setup();
    localStorage.clear();
  });

  it('lets assistants in when asked, and shows how to connect Claude', async () => {
    const bridge = installWorkspaceBridge({ projects: [SHOP] });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Settings' }));

    const allow = await screen.findByRole('checkbox', { name: /Let AI assistants use Reqo/ });
    expect(allow).not.toBeChecked();
    expect(screen.queryByText(/claude mcp add/)).not.toBeInTheDocument();

    await user.click(allow);
    expect(bridge.agent.setEnabled).toHaveBeenCalledWith(true);
    expect(await screen.findByText('claude mcp add reqo -- node "C:\\Reqo\\mcp\\server.mjs"')).toBeInTheDocument();
    // The JSON escapes the path's backslashes.
    expect(screen.getByText(/"C:\\\\Reqo\\\\mcp\\\\server.mjs"/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy the Claude Code command' })).toBeInTheDocument();

    await user.click(allow);
    expect(bridge.agent.setEnabled).toHaveBeenLastCalledWith(false);
    await waitFor(() => expect(screen.queryByText(/claude mcp add/)).not.toBeInTheDocument());
  });

  it('shows at once what an assistant changed', async () => {
    const bridge = installWorkspaceBridge({ projects: [SHOP], workflows: [] });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Workflow Builder' }));
    const nav = await screen.findByRole('navigation', { name: 'Workflows' });

    bridge.state.workflows.push({ id: 'flow', projectId: 'shop', name: 'Made by Claude', nodes: [], edges: [], problems: [] });
    act(() => bridge.state.changedByAssistant('workflows:create'));
    expect(await within(nav).findByRole('button', { name: 'Made by Claude' })).toBeInTheDocument();
  });
});
