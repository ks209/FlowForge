import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { fail, installWorkspaceBridge } from '@/test/fakeBridge';
import { capturedRequest } from './capturedRequest';

const call = (id, fields) => ({
  id,
  app: 'Shop',
  method: 'GET',
  url: `https://api.test/items/${id}?a=1`,
  startedAt: 0,
  durationMs: 12,
  requestHeaders: [{ name: 'Authorization', value: 'Bearer abc' }],
  requestBody: null,
  response: {
    status: 200,
    reason: 'OK',
    headers: [{ name: 'Set-Cookie', value: 'session=1' }, { name: 'X-A', value: 'plain' }],
    contentType: 'application/json',
    body: '{"ok":true}',
    truncated: false,
    sizeBytes: 11,
    durationMs: 12,
  },
  error: null,
  ...fields,
});

describe('Network inspector', () => {
  let user;
  beforeEach(() => {
    user = userEvent.setup();
    localStorage.clear();
  });

  const start = async (data) => {
    const bridge = installWorkspaceBridge(data);
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Network Inspector' }));
    const button = screen.getByRole('button', { name: 'Start capture' });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    await screen.findByRole('button', { name: 'Stop' });
    return bridge;
  };
  const calls = () => within(screen.getByRole('list', { name: 'Calls' })).getAllByRole('button');

  it('connects phones over Wi-Fi, from the list or by their address', async () => {
    const bridge = await start();
    expect(bridge.capture.change).toHaveBeenLastCalledWith({ running: true, wifi: false });
    expect(screen.getByText('Waiting for an app…')).toBeInTheDocument();
    expect(screen.getByText('adb reverse tcp:47321 tcp:47321')).toBeInTheDocument();
    await user.click(screen.getByLabelText('Wi-Fi'));
    expect(bridge.capture.change).toHaveBeenLastCalledWith({ running: true, wifi: true });

    const phone = { id: 'a1', name: 'Shop · Pixel 7', address: '192.168.1.5', connected: false };
    bridge.state.capture.phones = [phone];
    await user.click(await screen.findByRole('button', { name: 'Connect Shop · Pixel 7' }, { timeout: 3000 }));
    expect(bridge.capture.connectPhone).toHaveBeenCalledWith('a1');
    bridge.state.capture.phones = [{ ...phone, connected: true }];
    await user.click(await screen.findByRole('button', { name: 'Disconnect Shop · Pixel 7' }, { timeout: 3000 }));
    expect(bridge.capture.disconnectPhone).toHaveBeenCalledWith('a1');

    await user.type(screen.getByLabelText("Phone's IP address"), '192.168.1.9{Enter}');
    expect(bridge.capture.connectAddress).toHaveBeenCalledWith('192.168.1.9');
    expect(await screen.findByText(/Asked 192\.168\.1\.9/)).toBeInTheDocument();

    bridge.capture.connectAddress.mockResolvedValue(fail('Enter an IP address, such as 192.168.1.20.'));
    await user.type(screen.getByLabelText("Phone's IP address"), 'phone{Enter}');
    expect(await screen.findByText(/Enter an IP address/)).toBeInTheDocument();
    expect(screen.getByLabelText("Phone's IP address")).toHaveValue('phone');
    await new Promise((resolve) => setTimeout(resolve, 900)); // It stays, although the list was read again.
    expect(screen.getByText(/Enter an IP address/)).toBeInTheDocument();
  });

  it('pairs phones with a QR code, and keeps the code out of apps', async () => {
    const bridge = await start();
    expect(screen.getByRole('img', { name: 'QR code to pair a phone' })).toBeInTheDocument();
    expect(screen.getByText(/Tick Wi-Fi above first/)).toBeInTheDocument();
    await user.click(screen.getByText(/does not open the link/));
    await user.click(screen.getByRole('button', { name: 'Copy the pairing command' }));
    expect(await navigator.clipboard.readText()).toBe(
      `adb shell "am start -a android.intent.action.VIEW -d 'reqo://pair?c=reqo%3A1%3A47321%3Asecret&n=DESK'"`,
    );

    await user.click(screen.getByText(/For developers/));
    await user.click(screen.getByRole('button', { name: 'Copy the interceptor' }));
    expect(await navigator.clipboard.readText()).toBe('.addInterceptor(Reqo.interceptor("My app", BuildConfig.DEBUG))');
    await user.click(screen.getByRole('button', { name: 'Copy the Volley stack' }));
    expect(await navigator.clipboard.readText()).toBe(
      'Volley.newRequestQueue(context, ReqoVolley.stack("My app", BuildConfig.DEBUG))',
    );
    await user.click(screen.getByRole('button', { name: 'Copy the sample app command' }));
    expect(await navigator.clipboard.readText()).toBe('npm run inspector:sample -- "reqo:1:47321:secret"');
    await user.click(screen.getByRole('button', { name: 'Unpair every phone' }));
    expect(bridge.capture.resetPairing).toHaveBeenCalled();
  });

  it('follows calls as they arrive, newest first, and filters them', async () => {
    const bridge = await start({ captured: [call(1)] });
    bridge.state.capture.phones = [{ id: 'a1', name: 'Shop', address: null, connected: true }];
    expect(await screen.findByText('Connected: Shop')).toBeInTheDocument();
    bridge.state.captured = [
      ...bridge.state.captured,
      call(2, { method: 'POST', response: { ...call(2).response, status: 404 } }),
      call(3, { response: null, error: 'UnknownHostException' }),
    ];
    await waitFor(() => expect(calls()).toHaveLength(3), { timeout: 3000 });
    expect(calls().map((row) => row.textContent)).toEqual([
      expect.stringContaining('/items/3?a=1'),
      expect.stringContaining('404'),
      expect.stringContaining('/items/1?a=1'),
    ]);
    expect(bridge.capture.state).toHaveBeenLastCalledWith(expect.any(Number));
    await user.type(screen.getByLabelText('Filter calls'), 'post 404');
    expect(calls()).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Clear the list' }));
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Calls' })).not.toBeInTheDocument());
  });

  it('starts over when the backend has restarted', async () => {
    const bridge = await start({ captured: [call(7), call(8)] });
    await waitFor(() => expect(calls()).toHaveLength(2));
    bridge.state.captured = [call(1)];
    await waitFor(() => expect(calls()).toHaveLength(1), { timeout: 3000 });
  });

  it('hides credentials until asked, and opens a call as a request', async () => {
    const requestBody = { contentType: 'application/json', text: '{"item":"tea"}', sizeBytes: 14, truncated: false };
    await start({ captured: [call(1, { method: 'POST', requestBody })] });
    await waitFor(() => expect(calls()).toHaveLength(1));
    await user.click(calls()[0]);
    expect(await screen.findByLabelText('Response body')).toHaveValue('{\n  "ok": true\n}');
    await user.click(screen.getByRole('tab', { name: /Headers/ }));
    expect(screen.getByText('plain')).toBeInTheDocument();
    expect(screen.queryByText('session=1')).not.toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Request' }));
    expect(screen.queryByText('Bearer abc')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show credentials' }));
    expect(screen.getByText('Bearer abc')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open as request' }));
    expect(screen.getByLabelText('URL')).toHaveValue('https://api.test/items/1');
    expect(screen.getByLabelText('Method')).toHaveValue('POST');
  });

  it('saves a call as a request', async () => {
    await start({ captured: [call(1, { method: 'POST' })] });
    await waitFor(() => expect(calls()).toHaveLength(1));
    await user.click(calls()[0]);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save request' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Save request' }));
    const dialog = await screen.findByRole('dialog', { name: 'Save request' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByLabelText('URL')).toHaveValue('https://api.test/items/1');
  });

  it('filters by outcome and app, and moves through the calls with the keys', async () => {
    await start({
      captured: [
        call(1),
        call(2, { app: 'Bank', response: { ...call(2).response, status: 404 } }),
        call(3, { response: null, error: 'Timeout' }),
      ],
    });
    await waitFor(() => expect(calls()).toHaveLength(3));
    await user.click(screen.getByRole('button', { name: /^4xx/ }));
    expect(calls()).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /^Failed/ }));
    expect(calls()[0]).toHaveTextContent('Failed');
    await user.click(screen.getByRole('button', { name: /^All/ }));
    await user.selectOptions(screen.getByLabelText('App'), 'Bank');
    expect(calls()).toHaveLength(1);
    await user.selectOptions(screen.getByLabelText('App'), '');

    await user.click(calls()[0]);
    await user.keyboard('{ArrowDown}');
    expect(calls()[1]).toHaveAttribute('aria-current', 'true');
    await user.keyboard('{Home}');
    expect(calls()[0]).toHaveAttribute('aria-current', 'true');
  });

  it('pauses the list while capture goes on', async () => {
    const bridge = await start({ captured: [call(1)] });
    await waitFor(() => expect(calls()).toHaveLength(1));
    await user.click(screen.getByRole('button', { name: 'Pause the list' }));
    bridge.state.captured = [...bridge.state.captured, call(2)];
    expect(await screen.findByText(/1 new call\. Show them/, {}, { timeout: 3000 })).toBeInTheDocument();
    expect(calls()).toHaveLength(1);
    await user.click(screen.getByText(/Show them/));
    expect(calls()).toHaveLength(2);
  });

  it('exports the calls shown as HAR, with or without credentials', async () => {
    const bridge = await start({ captured: [call(1), call(2, { method: 'POST' })] });
    await waitFor(() => expect(calls()).toHaveLength(2));
    await user.type(screen.getByLabelText('Filter calls'), 'post');
    await user.click(screen.getByRole('button', { name: 'Export' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Export as HAR, without credentials' }));
    expect(await screen.findByText('Exported 1 call.')).toBeInTheDocument();
    expect(bridge.capture.calls).toHaveBeenCalledWith([2]);
    const har = JSON.parse(bridge.capture.export.mock.calls[0][0]);
    expect(har.log.entries).toHaveLength(1);
    expect(har.log.entries[0].request).toMatchObject({ method: 'POST', queryString: [{ name: 'a', value: '1' }] });
    expect(har.log.entries[0].request.headers).toEqual([{ name: 'Authorization', value: '(left out)' }]);
    expect(har.log.entries[0].response.content.text).toBe('{"ok":true}');
  });

  it('copies a call as cURL', async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await start({ captured: [call(1)] });
    await waitFor(() => expect(calls()).toHaveLength(1));
    await user.click(calls()[0]);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copy' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Copy as cURL' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("curl 'https://api.test/items/1?a=1'"));
    expect(await screen.findByText('Copied the cURL command')).toBeInTheDocument();
  });

  it('shows why a call failed, with its request', async () => {
    await start({ captured: [call(1, { response: null, error: 'UnknownHostException: api.test' })] });
    await waitFor(() => expect(calls()).toHaveLength(1));
    await user.click(calls()[0]);
    expect(await screen.findByText('UnknownHostException: api.test')).toBeInTheDocument();
    expect(screen.getByText('Authorization')).toBeInTheDocument();
  });

  it('says why capture could not start', async () => {
    const bridge = installWorkspaceBridge();
    bridge.capture.change.mockResolvedValue(fail('Port 47321 is used by another program.'));
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Network Inspector' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Start capture' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Start capture' }));
    expect(await screen.findByText('Port 47321 is used by another program.')).toBeInTheDocument();
  });
});

describe('capturedRequest', () => {
  it('keeps the query, credentials and body where they can be edited', () => {
    const requestBody = { contentType: 'application/json', text: '{"a":1}', sizeBytes: 7, truncated: false };
    const headers = [{ name: 'Content-Type', value: 'application/json' }, ...call(1).requestHeaders];
    const { definition, notes } = capturedRequest(call(1, { method: 'PUT', requestBody, requestHeaders: headers }));
    expect(notes).toEqual([]);
    expect(definition).toMatchObject({
      method: 'PUT',
      url: 'https://api.test/items/1',
      params: [{ name: 'a', value: '1' }],
      headers: [],
      auth: { type: 'BEARER', token: 'abc' },
      body: { type: 'JSON', text: '{"a":1}' },
    });
  });

  it('says what could not be carried over', () => {
    const body = { contentType: 'image/png', text: null, sizeBytes: 7, truncated: false };
    expect(capturedRequest(call(1, { method: 'POST', requestBody: body })).notes).toEqual(['the body, which is not text']);
  });
});
