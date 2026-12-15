/** Datos observados de un intento. No derivar conocimiento de XP, nivel o aprobado. */
type Question = { q: string; opts: string[]; correct: number };
type Attempt = {
  correct?: number; total?: number; omitted?: number; comprehension?: number;
  score?: number; errors?: number; size?: number; wpm?: number; mode?: string;
};

export function wordCount(text: string): number {
  return text.match(/\S+/g)?.length ?? 0;
}

export function measuredWpm(words: number, seconds: number): number | undefined {
  if (!Number.isInteger(words) || words <= 0 || !Number.isFinite(seconds) || seconds <= 0) return;
  const speed = Math.round(60 * words / seconds);
  return Number.isSafeInteger(speed) && speed > 0 ? speed : undefined;
}

/** Aleatorizar una sola vez al crear el intento, no durante cada render. */
export function shuffleQuestions(questions: Question[], random = Math.random): Question[] {
  return questions.map(question => {
    const order = question.opts.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return { ...question, opts: order.map(i => question.opts[i]), correct: order.indexOf(question.correct) };
  });
}

/** Si la IA antigua devuelve la pregunta de relleno, mantener el banco local. */
export function validQuestions(value: unknown, count: number): value is Question[] {
  return Array.isArray(value) && count > 0 && value.length === count &&
    value.every(item => {
      if (!item || typeof item.q !== 'string' || !item.q.trim() ||
          !Array.isArray(item.opts) || item.opts.length !== 4 ||
          !Number.isInteger(item.correct) || item.correct < 0 || item.correct > 3) return false;
      const options = item.opts.map((v: unknown) => typeof v === 'string' ? v.trim().toLowerCase() : '');
      return !options.includes('') && new Set(options).size === 4 &&
        !options.every((s: string) => /^idea [a-d]$/.test(s));
    }) && new Set(value.map(q => q.q.trim().toLowerCase())).size === count;
}

export function summarizeAnswers(answers: readonly (boolean | null)[]) {
  const total = answers.length;
  const correct = answers.filter(x => x === true).length;
  const omitted = answers.filter(x => x === null).length;
  return { total, correct, omitted, comprehension: total && !omitted ? correct / total : undefined };
}

export function canPassQuiz({ correct, total, omitted = 0 }: Attempt): boolean {
  return omitted === 0 && total != null && Number.isInteger(total) && total > 0 &&
    correct != null && Number.isInteger(correct) && correct <= total &&
    correct >= Math.max(1, total - 1);
}

export function isFreePractice(mode: string | string[] | undefined): boolean {
  return Array.isArray(mode) ? mode.includes('free') : mode === 'free';
}

function ratio(n?: number): number | null {
  return n != null && Number.isFinite(n) && n >= 0 && n <= 1 ? n : null;
}

export function assess(exercise: string, raw: Attempt) {
  const { correct, total, omitted = 0, size, errors } = raw;
  const quiz = exercise === 'reading' || exercise === 'reading_test' ||
    exercise === 'freereading' || exercise === 'comprehension';
  const selfPaced = exercise === 'reading_test' || exercise === 'freereading' ||
    exercise === 'comprehension' || (exercise === 'reading' && raw.mode === 'free');
  const wpm = selfPaced && raw.wpm != null && Number.isFinite(raw.wpm) && raw.wpm > 0
    ? raw.wpm : null;
  let score: number | null = null;
  if (omitted === 0) {
    if (total != null || correct != null) {
      if (total != null && Number.isInteger(total) && total > 0 &&
          correct != null && Number.isInteger(correct)) score = ratio(correct / total);
    } else if (exercise === 'schulte' && size && size > 0 && errors != null && errors >= 0) {
      // Proporción de pulsaciones correctas, solo para una cuadrícula terminada.
      score = ratio(size ** 2 / (size ** 2 + errors));
    } else {
      score = ratio(quiz ? raw.comprehension : raw.score);
    }
  }
  return { score, comprehension: quiz ? score : null, wpm };
}
