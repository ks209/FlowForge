import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { installWorkspaceBridge, SHOP } from '@/test/fakeBridge';
import { TEMPLATES } from './templates';

const ENTRY = {
  id: 'h1',
  projectId: 'shop',
  requestId: null,
  name: 'List orders',
  method: 'GET',
  url: 'https://api.test/orders',
  status: 200,
  errorCode: null,
  errorMessage: null,
  durationMs: 30,
  sizeBytes: 40,
  sentAt: new Date().toISOString(),
  definition: { method: 'GET', url: 'https://api.test/orders' },
  result: {
    url: 'https://api.test/orders',
    response: { status: 200, reason: 'OK', headers: [], contentType: 'application/json', body: '{"id":12345678901234567890}', truncated: false, sizeBytes: 27, durationMs: 30 },
    error: null,
  },
};

describe('UI Playground', () => {
  let user;
  beforeEach(() => {
    user = userEvent.setup();
  });

  const start = async () => {
    const bridge = installWorkspaceBridge({ projects: [SHOP], history: [ENTRY] });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'UI Playground' }));
    const frame = await screen.findByTitle('Preview');
    const posted = vi.spyOn(frame.contentWindow, 'postMessage');
    const fromFrame = (data) =>
      act(() => window.dispatchEvent(new MessageEvent('message', { source: frame.contentWindow, data })));
    return { bridge, frame, posted, fromFrame };
  };

  it('runs the preview in a sandbox, and sends it the code and data as they change', async () => {
    const { frame, posted, fromFrame } = await start();
    expect(frame).toHaveAttribute('sandbox', 'allow-scripts');
    expect(frame).toHaveAttribute('src', '/preview.html');
    expect(screen.getByRole('status')).toHaveTextContent('Starting the preview…');

    await fromFrame({ type: 'ready' });
    await waitFor(() => expect(posted).toHaveBeenCalled());
    const [{ type, code, data }, target] = posted.mock.lastCall;
    expect([type, target]).toEqual(['render', '*']);
    expect(code).toBe(TEMPLATES[0].code);
    expect(data.orders).toHaveLength(3);
    await fromFrame({ type: 'rendered' });
    expect(screen.getByRole('status')).toHaveTextContent('Preview, updated as you type');

    await user.selectOptions(screen.getByLabelText('Start from'), 'cards');
    await waitFor(() => expect(posted.mock.lastCall[0].code).toBe(TEMPLATES[1].code));
    expect(localStorage.getItem('reqo.playground.code')).toBe(TEMPLATES[1].code);

    await fromFrame({ type: 'error', message: 'Unexpected token', line: 3 });
    expect(screen.getByRole('status')).toHaveTextContent('Line 3: Unexpected token');
  });

  it('takes a response from History, keeping its numbers exact, and explains JSON that does not parse', async () => {
    const { bridge, posted, fromFrame } = await start();
    await fromFrame({ type: 'ready' });
    await waitFor(() => expect(screen.getByRole('option', { name: /200 GET List orders/ })).toBeInTheDocument());
    await user.selectOptions(screen.getByLabelText('Data from'), 'h1');
    expect(bridge.history.get).toHaveBeenCalledWith('h1');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Data' })).toHaveValue('{\n  "id": 12345678901234567890\n}'));

    posted.mockClear();
    await user.clear(screen.getByRole('textbox', { name: 'Data' }));
    await user.type(screen.getByRole('textbox', { name: 'Data' }), '{{"broken"');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('The data is not valid JSON'));
    expect(posted).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Data from')).toHaveValue('own');
  });
});
