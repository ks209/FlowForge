/** Matches {{name}}, like VariableInterpolator in the backend. */
export const REFERENCE = /\{\{\s*([A-Za-z_][\w.-]*)\s*\}\}/g;

/**
 * Gives a function that replaces variables in a text, for showing only: requests are resolved by the backend.
 * Unknown, unreadable and circular variables are left as they are.
 */
export function createResolver(variables) {
  const values = new Map(variables.map(({ name, value }) => [name, value]));
  const resolve = (text, resolving) =>
    text.replace(REFERENCE, (reference, name) => {
      const value = values.get(name);
      if (value == null || resolving.includes(name)) return reference;
      return resolve(value, [...resolving, name]);
    });
  return (text) => resolve(text, []);
}
