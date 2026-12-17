import { useMemo } from 'react';
import { encode } from 'uqr';

/** Dark on light in both themes, as camera apps expect, with the quiet border they need around it. */
export function QrCode({ text, label, size = 176 }) {
  const { path, width } = useMemo(() => {
    const { data } = encode(text, { ecc: 'M', border: 3 });
    let d = '';
    data.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) d += `M${x} ${y}h1v1h-1z`;
      }),
    );
    return { path: d, width: data.length };
  }, [text]);
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${width} ${width}`}
      shapeRendering="crispEdges"
      className="shrink-0 rounded-md border"
    >
      <rect width={width} height={width} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
