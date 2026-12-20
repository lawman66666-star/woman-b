import type { IsoDate } from './dates';
import { aiAgreementVersion, aiQuestionLength, aiQuestionsPerDay } from './limits';

export type AiSource = { title: string; url: string };
export type AiMessage = { id: number; askedAt: string; question: string; answer: string; sources: AiSource[] };
export type AiAgreement = { agreedAt: string; version: number };
export type AiUsage = { day: IsoDate | null; count: number };
export type QuestionProblem = 'tooShort' | 'tooLong';

export function checkQuestion(text: string): QuestionProblem | null {
  const length = text.trim().length;
  if (length < aiQuestionLength.min) return 'tooShort';
  if (length > aiQuestionLength.max) return 'tooLong';
  return null;
}

// She must agree again when the agreement text changes.
export const hasAgreed = (a: AiAgreement | null) => a !== null && a.version >= aiAgreementVersion;

// Questions left today. The count starts again each day, and deleting the history does not reset it.
export function questionsLeft(usage: AiUsage, today: IsoDate): number {
  const used = usage.day === today ? usage.count : 0;
  return Math.max(0, aiQuestionsPerDay - used);
}

export function afterQuestion(usage: AiUsage, today: IsoDate): AiUsage {
  return { day: today, count: (usage.day === today ? usage.count : 0) + 1 };
}

// Signs of danger in her own words (PRD: very heavy bleeding, strong pain, fainting, fever).
// When one is found the app shows the emergency message itself, before any answer.
const dangerWords = [
  // Arabic
  'نزيف شديد', 'نزيف حاد', 'نزيف غزير', 'نزيف كثير', 'ألم شديد', 'الم شديد', 'ألم قوي', 'الم قوي', 'ألم حاد', 'الم حاد',
  'إغماء', 'اغماء', 'أغمي', 'اغمي', 'دوخة شديدة', 'حرارة', 'حمى', 'حمّى', 'سخونة', 'فقدت الوعي',
  // English
  'heavy bleeding', 'bleeding a lot', 'soaking', 'severe pain', 'strong pain', 'very painful', 'unbearable',
  'faint', 'passed out', 'fever', 'high temperature',
];

const normalise = (text: string) => text.toLowerCase().replace(/[\u064B-\u0652]/g, ''); // drop Arabic vowel marks

export function hasDangerSign(text: string): boolean {
  const t = normalise(text);
  return dangerWords.some((w) => t.includes(normalise(w)));
}
