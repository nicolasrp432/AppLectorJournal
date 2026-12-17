import { EXERCISES } from '../../constants/exercises';
import { QUESTS } from '../../constants/quests';
import { parseTutorPayload, tutorReply } from '../../supabase/functions/ai-chat/tutor';
import { strategies, tutorError, tutorRequest } from '../tutor';

const request = tutorRequest('audio', 'lab', 'Ordenar los hechos', 'Laboratorio', [], '¿Cómo empiezo?');

describe('Tutor de lectura', () => {
  it('ofrece una estrategia, una comprobación y contexto específico para los 16 retos', () => {
    const ids = [...Object.keys(EXERCISES), ...QUESTS.map(q => q.id)];
    const prompts = new Set(ids.map(id => {
      const [hint, check] = strategies[id];
      expect(hint.length > 10 && check.includes('¿')).toBe(true);
      const body = parseTutorPayload({ ...request, context: { exerciseId: id, step: 'lab' } });
      const prompt = body?.systemInstruction.parts[0].text ?? '';
      expect(prompt.includes('Práctica adicional')).toBe(true);
      return prompt;
    }));
    expect(prompts.size).toBe(ids.length);
    expect(prompts.size).toBe(16);
  });

  it('envía hasta tres turnos y la pregunta sin mezclar el borrador ni el relato', () => {
    const turns = Array.from({ length: 5 }, (_, i) => ({question: 'Q' + i, reply: 'R' + i, draft: 'privado'}));
    for (const q of QUESTS) {
      const body = tutorRequest(q.id, 'recall', q.skill, 'Recuerdo', turns, ' ¿Una pista? ');
      expect(body.messages.map(m => m.text)).toEqual(['Q2','R2','Q3','R3','Q4','R4','¿Una pista?']);
      expect(JSON.stringify(body).includes(q.story)).toBe(false);
      expect(JSON.stringify(body).includes('privado')).toBe(false);
      expect(parseTutorPayload(body)?.contents.map(m => m.role)).toEqual(['user','model','user','model','user','model','user']);
    }
  });

  it('acepta el historial clásico largo sin enviar al modelo los turnos antiguos', () => {
    const messages = Array.from({length: 11}, (_, i) => ({
      role: i % 2 ? 'assistant' : 'user', text: 'mensaje ' + i,
    }));
    for (const context of [null, {exerciseId: 'reading'}]) {
      const result = parseTutorPayload({messages, context});
      expect(result?.contents.map(m => m.parts[0].text)).toEqual(messages.slice(-7).map(m => m.text));
    }
    expect(parseTutorPayload({...request, messages})).toBeNull();
    expect(parseTutorPayload({messages: messages.slice(0, -1)})).toBeNull();
    expect(parseTutorPayload({messages: [...messages.slice(0, -1), {role:'system', text:'x'}]})).toBeNull();
  });

  it('ignora campos no fiables del cliente para construir las instrucciones del sistema', () => {
    const context = {...request.context, step:'privado', exerciseTitle:'privado', exerciseId:'constructor'};
    const body = parseTutorPayload({ ...request, context });
    expect(body?.systemInstruction.parts[0].text.includes('privado')).toBe(false);
    expect(body?.contents[0].parts[0].text).toBe('¿Cómo empiezo?');
  });

  it('rechaza roles erróneos, mensajes vacíos e historiales excesivos', () => {
    const msg = request.messages[0];
    for (const messages of [[], [null], [{...msg,text:' '}], [{...msg,text:'a'.repeat(601)}],
      [{...msg,role:'system'}], [msg,msg], [msg,msg,msg], Array(9).fill(msg)]) {
      expect(parseTutorPayload({...request, messages})).toBeNull();
    }
  });

  it('admite solo respuestas completas y excluye las partes internas del modelo', () => {
    const content = {parts:[{thought:true,text:'oculto'},{text:'Una '},{text:'pista'}]};
    expect(tutorReply({candidates:[{finishReason:'STOP',content}]})).toBe('Una pista');
    expect(tutorReply({candidates:[{finishReason:'MAX_TOKENS',content}]})).toBeNull();
    expect(tutorReply({candidates:[]})).toBeNull();
    expect(tutorReply(null)).toBeNull();
  });

  it('traduce errores de sesión y cuota sin exponer los detalles técnicos', () => {
    const error = (code:number) => tutorError(new Error('Edge Function falló con estado ' + code + ': privado'));
    expect(error(401).includes('sesión')).toBe(true);
    expect(error(429).includes('límite')).toBe(true);
    expect(error(500).includes('privado')).toBe(false);
    expect(tutorError(new Error('timeout')).includes('conectar')).toBe(true);
  });
});
