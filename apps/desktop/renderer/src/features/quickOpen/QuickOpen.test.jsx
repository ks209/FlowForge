import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/App';
import { installWorkspaceBridge, SHOP } from '@/test/fakeBridge';
import { rank } from './rank';

describe('Quick open', () => {
  let user;
  beforeEach(() => {
    user = userEvent.setup();
    localStorage.clear();
  });

  const start = async () => {
    installWorkspaceBridge({
      projects: [SHOP, { ...SHOP, id: 'blog', name: 'Blog' }],
      collections: [{ id: 'c', name: 'Orders' }],
      requests: [{ id: 'r1', collectionId: 'c', name: 'Create order', definition: { method: 'POST', url: 'https://api.test/orders' } }],
      workflows: [{ id: 'flow', projectId: 'shop', name: 'Checkout flow', nodes: [], edges: [], problems: [] }],
    });
    render(<App />);
    await screen.findByText('Backend ready');
  };

  it('opens a saved request by typing part of its name', async () => {
    await start();
    await user.keyboard('{Control>}p{/Control}');
    const input = screen.getByRole('combobox', { name: 'Go to' });
    await user.type(input, 'crt ord');
    const places = screen.getByRole('listbox', { name: 'Places' });
    await waitFor(() => expect(within(places).getAllByRole('option')[0]).toHaveTextContent('Create order'));
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('combobox', { name: 'Go to' })).not.toBeInTheDocument();
    expect(await screen.findByDisplayValue('https://api.test/orders')).toBeInTheDocument();
  });

  it('opens a workflow, and remembers the section for next time', async () => {
    await start();
    await user.keyboard('{Control>}p{/Control}');
    await user.type(screen.getByRole('combobox', { name: 'Go to' }), 'checkout');
    await waitFor(() => expect(screen.getAllByRole('option')[0]).toHaveTextContent('Checkout flow'));
    await user.keyboard('{Enter}');

    expect(await screen.findByLabelText('Workflow name')).toHaveValue('Checkout flow');
    expect(localStorage.getItem('reqo.section')).toBe('workflows');
  });

  it('ranks names that start with the text first', () => {
    const items = ['Delete order', 'Order list', 'Orders by day', 'Reorder'].map((label) => ({ label }));
    expect(rank(items, 'order').map(({ label }) => label)).toEqual(['Order list', 'Orders by day', 'Delete order', 'Reorder']);
    expect(rank(items, 'zzz')).toEqual([]);
  });
});
