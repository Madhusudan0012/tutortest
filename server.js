import express from 'express';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import * as db from './store.js';
import { page, esc, editor, quiz, results, home } from './views.js';

const { PORT = 3000, TUTOR_PASSWORD, MCP_KEY, BASE_URL = `http://localhost:${PORT}` } = process.env;
if (!TUTOR_PASSWORD || !MCP_KEY) throw new Error('Set TUTOR_PASSWORD and MCP_KEY');

const app = express();
app.use(express.json({ limit: '1mb' }), express.urlencoded({ extended: true }));

export function report(t) {
  const topics = {};
  t.questions.forEach((q, i) => {
    const s = (topics[q.topic] ??= { correct: 0, total: 0 });
    for (const sub of t.submissions) { s.total++; if (sub.answers[i] === q.answer) s.correct++; }
  });
  return {
    title: t.title,
    students: t.submissions.map(s => ({ name: s.name, score: `${s.score}/${t.questions.length}` })),
    topics: Object.entries(topics).map(([topic, s]) =>
      ({ topic, percentCorrect: s.total ? Math.round(100 * s.correct / s.total) : null }))
  };
}

const text = data => ({ content: [{ type: 'text', text: JSON.stringify(data) }] });

function mcp() {
  const server = new McpServer({ name: 'tutortest', version: '1.0.0' });
  server.tool('create_test', 'Save a draft multiple-choice test for the tutor to review and publish.', {
    title: z.string(),
    questions: z.array(z.object({
      question: z.string(),
      options: z.array(z.string()).length(4),
      answer: z.number().int().min(0).max(3).describe('Index of the correct option, 0 to 3'),
      topic: z.string().describe('Short topic tag; reuse the same tag across related questions')
    })).min(1).max(50)
  }, async ({ title, questions }) => {
    const t = { _id: randomUUID(), title, questions, published: false, submissions: [] };
    await db.save(t);
    return text({ testId: t._id, reviewAndPublishAt: `${BASE_URL}/tutor/${t._id}` });
  });
  server.tool('list_tests', 'List all tests with their ids.', {}, async () =>
    text((await db.list()).map(t => ({ testId: t._id, title: t.title, published: t.published, attempts: t.submissions.length }))));
  server.tool('get_results', 'Scores and topic-wise accuracy for one test.', { testId: z.string() }, async ({ testId }) => {
    const t = await db.get(testId);
    return text(t ? report(t) : { error: 'Test not found' });
  });
  return server;
}

app.post('/mcp/:key', async (req, res) => {
  if (req.params.key !== MCP_KEY) return res.sendStatus(404);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on('close', () => transport.close());
  await mcp().connect(transport);
  await transport.handleRequest(req, res, req.body);
});
app.all('/mcp/:key', (req, res) => res.sendStatus(405));

// Tutor pages (password protected)
const auth = (req, res, next) => {
  const pass = Buffer.from((req.headers.authorization || '').slice(6), 'base64').toString().split(':')[1];
  if (pass === TUTOR_PASSWORD) return next();
  res.set('WWW-Authenticate', 'Basic realm="tutor"').sendStatus(401);
};
const load = async (req, res, next) => {
  req.test = await db.get(req.params.id);
  req.test ? next() : res.status(404).send(page('Not found', '<h1>Test not found</h1>'));
};
app.get('/', auth, async (req, res) => res.send(home(await db.list())));
app.get('/tutor/:id', auth, load, (req, res) => res.send(editor(req.test, BASE_URL)));
app.post('/tutor/:id', auth, load, async (req, res) => {
  const t = req.test;
  if (!t.published) { // published tests are locked so scores stay fair
    t.title = req.body.title;
    t.questions = t.questions.map((q, i) => {
      const f = req.body.q[`n${i}`];
      return { question: f.question, options: [0, 1, 2, 3].map(j => f.options[`n${j}`]), answer: Number(f.answer), topic: f.topic };
    });
    t.published = req.body.action === 'publish';
    await db.save(t);
  }
  res.redirect(`/tutor/${t._id}`);
});
app.get('/tutor/:id/results', auth, load, (req, res) => res.send(results(report(req.test), req.test._id)));

// Student pages (public, never include the answers)
const live = (req, res, next) => req.test.published ? next() : res.status(404).send(page('Not open', '<h1>This test is not open yet</h1>'));
app.get('/t/:id', load, live, (req, res) => res.send(quiz(req.test)));
app.post('/t/:id', load, live, async (req, res) => {
  const t = req.test;
  const answers = t.questions.map((_, i) => Number(req.body[`a${i}`] ?? -1));
  const score = answers.filter((a, i) => a === t.questions[i].answer).length;
  const name = String(req.body.name || 'Unnamed').slice(0, 60);
  await db.addSubmission(t._id, { name, answers, score });
  res.send(page('Submitted', `<h1>${esc(name)}, you scored ${score} out of ${t.questions.length}</h1>`));
});

app.listen(PORT, () => console.log(`Running on ${BASE_URL}`));
