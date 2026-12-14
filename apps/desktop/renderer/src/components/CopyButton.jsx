import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

/** Copies a text, and shows for a moment that it did. `name` is what the button calls a long one. */
export function CopyButton({ text, name = text }) {
  const [copied, setCopied] = useState(null);
  useEffect(() => {
    if (copied === null) return undefined;
    const timer = setTimeout(() => setCopied(null), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const done = copied === text;
  const label = done ? `Copied ${name}` : `Copy ${name}`;
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      title={label}
      aria-label={label}
      onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(text), () => setCopied(null))}
    >
      {done ? <Check className="text-success" /> : <Copy />}
    </Button>
  );
}
