// Simple pictures that sit beside a short line of text. 48 by 48.
const PATHS = {
  towel: <><path d="M8 12h32v26c-4 3-7-1-11 1s-6-2-10 0-7 1-11-1z" /><path d="M8 19h32M8 24h32" /></>,
  clock: <><circle cx="24" cy="25" r="16" /><path d="M24 25V9" /><path d="M24 25 37.9 33" /><path d="M24 25V11a14 14 0 0 1 12.1 21z" fill="currentColor" stroke="none" opacity=".45" /></>,
  pillow: <><path d="M5 37c3-3 3-8 0-11 6 2 32 2 38 0-3 3-3 8 0 11-6-2-32-2-38 0z" /><path d="M3 21h27c3 0 4-2 4-5V9c0-3 5-3 5 0v12c0 3-1 5-3 5" /></>,
  brace: <><path d="M17 5v20c0 4-6 6-6 12v4h26c3 0 4-6-1-8l-7-4V5" /><path d="M17 10h12v17l-9 9M17 25l14 12" strokeWidth="4" /></>,
  crutches: <><path d="M9 6h10M29 6h10M14 6l1 16 1 21M34 6l-1 16-1 21M10 20h9M29 20h9" /><path d="M13 43h6M29 43h6" strokeWidth="4" /></>,
  step: <><path d="M17 5v18c0 4-6 5-6 11v3h26c3 0 3-5-1-7l-8-4V5" /><path d="M6 43h36" /></>,
  noStep: <><path d="M19 9v13c0 4-5 4-5 9v3h20c3 0 3-4-1-5l-6-4V9" /><circle cx="24" cy="24" r="20" /><path d="m10 10 28 28" /></>,
  doctor: <><circle cx="24" cy="12" r="7" /><path d="M8 43v-6c0-8 6-12 16-12s16 4 16 12v6" /><path d="M24 31v9M19.5 35.5h9" strokeWidth="3.5" /></>,
  toes: <><path d="M14 43c-3-8-4-14-3-21M37 43c2-6 3-11 2-16" /><rect x="9" y="7" width="9" height="15" rx="4.5" /><rect x="20" y="10" width="6" height="12" rx="3" /><rect x="28" y="13" width="5" height="10" rx="2.5" /><rect x="35" y="17" width="5" height="9" rx="2.5" /></>,
  worse: <><path d="M6 38 18 27l7 6 15-20" /><path d="M29 12h12v12" /></>,
  calf: <><path d="M20 4c-7 9-9 17-2 28v11M34 4c0 12-1 20-3 27v12" /><path d="M11 10c-3 5-3 11 0 16M5 13c-1 4-1 7 0 10" /></>,
};

export default function Icon({ name }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </svg>
  );
}
