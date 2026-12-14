const REFERENCE = /\{\{\s*[A-Za-z_][\w.-]*\s*\}\}/g;

/**
 * Indents JSON without parsing the values, so large numbers and repeated keys stay exactly as received.
 * Returns null if the text is not valid JSON.
 */
export function formatJson(text) {
  if (!isJson(text)) return null;
  const parts = [];
  let depth = 0;
  let afterOpening = false;

  for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:"]+/g)) {
    const closing = token === '}' || token === ']';
    if (closing) depth -= 1;
    // Empty objects and arrays stay on one line.
    if (closing !== afterOpening) parts.push('\n', '  '.repeat(depth));
    afterOpening = token === '{' || token === '[';
    if (afterOpening) depth += 1;
    if (token === ',') parts.push(token, '\n', '  '.repeat(depth));
    else parts.push(token === ':' ? ': ' : token);
  }
  return parts.join('');
}

/** Explains why a request body is not valid JSON, or returns null. Variables count as valid values. */
export function jsonProblem(text) {
  if (text.trim() === '' || isJson(text.replace(REFERENCE, '0'))) return null;
  return 'This is not valid JSON. It will be sent as it is.';
}

function isJson(text) {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}
