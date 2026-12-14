import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const EMPTY = { name: '', value: '', enabled: true };

/** Edits a list of rows. The empty last row is not part of the list until something is typed in it. */
export function KeyValueEditor({ label, rows, onChange }) {
  const update = (index, changes) => {
    const next = [...rows];
    next[index] = { ...(rows[index] ?? EMPTY), ...changes };
    onChange(next);
  };

  return (
    <table aria-label={label} className="w-full table-fixed">
      {/* The hidden heading row cannot set the widths. */}
      <colgroup>
        <col className="w-9" />
        <col className="w-2/5" />
        <col />
        <col className="w-9" />
      </colgroup>
      <thead className="sr-only">
        <tr>
          <th>Enabled</th>
          <th>Name</th>
          <th>Value</th>
          <th>Remove</th>
        </tr>
      </thead>
      <tbody>
        {[...rows, EMPTY].map((row, index) => {
          const extra = index === rows.length;
          const number = index + 1;
          return (
            // Rows have no identity of their own, and the index keeps focus when the last row becomes real.
            <tr key={index} className={row.enabled ? undefined : 'opacity-50'}>
              <td className="w-9 py-0.5 text-center">
                {!extra && (
                  <input
                    type="checkbox"
                    className="align-middle accent-primary"
                    aria-label={`Use row ${number}`}
                    checked={row.enabled}
                    onChange={(event) => update(index, { enabled: event.target.checked })}
                  />
                )}
              </td>
              <td className="py-0.5 pr-1.5">
                <Input
                  className="font-mono text-xs"
                  aria-label={`Name ${number}`}
                  placeholder={extra ? 'Name' : undefined}
                  value={row.name}
                  onChange={(event) => update(index, { name: event.target.value })}
                />
              </td>
              <td className="py-0.5">
                <Input
                  className="font-mono text-xs"
                  aria-label={`Value ${number}`}
                  placeholder={extra ? 'Value' : undefined}
                  value={row.value}
                  onChange={(event) => update(index, { value: event.target.value })}
                />
              </td>
              <td className="w-9 py-0.5 text-center">
                {!extra && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove row ${number}`}
                    onClick={() => onChange(rows.filter((_, i) => i !== index))}
                  >
                    <X />
                  </Button>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
