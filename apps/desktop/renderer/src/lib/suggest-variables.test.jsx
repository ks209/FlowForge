import { describe, expect, it } from 'vitest';
import { BLANK_DEFINITION } from '@/features/requests/definition';
import { applyVariables, findVariables, guessEnvironmentName } from './suggest-variables';

const define = (changes) => ({ ...BLANK_DEFINITION, ...changes });
const address = (url) => findVariables(define({ url }))[0]?.value;

describe('suggested variables', () => {
  it('finds the server address', () => {
    expect(address('https://api.x.test:8443/v1?a=1')).toBe('https://api.x.test:8443');
    expect(address('localhost:8080/orders')).toBe('localhost:8080');
    expect(address('http://x.test')).toBe('http://x.test');
    expect(address('{{baseUrl}}/orders')).toBeUndefined();
    expect(address('http://{{host}}/orders')).toBeUndefined();
    expect(address('http://me:pw@x.test/')).toBeUndefined();
    expect(address('orders')).toBeUndefined();
  });

  it('finds credentials, and puts the names in their places', () => {
    const definition = define({
      url: 'http://x.test/a?next=http://x.test',
      headers: [
        { name: 'X-Api-Key', value: 'k1', enabled: true },
        { name: 'Accept', value: '*/*', enabled: true },
      ],
      auth: { ...BLANK_DEFINITION.auth, type: 'BEARER', token: 't$&1' },
    });
    const found = findVariables(definition);
    expect(found).toEqual([
      { id: 'url', name: 'baseUrl', value: 'http://x.test', secret: false },
      { id: 'token', name: 'token', value: 't$&1', secret: true },
      { id: 'header-0', name: 'xApiKey', value: 'k1', secret: true },
    ]);

    const changed = applyVariables(definition, { url: 'host', token: 'token', 'header-0': 'key' });
    expect(changed.url).toBe('{{host}}/a?next=http://x.test');
    expect(changed.auth.token).toBe('{{token}}');
    expect(changed.headers.map(({ value }) => value)).toEqual(['{{key}}', '*/*']);
    expect(findVariables(changed)).toEqual([]);
    expect(applyVariables(definition, {})).toEqual(definition);
  });

  it('guesses the environment from the address', () => {
    expect(['http://localhost:8080', 'http://127.0.0.1', 'shop.local'].map(guessEnvironmentName)).toEqual(['Local', 'Local', 'Local']);
    expect(guessEnvironmentName('https://api-staging.x.com')).toBe('Staging');
    expect(guessEnvironmentName('https://dev.x.com')).toBe('Development');
    expect(guessEnvironmentName('https://api.x.com')).toBe('Production');
  });
});
