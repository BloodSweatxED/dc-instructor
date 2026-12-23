// Simple pictures that sit beside a short line of text. 48 by 48.
const WOMB = <path d="M15 15C11 11 6 12 4 19M33 15c4-4 9-3 11 4M15 15h18c0 9-5 12-5 18v10h-8V33c0-6-5-9-5-18z" />;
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
  drink: <><path d="M11 6h26l-4 36H15z" /><path d="M13 18c4-3 7 3 11 0s7-3 11 0l-3 21H16z" fill="currentColor" stroke="none" opacity=".45" /></>,
  strain: <><path d="M6 16h36L28 34h-8z" /><path d="M14 20h.1M21 20h.1M28 20h.1M34 20h.1M18 26h.1M24 26h.1M30 26h.1" strokeWidth="3.6" /><path d="M24 38v5" /><circle cx="24" cy="9" r="3.5" fill="currentColor" /></>,
  pill: <><rect x="3" y="16" width="42" height="17" rx="8.5" transform="rotate(-35 24 24.5)" /><path d="m19 17.5 10 14" /></>,
  relax: <><path d="M17 4c0 9-7 11-7 20s7 11 7 20M31 4c0 9 7 11 7 20s-7 11-7 20" /><path d="M24 12v24M19 31l5 5 5-5" /></>,
  fever: <><path d="M19 8a5 5 0 0 1 10 0v19a9 9 0 1 1-10 0z" /><path d="M24 15v20" /><circle cx="24" cy="35" r="4" fill="currentColor" /><path d="M35 9h7M35 16h5M35 23h7" /></>,
  vomit: <><circle cx="19" cy="17" r="12" /><path d="M13 13l4 2-4 2M25 13l-4 2 4 2" strokeWidth="2.2" /><ellipse cx="20" cy="24" rx="3.5" ry="2.5" /><path d="M24 27c6 1 9 5 9 10M22 30c3 2 5 5 5 9" /><path d="M22 43h18" /></>,
  noPee: <><path d="M24 11c6 8 9 12 9 17a9 9 0 0 1-18 0c0-5 3-9 9-17z" /><circle cx="24" cy="24" r="20" /><path d="m10 10 28 28" /></>,
  twoDays: <><rect x="6" y="9" width="36" height="33" rx="4" /><path d="M6 18h36M15 5v8M33 5v8" /><path d="M19 26c1-4 10-4 10 1 0 4-7 6-10 10h11" strokeWidth="3.2" /></>,
  hospital: <><path d="M7 43V14h34v29zM3 43h42" /><path d="M24 19v12M18 25h12" strokeWidth="3.6" /><path d="M20 43v-7h8v7M17 14V7h14v7" /></>,
  fine: <><circle cx="24" cy="24" r="19" /><path d="M15 28c4 7 14 7 18 0" /><path d="M17 18h.1M31 18h.1" strokeWidth="5" /></>,
  belly: <><path d="M12 4c4 9 0 15 0 22s3 11 3 18M36 4c-4 9 0 15 0 22s-3 11-3 18" /><path d="m26 15-6 10h8l-6 11" strokeWidth="3.4" /></>,
  shoulder: <><path d="M17 4v8c0 5-13 4-13 16v16M31 4v8c0 5 13 4 13 16v16M13 30v14M35 30v14" /><path d="M36 6l2 5M43 9l-3 4M29 18l5 4" strokeWidth="3.4" /></>,
  faint: <><path d="M5 40h38" /><circle cx="11" cy="31" r="5" /><path d="M18 34h15c4 0 6 2 8 5" /><path d="M20 20c0-5 8-5 8 0s-10 5-10-2c0-9 15-9 15 2" /></>,
  bleed: <><rect x="14" y="4" width="20" height="40" rx="10" /><path d="M14 18c-6-2-8 1-8 5s2 6 8 5M34 18c6-2 8 1 8 5s-2 6-8 5" /><path d="M24 15c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z" fill="currentColor" stroke="none" /></>,
  bed: <><path d="M4 12v28M4 34h40v6M44 34v-5c0-4-3-6-7-6H19v11" /><circle cx="11.5" cy="26" r="4" /><path d="M30 7h8l-8 8h8" /></>,
  early: <>{WOMB}<circle cx="24" cy="18" r="2.2" fill="currentColor" stroke="none" /><path d="M24 9V4M31 11l3-4M17 11l-3-4" strokeWidth="2.2" /></>,
  ending: <>{WOMB}<path d="M24 16v17M19.5 29l4.5 4.5 4.5-4.5" /></>,
  outside: <>{WOMB}<circle cx="7.5" cy="16" r="4.5" fill="currentColor" /></>,
  calf: <><path d="M20 4c-7 9-9 17-2 28v11M34 4c0 12-1 20-3 27v12" /><path d="M11 10c-3 5-3 11 0 16M5 13c-1 4-1 7 0 10" /></>,
};

export default function Icon({ name }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </svg>
  );
}
