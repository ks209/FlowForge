import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CodeError, compile } from './compile';

describe('compiling a preview', () => {
  it('turns a module with JSX and hooks into its component', () => {
    const Preview = compile(`
      import { useState } from 'react';
      export default function Preview({ data }) {
        const [count] = useState(data.items.length);
        return <ul title={count}>{data.items.map((item) => <li key={item}>{item}</li>)}</ul>;
      }`);
    expect(renderToStaticMarkup(<Preview data={{ items: ['tea', 'cake'] }} />)).toBe('<ul title="2"><li>tea</li><li>cake</li></ul>');
  });

  it('says where the code cannot be read', () => {
    let error;
    try {
      compile('export default function Preview() {\n  return <div>;\n}');
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(CodeError);
    expect(error.line).toBe(2);
  });

  it('allows only react to be imported, and needs a component', () => {
    expect(() => compile("import fs from 'fs'; export default () => null;")).toThrow('Only react can be imported here, not “fs”.');
    expect(() => compile('export const answer = 42;')).toThrow('Export a component');
  });
});
