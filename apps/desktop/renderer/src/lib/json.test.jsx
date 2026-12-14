import { describe, expect, it } from 'vitest';
import { formatJson, jsonProblem } from './json';

describe('formatJson', () => {
  it('matches JSON.stringify for ordinary documents', () => {
    const value = { a: [1, { b: 'x: {y}, [z]' }, []], c: {}, d: null, e: 'quote " and \\', f: [[[]], [{}]] };
    expect(formatJson(JSON.stringify(value))).toBe(JSON.stringify(value, null, 2));
    expect(formatJson(JSON.stringify(value, null, 4))).toBe(JSON.stringify(value, null, 2));
  });

  it('keeps numbers and repeated keys that JavaScript would change', () => {
    expect(formatJson('{"id":12345678901234567890,"n":1.0,"n":2}')).toBe(
      '{\n  "id": 12345678901234567890,\n  "n": 1.0,\n  "n": 2\n}',
    );
  });

  it('gives null for anything else', () => {
    expect(formatJson('<p>')).toBeNull();
    expect(formatJson('')).toBeNull();
  });
});

describe('jsonProblem', () => {
  it('accepts variables inside and outside quotes', () => {
    expect(jsonProblem('{"id": {{orderId}}, "t": "{{ token }}"}')).toBeNull();
    expect(jsonProblem('')).toBeNull();
  });

  it('reports broken JSON', () => {
    expect(jsonProblem('{"a": }')).toContain('not valid JSON');
  });
});
