import { motion } from 'framer-motion';
import { getCharacter } from '../data/characters';
import { CARD_THEMES } from '../data/cardThemes';
import type { CardDoc } from '../services/cardRepository';
import { Toy } from './Toys/Toy';

const RARITY_STYLE = {
  common: 'bg-beige',
  rare: 'bg-sky',
  legendary: 'bg-[linear-gradient(135deg,#fff1b8,#d4a531,#f9e7a1)]',
} as const;

/** Lightweight DOM version of a card for the gallery grid (no canvas). */
export function GalleryCard({ card }: { card: CardDoc }) {
  const c = getCharacter(card.characterId);
  const theme = CARD_THEMES[card.cardTheme];
  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.6, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="list-none"
    >
      <a
        href={`/card/${card.cardId}`}
        className="flex h-full flex-col items-center overflow-hidden rounded-3xl border-[3px] border-ink p-2 text-center shadow-[0_5px_0_#e2cfae]"
        style={{ background: `linear-gradient(180deg, ${theme.background.join(', ')})` }}
      >
        <span className={`self-end rounded-full border-2 border-ink px-2 text-[10px] font-bold tracking-wide ${RARITY_STYLE[card.rarity]}`}>
          {card.rarity.toUpperCase()}
        </span>
        <Toy id={card.characterId} className="w-3/4" />
        <span className="w-full rounded-2xl border-2 border-ink bg-[#fffdf6] px-1 py-1">
          <span className="block truncate font-display text-base font-semibold" data-testid="gallery-name">
            {card.displayName}
          </span>
          <span className="block truncate text-xs font-semibold text-ink/75">{c.name}</span>
        </span>
      </a>
    </motion.li>
  );
}
