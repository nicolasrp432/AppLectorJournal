/* global __dirname */
// node --env-file=.env.ia scripts/compare-ai.cjs
// Compara modelos con las mismas tareas que usan las funciones de IA. Solo
// envía textos de la app, nunca datos de lectores. Consume cupo de Cloudflare.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(file) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const exports = {};
  new Function('exports', 'require', outputText)(exports, () => ({}));
  return exports;
}

const tasks = load('supabase/functions/_shared/tasks.ts');
const { PASSAGES } = load('constants/passages.ts');

function samples() {
  // Ocho textos repartidos por toda la lista, de distinta dificultad.
  const step = Math.floor(PASSAGES.length / 8);
  const texts = Array.from({ length: 8 }, (_, i) => PASSAGES[i * step].text);
  const rooms = ['Entrada', 'Cocina', 'Sala', 'Dormitorio', 'Oficina'];
  return [
    ...texts.map((text, i) => ({ name: `Preguntas ${i + 1}`, source: text, task: tasks.questionsTask(text, 3) })),
    ...texts.slice(0, 5).map((text, i) => ({ name: `Tarjetas ${i + 1}`, source: text, task: tasks.cardsTask(text) })),
    ...texts.slice(0, 4).map((text, i) => ({ name: `Análisis ${i + 1}`, source: text, task: tasks.analysisTask(text) })),
    ...['Las causas de la Revolución francesa', 'Las partes de una célula', 'Cómo preparar una entrevista']
      .map((topic) => ({ name: `Palacio: ${topic}`, source: topic, task: tasks.lociTask(topic, 'casa', rooms) })),
  ];
}

function providers(env) {
  const list = [];
  if (env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_AI_TOKEN) {
    const model = env.AI_TEXT_MODEL || '@cf/google/gemma-4-26b-a4b-it';
    list.push({ name: model, url: `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`, key: env.CLOUDFLARE_AI_TOKEN, model, extra: { chat_template_kwargs: { enable_thinking: false } } });
  }
  if (env.GEMINI_API_KEY) {
    const model = env.GEMINI_COMPARE_MODEL || 'gemini-3.5-flash-lite';
    list.push({ name: model, url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', key: env.GEMINI_API_KEY, model, extra: {} });
  }
  return list;
}

async function ask(provider, task) {
  const started = Date.now();
  try {
    const response = await fetch(provider.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${provider.key}` },
      body: JSON.stringify({
        model: provider.model,
        messages: [{ role: 'system', content: tasks.JSON_ONLY }, { role: 'user', content: task.prompt }],
        max_completion_tokens: task.maxTokens,
        response_format: { type: 'json_schema', json_schema: { name: 'respuesta', schema: task.schema } },
        ...provider.extra,
      }),
      signal: AbortSignal.timeout(60000),
    });
    const ms = Date.now() - started;
    if (!response.ok) return { ms, error: `HTTP ${response.status}` };
    const result = await response.json();
    const choice = result.choices?.[0];
    const usage = result.usage ?? {};
    const text = choice?.message?.content ?? '';
    const value = choice?.finish_reason === 'stop' ? task.read(tasks.parseJson(text)) : null;
    return { ms, usage, value, error: value ? '' : `Respuesta no válida (${choice?.finish_reason ?? 'sin motivo'})` };
  } catch (error) {
    return { ms: Date.now() - started, error: error.name };
  }
}

async function main() {
  const list = providers(process.env);
  if (!list.length) throw Error('Faltan CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_AI_TOKEN.');
  const cases = samples();
  const report = ['# Comparación de IA en español', '', 'Revisa a mano si la respuesta marcada es correcta, si hay datos inventados y si el español suena natural.', ''];
  const totals = list.map(() => ({ valid: 0, ms: 0, input: 0, output: 0 }));
  for (const { name, source, task } of cases) {
    report.push(`## ${name}`, '', `> ${source.replace(/\s+/g, ' ')}`, '');
    const results = await Promise.all(list.map((provider) => ask(provider, task)));
    for (const [i, provider] of list.entries()) {
      const result = results[i];
      const total = totals[i];
      total.valid += result.value ? 1 : 0;
      total.ms += result.ms;
      total.input += result.usage?.prompt_tokens ?? 0;
      total.output += result.usage?.completion_tokens ?? 0;
      report.push(`### ${provider.name} · ${(result.ms / 1000).toFixed(1)} s`, '',
        result.value ? '```json\n' + JSON.stringify(result.value, null, 2) + '\n```' : `**${result.error}**`, '');
      console.log(`${name} · ${provider.name} · ${result.error || 'válida'}`);
    }
  }
  const summary = list.map((provider, i) => {
    const t = totals[i];
    return `- ${provider.name}: ${t.valid} de ${cases.length} válidas, ${(t.ms / cases.length / 1000).toFixed(1)} s de media, ${t.input} tokens de entrada y ${t.output} de salida.`;
  });
  report.splice(4, 0, ...summary, '');
  fs.writeFileSync('comparacion-ia.md', report.join('\n'));
  console.log('\n' + summary.join('\n') + '\nDetalle en comparacion-ia.md');
}

module.exports = { samples, ask };
if (require.main === module) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
