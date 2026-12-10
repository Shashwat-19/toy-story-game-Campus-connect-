export type AnswerKey = 'A' | 'B' | 'C' | 'D';
export type QuestionId = 'q1' | 'q2' | 'q3';

export interface QuizOption {
  key: AnswerKey;
  label: string;
  /** Key into components/QuizIcons. */
  icon: string;
}

export interface Question {
  id: QuestionId;
  text: string;
  options: [QuizOption, QuizOption, QuizOption, QuizOption];
}

export const ANSWER_KEYS: readonly AnswerKey[] = ['A', 'B', 'C', 'D'];

export const QUESTIONS: readonly [Question, Question, Question] = [
  {
    id: 'q1',
    text: 'Your team is facing an unexpected challenge. What do you do?',
    options: [
      { key: 'A', label: 'Take charge and organise everyone', icon: 'flag' },
      { key: 'B', label: 'Explore an unconventional solution', icon: 'bulb' },
      { key: 'C', label: 'Jump straight into action', icon: 'bolt' },
      { key: 'D', label: 'Think through every possibility', icon: 'cloud' },
    ],
  },
  {
    id: 'q2',
    text: 'Choose your ideal adventure.',
    options: [
      { key: 'A', label: 'Leading a mission', icon: 'compass' },
      { key: 'B', label: 'Exploring outer space', icon: 'planet' },
      { key: 'C', label: 'Going on a spontaneous road trip', icon: 'road' },
      { key: 'D', label: 'Solving a mysterious puzzle', icon: 'puzzle' },
    ],
  },
  {
    id: 'q3',
    text: 'What describes you best?',
    options: [
      { key: 'A', label: 'Loyal and dependable', icon: 'heart' },
      { key: 'B', label: 'Bold and independent', icon: 'star' },
      { key: 'C', label: 'Curious and imaginative', icon: 'sparkle' },
      { key: 'D', label: 'Calm, logical and thoughtful', icon: 'leaf' },
    ],
  },
];
