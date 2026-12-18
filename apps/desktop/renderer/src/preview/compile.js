import * as React from 'react';
import { transform } from 'sucrase';

/** Explains code that cannot become a component. `line` counts from 1, when known. */
export class CodeError extends Error {
  constructor(message, line = null) {
    super(message);
    this.name = 'CodeError';
    this.line = line;
  }
}

/**
 * Turns the code of a module into the component it exports by default. JSX is allowed, and `react` is the only import.
 * Runs the code, so call it only inside the sandboxed preview.
 */
export function compile(code) {
  let compiled;
  try {
    compiled = transform(code, { transforms: ['jsx', 'imports'], jsxRuntime: 'classic', production: true }).code;
  } catch (error) {
    // Sucrase says where, as in "Unexpected token (3:5)".
    const where = /\((\d+):(\d+)\)/.exec(error.message);
    throw new CodeError(error.message, where ? Number(where[1]) : null);
  }
  const module = { exports: {} };
  const require = (name) => {
    if (name === 'react') return React;
    throw new CodeError(`Only react can be imported here, not “${name}”.`);
  };
  // eslint-disable-next-line no-new-func -- the point of the playground, and why it runs in a sandbox
  new Function('React', 'require', 'module', 'exports', compiled)(React, require, module, module.exports);
  const component = module.exports.default ?? (typeof module.exports === 'function' ? module.exports : null);
  if (typeof component !== 'function') {
    throw new CodeError('Export a component: export default function Preview({ data }) { … }');
  }
  return component;
}
