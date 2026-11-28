// Shared engine for the private-lesson practice sheets. Each page sets window.SHEET = { key, label, tag, days } and loads this.
// ponytail: answers live only in the student's localStorage; he sends them by WhatsApp at the end.
(function () {
  const OWNER_PHONE = ''; // e.g. '972501234567'; empty = WhatsApp asks whom to send to
  const { key: KEY, label, tag, days: DAYS } = window.SHEET;
  const HEB = /[֐-׿]/;

  let S = { day: 0, a: {}, ck: {} };
  try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const id = (d, i) => `d${d}-${i}`;
  const num = (d, i) => (DAYS[d].start || 1) + i;
  const optsOf = (day, it) => it.opts || day.opts;

  function fillBlank(q, v) {
    const w = q.startsWith('___') ? v[0].toUpperCase() + v.slice(1) : v;
    return q.replace('___', w);
  }
  function answerText(d, i) {
    const day = DAYS[d], it = day.items[i], v = S.a[id(d, i)];
    if (day.type === 'order') return (v || []).map((k) => it[k]).join(' ');
    if (day.type === 'pick') return !v ? '' : it.q.includes('___') ? fillBlank(it.q, v) : v;
    return (v || '').trim();
  }
  function isFilled(d, i) {
    const day = DAYS[d], it = day.items[i], v = S.a[id(d, i)];
    if (day.type === 'fix') return !!v && v.trim() !== it;
    if (day.type === 'order') return !!v && v.length === it.length;
    return !!(v && String(v).trim());
  }
  // Self-check: a section with `answers` (parallel to items) gets a check button. pick/fix/order are scored;
  // for write, the answer is a model sentence shown after checking. Answers lock once checked (first try reaches Ohad).
  const SCORED = { pick: 1, fix: 1, order: 1 };
  const norm = (s) => String(s || '').toLowerCase().replace(/’/g, "'").replace(/[.,!?;:"]/g, '').replace(/\s+/g, ' ').trim();
  const checked = (d) => !!(S.ck && S.ck[d]);
  const ansOf = (d, i) => { const a = DAYS[d].answers?.[i]; return Array.isArray(a) ? a : a == null ? [] : [a]; };
  function isRight(d, i) {
    if (DAYS[d].type === 'pick') return ansOf(d, i).includes(S.a[id(d, i)]);
    return ansOf(d, i).map(norm).includes(norm(answerText(d, i)));
  }
  function scoreOf(d) {
    const day = DAYS[d];
    if (!day.answers || !SCORED[day.type]) return null;
    return { right: day.items.filter((_, i) => isRight(d, i)).length, of: day.items.length };
  }
  const dayDone = (d) => DAYS[d].items.every((_, i) => isFilled(d, i)) && (!DAYS[d].answers || checked(d));

  // One tab per section. `dot` names it ("שישי א"); its first word is the day, so parts of one day count as one day.
  const dotOf = (d) => DAYS[d].dot || String(d + 1);
  const groups = [];
  DAYS.forEach((_, d) => {
    const name = dotOf(d).split(' ')[0], last = groups[groups.length - 1];
    if (last && last.name === name) last.ids.push(d); else groups.push({ name, ids: [d] });
  });
  function renderDots() {
    $('#dots').innerHTML = DAYS.map((_, d) => {
      const label = dotOf(d), done = dayDone(d), on = S.day === d;
      return `<button class="dot ${done ? 'done' : ''} ${on ? 'on' : ''} ${label.length > 2 ? 'word' : ''}" data-go="${d}" aria-label="${label}">${done && !on ? '✓' : label.replace(' ', '<br>')}</button>`;
    }).join('') +
      `<button class="dot send ${S.day === DAYS.length ? 'on' : ''}" data-go="${DAYS.length}">שליחה</button>`;
  }

  // English runs inside Hebrew explanations get their own direction, so "because of + שם עצם" doesn't flip
  const bidi = (html) => String(html).split(/(<[^>]+>)/).map((p) => p.startsWith('<') ? p
    : p.replace(/[A-Za-z][A-Za-z0-9'’.!?…/+\- ]*[A-Za-z0-9.!?…]/g, (m) => `<span class="en">${m}</span>`)).join('');
  // why[i]: why the answer is right. not[i][k]: why option k is wrong, shown when that is what he picked.
  function feedback(d, i) {
    const day = DAYS[d], why = day.why?.[i], a = ansOf(d, i)[0];
    if (!checked(d) || a == null) return '';
    const whyHTML = why ? `<div class="why">${bidi(why)}</div>` : '';
    if (!SCORED[day.type]) return `<div class="fb"><b>אפשרות:</b> <span class="en">${esc(a)}</span>${whyHTML}</div>`;
    if (isRight(d, i)) return `<div class="fb ok"><b>נכון.</b>${whyHTML}</div>`;
    const it = day.items[i], v = S.a[id(d, i)];
    const k = day.type === 'pick' ? optsOf(day, it).indexOf(v) : -1;
    const not = k >= 0 ? day.not?.[i]?.[k] : null;
    const notHTML = not ? `<div class="why not"><b>למה לא ${v.length > 20 ? 'מה שבחרת' : `<span class="en">${esc(v)}</span>`}?</b> ${bidi(not)}</div>` : '';
    const shown = day.type === 'pick' && it.q.includes('___') ? fillBlank(it.q, a) : a;
    return `<div class="fb no"><b>התשובה:</b> <span class="en">${esc(shown)}</span>${notHTML}${whyHTML ? `<div class="why"><b>למה זה נכון:</b> ${bidi(why)}</div>` : ''}</div>`;
  }
  const itemHTML = (d, i) => itemBody(d, i) + feedback(d, i);
  function itemBody(d, i) {
    const day = DAYS[d], it = day.items[i], n = num(d, i), v = S.a[id(d, i)], lock = checked(d) ? 'disabled' : '';
    const head = `<div class="qhead"><span>${day.type === 'write' ? 'משפט' : 'שאלה'} ${n}</span><span class="tick">✓</span></div>`;
    if (day.type === 'fix') return `${head}<div class="prompt">${esc(it)}</div>
      <input class="field" data-i="${i}" value="${esc(v ?? it)}" ${lock} autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="המשפט המתוקן ${n}">`;
    if (day.type === 'write') {
      const p = typeof it === 'object' ? it : {};
      const prompt = p.he ? `<div class="prompt he">${p.he}</div>` : p.en ? `<div class="prompt">${esc(p.en)}</div>` : '';
      return `${head}${prompt}<textarea class="field ${p.big ? 'big' : ''}" data-i="${i}" rows="2" ${lock} autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${p.big ? 'Write here…' : 'Write a sentence…'}" aria-label="תשובה ${n}">${esc(v || '')}</textarea>`;
    }
    if (day.type === 'order') {
      const placed = v || [];
      return `${head}<div class="slot">${placed.map((k, p) => `<button class="tile" data-i="${i}" data-out="${p}">${esc(it[k])}</button>`).join('')}</div>
        <div class="bank">${it.map((w, k) => `<button class="tile ${placed.includes(k) ? 'gone' : ''}" data-i="${i}" data-in="${k}">${esc(w)}</button>`).join('')}</div>`;
    }
    // pick
    const opts = optsOf(day, it);
    const stack = opts.some((o) => o.length > 14);
    const q = it.q.includes('___')
      ? (() => { const [a, b] = it.q.split('___'); return `${esc(a)}<span class="blank">${v ? esc(it.q.startsWith('___') ? fillBlank('___', v) : v) : '&nbsp;'}</span>${esc(b)}`; })()
      : esc(it.q);
    return `${head}${it.he ? `<div class="prompt he">${it.he}</div>` : ''}${q ? `<div class="prompt">${q}</div>` : ''}
      <div class="choices n${opts.length === 3 && opts.some((o) => o.length > 9) ? 1 : opts.length} ${stack ? 'stack' : ''}">${opts.map((o) => {
        const mark = !checked(d) ? (v === o ? 'on' : '') : ansOf(d, i).includes(o) ? 'right' : v === o ? 'wrong' : '';
        return `<button class="choice ${HEB.test(o) ? 'he' : ''} ${mark}" ${lock} data-i="${i}" data-pick="${esc(o)}">${esc(o)}</button>`;
      }).join('')}</div>`;
  }

  const itemState = (d, i) => !checked(d) || !SCORED[DAYS[d].type] ? (isFilled(d, i) ? 'filled' : '') : isRight(d, i) ? 'right' : 'wrong';
  function scoreHTML(d) {
    const s = checked(d) && scoreOf(d);
    return s ? `<div class="score"><b>${s.right} מתוך ${s.of}</b> נכון. ${s.right === s.of ? 'מצוין!' : 'תקרא את ההסבר בכל שאלה שטעית בה.'}</div>` : '';
  }
  function tasksHTML(list, head) {
    if (!list || !list.length) return '';
    return `<section class="tasks"><h2>${head}</h2>${list.map((x) =>
      `<a class="task" href="${x.href}"><span class="tmin">${x.min} דק׳</span><b>${x.label}</b><span class="arr" aria-hidden="true">←</span></a>`).join('')}
      <p class="hint">מהאתר חוזרים לכאן עם "חזרה". כל מה שענית נשמר.</p></section>`;
  }
  function renderDay(d) {
    const day = DAYS[d];
    $('#view').innerHTML = `
      <section class="hero"><div class="kicker">${day.when || `יום ${d + 1} מתוך ${DAYS.length}`}</div><h1>${day.title}</h1><p>${day.intro}</p><span class="time">${day.time || 'בערך 20 דקות'}</span></section>
      ${tasksHTML(day.before, 'קודם, באתר')}
      <section class="rule"><h2>${day.ruleTitle || 'תזכורת'}</h2>${day.rule}</section>
      ${scoreHTML(d)}
      <section class="items">${day.items.map((_, i) => `<div class="item ${itemState(d, i)}" id="it${i}">${itemHTML(d, i)}</div>`).join('')}</section>
      ${day.answers && !checked(d) ? `<div class="checkbar"><button class="btn check" data-check>בדיקה</button><p>אחרי הבדיקה אי אפשר לשנות את התשובות.</p></div>` : ''}
      ${tasksHTML(day.after, 'ואחרי הדף, באתר')}`;
    $('#nav').innerHTML = (d > 0 ? `<button class="btn ghost" data-go="${d - 1}">הקודם</button>` : '') +
      `<button class="btn main" data-go="${d + 1}">${d === DAYS.length - 1 ? 'לשליחה לאהד' : DAYS[d + 1].dot ? `סיימתי, ל${DAYS[d + 1].dot}` : 'סיימתי, ליום הבא'}</button>`;
  }

  function sectionHead(d) {
    const day = DAYS[d], s = scoreOf(d);
    const res = !day.answers ? '' : !checked(d) ? ' (לא נבדק)' : s ? ` (${s.right}/${s.of} נכון)` : '';
    return `${day.when || `יום ${d + 1}`}: ${day.title}${res}`;
  }
  const mark = (d, i) => (checked(d) && scoreOf(d) ? (isRight(d, i) ? ' ✓' : ' ✗') : '');
  function summaryText() {
    let t = `${label} · ${tag}\n`;
    DAYS.forEach((day, d) => {
      t += `\n${sectionHead(d)}\n`;
      day.items.forEach((_, i) => { t += `${num(d, i)}. ${answerText(d, i) || '—'}${mark(d, i)}\n`; });
    });
    return t;
  }

  function renderSend() {
    const total = DAYS.reduce((s, day) => s + day.items.length, 0);
    const done = DAYS.reduce((s, day, d) => s + day.items.filter((_, i) => isFilled(d, i)).length, 0);
    const days = groups.filter(({ ids }) => ids.every(dayDone)).length;
    const preview = DAYS.map((day, d) => `<span class="he">${esc(sectionHead(d))}</span>` +
      day.items.map((_, i) => `${num(d, i)}. ${esc(answerText(d, i) || '—')}${mark(d, i)}`).join('\n')).join('\n');
    const scores = DAYS.map((_, d) => checked(d) && scoreOf(d)).filter(Boolean);
    const right = scores.reduce((s, x) => s + x.right, 0), of = scores.reduce((s, x) => s + x.of, 0);
    const hasAnswers = DAYS.some((day) => day.answers);
    $('#view').innerHTML = `
      <section class="hero"><div class="kicker">סוף השבוע</div><h1>${done === total ? 'סיימת את כל השבוע' : 'שולחים לאהד'}</h1>
        <p>${done === total ? 'כל הכבוד. תשלח לי ואני אעבור על הכול לפני השיעור הבא.' : 'אפשר לשלוח גם אם לא סיימת הכול. ככה אראה איפה נתקעת.'}</p></section>
      <div class="stat"><div><b>${days}/${groups.length}</b><span>ימים</span></div><div><b>${done}/${total}</b><span>תשובות</span></div>${of ? `<div><b>${right}/${of}</b><span>נכון בבדיקה</span></div>` : ''}</div>
      <div class="preview">${preview}</div>
      <p class="note">${hasAnswers ? 'אני אראה מה היה קשה, ונעבור על זה ביחד בשיעור.' : 'כאן אין בדיקה של נכון או לא נכון. את זה נעשה ביחד בשיעור, ככה תבין למה.'}</p>
      <div class="copied" id="copied" role="status"></div>`;
    $('#nav').innerHTML = `<button class="btn ghost" data-copy>העתקה</button><button class="btn wa" data-wa>שליחה בוואטסאפ</button>`;
  }

  function render() {
    if (!(S.day >= 0 && S.day <= DAYS.length)) S.day = 0;
    renderDots();
    S.day === DAYS.length ? renderSend() : renderDay(S.day);
  }
  function refreshItem(i) {
    $('#it' + i).classList.toggle('filled', isFilled(S.day, i));
    renderDots();
  }

  document.body.insertAdjacentHTML('afterbegin', `
    <div class="app"><div class="top"><div class="brandrow"><span>${label}</span><span class="logo">Anglit</span></div><div class="dots" id="dots"></div></div><main id="view"></main></div>
    <nav class="nav"><div class="in" id="nav"></div></nav>`);

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    const d = S.day;
    if (t.dataset.go !== undefined) { S.day = +t.dataset.go; save(); render(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (t.dataset.wa !== undefined) { open(`https://wa.me/${OWNER_PHONE}?text=${encodeURIComponent(summaryText())}`, '_blank'); return; }
    if (t.dataset.copy !== undefined) {
      const ok = () => { $('#copied').textContent = 'הועתק. אפשר להדביק בוואטסאפ.'; };
      const fail = () => { $('#copied').textContent = 'לא הצלחתי להעתיק. אפשר ללחוץ על "שליחה בוואטסאפ".'; };
      navigator.clipboard ? navigator.clipboard.writeText(summaryText()).then(ok, fail) : fail();
      return;
    }
    if (t.dataset.check !== undefined) {
      const empty = DAYS[d].items.filter((_, i) => !isFilled(d, i)).length;
      // No confirm(): in-app and embedded browsers can block it, and then the button silently does nothing.
      // First tap with empty answers warns in the page; a second tap checks anyway.
      if (empty && t.dataset.sure === undefined) {
        t.dataset.sure = '';
        t.textContent = 'לבדוק בכל זאת';
        t.nextElementSibling.textContent = `יש ${empty} שאלות בלי תשובה. אפשר לחזור ולענות, או ללחוץ שוב כדי לבדוק כבר עכשיו.`;
        t.nextElementSibling.classList.add('warn');
        return;
      }
      S.ck = { ...(S.ck || {}), [d]: true }; save(); render();
      $('.score, .items').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (checked(d)) return;
    const i = +t.dataset.i, k = id(d, i);
    if (t.dataset.in !== undefined) S.a[k] = [...(S.a[k] || []), +t.dataset.in];
    else if (t.dataset.out !== undefined) S.a[k] = (S.a[k] || []).filter((_, p) => p !== +t.dataset.out);
    else if (t.dataset.pick !== undefined) S.a[k] = S.a[k] === t.dataset.pick ? '' : t.dataset.pick;
    else return;
    save();
    $('#it' + i).innerHTML = itemHTML(d, i);
    refreshItem(i);
  });

  document.addEventListener('input', (e) => {
    const f = e.target.closest('.field'); if (!f || checked(S.day)) return;
    S.a[id(S.day, +f.dataset.i)] = f.value; save(); refreshItem(+f.dataset.i);
  });

  render();
})();
