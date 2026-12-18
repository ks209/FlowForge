/** Starting points for a preview. Each is a module whose default export gets the data as `data`. */
export const TEMPLATES = [
  {
    id: 'table',
    label: 'Table',
    code: `// Shows the first list in the data as a table. Edit freely: the preview follows.
export default function Preview({ data }) {
  const rows = findList(data);
  if (!rows) return <p>No list found in the data.</p>;
  const columns = [...new Set(rows.flatMap((row) => (isObject(row) ? Object.keys(row) : ['value'])))];
  return (
    <table>
      <thead>
        <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            {columns.map((column) => (
              <td key={column}>{show(isObject(row) ? row[column] : row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const show = (value) => (value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value ?? ''));

function findList(value) {
  if (Array.isArray(value)) return value;
  if (isObject(value)) {
    for (const child of Object.values(value)) {
      const found = findList(child);
      if (found) return found;
    }
  }
  return null;
}
`,
  },
  {
    id: 'cards',
    label: 'Cards',
    code: `// One card for each item of a list, as a mobile screen might show them.
export default function Preview({ data }) {
  const items = Array.isArray(data) ? data : Object.values(data ?? {}).find(Array.isArray) ?? [];
  return (
    <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
      {items.map((item, index) => (
        <article key={index} style={card}>
          <strong>{item.name ?? item.title ?? item.item ?? \`Item \${index + 1}\`}</strong>
          {Object.entries(item)
            .filter(([key]) => !['name', 'title', 'item'].includes(key))
            .slice(0, 4)
            .map(([key, value]) => (
              <div key={key} style={{ opacity: 0.7, fontSize: 13 }}>
                {key}: {typeof value === 'object' ? JSON.stringify(value) : String(value)}
              </div>
            ))}
        </article>
      ))}
    </div>
  );
}

const card = {
  border: '1px solid color-mix(in srgb, currentColor 18%, transparent)',
  borderRadius: 10,
  padding: 12,
  display: 'grid',
  gap: 4,
};
`,
  },
  {
    id: 'details',
    label: 'Details',
    code: `// Every field of an object, as a detail screen. Nested objects are shown inside.
export default function Preview({ data }) {
  return <Fields value={data} />;
}

function Fields({ value }) {
  if (value === null || typeof value !== 'object') return <span>{String(value)}</span>;
  return (
    <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '4px 16px', margin: 0 }}>
      {Object.entries(value).map(([key, child]) => (
        <React.Fragment key={key}>
          <dt style={{ opacity: 0.6 }}>{key}</dt>
          <dd style={{ margin: 0 }}>
            <Fields value={child} />
          </dd>
        </React.Fragment>
      ))}
    </dl>
  );
}
`,
  },
  {
    id: 'blank',
    label: 'Blank',
    code: `import { useState } from 'react';

export default function Preview({ data }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'} the data</button>
      {open && <pre>{JSON.stringify(data, null, 2)}</pre>}
    </div>
  );
}
`,
  },
];

export const SAMPLE_DATA = `{
  "orders": [
    { "id": 1, "item": "Tea", "price": 4.5, "status": "delivered" },
    { "id": 2, "item": "Cake", "price": 6, "status": "on the way" },
    { "id": 3, "item": "Coffee", "price": 3.2, "status": "ordered" }
  ],
  "total": 3
}`;
