import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function Navbar({ right }: { right?: ReactNode }) {
  return (
    <header className="flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),12px)] pb-2">
      <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
        <img src="/favicon.svg" alt="" width={28} height={28} />
        Toy Universe
      </Link>
      {right}
    </header>
  );
}
