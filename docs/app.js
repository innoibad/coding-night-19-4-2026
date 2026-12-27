// HelpHub AI demo. Data lives in this browser only.
const USERS = [
  { id:'u1', name:'Ayesha Khan', skills:['Figma','UI design','HTML','CSS','Career'], place:'Karachi', solved:35, trust:100 },
  { id:'u5', name:'Fatima Zahra', skills:['React','TypeScript','CSS','JavaScript'], place:'Remote', solved:28, trust:91 },
  { id:'u2', name:'Hassan Ali', skills:['JavaScript','React','Git'], place:'Karachi', solved:24, trust:88 },
  { id:'u4', name:'Bilal Ahmed', skills:['Node.js','MongoDB','API','Git'], place:'Islamabad', solved:19, trust:82 },
  { id:'u3', name:'Sara Noor', skills:['Python','Data','Statistics','Charts'], place:'Lahore', solved:11, trust:74 }
];
const ago = h => Date.now() - h * 36e5;
const BASE = [
  { id:'r5', title:'Review my JavaScript quiz app before I submit it', text:'It uses plain JavaScript and localStorage. I need someone to check the scoring logic and what happens when the page is refreshed halfway.', state:'open', urgent:true, cat:'Web', tags:['JavaScript','Review'], by:'u4', helpers:[], place:'Islamabad', at:ago(2) },
  { id:'r3', title:'Feedback on a volunteer event poster in Figma', text:'I have a draft for a campus event. The date gets lost and the button text is weak. Ten minutes of honest feedback would help.', state:'open', urgent:false, cat:'Design', tags:['Figma','Poster'], by:'u1', helpers:['u5'], place:'Lahore', at:ago(6) },
  { id:'r6', title:'Python charts from a CSV for my class project', text:'I can load the file but my matplotlib bars come out in the wrong order. The presentation is on Thursday.', state:'open', urgent:false, cat:'Data', tags:['Python','Charts'], by:'u3', helpers:[], place:'Lahore', at:ago(20) },
  { id:'r7', title:'Set up Git branches for a team of four', text:'We keep overwriting each other. Looking for someone who has used pull requests in a group project.', state:'progress', urgent:false, cat:'Web', tags:['Git'], by:'u4', helpers:['u2'], place:'Islamabad', at:ago(29) },
  { id:'r2', title:'My portfolio breaks on tablets', text:'The HTML and CSS layout is fine on a phone and a laptop, but the cards overlap in between.', state:'solved', urgent:true, cat:'Web', tags:['HTML','CSS'], by:'u3', helpers:['u1'], place:'Karachi', at:ago(50) },
  { id:'r4', title:'Practise interview questions for a frontend internship', text:'I freeze on "tell me about yourself". I would like one mock interview over a call.', state:'solved', urgent:false, cat:'Career', tags:['Career','Interview'], by:'u3', helpers:['u1','u2'], place:'Remote', at:ago(74) }
];
const CHAT = [
  { a:'u5', b:'u1', text:'I looked at your poster. Try the date at the top, twice as big.', at:ago(5) },
  { a:'u1', b:'u5', text:'That already looks better. Should the button say "Join us" or "Register"?', at:ago(4.6) },
  { a:'u5', b:'u1', text:'Register. People want to know what happens when they tap it.', at:ago(4.4) },
  { a:'u3', b:'u1', text:'Thank you for the mock interview! I got a second round.', at:ago(26) },
  { a:'u2', b:'u4', text:'Can you send me the link to your repo?', at:ago(27) }
];
const STATE = { open:'Needs help', progress:'In progress', solved:'Solved' }, CATS = ['Web','Design','Data','Career','Other'];
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('helphub_' + k)) ?? d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem('helphub_' + k, JSON.stringify(v)) } catch {} };
let me = load('me', null), added = load('added', []), changes = load('changes', {}), chat = [...CHAT, ...load('chat', [])], seen = load('seen', 0), mine = load('profile', {}), draft = '';
const user = id => { const u = USERS.find(u => u.id === id); return u && { ...u, ...(mine[id] || {}) } };
const reqs = () => [...added, ...BASE].map(r => ({ ...r, ...(changes[r.id] || {}) }));
const face = id => `<span class="face ${'abcde'[USERS.findIndex(u => u.id === id)]}" aria-hidden="true">${esc(user(id).name.split(' ').map(w => w[0]).join('').slice(0, 2))}</span>`;
const when = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : m < 2880 ? 'yesterday' : Math.round(m / 1440) + ' days ago' };
let tt; const toast = t => { $('#toast').textContent = t; $('#toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('#toast').classList.remove('on'), 2800) };

// Keyword matching: finds the topic, urgency and people for a piece of text.
const WORDS = { JavaScript:/javascript|\bjs\b|quiz|function/, React:/react|component|hook/, CSS:/\bcss\b|layout|responsive|align|button|tablet|mobile/, HTML:/html|web ?page|website|portfolio/, Git:/\bgit|branch|merge|pull request/, 'Node.js':/node|express|server|backend/, MongoDB:/mongo|database/, API:/\bapis?\b|fetch|endpoint/, Python:/python|pandas/, Data:/data|csv|excel/, Charts:/chart|graph|matplotlib/, Statistics:/statistic|average|probability/, Figma:/figma/, 'UI design':/design|poster|logo|\bui\b|colou?r/, Career:/interview|\bcv\b|resume|internship|\bjob/ };
function read(text) {
  const t = text.toLowerCase(), tags = Object.keys(WORDS).filter(k => WORDS[k].test(t));
  const has = (...a) => a.some(x => tags.includes(x));
  const cat = has('Career') ? 'Career' : has('Figma', 'UI design') ? 'Design' : has('Python', 'Data', 'Charts', 'Statistics') ? 'Data' : tags.length ? 'Web' : 'Other';
  const people = USERS.map(u => user(u.id)).filter(u => u.id !== me).map(u => ({ u, hit: u.skills.filter(s => tags.includes(s)) })).filter(x => x.hit.length).sort((a, b) => b.hit.length - a.hit.length || b.u.trust - a.u.trust);
  return { tags, cat, urgent: /urgent|today|tonight|tomorrow|deadline|asap/.test(t), people };
}
const personRow = (u, sub, right) => `<div class="person">${face(u.id)}<div><strong>${esc(u.name)}</strong><div class="muted">${esc(sub)}</div></div><div class="score">${right}</div></div>`;
const reqRow = r => `<a class="req" href="#request/${r.id}"><span class="state ${r.state}">${STATE[r.state]}</span><div><h3>${esc(r.title)}</h3><p class="muted">${esc(user(r.by).name)}, ${esc(r.place)}, ${when(r.at)}${r.urgent && r.state !== 'solved' ? '. <span class="urgent">Urgent</span>' : ''}</p></div><span>${r.helpers.length ? r.helpers.length + (r.helpers.length > 1 ? ' helpers' : ' helper') : 'No helper yet'}</span></a>`;
const news = () => reqs().filter(r => me && (r.by === me || r.helpers.includes(me))).map(r => ({ at: r.at, id: r.id, t: r.by === me ? (r.state === 'solved' ? `"${r.title}" is solved` : r.helpers.length ? `${user(r.helpers.at(-1)).name} offered to help with "${r.title}"` : `"${r.title}" is waiting for a helper`) : `You are helping ${user(r.by).name} with "${r.title}"` })).sort((a, b) => b.at - a.at);
const need = () => { if (me) return true; login(); return false };

function drawTop(route) {
  const n = me ? news().filter(x => x.at > seen).length : 0;
  const links = [['explore', 'Requests'], ['people', 'Helpers'], ['insights', 'Insights'], ...(me ? [['messages', 'Messages'], ['updates', 'Updates' + (n ? ` <b class="n">${n}</b>` : '')], ['profile', 'Profile']] : [])];
  $('#top').innerHTML = `<div class="wrap"><a class="logo" href="#home">HelpHub AI</a><nav aria-label="Main">${links.map(([h, t]) => `<a href="#${h}"${route === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><button id="menu" aria-expanded="false">Menu</button><a class="btn" href="#${me ? 'create' : 'login'}">${me ? 'Ask for help' : 'Sign in'}</a></div>`;
  $('#menu').onclick = e => { const o = $('#top nav').classList.toggle('open'); e.target.setAttribute('aria-expanded', o); e.target.textContent = o ? 'Close' : 'Menu' };
}
function home() {
  app.innerHTML = `<section class="hero"><div class="wrap"><div><h1>What are you stuck on?</h1><p class="lead">Write it in your own words. HelpHub reads it and finds people who know the topic.</p>
  <div class="ask"><textarea id="q" aria-label="What are you stuck on?">${esc(draft || 'My React portfolio layout breaks on mobile and the deadline is tomorrow')}</textarea><div class="bar"><span id="topic"></span><button class="btn sun" id="go">Ask for help</button></div></div>
  <div class="tries">${['My Python chart shows the wrong data', 'I have a job interview on Friday', 'We broke our Git branch'].map(t => `<button>${t}</button>`).join('')}</div></div><div class="found" id="found" aria-live="polite"></div></div></section>
  <section class="wrap page"><div class="head"><h2>People waiting for help now</h2><a class="btn line" href="#explore">See all requests</a></div><div class="reqs">${reqs().filter(r => r.state !== 'solved').slice(0, 4).map(reqRow).join('')}</div></section>`;
  const q = $('#q'), run = () => { draft = q.value; const r = read(draft); $('#topic').textContent = r.tags.length ? `${r.cat}: ${r.tags.join(', ')}${r.urgent ? '. Marked urgent' : ''}` : 'Name the tool or subject to find a match';
    $('#found').innerHTML = r.people.length ? `<h2>${r.people.length === 1 ? 'One person' : r.people.length + ' people'} can help with this</h2>${r.people.slice(0, 4).map(x => personRow(x.u, 'Knows ' + x.hit.join(', '), `${x.u.solved} solved`)).join('')}` : `<h2>No match yet</h2><p style="margin-top:.8rem">Try a word like React, Python, Figma or interview.</p>` };
  q.oninput = run; $('#go').onclick = () => location.hash = 'create'; document.querySelectorAll('.tries button').forEach(b => b.onclick = () => { q.value = b.textContent; run() }); run();
}
function login() {
  app.innerHTML = `<section class="wrap page"><h1>Who do you want to be?</h1><p class="muted" style="margin-top:.8rem">This is a demo, so there are no passwords. Pick a sample person to look around.</p><div class="who">${USERS.map(u => `<button data-u="${u.id}">${face(u.id)}<span><strong>${esc(user(u.id).name)}</strong><br><span class="muted">${esc(user(u.id).skills.slice(0, 3).join(', '))}</span></span></button>`).join('')}</div></section>`;
  document.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { me = b.dataset.u; save('me', me); toast('Signed in as ' + user(me).name); location.hash === '#login' ? location.hash = 'explore' : go() });
}
function explore() {
  app.innerHTML = `<section class="wrap page"><h1 style="margin-bottom:1.6rem">Requests</h1><form class="filters"><label>Search<input name="q" type="search" placeholder="React, poster, interview"></label><label>Topic<select name="cat"><option value="">All</option>${CATS.map(c => `<option>${c}</option>`).join('')}</select></label><label>Status<select name="state"><option value="">All</option>${Object.entries(STATE).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>Place<select name="place"><option value="">Anywhere</option>${[...new Set(reqs().map(r => r.place))].map(p => `<option>${esc(p)}</option>`).join('')}</select></label></form><div class="reqs" id="list" aria-live="polite"></div></section>`;
  const f = $('form.filters'), draw = () => { const t = f.q.value.trim().toLowerCase(), l = reqs().filter(r => (!f.cat.value || r.cat === f.cat.value) && (!f.state.value || r.state === f.state.value) && (!f.place.value || r.place === f.place.value) && (!t || (r.title + r.text + r.tags.join(' ')).toLowerCase().includes(t)));
    $('#list').innerHTML = l.map(reqRow).join('') || '<div class="box"><h2>Nothing matches that</h2><p>Try a different word or set the filters back to All.</p></div>' };
  f.oninput = draw; f.onsubmit = e => e.preventDefault(); draw();
}
function request(id) {
  const r = reqs().find(r => r.id === id); if (!r) return explore();
  const set = c => { changes[id] = { ...(changes[id] || {}), ...c }; save('changes', changes); go(false) }, helping = r.helpers.includes(me), own = r.by === me;
  app.innerHTML = `<section class="wrap page split"><article class="box"><span class="state ${r.state}">${STATE[r.state]}</span><h1 style="font-size:clamp(1.8rem,3.4vw,2.8rem);margin:.9rem 0">${esc(r.title)}</h1><p class="muted">${esc(user(r.by).name)}, ${esc(r.place)}, ${when(r.at)}${r.urgent && r.state !== 'solved' ? '. <span class="urgent">Urgent</span>' : ''}</p><p style="font-size:1.15rem;margin-top:1.2rem">${esc(r.text)}</p><div class="tags">${r.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>
  <div class="acts">${r.state === 'solved' ? '' : own ? '<button class="btn" id="done">Mark as solved</button>' : `<button class="btn" id="help">${helping ? 'Stop helping' : 'I can help'}</button>`}${own ? '' : `<a class="btn line" href="#messages/${r.by}">Message ${esc(user(r.by).name.split(' ')[0])}</a>`}</div></article>
  <aside class="box light"><h2>${r.helpers.length ? 'Helping now' : 'People who could help'}</h2>${(r.helpers.length ? r.helpers.map(h => personRow(user(h), user(h).skills.slice(0, 3).join(', '), user(h).solved + ' solved')) : read(r.title + ' ' + r.text + ' ' + r.tags.join(' ')).people.filter(x => x.u.id !== r.by).slice(0, 3).map(x => personRow(x.u, 'Knows ' + x.hit.join(', '), x.u.solved + ' solved'))).join('') || '<p>No one matches this topic yet.</p>'}</aside></section>`;
  const h = $('#help'); if (h) h.onclick = () => { if (!need()) return; const l = helping ? r.helpers.filter(x => x !== me) : [...r.helpers, me]; set({ helpers: l, state: l.length ? 'progress' : 'open' }); toast(helping ? 'You are no longer helping' : 'You are now helping') };
  const d = $('#done'); if (d) d.onclick = () => { set({ state: 'solved' }); toast('Marked as solved') };
}
function create() {
  if (!need()) return;
  app.innerHTML = `<section class="wrap page"><h1 style="margin-bottom:1.6rem">Ask for help</h1><div class="split"><form class="box"><label>What do you need?<input name="title" required maxlength="90" placeholder="My portfolio breaks on tablets"></label><label>Details<textarea class="f" name="text" rows="6" required placeholder="What have you tried, and when do you need it?"></textarea></label><label>Topic<select name="cat">${CATS.map(c => `<option>${c}</option>`).join('')}</select></label><label>Place<input name="place" value="${esc(user(me).place)}" required></label><label style="display:flex;align-items:center;gap:.7rem"><input name="urgent" type="checkbox" style="width:1.3rem;min-height:0;height:1.3rem;margin:0">This is urgent</label><button class="btn">Post request</button></form><aside class="box light" id="side" aria-live="polite"></aside></div></section>`;
  const f = $('form'); let picked = false, ticked = false; if (draft) f.text.value = draft;
  const run = () => { const r = read(f.title.value + ' ' + f.text.value); if (!picked) f.cat.value = r.cat; if (!ticked) f.urgent.checked = r.urgent; $('#side').innerHTML = `<h2>${r.people.length ? 'Who will see this first' : 'No match yet'}</h2>${r.people.slice(0, 4).map(x => personRow(x.u, 'Knows ' + x.hit.join(', '), x.u.solved + ' solved')).join('') || '<p>Name the tool or subject, such as React or Python, to find people who know it.</p>'}` };
  f.cat.onchange = () => picked = true; f.urgent.onchange = () => ticked = true; f.oninput = run; run();
  f.onsubmit = e => { e.preventDefault(); const r = read(f.title.value + ' ' + f.text.value), n = { id: 'n' + Date.now(), title: f.title.value.trim(), text: f.text.value.trim(), state: 'open', urgent: f.urgent.checked, cat: f.cat.value, tags: r.tags, by: me, helpers: [], place: f.place.value.trim(), at: Date.now() }; added.unshift(n); save('added', added); draft = ''; location.hash = 'request/' + n.id; toast('Your request is posted') };
}
function people() { app.innerHTML = `<section class="wrap page"><h1>Helpers</h1><p class="muted" style="margin:.8rem 0 1.6rem">Listed by how many requests they have solved.</p><div class="box light">${USERS.map(u => user(u.id)).sort((a, b) => b.solved - a.solved).map(u => personRow(u, `${u.skills.join(', ')}. ${u.place}`, `${u.solved} solved<br><span class="muted">${u.trust}% trust</span>`)).join('')}</div></section>` }
function insights() {
  const r = reqs(), open = r.filter(x => x.state !== 'solved'), c = CATS.map(k => [k, r.filter(x => x.cat === k).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), wait = open.filter(x => !x.helpers.length);
  app.innerHTML = `<section class="wrap page"><h1 style="margin-bottom:1.6rem">${wait.length ? `${wait.length} ${wait.length === 1 ? 'request has' : 'requests have'} no helper yet` : 'Every open request has a helper'}</h1><div class="split"><div class="reqs">${wait.map(reqRow).join('')}</div><div class="box"><h2>Requests by topic</h2>${c.map(([k, n]) => `<div class="barrow"><span>${k}</span><i style="width:${n / c[0][1] * 100}%"></i><strong>${n}</strong></div>`).join('')}</div></div></section>`;
}
function messages(id) {
  if (!need()) return;
  const others = USERS.map(u => u.id).filter(u => u !== me), last = u => chat.filter(m => (m.a === u && m.b === me) || (m.a === me && m.b === u)).at(-1);
  others.sort((a, b) => (last(b)?.at || 0) - (last(a)?.at || 0)); const w = others.includes(id) ? id : others[0], l = chat.filter(m => (m.a === w && m.b === me) || (m.a === me && m.b === w)).sort((a, b) => a.at - b.at);
  app.innerHTML = `<section class="wrap page"><h1 style="margin-bottom:1.6rem">Messages</h1><div class="split" style="grid-template-columns:${innerWidth > 820 ? '20rem minmax(0,1fr)' : 'minmax(0,1fr)'}"><div class="box chats">${others.map(o => `<a href="#messages/${o}"${o === w ? ' aria-current="true"' : ''}>${face(o)}<span><strong>${esc(user(o).name)}</strong><br><span class="muted">${esc((last(o)?.text || 'No messages yet').slice(0, 34))}</span></span></a>`).join('')}</div><div class="box"><h2>${esc(user(w).name)}</h2><div class="msgs">${l.map(m => `<div class="msg ${m.a === me ? 'me' : ''}">${esc(m.text)}</div>`).join('') || '<p class="muted">Say hello and share what you are working on.</p>'}</div><form style="grid-template-columns:1fr auto;align-items:end"><label>Message<input name="t" required autocomplete="off"></label><button class="btn">Send</button></form></div></div></section>`;
  const m = $('.msgs'); m.scrollTop = m.scrollHeight;
  $('form').onsubmit = e => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; const x = { a: me, b: w, text: t, at: Date.now() }; chat.push(x); save('chat', [...load('chat', []), x]); messages(w); $('form input').focus() };
}
function updates() { if (!need()) return; const l = news(); app.innerHTML = `<section class="wrap page"><h1 style="margin-bottom:1.6rem">Updates</h1><div class="box">${l.map(n => `<div class="note ${n.at > seen ? 'new' : ''}"><a href="#request/${n.id}">${esc(n.t)}</a><span class="muted">${when(n.at)}</span></div>`).join('') || '<p>Nothing yet. Post a request or offer help to get updates here.</p>'}</div></section>`; seen = Date.now(); save('seen', seen) }
function profile() {
  if (!need()) return; const u = user(me);
  app.innerHTML = `<section class="wrap page split"><div><h1>${esc(u.name)}</h1><p class="muted" style="margin:.8rem 0 1.6rem">${esc(u.place)}. ${u.solved} solved, ${u.trust}% trust</p><div class="reqs">${reqs().filter(r => r.by === me).map(reqRow).join('') || '<p>You have not asked for help yet.</p>'}</div><div class="acts"><button class="btn line" id="out">Sign out</button></div></div><form class="box"><h2>Edit profile</h2><label>Name<input name="name" value="${esc(u.name)}" required></label><label>Place<input name="place" value="${esc(u.place)}" required></label><label>Skills, separated by commas<input name="skills" value="${esc(u.skills.join(', '))}" required></label><button class="btn">Save profile</button></form></section>`;
  $('#out').onclick = () => { me = null; save('me', null); location.hash = 'home' };
  $('form').onsubmit = e => { e.preventDefault(); const f = e.target; mine[me] = { name: f.name.value.trim(), place: f.place.value.trim(), skills: f.skills.value.split(',').map(s => s.trim()).filter(Boolean) }; save('profile', mine); go(false); toast('Profile saved') };
}
const ROUTES = { home, login, explore, request, create, people, insights, messages, updates, profile };
function go(jump = true) { const [r, id] = (location.hash.slice(1) || 'home').split('/'), k = ROUTES[r] ? r : 'home'; if (r === 'app') return app.focus(); ROUTES[k](id); drawTop(k); if (jump) scrollTo(0, 0) }
addEventListener('hashchange', () => go()); go();
