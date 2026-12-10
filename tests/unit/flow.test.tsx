// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANSWER_ADVANCE_MS, REVEAL_MS, SCREEN_TRANSITION_MS } from '../../src/config/timing';
import { SessionProvider, useSession } from '../../src/hooks/useSession';
import { Flow } from '../../src/pages/Flow';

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

const option = (label: string) => screen.getByRole('button', { name: new RegExp(label, 'i') });
// Framer Motion completes exits through promises, so flush microtasks while advancing.
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('quiz', () => {
  it('auto-advances ANSWER_ADVANCE_MS after a selection, not before', async () => {
    renderQuiz();
    expect(screen.getByText(/unexpected challenge/)).toBeTruthy();
    fireEvent.click(option('Jump straight into action'));
    await advance(ANSWER_ADVANCE_MS - 1);
    expect(screen.queryByText(/ideal adventure/)).toBeNull();
    await advance(1);
    expect(screen.getByText(/ideal adventure/)).toBeTruthy();
  });

  it('ignores a second tap while advancing', async () => {
    renderQuiz();
    fireEvent.click(option('Jump straight into action'));
    fireEvent.click(option('Take charge'));
    await advance(ANSWER_ADVANCE_MS);
    fireEvent.click(screen.getByRole('button', { name: /back/i }));
    expect(option('Jump straight into action').getAttribute('aria-pressed')).toBe('true');
    expect(option('Take charge').getAttribute('aria-pressed')).toBe('false');
  });

  it('keeps earlier answers when going back', async () => {
    renderQuiz();
    fireEvent.click(option('Think through every possibility'));
    await advance(ANSWER_ADVANCE_MS);
    fireEvent.click(screen.getByRole('button', { name: /back/i }));
    expect(screen.getByText(/unexpected challenge/)).toBeTruthy();
    expect(option('Think through every possibility').getAttribute('aria-pressed')).toBe('true');
  });

  it('shows progress for each question', async () => {
    renderQuiz();
    expect(screen.getByText('Question 1 of 3')).toBeTruthy();
  });

  it('keeps the session (and card id) across a reload', async () => {
    renderQuiz();
    fireEvent.click(option('Take charge'));
    await advance(ANSWER_ADVANCE_MS);
    const saved = JSON.parse(sessionStorage.getItem('wtay-session') ?? '{}');
    expect(saved.answers[0]).toBe('A');
    expect(saved.cardId).toMatch(/^[A-Za-z0-9_-]{10}$/);
  });
});

async function answerAll(labels: [string, string, string]) {
  for (const l of labels) {
    fireEvent.click(option(l));
    await advance(ANSWER_ADVANCE_MS);
  }
  // let the page transition (exit, then enter) finish
  await advance(SCREEN_TRANSITION_MS);
}

describe('reveal', () => {
  it('reveals the scored character and finishes after REVEAL_MS', async () => {
    renderQuiz();
    await answerAll(['Take charge', 'Leading a mission', 'Loyal and dependable']);
    expect(screen.getByText(/Tin Soldier|Rubber Duck/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /make it mine/i })).toBeNull();
    await advance(REVEAL_MS);
    expect(screen.getByRole('button', { name: /make it mine/i })).toBeTruthy();
  });

  it('skips to the end state with a tap', async () => {
    renderQuiz();
    await answerAll(['Jump straight into action', 'Going on a spontaneous road trip', 'Curious and imaginative']);
    fireEvent.click(screen.getByTestId('reveal'));
    expect(screen.getByRole('button', { name: /make it mine/i })).toBeTruthy();
    expect(screen.getByText('Kite')).toBeTruthy();
    for (const t of ['Confidence', 'Energy', 'Independence']) expect(screen.getByText(t)).toBeTruthy();
  });

  it('shows confetti normally but not under reduced motion', async () => {
    renderQuiz();
    await answerAll(['Take charge', 'Leading a mission', 'Loyal and dependable']);
    expect(screen.queryByTestId('confetti')).not.toBeNull();
  });

  it('hides confetti when the user prefers reduced motion', async () => {
    (globalThis as { reducedMotion?: boolean }).reducedMotion = true;
    renderQuiz();
    await answerAll(['Take charge', 'Leading a mission', 'Loyal and dependable']);
    expect(screen.queryByTestId('confetti')).toBeNull();
  });
});
