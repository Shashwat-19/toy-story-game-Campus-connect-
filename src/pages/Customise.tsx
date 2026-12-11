import { CardCustomizer } from '../components/CardCustomizer';
import { CharacterCard } from '../components/CharacterCard';
import { TiltCard } from '../components/TiltCard';
import { useCardData } from '../hooks/useCardData';
import { useSession } from '../hooks/useSession';

export function Customise() {
  const s = useSession();
  const data = useCardData('preview');
  if (!data) return null;
  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-4xl content-center items-center gap-4 px-4 pt-[max(env(safe-area-inset-top),16px)] pb-8 md:grid-cols-2">
      <TiltCard className="mx-auto w-full max-w-[min(72%,30dvh)] md:max-w-sm" max={8}>
        <CharacterCard data={data} debounceMs={100} />
      </TiltCard>
      <div className="flex flex-col gap-3">
        <h2 className="title-3d text-center text-3xl md:text-left md:text-4xl">Make it yours</h2>
        <CardCustomizer
          name={s.name}
          theme={s.theme}
          optIn={s.optIn}
          onChange={s.setCustom}
          onSubmit={(clean) => {
            s.setCustom({ name: clean });
            s.toCard();
          }}
        />
      </div>
    </div>
  );
}
