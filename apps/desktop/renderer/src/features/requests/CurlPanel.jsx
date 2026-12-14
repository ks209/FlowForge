import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { useStoredState } from '@/hooks/useStoredState';
import { generateCurl, SHELLS } from '@/lib/curl-generate';
import { createResolver } from '@/lib/variables';

/** The request as a cURL command, always up to date. `variables` come from the selected environment. */
export function CurlPanel({ definition, variables }) {
  const [storedShell, setShell] = useStoredState('flowforge.curl-shell');
  const shell = SHELLS.some(([id]) => id === storedShell) ? storedShell : 'bash';
  const [filled, setFilled] = useState(false);
  const [copy, setCopy] = useState(null); // { command, worked }, so the message goes away when the command changes
  const command = generateCurl(definition, shell, filled ? createResolver(variables) : undefined);
  const latestCopy = copy?.command === command ? copy : null;

  if (!definition.url.trim()) return <p className="p-4 text-muted-foreground">Enter a URL to get its cURL command.</p>;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <Select aria-label="Shell" className="w-40" value={shell} onChange={(event) => setShell(event.target.value)}>
          {SHELLS.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
        {variables.length > 0 && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="accent-primary"
              checked={filled}
              onChange={(event) => setFilled(event.target.checked)}
            />
            Fill in variables
          </label>
        )}
        <Button
          variant="outline"
          className="ml-auto"
          onClick={() =>
            navigator.clipboard.writeText(command).then(
              () => setCopy({ command, worked: true }),
              () => setCopy({ command, worked: false }),
            )
          }
        >
          {latestCopy?.worked ? <Check /> : <Copy />} {latestCopy?.worked ? 'Copied' : 'Copy'}
        </Button>
      </div>
      {latestCopy && !latestCopy.worked && (
        <p role="alert" className="px-4 pb-2 text-destructive">
          Copying did not work. Select the text instead.
        </p>
      )}
      {filled && <p className="px-4 pb-2 text-warning">This shows real values, including secrets.</p>}
      <pre
        aria-label="cURL command"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-auto px-4 pb-4 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap select-text"
      >
        {command}
      </pre>
    </div>
  );
}
