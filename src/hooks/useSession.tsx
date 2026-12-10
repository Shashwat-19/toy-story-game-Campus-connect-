import { nanoid } from 'nanoid';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isCharacterId } from '../data/characters';
import { DEFAULT_THEME, isThemeId, type ThemeId } from '../data/cardThemes';
import { ANSWER_KEYS, type AnswerKey } from '../data/questions';
import { score, type Answers, type ScoreResult } from '../services/scoringEngine';

export type Step = 'home' | 'quiz' | 'reveal' | 'customise' | 'card';
export type Mode = 'kiosk' | 'phone';

interface SessionData {
  step: Step;
  qIndex: number;
  answers: (AnswerKey | null)[];
  result: ScoreResult | null;
  /** Generated once per session, before any write attempt, so retries reuse it. */
  cardId: string | null;
  name: string;
  theme: ThemeId;
  optIn: boolean;
}

export interface Session extends SessionData {
  mode: Mode;
  start(): void;
  answer(key: AnswerKey): void;
  /** Move to the next question, or to the reveal after the last one. */
  advance(): void;
  back(): void;
  toCustomise(): void;
  setCustom(patch: Partial<Pick<SessionData, 'name' | 'theme' | 'optIn'>>): void;
  toCard(): void;
  reset(): void;
}

const KEY = 'wtay-session';
const MODE_KEY = 'wtay-mode';
const STEPS: readonly Step[] = ['home', 'quiz', 'reveal', 'customise', 'card'];

const initial = (): SessionData => ({
  step: 'home',
  qIndex: 0,
  answers: [null, null, null],
  result: null,
  cardId: null,
  name: '',
  theme: DEFAULT_THEME,
  optIn: false,
});

/** Restores a saved session, falling back to a fresh one if anything looks off. */
function restore(): SessionData {
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Partial<SessionData> | null;
    if (!raw || !STEPS.includes(raw.step as Step)) return initial();
    const answers = Array.isArray(raw.answers) && raw.answers.length === 3 ? raw.answers : null;
    if (!answers || !answers.every((a) => a === null || ANSWER_KEYS.includes(a as AnswerKey))) return initial();
    const complete = answers.every((a) => a !== null);
    const result = complete ? score(answers as Answers) : null;
    if (raw.step !== 'home' && raw.step !== 'quiz' && (!result || !isCharacterId(result.characterId))) return initial();
    return {
      step: raw.step as Step,
      qIndex: Math.min(2, Math.max(0, Number(raw.qIndex) || 0)),
      answers,
      result,
      cardId: typeof raw.cardId === 'string' && /^[A-Za-z0-9_-]{10}$/.test(raw.cardId) ? raw.cardId : null,
      name: typeof raw.name === 'string' ? raw.name.slice(0, 40) : '',
      theme: isThemeId(raw.theme) ? raw.theme : DEFAULT_THEME,
      optIn: raw.optIn === true,
    };
  } catch {
    return initial();
  }
}

function readMode(): Mode {
  const fromUrl = new URLSearchParams(window.location.search).get('mode');
  if (fromUrl === 'kiosk' || fromUrl === 'phone') {
    sessionStorage.setItem(MODE_KEY, fromUrl);
    return fromUrl;
  }
  return sessionStorage.getItem(MODE_KEY) === 'kiosk' ? 'kiosk' : 'phone';
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [mode] = useState<Mode>(readMode);
  const [data, setData] = useState<SessionData>(restore);

  useEffect(() => {
    sessionStorage.setItem(KEY, JSON.stringify(data));
  }, [data]);

  const start = useCallback(() => setData({ ...initial(), step: 'quiz', cardId: nanoid(10) }), []);
  const answer = useCallback(
    (key: AnswerKey) =>
      setData((d) => {
        const answers = [...d.answers];
        answers[d.qIndex] = key;
        return { ...d, answers };
      }),
    [],
  );
  const advance = useCallback(
    () =>
      setData((d) => {
        if (d.answers[d.qIndex] === null) return d;
        if (d.qIndex < 2) return { ...d, qIndex: d.qIndex + 1 };
        return { ...d, step: 'reveal', result: score(d.answers as Answers) };
      }),
    [],
  );
  const back = useCallback(
    () => setData((d) => (d.qIndex > 0 ? { ...d, qIndex: d.qIndex - 1 } : { ...d, step: 'home' })),
    [],
  );
  const toCustomise = useCallback(() => setData((d) => (d.result ? { ...d, step: 'customise' } : d)), []);
  const setCustom = useCallback((patch: Partial<Pick<SessionData, 'name' | 'theme' | 'optIn'>>) => setData((d) => ({ ...d, ...patch })), []);
  const toCard = useCallback(() => setData((d) => (d.result && d.cardId ? { ...d, step: 'card' } : d)), []);
  const reset = useCallback(() => setData(initial()), []);

  const value = useMemo<Session>(
    () => ({ ...data, mode, start, answer, advance, back, toCustomise, setCustom, toCard, reset }),
    [data, mode, start, answer, advance, back, toCustomise, setCustom, toCard, reset],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession must be used inside <SessionProvider>');
  return s;
}
