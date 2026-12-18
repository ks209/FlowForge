// Numbers, UUIDs and long hexadecimal or random-looking segments usually name one item, so calls that differ only
// there are grouped as one endpoint.
const ID_SEGMENT = /^(?:\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{16,}|[A-Za-z0-9_-]{24,})$/i;

/** The path of a URL with item ids replaced by {id}, and its host. */
export function endpointOf(url) {
  let host = '';
  let pathname = url;
  try {
    ({ host, pathname } = new URL(url));
  } catch {
    pathname = url.split('?')[0];
  }
  const pattern = pathname
    .split('/')
    .map((segment) => (ID_SEGMENT.test(decodeURIComponent(segment)) ? '{id}' : segment))
    .join('/');
  return { host, pattern: pattern || '/' };
}

/**
 * Groups calls by host, then by method and endpoint. Groups keep the order of the calls given, so with the newest
 * first, the host and endpoint used last come first.
 */
export function groupCalls(calls) {
  const hosts = new Map();
  for (const call of calls) {
    const { host, pattern } = endpointOf(call.url);
    if (!hosts.has(host)) hosts.set(host, { host, count: 0, endpoints: new Map() });
    const group = hosts.get(host);
    group.count += 1;
    const key = `${host} ${call.method} ${pattern}`;
    if (!group.endpoints.has(key)) {
      group.endpoints.set(key, { key, method: call.method, pattern, calls: [], failed: 0, totalMs: 0 });
    }
    const endpoint = group.endpoints.get(key);
    endpoint.calls.push(call);
    if (call.status === null || call.status >= 400) endpoint.failed += 1;
    endpoint.totalMs += call.durationMs ?? 0;
  }
  return [...hosts.values()].map(({ endpoints, ...host }) => ({
    ...host,
    endpoints: [...endpoints.values()].map(({ totalMs, ...endpoint }) => ({
      ...endpoint,
      averageMs: Math.round(totalMs / endpoint.calls.length),
    })),
  }));
}
