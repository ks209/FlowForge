import { CodeEditor } from '@/components/CodeEditor';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { formatJson, jsonProblem } from '@/lib/json';
import { KeyValueEditor } from './KeyValueEditor';

const TYPES = [
  ['NONE', 'No body'],
  ['JSON', 'JSON'],
  ['TEXT', 'Text'],
  ['FORM_URLENCODED', 'Form (URL-encoded)'],
  ['MULTIPART', 'Form data (multipart)'],
];

export function BodyEditor({ body, onChange }) {
  const set = (changes) => onChange({ ...body, ...changes });
  const isText = body.type === 'JSON' || body.type === 'TEXT';
  const problem = body.type === 'JSON' ? jsonProblem(body.text) : null;
  // Only text without variables can be reformatted.
  const formatted = body.type === 'JSON' ? formatJson(body.text) : null;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-3 px-4 py-2">
        <Select
          aria-label="Body type"
          className="w-48"
          value={body.type}
          onChange={(event) => set({ type: event.target.value })}
        >
          {TYPES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        {formatted !== null && formatted !== body.text && (
          <Button variant="ghost" onClick={() => set({ text: formatted })}>
            Format
          </Button>
        )}
        {problem && <p className="text-warning">{problem}</p>}
        {body.type === 'MULTIPART' && <p className="text-muted-foreground">Text fields only. Files are not supported yet.</p>}
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {isText && (
          <CodeEditor
            ariaLabel="Request body"
            language={body.type === 'JSON' ? 'json' : 'plaintext'}
            value={body.text}
            onChange={(text) => set({ text })}
          />
        )}
        {(body.type === 'FORM_URLENCODED' || body.type === 'MULTIPART') && (
          <div className="px-2 pb-2">
            <KeyValueEditor label="Form fields" rows={body.fields} onChange={(fields) => set({ fields })} />
          </div>
        )}
      </div>
    </div>
  );
}
