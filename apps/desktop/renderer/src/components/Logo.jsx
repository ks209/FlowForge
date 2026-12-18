import { useId } from 'react';

/** Reqo's mark: an R whose leg leaves its step as a request. The same drawing as build/icon.svg. */
export function Logo({ className, title = 'Reqo' }) {
  const id = useId();
  return (
    <svg viewBox="0 0 512 512" className={className} role="img" aria-label={title}>
      <defs>
        <linearGradient id={`${id}tile`} x1="64" y1="32" x2="448" y2="480" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#4f7cff" />
          <stop offset="0.55" stopColor="#2b5fe3" />
          <stop offset="1" stopColor="#6a3df0" />
        </linearGradient>
      </defs>
      <rect x="16" y="16" width="480" height="480" rx="112" fill={`url(#${id}tile)`} />
      <g fill="none" stroke="#fff" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round">
        <path d="M176 352 V152 H270 a72 72 0 0 1 0 144 H176" />
        <path d="M262 296 L326 360" />
      </g>
      <path d="M380 414 L300 400 L366 334 Z" fill="#fff" stroke="#fff" strokeWidth="22" strokeLinejoin="round" />
      <circle cx="176" cy="380" r="34" fill="#fff" />
      <circle cx="176" cy="380" r="14" fill="#2b5fe3" />
    </svg>
  );
}
