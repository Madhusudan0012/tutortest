export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Look: an exam answer sheet. Ruled paper, blue ink, red margin line.
export const page = (title, body) => `<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>
body{margin:0;background:#fbfcfe;color:#14213d;font:17px/1.6 Georgia,serif}
main{max-width:640px;margin:auto;padding:24px 20px 24px 28px;border-left:2px solid #d64550;min-height:100vh}
h1{line-height:1.2}a{color:#1d4ed8}
fieldset{border:0;border-bottom:1px solid #c9d6ea;margin:0;padding:16px 0}legend{font-weight:bold;float:left;width:100%}
label{display:block;clear:both;padding:4px 0}
input[type=text],textarea,select{width:100%;box-sizing:border-box;font:inherit;padding:8px;border:1px solid #9fb3d1;border-radius:4px}
button{font:inherit;margin:16px 8px 0 0;padding:10px 20px;border:0;border-radius:4px;background:#1d4ed8;color:#fff}
</style><main>${body}</main>`;

export const home = tests => page('Your tests', `<h1>Your tests</h1>${tests.length
  ? tests.map(t => `<p><a href="/tutor/${t._id}">${esc(t.title)}</a> (${t.published ? 'published' : 'draft'}, ${t.submissions.length} attempts)</p>`).join('')
  : '<p>No tests yet. Ask Claude to create one.</p>'}`);

export const editor = (t, base) => page(t.title, `<p><a href="/">All tests</a></p>
${t.published ? `<p>Published. Share this link: <a href="/t/${t._id}">${base}/t/${t._id}</a><br><a href="/tutor/${t._id}/results">See results</a></p>` : ''}
<form method="post">
<label>Test title <input type="text" name="title" value="${esc(t.title)}" required></label>
${t.questions.map((q, i) => `<fieldset ${t.published ? 'disabled' : ''}><legend>Question ${i + 1}</legend>
<label><textarea name="q[n${i}][question]" required>${esc(q.question)}</textarea></label>
${q.options.map((o, j) => `<label>Option ${j + 1}<input type="text" name="q[n${i}][options][n${j}]" value="${esc(o)}" required></label>`).join('')}
<label>Correct option <select name="q[n${i}][answer]">${[0, 1, 2, 3].map(j => `<option value="${j}" ${j === q.answer ? 'selected' : ''}>${j + 1}</option>`).join('')}</select></label>
<label>Topic <input type="text" name="q[n${i}][topic]" value="${esc(q.topic)}" required></label></fieldset>`).join('')}
${t.published ? '' : '<button name="action" value="save">Save draft</button><button name="action" value="publish">Publish</button>'}
</form>`);

export const quiz = t => page(t.title, `<h1>${esc(t.title)}</h1><form method="post">
<label>Your name <input type="text" name="name" required></label>
${t.questions.map((q, i) => `<fieldset><legend>${i + 1}. ${esc(q.question)}</legend>
${q.options.map((o, j) => `<label><input type="radio" name="a${i}" value="${j}" required> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}
<button>Submit answers</button></form>`);

export const results = (r, id) => page('Results', `<p><a href="/tutor/${id}">Back to test</a></p><h1>${esc(r.title)}</h1>
<h2>Weak topics first</h2>${r.topics.sort((a, b) => a.percentCorrect - b.percentCorrect).map(x => `<p>${esc(x.topic)}: ${x.percentCorrect === null ? 'no attempts yet' : x.percentCorrect + '% correct'}</p>`).join('')}
<h2>Students</h2>${r.students.map(s => `<p>${esc(s.name)}: ${s.score}</p>`).join('') || '<p>No one has attempted this yet.</p>'}`);
