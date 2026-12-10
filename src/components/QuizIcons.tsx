/** Small icons for quiz answers, drawn in the same ink stroke style as the toys. */
const P: Record<string, React.ReactNode> = {
  flag: <><path d="M10 40V8" /><path d="M10 9h22l-5 7 5 7H10" fill="#e8483b" /></>,
  bulb: <><path d="M24 6a11 11 0 0 0-6 20v5h12v-5a11 11 0 0 0-6-20z" fill="#ffd24a" /><path d="M19 37h10" /></>,
  bolt: <path d="M27 4 12 26h11l-3 18 16-24H25z" fill="#ffd24a" />,
  cloud: <><path d="M14 32a8 8 0 0 1 1-16 10 10 0 0 1 19 2 7 7 0 0 1 0 14z" fill="#e3f4fd" /><circle cx="14" cy="40" r="2" /><circle cx="22" cy="42" r="2" /></>,
  compass: <><circle cx="24" cy="24" r="17" fill="#fff6e5" /><path d="m30 18-4 10-10 4 4-10z" fill="#e8483b" /></>,
  planet: <><circle cx="24" cy="24" r="11" fill="#7cc6f2" /><ellipse cx="24" cy="24" rx="20" ry="6" transform="rotate(-20 24 24)" fill="none" /></>,
  road: <><path d="M16 42 21 6h6l5 36z" fill="#f1dfc4" /><path d="M24 12v5M24 23v5M24 34v4" /></>,
  puzzle: <path d="M8 14h10a4 4 0 1 1 8 0h10v10a4 4 0 1 0 0 8v8H8V32a4 4 0 1 0 0-8z" fill="#a8e0b5" />,
  heart: <path d="M24 40S7 30 7 18a8 8 0 0 1 17-3 8 8 0 0 1 17 3c0 12-17 22-17 22z" fill="#f4978e" />,
  star: <path d="m24 5 5.6 12 13 1.5-9.7 8.9 2.7 12.9L24 33.7 12.4 40.3l2.7-12.9-9.7-8.9 13-1.5z" fill="#ffd24a" />,
  sparkle: <><path d="M20 6c2 10 4 12 14 14-10 2-12 4-14 14-2-10-4-12-14-14 10-2 12-4 14-14z" fill="#d65fa0" /><path d="M36 30c1 4 2 5 6 6-4 1-5 2-6 6-1-4-2-5-6-6 4-1 5-2 6-6z" fill="#7cc6f2" /></>,
  leaf: <><path d="M10 38C8 18 22 8 40 8c0 18-10 32-30 30z" fill="#a8e0b5" /><path d="M10 38 30 18" /></>,
};

export function QuizIcon({ name, className = '' }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden fill="none" stroke="#5b3a29" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
      {P[name] ?? P.star}
    </svg>
  );
}
