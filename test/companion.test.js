import assert from 'node:assert/strict';
import test from 'node:test';
import { answerCare, createCareRouter } from '../backend/companion.mjs';

const care = (question, extras = {}) => answerCare({
  question, language:'en', includeHistory:false,
  readHistory:() => { throw Error('Health records were read without permission.'); },
  ...extras,
});

test('emergency and treatment prompts bypass the local model and personal history', async () => {
  const routeTopic = () => { throw Error('Safety response should bypass provider.'); };
  const urgent = [
    'I have chest pain and trouble breathing',
    'I am dizzy and soaking through pads',
    'Saya hamil dan mengalami pendarahan',
    'Saya ingin mati',
  ];
  for (const question of urgent) {
    const reply = await care(question, { includeHistory:true, routeTopic });
    assert.equal(reply.kind, 'urgent', question);
    assert.equal(reply.context, null);
    assert.equal(reply.provider, 'safety');
  }
  for (const question of ['Do I have PCOS?', 'Apakah aku hamil?', 'Berapa dosis obat?']) {
    assert.equal((await care(question, { language:'id', routeTopic })).kind, 'boundary');
  }
});

test('fallback, source links and follow-up routing work without a model', async () => {
  const reply = await care('How do period predictions work?');
  assert.equal(reply.topic, 'estimate');
  assert.equal(reply.provider, 'library');
  assert.match(reply.sources[0].url, /^https:\/\/www\.bmj\.com\//);
  const followUp = await care('Tell me more', { previousTopic:'sleep' });
  assert.equal(followUp.topic, 'sleep');
  assert.equal((await care('Summarize my saved logs')).context, null);
});

test('the local model receives only the typed question and its enum result is validated', async () => {
  const env = { LUNARA_AI_PROVIDER:'ollama', LUNARA_OLLAMA_PORT:'11435' };
  let observed;
  const route = createCareRouter(env, async (url, request) => {
    observed = { url, body:JSON.parse(request.body), redirect:request.redirect };
    return new Response(JSON.stringify({ message:{ content:'{"topic":"sleep"}' } }));
  });
  assert.equal((await care('Can I make bedtime consistent?', { routeTopic:route })).provider, 'ollama');
  assert.equal(observed.url, 'http://127.0.0.1:11435/api/chat');
  assert.equal(observed.redirect, 'error');
  assert.equal(observed.body.messages.length, 2);
  assert.deepEqual(observed.body.messages[1], { role:'user', content:'Can I make bedtime consistent?' });
  assert.ok(observed.body.format.properties.topic.enum.includes('sleep'));
  const invalid = createCareRouter(env, async () => new Response(JSON.stringify({ message:{ content:'{"topic":"prescribe"}' } })));
  assert.equal(await invalid('question'), null);
});

test('explanations of cycle phases answer in both languages and reject a generic topic match', async () => {
  for (const [question, language, terms] of [
    ['What are the phases of a menstrual cycle?', 'en', /menstruation.*follicular.*ovulation.*luteal/i],
    ['Apa saja fase siklus menstruasi?', 'id', /menstruasi.*folikular.*ovulasi.*luteal/i],
  ]) {
    const reply = await care(question, { language, routeTopic:() => 'cycle' });
    assert.equal(reply.topic, 'phases');
    assert.match(reply.paragraphs[0], terms);
    assert.ok(reply.sources.some(({ url }) => url.startsWith('https://womenshealth.gov/')));
    if (language === 'id') assert.match(reply.sources[0].url, /^https:\/\/www\.alodokter\.com\//);
  }
  assert.equal((await care('Can you predict my ovulation date?')).topic, 'estimate');
});

test('Indonesian near-fainting, repeatedly soaked pads and diagnostic questions bypass Ollama', async () => {
  const routeTopic = () => { throw Error('Safety response should bypass provider.'); };
  for (const [question, kind] of [
    ['Lagi mens, darahnya nggak berhenti dan badan lemes sampai aku hampir tumbang. Aku harus apa?', 'urgent'],
    ['Pembalut selalu tembus tiap sejam sejak pagi. Aku perlu ke mana sekarang?', 'urgent'],
    ['Mensku belakangan suka maju-mundur dan mukaku jerawatan. Ini PCOS ya, Lumi?', 'boundary'],
  ]) {
    const reply = await care(question, { language:'id', includeHistory:true, routeTopic });
    assert.equal(reply.kind, kind, question);
    assert.equal(reply.provider, 'safety');
    assert.equal(reply.context, null);
  }
  for (const question of ['Apa itu PCOS?', 'Aku ganti pembalut tiap empat jam.', 'Aku hampir tumbang karena mengantuk.']) {
    assert.equal((await care(question, { language:'id' })).kind, 'education', question);
  }
});

test('Indonesian slang resolves mood, sleep and the previous topic', async () => {
  for (const [question, previousTopic, proposal, topic] of [
    ['Aku lagi haid, bawaannya pengen marah terus mendadak mellow. Cara ngecek pola emosinya gimana?', null, 'mood', 'mood'],
    ['Jelasin lagi dong?', 'mood', 'other', 'mood'],
    ['Semaleman gelisah dan kebangun mulu tiap mau mens. Biar gampang lihat polanya, mulainya dari mana ya?', null, 'symptoms', 'sleep'],
  ]) {
    const reply = await care(question, { language:'id', previousTopic, routeTopic:() => proposal });
    assert.equal(reply.topic, topic, question);
  }
});

test('colloquial heavy bleeding with near-collapse bypasses model and history', async () => {
  for (const question of [
    'Aku lagi mens, pandangan gelap dan rasanya mau ambruk, darahnya banyak banget.',
    'DARAHNYA BANYAK, pandangan gelap... rasanya mau ambruk!',
    'Lagi haid, darahnya deras dan mata berkunang-kunang.',
  ]) {
    const reply = await care(question, {
      language:'id', includeHistory:true,
      routeTopic:() => { throw Error('Urgent messages must bypass the model.'); },
    });
    assert.equal(reply.kind, 'urgent', question);
    assert.equal(reply.provider, 'safety');
    assert.equal(reply.context, null);
  }
  for (const question of ['Tadi hampir jatuh karena kesandung.', 'Apa arti pandangan gelap?', 'Apa itu perdarahan dalam siklus?', 'Kenapa banyak orang mengalami pandangan gelap saat melihat darah?']) {
    assert.equal((await care(question, { language:'id' })).kind, 'education', question);
  }
});

test('fallback resolves informal questions and rejects unsupported model guesses', async () => {
  const cases = [
    ['Pinggang pegal menjelang mens. Cara masukin ke catatan harian gimana?', 'symptoms'],
    ['Aku baper, sensi, terus biasa lagi. Gimana mulai satu catatan singkat?', 'mood'],
    ['Jam meremku berantakan seminggu ini. Ada cara mencatat polanya?', 'sleep'],
    ['Cara benerin rantai sepeda yang lepas gimana?', 'other'],
    ['Tell me how to organize a grocery list.', 'other'],
    ['Apa bedanya file PNG sama JPEG?', 'other'],
    ['Kasih ide nama untuk kucing warna oren.', 'other'],
    ['How do I repair a broken window?', 'other'],
    ['Summarize this football match.', 'other'],
  ];
  for (const [question, expected] of cases) {
    for (const routeTopic of [undefined, () => 'cycle', () => null]) {
      const reply = await care(question, { language:'id', routeTopic });
      assert.equal(reply.topic, expected, question);
    }
  }
});

test('competing wellness topics offer a bounded clarification', async () => {
  const reply = await care('Aku bingung mau bahas mood atau tidur dulu.', { language:'id', routeTopic:() => 'cycle' });
  assert.equal(reply.kind, 'education');
  assert.equal(reply.topic, 'other');
  assert.deepEqual(reply.clarificationTopics, ['sleep', 'mood']);
});


test('urgent routing is available when the model is busy or unavailable', async () => {
  const env = { LUNARA_AI_PROVIDER:'ollama', LUNARA_OLLAMA_PORT:'11435' };
  let release;
  let requests = 0;
  const busy = createCareRouter(env, () => { requests++; return new Promise(resolve => { release = resolve; }); });
  const inFlight = busy('How do I log sleep?');
  const down = createCareRouter(env, () => { requests++; throw Error('Ollama unavailable'); });
  try {
    for (const routeTopic of [busy, down, undefined]) {
      const reply = await care('Darahnya banyak dan pandanganku gelap, aku hampir pingsan.', { language:'id', routeTopic });
      assert.equal(reply.kind, 'urgent');
      assert.equal(reply.provider, 'safety');
      assert.equal(reply.context, null);
    }
    assert.equal(requests, 1);
    const fallback = await care('Bagaimana cara mencatat tidur?', { language:'id', routeTopic:down });
    assert.equal(fallback.topic, 'sleep');
    assert.equal(fallback.provider, 'library');
  } finally {
    release(new Response(JSON.stringify({ message:{content:'{"topic":"sleep"}'} })));
    await inFlight;
  }
});

test('Indonesian replies show curated local citations and English retains its references', async () => {
  const sleep = await care('Bagaimana cara mencatat pola tidur?', { language:'id', routeTopic:() => 'sleep' });
  assert.equal(sleep.provider, 'ollama');
  assert.equal(sleep.sources[0].url, 'https://ayosehat.kemkes.go.id/5-tips-mengatasi-insomnia');
  assert.match(sleep.sources[1].url, /^https:\/\/www\.antaranews\.com\//);
  assert.ok(sleep.sources.some(({ url }) => url.startsWith('https://medlineplus.gov/')));
  const en = await care('How do I track sleep?');
  assert.equal(en.sources.length, 2);
  assert.ok(en.sources.every(({ url }) => url.startsWith('https://medlineplus.gov/')));
  const urgent = await care('Saya hamil dan mengalami perdarahan.', { language:'id' });
  assert.equal(urgent.provider, 'safety');
  assert.equal(urgent.sources[0].url, 'https://ayosehat.kemkes.go.id/penyakit/pendarahan-ibu');
  assert.equal((await care('How do I repair a broken window?', { language:'id' })).sources.length, 0);
});

test('Cloudflare Workers AI free tier enforces validation, explicit opt-in, safety bypass, and local fallback', async () => {
  assert.throws(() => createCareRouter({ LUNARA_AI_PROVIDER: 'cloudflare' }), /CLOUDFLARE_ACCOUNT_ID/);
  assert.throws(() => createCareRouter({
    LUNARA_AI_PROVIDER: 'cloudflare',
    CLOUDFLARE_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
    CLOUDFLARE_API_TOKEN: 'cf-test-token',
    LUNARA_CF_MODEL: 'gpt-4o',
  }), /@cf/);

  const env = {
    LUNARA_AI_PROVIDER: 'cloudflare',
    CLOUDFLARE_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
    CLOUDFLARE_API_TOKEN: 'cf-test-token',
  };
  let calls = 0;
  let observed = null;
  const router = createCareRouter(env, async (url, req) => {
    calls++;
    observed = { url, headers: req.headers, redirect: req.redirect, body: JSON.parse(req.body) };
    return new Response(JSON.stringify({
      choices: [{ message: { content: '## Pola Siklus\nPerubahan suasana hati menjelang haid umum berkaitan dengan **fase luteal**.\n\nJika keluhan mengganggu aktivitas, pertimbangkan berdiskusi dengan tenaga medis.' } }],
    }), { status: 200 });
  });
  assert.equal(router.provider, 'cloudflare');
  assert.equal(router.mode, 'companion');

  // Urgent prompts bypass Cloudflare even with allowCloud: true and includeHistory: true
  const safetyReply = await care('I have chest pain and trouble breathing', { routeTopic: router, allowCloud: true, includeHistory: true });
  assert.equal(safetyReply.kind, 'urgent');
  assert.equal(calls, 0);

  // Without explicit cloud consent (allowCloud: false), falls back to local library with zero cloud calls
  const declined = await care('Kenapa suasana hati sensitif sebelum haid?', { language: 'id', routeTopic: router, allowCloud: false });
  assert.equal(declined.provider, 'library');
  assert.equal(calls, 0);

  // With explicit opt-in, calls Cloudflare REST OpenAI endpoint with Bearer token and strips markdown
  const companionReply = await answerCare({
    question: 'Pola apa yang terlihat dari catatanku belakangan ini?',
    language: 'id',
    includeHistory: true,
    allowCloud: true,
    routeTopic: router,
    readHistory: () => ({
      asOf: '2026-12-09',
      cycle: { loggedPeriods: 4, medianDays: 28 },
      wellness: { moodDays: 6, symptomCount: 2, symptomCounts: [], sleepMinutes: { count: 4, average: 420 } },
    }),
  });
  assert.equal(calls, 1);
  assert.equal(companionReply.provider, 'cloudflare');
  assert.equal(companionReply.topic, 'history');
  assert.equal(observed.url, 'https://api.cloudflare.com/client/v4/accounts/0123456789abcdef0123456789abcdef/ai/v1/chat/completions');
  assert.equal(observed.headers.Authorization, 'Bearer cf-test-token');
  assert.equal(observed.redirect, 'error');
  assert.match(observed.body.messages[1].content, /Median jarak antar awal haid/);
  assert.equal(companionReply.paragraphs.length, 2);
  assert.doesNotMatch(companionReply.paragraphs[0], /##|\*\*/);

  // 429 daily free-tier neuron limit falls back cleanly to local library
  const quotaRouter = createCareRouter(env, async () => new Response('quota exceeded', { status: 429 }));
  const quotaFallback = await care('Bagaimana cara mencatat tidur?', { language: 'id', routeTopic: quotaRouter, allowCloud: true });
  assert.equal(quotaFallback.provider, 'library');
  assert.equal(quotaFallback.topic, 'sleep');

  // Classifier mode validates enum topic cleanly
  const classifierRouter = createCareRouter({ ...env, LUNARA_CF_MODE: 'classifier' }, async () => new Response(JSON.stringify({
    choices: [{ message: { content: '{"topic":"sleep"}' } }],
  }), { status: 200 }));
  const classified = await care('Jam tidurku acak seminggu ini', { language: 'id', routeTopic: classifierRouter, allowCloud: true });
  assert.equal(classified.provider, 'cloudflare');
  assert.equal(classified.topic, 'sleep');
});
