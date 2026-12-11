// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANSWER_ADVANCE_MS } from '../../src/config/timing';
import type { AnswerKey } from '../../src/data/questions';
import { SessionProvider, useSession } from '../../src/hooks/useSession';

type Pending = { key: AnswerKey; progress: number } | null;
vi.mock('../../src/components/GestureControl', () => ({
  default: ({ onPick, onPending, onClose }: { onPick: (k: AnswerKey) => void; onPending: (p: Pending) => void; onClose: () => void }) => (
    <div data-testid="gesture-control">
      <button type="button" onClick={() => onPending({ key: 'B', progress: 0.5 })}>fake pending B</button>
      <button type="button" onClick={() => onPick('C')}>fake pick C</button>
      <button type="button" onClick={onClose}>fake close</button>
    </div>
  ),
}));

const { Flow } = await import('../../src/pages/Flow');

function StartAtQuiz() {
  const s = useSession();
  return s.step === 'home' ? <button onClick={s.start}>go</button> : <Flow />;
}
function renderQuiz() {
  render(
    <SessionProvider>
      <StartAtQuiz />
    </SessionProvider>,
  );
  fireEvent.click(screen.getByText('go'));
}
function setMedia(on: boolean) {
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: on ? { getUserMedia: () => Promise.reject(new Error('x')) } : undefined });
}
const toggle = () => screen.getByRole('button', { name: /answer with your hand/i });
async function turnOn() {
  await act(async () => {
    fireEvent.click(toggle());
  });
  await screen.findByTestId('gesture-control');
}

beforeEach(() => setMedia(true));
afterEach(() => {
  setMedia(false);
  vi.useRealTimers();
});

describe('hand-gesture answers on the quiz', () => {
  it('offers the toggle only where a camera API exists', () => {
    setMedia(false);
    renderQuiz();
    expect(screen.queryByRole('button', { name: /answer with your hand/i })).toBeNull();
  });

  it('loads the camera control only when switched on, and switches off again', async () => {
    renderQuiz();
    expect(screen.queryByTestId('gesture-control')).toBeNull();
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    await turnOn();
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(toggle());
    expect(screen.queryByTestId('gesture-control')).toBeNull();
  });

  it('shows the hold progress on the option the hand is pointing at', async () => {
    renderQuiz();
    await turnOn();
    fireEvent.click(screen.getByText('fake pending B'));
    const b = screen.getByRole('button', { name: /explore an unconventional solution/i });
    expect(within(b).getByTestId('gesture-ring')).toBeTruthy();
  });

  it('a gesture pick answers the question like a tap', async () => {
    renderQuiz();
    await turnOn();
    vi.useFakeTimers();
    fireEvent.click(screen.getByText('fake pick C'));
    expect(screen.getByRole('button', { name: /jump straight into action/i }).getAttribute('aria-pressed')).toBe('true');
    await act(() => vi.advanceTimersByTimeAsync(ANSWER_ADVANCE_MS));
    expect(screen.getByText(/ideal adventure/)).toBeTruthy();
  });

  it('closing the control from inside turns the toggle off', async () => {
    renderQuiz();
    await turnOn();
    fireEvent.click(screen.getByText('fake close'));
    expect(screen.queryByTestId('gesture-control')).toBeNull();
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
  });
});
