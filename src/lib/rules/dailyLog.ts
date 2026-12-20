import { isIsoDate, type IsoDate } from './dates';
import { medicineMaxLength, notesMaxLength } from './limits';

// The choices come from the PRD ("Calendar and logging").
export const bleedingLevels = ['spotting', 'light', 'medium', 'heavy'] as const;
export const painLevels = ['none', 'mild', 'medium', 'strong'] as const;
export const symptomList = [
  'cramps',
  'headache',
  'backPain',
  'breastPain',
  'tiredness',
  'bloating',
  'acne',
  'nausea',
] as const;
// PRD: one tap from five choices.
export const moods = ['happy', 'calm', 'anxious', 'sad', 'irritable'] as const;

export type Bleeding = (typeof bleedingLevels)[number];
export type Pain = (typeof painLevels)[number];
export type Symptom = (typeof symptomList)[number];
export type Mood = (typeof moods)[number];

// One day. null or empty means she did not log that part.
export type DailyLog = {
  date: IsoDate;
  bleeding: Bleeding | null;
  pain: Pain | null;
  symptoms: Symptom[];
  mood: Mood | null;
  medicine: string;
  notes: string;
};

export type DailyLogProblem =
  | 'dateInvalid'
  | 'dateInFuture'
  | 'valueInvalid'
  | 'medicineTooLong'
  | 'notesTooLong';

export function emptyLog(date: IsoDate): DailyLog {
  return { date, bleeding: null, pain: null, symptoms: [], mood: null, medicine: '', notes: '' };
}

const isOneOf = <T extends string>(list: readonly T[], v: unknown): v is T =>
  typeof v === 'string' && (list as readonly string[]).includes(v);

// Trims texts and keeps symptoms in the list order, once each.
export function tidyLog(log: DailyLog): DailyLog {
  return {
    ...log,
    symptoms: symptomList.filter((s) => log.symptoms.includes(s)),
    medicine: log.medicine.trim(),
    notes: log.notes.trim(),
  };
}

// Nothing logged: saving it means clearing the day.
export function isEmptyLog(log: DailyLog): boolean {
  const t = tidyLog(log);
  return !t.bleeding && !t.pain && t.symptoms.length === 0 && !t.mood && !t.medicine && !t.notes;
}

export function checkDailyLog(log: DailyLog, today: IsoDate): DailyLogProblem[] {
  if (!isIsoDate(log.date)) return ['dateInvalid'];
  const problems: DailyLogProblem[] = [];
  if (log.date > today) problems.push('dateInFuture');
  const valuesOk =
    (log.bleeding === null || isOneOf(bleedingLevels, log.bleeding)) &&
    (log.pain === null || isOneOf(painLevels, log.pain)) &&
    (log.mood === null || isOneOf(moods, log.mood)) &&
    log.symptoms.every((s) => isOneOf(symptomList, s));
  if (!valuesOk) problems.push('valueInvalid');
  if (log.medicine.trim().length > medicineMaxLength) problems.push('medicineTooLong');
  if (log.notes.trim().length > notesMaxLength) problems.push('notesTooLong');
  return problems;
}

// Reads a stored symptom list, dropping anything unknown.
export function parseSymptoms(stored: string): Symptom[] {
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? symptomList.filter((s) => value.includes(s)) : [];
  } catch {
    return [];
  }
}
