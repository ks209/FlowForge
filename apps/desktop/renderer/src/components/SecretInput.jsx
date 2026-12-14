import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** A hidden value that can be revealed. A null value means the stored one could not be decrypted. */
export function SecretInput({ value, onChange, className, placeholder, ...props }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input
        {...props}
        type={shown ? 'text' : 'password'}
        autoComplete="off"
        className={`pr-9 font-mono text-xs ${className ?? ''}`}
        placeholder={value === null ? 'The saved value cannot be read. Enter it again.' : placeholder}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
      />
      <Button
        variant="ghost"
        size="icon-sm"
        className="absolute top-1 right-1 text-muted-foreground"
        aria-label={shown ? 'Hide value' : 'Show value'}
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
      >
        {shown ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  );
}
