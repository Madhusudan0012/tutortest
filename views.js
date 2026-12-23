export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Look: an exam hall. Ink-blue header, white answer sheets, fill-in bubbles, highlighter yellow.
const css = `
*{box-sizing:border-box}body{margin:0;background:#e9eefb;color:#152044;font:16px/1.5 'Lexend',system-ui,sans-serif}
header{background:#1f2f8f;color:#fff;padding:14px 20px}header a{color:#fff;font-weight:700;font-size:20px;text-decoration:none}
main{max-width:680px;margin:auto;padding:24px 16px 56px}h1{font-size:28px;line-height:1.25;margin:0 0 20px}h2{font-size:19px;margin:28px 0 12px}
a{color:#1f2f8f}.sheet,fieldset{display:block;background:#fff;border:1px solid #c5cfee;border-radius:10px;padding:16px;margin:0 0 14px;min-width:0}
a.sheet{text-decoration:none;color:inherit}a.sheet:hover{border-color:#1f2f8f}
.row{display:flex;justify-content:space-between;gap:12px;align-items:center}
.tag{font-size:13px;padding:2px 10px;border-radius:99px;background:#e9eefb;white-space:nowrap}.live{background:#ffe45c}
legend{float:left;width:100%;font-weight:600;margin-bottom:10px}label{display:block;clear:both;margin:8px 0}
input[type=text],textarea,select{display:block;width:100%;font:inherit;color:inherit;padding:10px;border:1px solid #c5cfee;border-radius:8px;background:#fff}
.opt{display:flex;gap:12px;align-items:center;padding:10px 12px;border:1px solid #c5cfee;border-radius:8px;cursor:pointer}
.opt input{appearance:none;width:20px;height:20px;border:2px solid #1f2f8f;border-radius:50%;margin:0;flex:none}
.opt input:checked{background:#152044;box-shadow:inset 0 0 0 3px #fff}.opt:has(:checked){background:#fff6b8;border-color:#152044}
button{font:600 16px 'Lexend',system-ui,sans-serif;padding:11px 22px;margin:4px 8px 0 0;border:2px solid #1f2f8f;border-radius:8px;background:#1f2f8f;color:#fff;cursor:pointer}
button.plain{background:transparent;color:#1f2f8f}
.bar{height:10px;background:#e9eefb;border-radius:99px;margin-top:8px;overflow:hidden}.bar i{display:block;height:100%}
.score{font-size:64px;font-weight:700;text-align:center}:focus-visible{outline:3px solid #e0a800;outline-offset:2px}`;

export const page = (title, body, tutor = false) => `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;700&display=swap">
<style>${css}</style><header>${tutor ? '<a href="/">TutorTest</a>' : '<a>TutorTest</a>'}</header><main>${body}</main>`;

export const home = tests => page('Your tests', `<h1>Your tests</h1>${tests.map(t =>
  `<a class="sheet row" href="/tutor/${t._id}"><span><b>${esc(t.title)}</b><br>${t.questions.length} questions, ${t.submissions.length} attempts</span>
  <span class="tag ${t.published ? 'live' : ''}">${t.published ? 'Published' : 'Draft'}</span></a>`).join('')
  || '<p class="sheet">No tests yet. Ask Claude to create one.</p>'}`, true);

export const editor = (t, base) => page(t.title, `<h1>${esc(t.title)}</h1>
${t.published ? `<div class="sheet"><b>Share with students</b><input type="text" readonly value="${esc(base)}/t/${t._id}" onclick="this.select()" aria-label="Student link">
<p><a href="/tutor/${t._id}/results">See results</a></p></div>` : ''}
<form method="post"><label>Test title <input type="text" name="title" value="${esc(t.title)}" ${t.published ? 'disabled' : 'required'}></label>
${t.questions.map((q, i) => `<fieldset ${t.published ? 'disabled' : ''}><legend>Question ${i + 1}</legend>
<label><textarea name="q[n${i}][question]" rows="2" required>${esc(q.question)}</textarea></label>
${q.options.map((o, j) => `<label>Option ${j + 1}<input type="text" name="q[n${i}][options][n${j}]" value="${esc(o)}" required></label>`).join('')}
<label>Correct option <select name="q[n${i}][answer]">${[0, 1, 2, 3].map(j => `<option value="${j}" ${j === q.answer ? 'selected' : ''}>${j + 1}</option>`).join('')}</select></label>
<label>Topic <input type="text" name="q[n${i}][topic]" value="${esc(q.topic)}" required></label></fieldset>`).join('')}
${t.published ? '' : '<button class="plain" name="action" value="save">Save draft</button><button name="action" value="publish">Publish</button>'}
</form>`, true);

export const quiz = t => page(t.title, `<h1>${esc(t.title)}</h1><form method="post">
<label class="sheet">Your name <input type="text" name="name" required></label>
${t.questions.map((q, i) => `<fieldset><legend>${i + 1}. ${esc(q.question)}</legend>
${q.options.map((o, j) => `<label class="opt"><input type="radio" name="a${i}" value="${j}" required>${esc(o)}</label>`).join('')}</fieldset>`).join('')}
<button>Submit answers</button></form>`);

const colour = p => p < 50 ? '#d64550' : p < 75 ? '#e0a800' : '#1f8a5b';

export const results = (r, id) => page('Results', `<p><a href="/tutor/${id}">Back to test</a></p><h1>${esc(r.title)}</h1>
<h2>Topics, weakest first</h2>${r.topics.sort((a, b) => a.percentCorrect - b.percentCorrect).map(x =>
  `<div class="sheet"><div class="row"><b>${esc(x.topic)}</b><span>${x.percentCorrect === null ? 'No attempts yet' : x.percentCorrect + '% correct'}</span></div>
  <div class="bar"><i style="width:${x.percentCorrect || 0}%;background:${colour(x.percentCorrect)}"></i></div></div>`).join('')}
<h2>Students</h2>${r.students.map(s => `<div class="sheet row"><span>${esc(s.name)}</span><b>${s.score}</b></div>`).join('') || '<p class="sheet">No one has attempted this yet.</p>'}`, true);