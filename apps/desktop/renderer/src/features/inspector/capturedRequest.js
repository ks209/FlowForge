import { toRequest } from '@/lib/curl-parse';

/** Turns a captured call into { definition, notes }, like an imported cURL command. */
export function capturedRequest({ method, url, requestHeaders, requestBody }) {
  const notes = [];
  if (requestBody?.text === null) notes.push('the body, which is not text');
  else if (requestBody?.truncated) notes.push('the end of the body, which is too large');
  return toRequest({
    url,
    method,
    headers: requestHeaders.map(({ name, value }) => [name, value]),
    data: requestBody?.text ? [requestBody.text] : [],
    notes,
  });
}
