import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BLANK_DEFINITION } from '@/features/requests/definition';
import { installWorkspaceBridge } from '@/test/fakeBridge';
import { OpenRequests } from './OpenRequests';
import { createRequestStore } from './requestStore';

const withUrl = (url) => ({ ...BLANK_DEFINITION, url });

describe('request store', () => {
  let store;
  let bridge;
  beforeEach(() => {
    bridge = installWorkspaceBridge();
    store = createRequestStore();
  });

  it('counts only content as unsaved', () => {
    const key = store.add();
    for (const changes of [
      { method: 'POST' },
      { body: { ...BLANK_DEFINITION.body, type: 'JSON' } },
      { headers: [{ name: '', value: ' ', enabled: true }] },
      { url: '  ' },
    ]) {
      store.patch(key, { definition: { ...BLANK_DEFINITION, ...changes } });
      expect(store.unsavedCount).toBe(0);
    }
    store.patch(key, { definition: withUrl('x') });
    expect(store.unsavedKeys()).toEqual([key]);
    store.patch(key, { definition: withUrl('') });
    expect(store.unsavedCount).toBe(0);
  });

  it('notices when an edit to a saved request is undone', () => {
    const saved = { name: 'A', definition: withUrl('x') };
    const key = store.add({ requestId: 'a', projectId: 'p', ...saved, saved });
    store.patch(key, { definition: withUrl('xy') });
    expect(store.isUnsaved(key)).toBe(true);
    store.patch(key, { definition: withUrl('x') });
    expect(store.isUnsaved(key)).toBe(false);
  });

  it('shows the neighbour when the active request is closed', () => {
    const [a, b, c] = [store.add(), store.add(), store.add()];
    store.activate(b);
    store.remove([b]);
    expect(store.activeKey).toBe(c);
    store.remove([c]);
    expect(store.activeKey).toBe(a);
  });

  it('forgets the oldest responses, but never the one on screen', async () => {
    bridge.requests.send.mockResolvedValue({ ok: true, data: { url: 'x', response: { body: 'x'.repeat(100) }, error: null } });
    const keys = Array.from({ length: 35 }, () => store.add({ definition: withUrl('x') }));
    store.activate(keys[0]);
    for (const key of keys) await store.send(key, null);
    expect(store.get(keys[0]).result.response).toBeDefined();
    expect(store.get(keys[1]).result).toEqual({ forgotten: true });
    expect(keys.filter((key) => store.get(key).result.response)).toHaveLength(30);
  });

  it('stays fast and draws only the rows in view with 100,000 requests', () => {
    const started = performance.now();
    for (let i = 0; i < 100_000; i += 1) store.add({ definition: withUrl(`http://x.test/${i}`) });
    const last = store.activeKey;
    const listener = vi.fn();
    store.subscribe(listener);
    for (let i = 0; i < 1000; i += 1) store.patch(last, { definition: withUrl(`http://x.test/typing-${i}`) });
    // Generous, for slow machines. What it guards against is work that grows with the number of requests.
    expect(performance.now() - started).toBeLessThan(3000);
    expect(listener).toHaveBeenCalledTimes(1000);
    expect(store.unsavedCount).toBe(100_000);

    render(<OpenRequests store={store} keys={store.visibleKeys(null)} activeKey={last} onClose={() => {}} />);
    expect(screen.getAllByRole('listitem').length).toBeLessThan(50);
    expect(screen.getByText((100_000).toLocaleString())).toBeInTheDocument();
  });
});
