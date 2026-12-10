import { CharacterReveal } from '../components/CharacterReveal';
import { getCharacter } from '../data/characters';
import { useSession } from '../hooks/useSession';

export function Result() {
  const s = useSession();
  if (!s.result) return null;
  return <CharacterReveal character={getCharacter(s.result.characterId)} onContinue={s.toCustomise} />;
}
