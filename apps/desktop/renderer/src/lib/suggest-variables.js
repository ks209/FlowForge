// "http://host:80", or without a scheme, something that is clearly a host. Never one with a password in it.
const SERVER_ADDRESS = /^\s*((?:[a-z][a-z0-9+.-]*:\/\/[^/?#\s@]+|(?:localhost|[\w-]+(?:\.[\w-]+)+)(?::\d+)?)(?=[/?#]|\s*$))/i;

/**
 * Finds values in a request that belong in an environment: the server address and credentials typed as plain text.
 * Each suggestion is { id, name, value, secret }, where the id says where the value is.
 */
export function findVariables({ url, headers, auth }) {
  const found = [];
  const add = (id, name, value, secret) => {
    if (value && !value.includes('{{')) found.push({ id, name, value, secret });
  };

  add('url', 'baseUrl', SERVER_ADDRESS.exec(url)?.[1], false);
  if (auth.type === 'BEARER') add('token', 'token', auth.token, true);
  if (auth.type === 'BASIC') {
    add('username', 'username', auth.username, false);
    add('password', 'password', auth.password, true);
  }
  if (auth.type === 'API_KEY') add('keyValue', 'apiKey', auth.keyValue, true);
  headers.forEach(({ name, value, enabled }, index) => {
    if (enabled && /auth|token|secret|password|cookie|api-?key/i.test(name)) add(`header-${index}`, toVariableName(name), value, true);
  });

  const used = new Set();
  return found.map((item) => {
    let { name } = item;
    for (let n = 2; used.has(name); n += 1) name = `${item.name}${n}`;
    used.add(name);
    return { ...item, name };
  });
}

/** Puts {{name}} in the place of each chosen value. `names` maps suggestion ids to variable names. */
export function applyVariables(definition, names) {
  const suggestions = new Map(findVariables(definition).map((item) => [item.id, item]));
  const reference = (id, current) => (names[id] ? `{{${names[id]}}}` : current);
  const { auth } = definition;
  return {
    ...definition,
    url: names.url ? definition.url.replace(suggestions.get('url').value, () => `{{${names.url}}}`) : definition.url,
    headers: definition.headers.map((row, index) => ({ ...row, value: reference(`header-${index}`, row.value) })),
    auth: {
      ...auth,
      token: reference('token', auth.token),
      username: reference('username', auth.username),
      password: reference('password', auth.password),
      keyValue: reference('keyValue', auth.keyValue),
    },
  };
}

/** A likely name for the environment that a server address belongs to. */
export function guessEnvironmentName(address = '') {
  const host = address.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/:\d+$/, '').toLowerCase();
  if (/^(localhost|127\.|10\.|192\.168\.|\[::1)|\.(local|localhost|test)$/.test(host)) return 'Local';
  if (/\b(staging|stage|stg)\b/.test(host)) return 'Staging';
  if (/\b(dev|develop|development)\b/.test(host)) return 'Development';
  if (/\b(test|testing|qa|uat)\b/.test(host)) return 'Test';
  if (/\bsandbox\b/.test(host)) return 'Sandbox';
  return 'Production';
}

/** "X-Api-Key" becomes "xApiKey". */
function toVariableName(header) {
  const name = header
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+(.)?/g, (_all, next = '') => next.toUpperCase());
  return /^[a-z]/i.test(name) ? name : `value${name}`;
}
