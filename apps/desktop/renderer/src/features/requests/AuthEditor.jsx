import { SecretInput } from '@/components/SecretInput';
import { Input, Select } from '@/components/ui/input';

const TYPES = [
  ['NONE', 'No auth'],
  ['BEARER', 'Bearer token'],
  ['BASIC', 'Basic'],
  ['API_KEY', 'API key'],
];

/** Credentials on as few lines as they need. They are saved encrypted, unlike typed headers. */
export function AuthEditor({ auth, onChange }) {
  const set = (changes) => onChange({ ...auth, ...changes });
  const secret = (label, field) => (
    <div className="min-w-40 flex-1">
      <SecretInput
        aria-label={label}
        title={`${label}, saved encrypted`}
        placeholder={label}
        value={auth[field]}
        onChange={(value) => set({ [field]: value })}
      />
    </div>
  );
  const plain = (label, field) => (
    <Input
      aria-label={label}
      className="w-auto min-w-32 flex-1 font-mono text-xs"
      placeholder={label}
      value={auth[field]}
      onChange={(event) => set({ [field]: event.target.value })}
    />
  );

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Select
        aria-label="Auth type"
        className="w-34"
        value={auth.type}
        onChange={(event) => set({ type: event.target.value })}
      >
        {TYPES.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      {auth.type === 'BEARER' && secret('Token', 'token')}
      {auth.type === 'BASIC' && (
        <>
          {plain('Username', 'username')}
          {secret('Password', 'password')}
        </>
      )}
      {auth.type === 'API_KEY' && (
        <>
          {plain('Key name', 'keyName')}
          {secret('Key value', 'keyValue')}
          <Select aria-label="Send in" className="w-28" value={auth.keyIn} onChange={(event) => set({ keyIn: event.target.value })}>
            <option value="HEADER">Header</option>
            <option value="QUERY">Query</option>
          </Select>
        </>
      )}
    </div>
  );
}
