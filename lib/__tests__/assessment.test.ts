import {
  assess, canPassQuiz, isFreePractice, measuredWpm, shuffleQuestions,
  summarizeAnswers, validQuestions, wordCount,
} from '../assessment';

const sample = { q: '¿Qué ocurrió?', opts: ['Norte', 'Este', 'Sur', 'Oeste'], correct: 0 };

describe('Resultados de lectura y memoria', () => {
  it('cero de una no aprueba, ni se redondea a una nota mínima', () => {
    const raw = summarizeAnswers([false]);
    expect(canPassQuiz(raw)).toBe(false);
    expect(assess('comprehension', raw).score).toBe(0);
    expect(assess('comprehension', raw).comprehension).toBe(0);
  });

  it('conserva las proporciones, incluso en los intentos suspendidos', () => {
    expect(assess('comprehension', { correct: 1, total: 3 }).score).toBe(1 / 3);
    expect(assess('comprehension', { correct: 3, total: 3 }).comprehension).toBe(1);
    expect(assess('loci', { correct: 4, total: 5 }).score).toBe(0.8);
    expect(assess('loci', { correct: 4, total: 5 }).comprehension).toBeNull();
    expect(assess('boss', { score: 0.63 }).score).toBe(0.63);
    expect(assess('schulte', { errors: 1, size: 3 }).score).toBe(0.9);
  });

  it('omite una pregunta sin regalar puntos ni certificar el intento', () => {
    const raw = summarizeAnswers([true, null, true]);
    expect(raw.correct).toBe(2);
    expect(raw.omitted).toBe(1);
    expect(canPassQuiz(raw)).toBe(false);
    expect(assess('comprehension', raw).score).toBeNull();
    expect(assess('comprehension', raw).comprehension).toBeNull();
  });

  it('rechaza resultados sin preguntas o imposibles', () => {
    expect(canPassQuiz({ correct: 0, total: 0 })).toBe(false);
    expect(assess('reading', { total: 0, correct: 0 }).score).toBeNull();
    expect(assess('reading', { total: 3, correct: 4 }).score).toBeNull();
    expect(assess('reading', { comprehension: NaN }).score).toBeNull();
  });

  it('distingue el ritmo configurado del observado', () => {
    expect(assess('reading', { wpm: 700, mode: 'rsvp' }).wpm).toBeNull();
    expect(assess('freereading', { wpm: 245, mode: 'free' }).wpm).toBe(245);
    expect(assess('reading_test', { wpm: 180 }).wpm).toBe(180);
    expect(assess('reading_test', { wpm: Infinity }).wpm).toBeNull();
  });

  it('cuenta el texto mostrado, sin valores iniciales ficticios', () => {
    expect(wordCount('   Uno  dos\n tres  ')).toBe(3);
    expect(wordCount('  ')).toBe(0);
    expect(measuredWpm(118, 30)).toBe(236);
    expect(measuredWpm(118, 0)).toBeUndefined();
  });

  it('baraja las opciones conservando la clave y la ficha original', () => {
    const [item] = shuffleQuestions([sample], () => 0);
    expect(item.correct).toBe(3);
    expect(item.opts[item.correct]).toBe('Norte');
    expect(sample.opts[0]).toBe('Norte');
  });

  it('acepta preguntas válidas y descarta rellenos o índices fuera de rango', () => {
    expect(validQuestions([sample], 1)).toBe(true);
    expect(validQuestions([sample], 3)).toBe(false);
    expect(validQuestions([{ ...sample, correct: 4 }], 1)).toBe(false);
    expect(validQuestions([{ ...sample, opts: ['Idea A', 'Idea B', 'Idea C', 'Idea D'] }], 1)).toBe(false);
    expect(validQuestions([sample, sample], 2)).toBe(false);
  });

  it('reconoce el parámetro de práctica sin confundirlo con una sesión normal', () => {
    expect(isFreePractice('free')).toBe(true);
    expect(isFreePractice(['free'])).toBe(true);
    expect(isFreePractice(undefined)).toBe(false);
  });
});
