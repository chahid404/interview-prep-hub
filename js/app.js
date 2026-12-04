/* ============================================================
   Interview Prep Hub: application logic
   ============================================================ */
(function () {
  'use strict';

  // ---------- Data assembly ----------
  // Concept-card tracks (Data Structures, Algorithms, Java, Banking, System Design, Patterns, SQL, Concurrency, Behavioral, Messaging, Microservices)
  const TRACKS = [window.DS_DATA, window.ALGO_DATA, window.JAVA_DATA, window.BANKING_DATA, window.SYSDESIGN_DATA, window.PATTERNS_DATA, window.SQL_DATA, window.CONCURRENCY_DATA, window.BEHAVIORAL_DATA, window.MESSAGING_DATA, window.MICROSERVICES_DATA];
  const ALL_CONCEPTS = TRACKS.flatMap(t => t.concepts.map(c => ({ ...c, track: t.track, trackLabel: t.label })));
  // Problems are a separate dataset (not concept cards) — handled by their own renderer
  const PROBLEMS = window.PROBLEMS_DATA;

  // ---------- State (persisted) ----------
  const STORE_KEY = 'cc-interview-prep-v1';
  const defaultState = { learned: {}, theme: 'light', quizScores: [], flashKnown: [] };
  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return { ...defaultState };
      return { ...defaultState, ...JSON.parse(raw) };
    } catch { return { ...defaultState }; }
  }
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
  }

  // ---------- Helpers ----------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const trackColor = { dsa: 'var(--dsa)', ds: 'var(--ds)', algo: 'var(--algo)', java: 'var(--java)', banking: 'var(--banking)', problems: 'var(--problems)', sysdesign: 'var(--sysdesign)', patterns: 'var(--patterns)', sql: 'var(--sql)', concurrency: 'var(--concurrency)', behavioral: 'var(--behavioral)', messaging: 'var(--messaging)', microservices: 'var(--microservices)' };
  const trackLabel = { dsa: 'DSA & Algo', ds: 'Data Structures', algo: 'Algorithms', java: 'Spring & Java', banking: 'Banking & Finance', problems: 'Coding Problems', sysdesign: 'System Design', patterns: 'Design Patterns', sql: 'SQL & Database', concurrency: 'Java Concurrency', behavioral: 'Behavioral', messaging: 'Message Brokers', microservices: 'Microservices' };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }
  // "Maximum Subarray (Kadane)" → "maximum_subarray"
  function snakeCase(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  }
  // code already contains HTML entities we WANT (it's pre-formatted), so we trust it but balance brackets
  function trust(s) { return s; }

  // Build an IDE-style code block (window chrome + filename + copy) around raw source.
  // `lang` is the highlight.js language (e.g. 'java'); `filename` shows in the title bar.
  function codeBlock(rawCode, filename, lang) {
    const safe = esc(rawCode);
    return `<div class="ide" data-lang="${lang || 'java'}">
      <div class="ide__bar">
        <span class="ide__file">${esc(filename || 'Solution.java')}</span>
        <button class="ide__copy" title="Copy code">Copy</button>
      </div>
      <pre class="ide__pre"><code class="hljs language-${lang || 'java'}">${safe}</code></pre>
    </div>`;
  }

  // Highlight + wire copy buttons for any .ide blocks inside a root element.
  function enhanceCode(root) {
    $$('.ide', root).forEach(ide => {
      const codeEl = $('code', ide);
      if (codeEl && !codeEl.dataset.highlighted && window.hljs) {
        try { hljs.highlightElement(codeEl); codeEl.dataset.highlighted = '1'; } catch {}
      }
      const copyBtn = $('.ide__copy', ide);
      if (copyBtn && !copyBtn.dataset.wired) {
        copyBtn.dataset.wired = '1';
        copyBtn.onclick = async () => {
          const text = $('code', ide).innerText;
          try {
            if (navigator.clipboard && window.isSecureContext) {
              await navigator.clipboard.writeText(text);
            } else {
              // Fallback for non-secure contexts
              const ta = document.createElement('textarea');
              ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
              document.body.appendChild(ta); ta.select();
              document.execCommand('copy'); ta.remove();
            }
            copyBtn.textContent = 'Copied ✓';
            copyBtn.classList.add('is-copied');
          } catch {
            copyBtn.textContent = 'Copy failed';
          }
          setTimeout(() => { copyBtn.textContent = 'Copy'; copyBtn.classList.remove('is-copied'); }, 1500);
        };
      }
    });
  }

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('is-visible'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.classList.remove('is-visible'); setTimeout(() => { el.hidden = true; }, 200); }, 2200);
  }

  // ---------- Theme ----------
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    $$('.theme-toggle__icon').forEach(icon => {
      const next = state.theme === 'dark' ? 'Light' : 'Dark';
      icon.textContent = icon.closest('.theme-toggle--wide') ? next + ' theme' : next;
    });
    // Swap highlight.js theme to match
    const dark = document.getElementById('hljsDark');
    const light = document.getElementById('hljsLight');
    if (dark && light) {
      // Code blocks always use the dark IDE look, so the dark hljs theme is always active.
      // (We keep the light theme disabled to avoid bleeding into the dark code chrome.)
      dark.disabled = false;
      light.disabled = true;
    }
  }
  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(); saveState();
  }

  // ---------- Navigation ----------
  function navigate(view, push = true) {
    $$('.view').forEach(v => v.classList.remove('is-active'));
    const target = $('#' + view);
    if (!target) return;
    target.classList.add('is-active');
    $$('.sidenav__link').forEach(l => l.classList.toggle('is-active', l.dataset.nav === view));
    if (push) history.replaceState(null, '', '#' + view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    closeSidebar();   // close mobile drawer on navigation
  }

  function openSidebar() {
    $('#sidebar').classList.add('is-open');
    $('#sidebarBackdrop').classList.add('is-visible');
    $('#sidebarToggle')?.setAttribute('aria-expanded', 'true');
  }
  function closeSidebar() {
    $('#sidebar')?.classList.remove('is-open');
    $('#sidebarBackdrop')?.classList.remove('is-visible');
    $('#sidebarToggle')?.setAttribute('aria-expanded', 'false');
  }

  // ---------- Concept cards rendering ----------
  function topicChips(trackKey) {
    const data = TRACKS.find(t => t.track === trackKey);
    const container = $('#' + trackKey + 'Chips');
    container.innerHTML = '';
    const all = document.createElement('button');
    all.className = 'chip is-active';
    all.textContent = 'All';
    all.dataset.topic = 'all';
    all.onclick = () => { $$('.chip', container).forEach(c => c.classList.remove('is-active')); all.classList.add('is-active'); filterCards(trackKey, 'all'); };
    container.appendChild(all);
    data.topics.forEach(t => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.textContent = t;
      b.dataset.topic = t;
      b.onclick = () => {
        $$('.chip', container).forEach(c => c.classList.remove('is-active'));
        b.classList.add('is-active');
        filterCards(trackKey, t);
      };
      container.appendChild(b);
    });
  }

  function renderCards(trackKey, filterTopic = 'all', query = '') {
    const data = TRACKS.find(t => t.track === trackKey);
    const wrap = $('#' + trackKey + 'Cards');
    const q = query.trim().toLowerCase();
    wrap.innerHTML = '';
    let count = 0;
    data.concepts.forEach(concept => {
      if (filterTopic !== 'all' && concept.topic !== filterTopic) return;
      const hay = (concept.title + ' ' + concept.q + ' ' + concept.a + ' ' + (concept.code || '') + ' ' + concept.topic).toLowerCase();
      if (q && !hay.includes(q)) return;
      wrap.appendChild(cardEl(concept, trackKey));
      count++;
    });
    if (count === 0) {
      wrap.innerHTML = '<p style="color:var(--text-mute);padding:20px;text-align:center;grid-column:1/-1">No concepts match your filter.</p>';
    }
  }

  function cardEl(concept, trackKey) {
    const learned = !!state.learned[concept.id];
    const art = document.createElement('article');
    art.className = 'card' + (learned ? ' is-learned' : '');
    art.dataset.track = trackKey;
    art.dataset.id = concept.id;
    art.innerHTML = `
      <div class="card__head">
        <div class="card__titlewrap">
          <span class="card__tag">${esc(concept.topic)}</span>
          <h3 class="card__title">${esc(concept.title)}</h3>
        </div>
        <button class="card__learned ${learned ? 'is-on' : ''}" title="Mark as learned" aria-label="Toggle learned">✓</button>
      </div>
      <div class="card__body">
        <p><strong>Q:</strong> ${esc(concept.q)}</p>
        <p>${esc(concept.a)}</p>
        ${concept.points ? `<ul>${concept.points.map(p => `<li>${p.replace(/</g,'&lt;').replace(/&lt;(\/?)(strong|code|kbd|em)/g,'<$1$2')}</li>`).join('')}</ul>` : ''}
        ${concept.tip ? `<div class="card__hint">${esc(concept.tip)}</div>` : ''}
        ${concept.code ? `
          <button class="code-toggle">▸ Show code</button>
          <div class="card__code" hidden>${codeBlock(concept.code, trackKey === 'sql' ? 'query.sql' : 'Solution.java', trackKey === 'sql' ? 'sql' : 'java')}</div>` : ''}
        <div class="card__expand">
          <h4>Complexity</h4>
          <p>${concept.complexity.replace(/</g,'&lt;').replace(/&lt;(\/?)(strong|code|kbd|em)/g,'<$1$2')}</p>
          <h4>Follow-up</h4>
          <p>${esc(concept.followup)}</p>
        </div>
      </div>
      <div class="card__foot">
        <span class="card__complexity">${concept.topic}</span>
        <button class="card__expand-btn">More ▾</button>
      </div>
    `;
    // events
    $('.card__learned', art).onclick = (e) => { e.stopPropagation(); toggleLearned(concept.id, art); };
    const toggleCode = $('.code-toggle', art);
    const codeWrap = $('.card__code', art);
    if (toggleCode && codeWrap) {
      toggleCode.onclick = () => {
        const open = !codeWrap.hidden;
        codeWrap.hidden = open;
        toggleCode.textContent = open ? '▸ Show code' : '▾ Hide code';
      };
    }
    const expandBtn = $('.card__expand-btn', art);
    expandBtn.onclick = () => {
      art.classList.toggle('is-open');
      expandBtn.textContent = art.classList.contains('is-open') ? 'Less ▴' : 'More ▾';
    };
    enhanceCode(art);   // syntax-highlight + wire copy buttons
    return art;
  }

  function toggleLearned(id, cardEl) {
    if (state.learned[id]) { delete state.learned[id]; cardEl.classList.remove('is-learned'); $('.card__learned', cardEl).classList.remove('is-on'); }
    else { state.learned[id] = true; cardEl.classList.add('is-learned'); $('.card__learned', cardEl).classList.add('is-on'); toast('Marked as learned ✓'); }
    saveState(); updateProgress();
  }

  function filterCards(trackKey, topic) {
    const q = $('#' + trackKey + 'Search').value;
    renderCards(trackKey, topic, q);
  }

  function markTrackAll(trackKey) {
    const data = TRACKS.find(t => t.track === trackKey);
    const allOn = data.concepts.every(c => state.learned[c.id]);
    data.concepts.forEach(c => { if (allOn) delete state.learned[c.id]; else state.learned[c.id] = true; });
    saveState(); renderCards(trackKey, 'all', $('#' + trackKey + 'Search').value); updateProgress();
    toast(allOn ? 'Cleared track' : 'Track marked learned ✓');
  }

  // ---------- Coding problems rendering ----------
  function problemsChips() {
    const container = $('#problemsChips');
    container.innerHTML = '';
    const all = document.createElement('button');
    all.className = 'chip is-active';
    all.textContent = 'All';
    all.onclick = () => { $$('#problemsChips .chip').forEach(c => c.classList.remove('is-active')); all.classList.add('is-active'); renderProblems('all'); };
    container.appendChild(all);
    PROBLEMS.difficulties.forEach(d => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.textContent = d;
      b.onclick = () => { $$('#problemsChips .chip').forEach(c => c.classList.remove('is-active')); b.classList.add('is-active'); renderProblems(d); };
      container.appendChild(b);
    });
  }

  function renderProblems(difficulty = 'all', query = '') {
    const wrap = $('#problemsCards');
    const q = query.trim().toLowerCase();
    wrap.innerHTML = '';
    let idx = 0;
    let count = 0;
    const filtered = PROBLEMS.problems.filter(p => {
      if (difficulty !== 'all' && p.difficulty !== difficulty) return false;
      const hay = (p.title + ' ' + p.statement + ' ' + p.pattern + ' ' + p.tags.join(' ') + ' ' + p.complexity).toLowerCase();
      if (q && !hay.includes(q)) return false;
      return true;
    });
    if (filtered.length === 0) {
      wrap.innerHTML = '<p style="color:var(--text-mute);padding:20px;text-align:center;grid-column:1/-1">No problems match your filter.</p>';
      return;
    }
    filtered.forEach(p => {
      idx++;
      const solved = !!state.learned['prob-' + p.id];
      const num = (p.leetcode ? '#' + p.leetcode + ' · ' : '');
      const art = document.createElement('article');
      art.className = 'problem' + (solved ? ' is-solved' : '');
      art.dataset.id = p.id;
      art.innerHTML = `
        <div class="problem__head">
          <div class="problem__titlewrap">
            <div class="problem__meta">
              <span class="problem__num">${num}Problem ${count + 1}</span>
              <span class="difficulty difficulty--${p.difficulty}">${p.difficulty}</span>
              <span class="problem__pattern">${esc(p.pattern)}</span>
            </div>
            <h3 class="problem__title">${esc(p.title)}</h3>
          </div>
          <button class="problem__solved ${solved ? 'is-on' : ''}" title="Mark as solved" aria-label="Toggle solved">✓</button>
        </div>
        <div class="problem__body">
          <p class="problem__statement">${esc(p.statement)}</p>
          <div class="problem__example">${esc(p.example)}</div>
          <button class="problem__reveal">▸ Reveal solution &amp; approach</button>
          <div class="problem__solution" hidden>
            <p class="problem__approach"><strong>Approach:</strong> ${esc(p.approach)}</p>
            <div class="problem__code">${codeBlock(p.code, snakeCase(p.title) + '.java', 'java')}</div>
            <div class="problem__tags">${p.tags.map(t => `<span class="problem__tag">${esc(t)}</span>`).join('')}</div>
          </div>
        </div>
        <div class="problem__foot">
          <span class="problem__complexity">${p.complexity.replace(/</g,'&lt;').replace(/&lt;(\/?)(strong|code)/g,'<$1$2')}</span>
          <button class="card__expand-btn" data-edge>Edge ▾</button>
        </div>
        <div class="card__expand" style="padding:0 20px 18px">
          <p class="problem__edge"><strong>Edge cases and follow-up:</strong> ${esc(p.edge)}</p>
        </div>
      `;
      // events
      const revealBtn = $('.problem__reveal', art);
      const solution = $('.problem__solution', art);
      revealBtn.onclick = () => {
        solution.hidden = !solution.hidden;
        revealBtn.textContent = solution.hidden ? '▸ Reveal solution & approach' : '▴ Hide solution';
      };
      $('.problem__solved', art).onclick = (e) => { e.stopPropagation(); toggleSolved(p.id, art); };
      // edge expand
      const edgeBtn = $('[data-edge]', art);
      const edgePanel = $('.card__expand', art);
      edgePanel.style.display = 'none';
      edgeBtn.onclick = () => {
        const open = edgePanel.style.display === 'block';
        edgePanel.style.display = open ? 'none' : 'block';
        edgeBtn.textContent = open ? 'Edge ▾' : 'Edge ▴';
      };
      enhanceCode(art);   // syntax-highlight + wire copy buttons
      wrap.appendChild(art);
      count++;
    });
  }

  function toggleSolved(id, el) {
    const key = 'prob-' + id;
    if (state.learned[key]) { delete state.learned[key]; el.classList.remove('is-solved'); $('.problem__solved', el).classList.remove('is-on'); }
    else { state.learned[key] = true; el.classList.add('is-solved'); $('.problem__solved', el).classList.add('is-on'); toast('Marked solved ✓'); }
    saveState(); updateProgress();
  }

  function markProblemsAll() {
    const allOn = PROBLEMS.problems.every(p => state.learned['prob-' + p.id]);
    PROBLEMS.problems.forEach(p => { const k = 'prob-' + p.id; if (allOn) delete state.learned[k]; else state.learned[k] = true; });
    saveState(); const d = $$('#problemsChips .chip.is-active')[0]?.textContent || 'All'; renderProblems(d === 'All' ? 'all' : d, $('#problemsSearch').value); updateProgress();
    toast(allOn ? 'Cleared all problems' : 'All problems marked solved ✓');
  }

  // ---------- Flashcards ----------
  let flashDeck = [];
  let flashIdx = 0;
  let flashFilter = 'all';

  function buildFlashDeck() {
    flashDeck = window.FLASHCARDS.filter(c => flashFilter === 'all' || c.track === flashFilter);
    if (flashIdx >= flashDeck.length) flashIdx = 0;
    renderFlash();
  }
  function renderFlash() {
    const total = flashDeck.length;
    $('#flashTotal').textContent = total;
    if (total === 0) {
      $('#flashFront').textContent = 'No cards in this filter.';
      $('#flashBack').textContent = '';
      $('#flashTag').textContent = '';
      $('#flashIndex').textContent = 0;
      return;
    }
    const c = flashDeck[flashIdx];
    const card = $('#flashCard');
    card.classList.remove('is-flipped');
    $('#flashIndex').textContent = flashIdx + 1;
    $('#flashTag').textContent = trackLabel[c.track] + ' · ' + c.topic;
    $('#flashFront').textContent = c.front;
    $('#flashBack').textContent = c.back;
  }

  // ---------- Quiz ----------
  let quiz = null;

  function quizStartScreen() {
    const root = $('#quizRoot');
    root.innerHTML = `
      <div class="quiz__screen quiz__start">
        <h3>Ready to test yourself?</h3>
        <p>${window.QUIZ.meta.total} questions across DSA, Spring &amp; Java, and Banking &amp; Finance. ${window.QUIZ.meta.perQuestionSec}s per question. Instant feedback with explanations.</p>
        <div class="quiz__meta">
          <div class="quiz__metum"><strong>${window.QUIZ.meta.total}</strong><small>Questions</small></div>
          <div class="quiz__metum"><strong>${window.QUIZ.meta.perQuestionSec}s</strong><small>Per question</small></div>
          <div class="quiz__metum"><strong>${window.QUIZ.meta.passPct}%</strong><small>To pass</small></div>
          ${state.quizScores.length ? `<div class="quiz__metum"><strong>${Math.max(...state.quizScores.map(s=>s.pct))}%</strong><small>Best score</small></div>` : ''}
        </div>
        <button class="btn btn--primary" id="quizStartBtn">Start quiz</button>
      </div>`;
    $('#quizStartBtn').onclick = startQuiz;
  }

  function startQuiz() {
    const shuffled = shuffle([...window.QUIZ.questions]);
    quiz = {
      questions: shuffled,
      idx: 0,
      correct: 0,
      answers: [],
      timeLeft: window.QUIZ.meta.perQuestionSec,
      timer: null,
      startedAt: Date.now()
    };
    renderQuestion();
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderQuestion() {
    const q = quiz.questions[quiz.idx];
    const root = $('#quizRoot');
    const pct = (quiz.idx / quiz.questions.length) * 100;
    root.innerHTML = `
      <div class="quiz__screen">
        <div class="quiz__bar"><div class="quiz__bar-fill" style="--done:${pct / 100}"></div></div>
        <div class="quiz__timer" id="quizTimer">⏱ ${quiz.timeLeft}s</div>
        <p class="quiz__qnum">Question ${quiz.idx + 1} of ${quiz.questions.length} · <span style="color:${trackColor[q.track]}">${trackLabel[q.track]}</span></p>
        <h3 class="quiz__question">${esc(q.q)}</h3>
        <div class="quiz__options" id="quizOptions">
          ${q.options.map((o, i) => `<button class="quiz__option" data-i="${i}"><span class="opt-letter">${String.fromCharCode(65 + i)}</span><span>${esc(o)}</span></button>`).join('')}
        </div>
        <div class="quiz__explain" id="quizExplain" hidden></div>
        <div style="display:flex;justify-content:flex-end"><button class="btn btn--primary" id="quizNext" hidden>Next question</button></div>
      </div>`;
    $$('#quizOptions .quiz__option').forEach(btn => btn.onclick = () => answer(parseInt(btn.dataset.i, 10)));
    startTimer();
  }

  function startTimer() {
    clearInterval(quiz.timer);
    quiz.timer = setInterval(() => {
      quiz.timeLeft--;
      const t = $('#quizTimer');
      if (t) {
        t.textContent = '⏱ ' + quiz.timeLeft + 's';
        t.classList.toggle('is-low', quiz.timeLeft <= 10);
      }
      if (quiz.timeLeft <= 0) { clearInterval(quiz.timer); answer(-1); } // timeout = no answer
    }, 1000);
  }

  function answer(choice) {
    clearInterval(quiz.timer);
    const q = quiz.questions[quiz.idx];
    const isCorrect = choice === q.answer;
    if (isCorrect) quiz.correct++;
    quiz.answers.push({ q: q.q, chosen: choice, correct: q.answer, isCorrect, track: q.track, options: q.options });

    $$('#quizOptions .quiz__option').forEach((btn, i) => {
      btn.disabled = true;
      if (i === q.answer) btn.classList.add('is-correct');
      if (i === choice && !isCorrect) btn.classList.add('is-wrong');
    });
    const ex = $('#quizExplain');
    ex.hidden = false;
    ex.innerHTML = `<strong>${isCorrect ? 'Correct.' : (choice === -1 ? 'Time\'s up.' : 'Not quite.')}</strong> ${esc(q.explain)}`;
    $('#quizNext').hidden = false;
    $('#quizNext').onclick = nextQuestion;
  }

  function nextQuestion() {
    quiz.idx++;
    quiz.timeLeft = window.QUIZ.meta.perQuestionSec;
    if (quiz.idx >= quiz.questions.length) finishQuiz();
    else renderQuestion();
  }

  function finishQuiz() {
    const pct = Math.round((quiz.correct / quiz.questions.length) * 100);
    const passed = pct >= window.QUIZ.meta.passPct;
    const dur = Math.round((Date.now() - quiz.startedAt) / 1000);
    state.quizScores.push({ pct, correct: quiz.correct, total: quiz.questions.length, at: Date.now(), duration: dur });
    saveState();

    // per-track breakdown
    const byTrack = {};
    quiz.answers.forEach(a => {
      byTrack[a.track] = byTrack[a.track] || { correct: 0, total: 0 };
      byTrack[a.track].total++;
      if (a.isCorrect) byTrack[a.track].correct++;
    });

    const C = 2 * Math.PI * 80; // circumference for r=80
    const offset = C - (C * pct / 100);
    const color = passed ? 'var(--success)' : 'var(--danger)';

    const root = $('#quizRoot');
    root.innerHTML = `
      <div class="quiz__screen quiz__result">
        <div class="quiz__score-ring">
          <svg viewBox="0 0 180 180">
            <circle class="quiz__score-track" cx="90" cy="90" r="80"></circle>
            <circle class="quiz__score-bar" cx="90" cy="90" r="80" style="stroke:${color};stroke-dashoffset:${offset}"></circle>
          </svg>
          <div class="quiz__score-label">
            <strong style="color:${color}">${pct}%</strong>
            <small>${quiz.correct}/${quiz.questions.length} correct</small>
          </div>
        </div>
        <h3>${passed ? 'You\'re ready.' : 'Keep going.'}</h3>
        <p style="color:var(--text-soft)">${passed ? 'You hit the ' + window.QUIZ.meta.passPct + '% bar: solid command of the material.' : 'Pass mark is ' + window.QUIZ.meta.passPct + '%. Review the topics below and retry.'}</p>
        <div class="quiz__breakdown">
          ${Object.entries(byTrack).map(([t, s]) => `<div class="quiz__break"><strong style="color:${trackColor[t]}">${Math.round(s.correct/s.total*100)}%</strong><small>${trackLabel[t]}</small></div>`).join('')}
        </div>
        <details class="quiz__review">
          <summary style="cursor:pointer;font-weight:600;margin-bottom:8px">Review answers</summary>
          ${quiz.answers.map((a, i) => `
            <div class="quiz__review-item">
              <div class="ri-q">${i + 1}. ${esc(a.q)}</div>
              <div class="ri-a ${a.isCorrect ? 'is-right' : 'is-wrong'}">${a.isCorrect ? '✓' : '✗'} Your answer: ${a.chosen === -1 ? '(no answer)' : esc(a.options[a.chosen])}</div>
              ${!a.isCorrect ? `<div class="ri-a is-right">Correct: ${esc(a.options[a.correct])}</div>` : ''}
            </div>`).join('')}
        </details>
        <div style="margin-top:24px;display:flex;gap:12px;justify-content:center">
          <button class="btn btn--primary" onclick="location.hash='quiz'">Retry quiz ↻</button>
          <button class="btn btn--ghost" data-nav="flashcards">Review flashcards</button>
        </div>
      </div>`;
    $('[data-nav="flashcards"]', root).onclick = () => navigate('flashcards');
    // wire retry
    const retry = $$('button', root).find(b => /retry/i.test(b.textContent) || /↻/.test(b.textContent));
    if (retry) retry.onclick = (e) => { e.preventDefault(); quizStartScreen(); };
    updateProgress();
  }

  // ---------- Cheat sheets ----------
  function renderCheats() {
    const root = $('#cheatsRoot');
    root.innerHTML = `
      <div class="cheat">
        <div class="cheat__head"><h3>Big-O Complexity Cheatsheet</h3><p>Time complexity of common data structure operations</p></div>
        <table>
          <thead><tr><th>Operation</th><th>Array</th><th>Linked List</th><th>HashMap</th><th>BST (balanced)</th><th>Heap</th></tr></thead>
          <tbody>
            <tr><td>Access</td><td class="big-o-good">O(1)</td><td class="big-o-bad">O(n)</td><td class="big-o-mid">O(1)*</td><td class="big-o-mid">O(log n)</td><td class="big-o-bad">O(n)</td></tr>
            <tr><td>Search</td><td class="big-o-bad">O(n)</td><td class="big-o-bad">O(n)</td><td class="big-o-good">O(1)*</td><td class="big-o-mid">O(log n)</td><td class="big-o-mid">O(n)</td></tr>
            <tr><td>Insert</td><td class="big-o-bad">O(n)</td><td class="big-o-good">O(1)</td><td class="big-o-good">O(1)*</td><td class="big-o-mid">O(log n)</td><td class="big-o-mid">O(log n)</td></tr>
            <tr><td>Delete</td><td class="big-o-bad">O(n)</td><td class="big-o-good">O(1)</td><td class="big-o-good">O(1)*</td><td class="big-o-mid">O(log n)</td><td class="big-o-mid">O(log n)</td></tr>
          </tbody>
        </table>
        <p style="padding:10px 16px;font-size:.78rem;color:var(--text-mute)">* HashMap average; worst case O(log n) with treeified buckets.</p>
      </div>

      <div class="cheat">
        <div class="cheat__head"><h3>Sorting Algorithms</h3><p>Best / Average / Worst time and space</p></div>
        <table>
          <thead><tr><th>Algorithm</th><th>Best</th><th>Average</th><th>Worst</th><th>Space</th><th>Stable</th></tr></thead>
          <tbody>
            <tr><td>Merge sort</td><td class="big-o-mid">O(n log n)</td><td class="big-o-mid">O(n log n)</td><td class="big-o-mid">O(n log n)</td><td>O(n)</td><td>✓</td></tr>
            <tr><td>Quick sort</td><td class="big-o-mid">O(n log n)</td><td class="big-o-mid">O(n log n)</td><td class="big-o-bad">O(n²)</td><td>O(log n)</td><td>✗</td></tr>
            <tr><td>Heap sort</td><td class="big-o-mid">O(n log n)</td><td class="big-o-mid">O(n log n)</td><td class="big-o-mid">O(n log n)</td><td>O(1)</td><td>✗</td></tr>
            <tr><td>Insertion</td><td class="big-o-good">O(n)</td><td class="big-o-bad">O(n²)</td><td class="big-o-bad">O(n²)</td><td>O(1)</td><td>✓</td></tr>
            <tr><td>Bubble</td><td class="big-o-good">O(n)</td><td class="big-o-bad">O(n²)</td><td class="big-o-bad">O(n²)</td><td>O(1)</td><td>✓</td></tr>
            <tr><td>TimSort*</td><td class="big-o-good">O(n)</td><td class="big-o-mid">O(n log n)</td><td class="big-o-mid">O(n log n)</td><td>O(n)</td><td>✓</td></tr>
          </tbody>
        </table>
        <p style="padding:10px 16px;font-size:.78rem;color:var(--text-mute)">* Java <code>Collections.sort</code> / <code>Arrays.sort</code> on objects.</p>
      </div>

      <div class="cheat">
        <div class="cheat__head"><h3>Spring Boot Annotations</h3><p>The ones you must know cold</p></div>
        <table>
          <thead><tr><th>Annotation</th><th>Purpose</th></tr></thead>
          <tbody>
            <tr><td><code>@SpringBootApplication</code></td><td>Config + auto-config + component scan</td></tr>
            <tr><td><code>@RestController</code></td><td>@Controller + @ResponseBody (JSON)</td></tr>
            <tr><td><code>@Service</code></td><td>Business logic service bean</td></tr>
            <tr><td><code>@Repository</code></td><td>Data access bean (translates exceptions)</td></tr>
            <tr><td><code>@Configuration</code></td><td>Class with @Bean definitions</td></tr>
            <tr><td><code>@Bean</code></td><td>Declares a bean (method-level)</td></tr>
            <tr><td><code>@Autowired</code></td><td>Inject a dependency (optional on single ctor)</td></tr>
            <tr><td><code>@Component</code></td><td>Generic Spring-managed component</td></tr>
            <tr><td><code>@Transactional</code></td><td>Wraps method in a DB transaction</td></tr>
            <tr><td><code>@RequestMapping</code></td><td>Map web requests (class/method)</td></tr>
            <tr><td><code>@Valid</code></td><td>Trigger Bean Validation on a param</td></tr>
            <tr><td><code>@ConfigurationProperties</code></td><td>Bind typed config from yml/properties</td></tr>
          </tbody>
        </table>
      </div>

      <div class="cheat">
        <div class="cheat__head"><h3>JPA / Hibernate Quick Ref</h3><p>Common annotations &amp; query patterns</p></div>
        <table>
          <thead><tr><th>Annotation / Feature</th><th>Use</th></tr></thead>
          <tbody>
            <tr><td><code>@Entity</code></td><td>Marks a class as a JPA entity</td></tr>
            <tr><td><code>@Table</code></td><td>Custom table name</td></tr>
            <tr><td><code>@Id</code> + <code>@GeneratedValue</code></td><td>Primary key</td></tr>
            <tr><td><code>@OneToMany</code> / <code>@ManyToOne</code></td><td>Relationships (set mappedBy)</td></tr>
            <tr><td><code>@JoinColumn</code></td><td>FK column name</td></tr>
            <tr><td><code>FetchType.LAZY</code></td><td>Default for x-to-many (avoids eager N+1)</td></tr>
            <tr><td><code>@Version</code></td><td>Optimistic locking</td></tr>
            <tr><td><code>JOIN FETCH</code></td><td>Fix N+1: load the association in one query</td></tr>
            <tr><td><code>findBy&lt;Field&gt;</code></td><td>Derived query method</td></tr>
            <tr><td><code>@Query("JPQL")</code></td><td>Custom JPQL/native query</td></tr>
          </tbody>
        </table>
      </div>

      <div class="cheat">
        <div class="cheat__head"><h3>Banking Glossary</h3><p>Key terms to drop confidently</p></div>
        <table>
          <thead><tr><th>Term</th><th>Meaning</th></tr></thead>
          <tbody>
            <tr><td>NOSTRO</td><td>Our foreign-currency account at another bank</td></tr>
            <tr><td>VOSTRO</td><td>A foreign bank's account at our bank</td></tr>
            <tr><td>IBAN</td><td>International Bank Account Number (mod-97 validated)</td></tr>
            <tr><td>SEPA SCT/SCT Inst</td><td>Euro retail rails, batch or instant (&lt;10s)</td></tr>
            <tr><td>RTGS</td><td>Real-Time Gross Settlement (high value)</td></tr>
            <tr><td>Issuer / Acquirer</td><td>Cardholder's / merchant's bank</td></tr>
            <tr><td>PD · LGD · EAD</td><td>Probability/Loss/Exposure at default → Expected Loss</td></tr>
            <tr><td>LCR · NSFR</td><td>Liquidity ratios (Basel III), ≥ 100%</td></tr>
            <tr><td>SCA</td><td>Strong Customer Authentication (PSD2)</td></tr>
            <tr><td>AISP / PISP</td><td>Open Banking: read accounts / initiate payments</td></tr>
          </tbody>
        </table>
      </div>
    `;
  }

  // ---------- Progress ----------
  function updateProgress() {
    const total = ALL_CONCEPTS.length + PROBLEMS.problems.length;
    const learnedConcepts = Object.keys(state.learned).filter(k => !k.startsWith('prob-') && ALL_CONCEPTS.some(c => c.id === k)).length;
    const learnedProblems = PROBLEMS.problems.filter(p => state.learned['prob-' + p.id]).length;
    const learned = learnedConcepts + learnedProblems;
    const pct = total ? Math.round((learned / total) * 100) : 0;
    const ring = 326.7; // 2πr for r=52
    $('#progressBar').style.strokeDashoffset = ring - (ring * pct / 100);
    $('#progressPct').textContent = pct + '%';
    const sbProgress = $('#sidebarProgress');
    if (sbProgress) sbProgress.textContent = pct + '% mastered';

    // stats
    $('#statConcepts').textContent = ALL_CONCEPTS.length;
    $('#statProblems').textContent = PROBLEMS.problems.length;
    $('#statFlash').textContent = window.FLASHCARDS.length;
    $('#statQuiz').textContent = window.QUIZ.questions.length;
    $('#statCode').textContent = ALL_CONCEPTS.filter(c => c.code).length + PROBLEMS.problems.length;

    // track meta
    TRACKS.forEach(t => {
      const learnedInTrack = t.concepts.filter(c => state.learned[c.id]).length;
      const meta = $('#track' + cap(t.track) + 'Meta');
      if (meta) meta.textContent = `${learnedInTrack} of ${t.concepts.length} learned, ${t.topics.length} topics`;
      meta?.closest('tr')?.style.setProperty('--done', learnedInTrack / t.concepts.length);
    });
    // problems track meta
    const solvedProblems = PROBLEMS.problems.filter(p => state.learned['prob-' + p.id]).length;
    const pm = $('#trackProblemsMeta');
    if (pm) pm.textContent = `${solvedProblems} of ${PROBLEMS.problems.length} solved, ${PROBLEMS.difficulties.length} levels`;
    pm?.closest('tr')?.style.setProperty('--done', solvedProblems / PROBLEMS.problems.length);
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ---------- Global search ----------
  let searchIdx = -1;
  let searchResultsCache = [];

  function openSearch() {
    $('#searchOverlay').hidden = false;
    setTimeout(() => $('#globalSearch').focus(), 30);
    runSearch('');
  }
  function closeSearch() {
    $('#searchOverlay').hidden = true;
    $('#globalSearch').value = '';
    searchIdx = -1;
  }
  function runSearch(query) {
    const q = query.trim().toLowerCase();
    const res = $('#searchResults');
    if (!q) {
      res.innerHTML = '<div class="search-result--empty">Start typing to search concepts, code, and terms across all tracks.</div>';
      searchResultsCache = [];
      return;
    }
    const matches = ALL_CONCEPTS.filter(c => {
      const hay = (c.title + ' ' + c.q + ' ' + c.a + ' ' + c.topic + ' ' + (c.code || '') + ' ' + (c.followup || '')).toLowerCase();
      return hay.includes(q);
    }).slice(0, 12);
    // also search coding problems
    const problemMatches = PROBLEMS.problems.filter(p => {
      const hay = (p.title + ' ' + p.statement + ' ' + p.pattern + ' ' + p.tags.join(' ') + ' ' + p.approach).toLowerCase();
      return hay.includes(q);
    }).map(p => ({ ...p, track: 'problems', topic: p.pattern + ' · ' + p.difficulty, q: p.statement, a: p.title, id: p.id }));
    const combined = [...matches, ...problemMatches].slice(0, 12);
    searchResultsCache = combined;
    searchIdx = -1;
    if (combined.length === 0) {
      res.innerHTML = '<div class="search-result--empty">No matches. Try another term.</div>';
      return;
    }
    res.innerHTML = combined.map((c, i) => {
      const snip = c.track === 'problems' ? (c.statement || '').slice(0, 100) : snippet(c, q);
      return `<div class="search-result" data-i="${i}" data-track="${c.track}" data-id="${c.id}">
        <div class="search-result__track" style="color:${trackColor[c.track]}">${trackLabel[c.track]} · ${esc(c.topic)}</div>
        <div class="search-result__title">${highlight(c.title, q)}</div>
        <div class="search-result__snippet">${highlight(snip, q)}</div>
      </div>`;
    }).join('');
    $$('#searchResults .search-result').forEach(el => {
      el.onclick = () => openConcept(el.dataset.track, el.dataset.id);
    });
  }
  function snippet(c, q) {
    const text = c.q + ' ' + c.a;
    const i = text.toLowerCase().indexOf(q);
    if (i < 0) return c.q;
    const start = Math.max(0, i - 30);
    return (start > 0 ? '…' : '') + text.slice(start, start + 100) + '…';
  }
  function highlight(text, q) {
    const safe = esc(text);
    if (!q) return safe;
    const re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    return safe.replace(re, '<mark style="background:var(--primary-soft);color:var(--primary-strong);padding:0 2px;border-radius:3px">$1</mark>');
  }
  function openConcept(track, id) {
    closeSearch();
    navigate(track);
    setTimeout(() => {
      const card = $(`.card[data-id="${id}"]`) || $(`.problem[data-id="${id}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.style.transition = 'box-shadow .3s';
        card.style.boxShadow = '0 0 0 3px var(--primary), var(--shadow-md)';
        setTimeout(() => { card.style.boxShadow = ''; }, 2000);
      }
    }, 400);
  }
  function searchNav(dir) {
    if (!searchResultsCache.length) return;
    const items = $$('#searchResults .search-result');
    if (searchIdx >= 0) items[searchIdx]?.classList.remove('is-active');
    searchIdx = (searchIdx + dir + items.length) % items.length;
    items[searchIdx].classList.add('is-active');
    items[searchIdx].scrollIntoView({ block: 'nearest' });
  }

  // ---------- Keyboard shortcuts ----------
  let gKey = false;
  function bindKeys() {
    document.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select';

      // Escape closes search
      if (e.key === 'Escape' && !$('#searchOverlay').hidden) { closeSearch(); return; }

      // Global search: "/" when not typing
      if (e.key === '/' && !typing && $('#searchOverlay').hidden) {
        e.preventDefault(); openSearch(); return;
      }
      // Search arrow nav
      if (!$('#searchOverlay').hidden) {
        if (e.key === 'ArrowDown') { e.preventDefault(); searchNav(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); searchNav(-1); }
        else if (e.key === 'Enter' && searchIdx >= 0) {
          e.preventDefault();
          const r = searchResultsCache[searchIdx];
          openConcept(r.track, r.id);
        }
        return;
      }

      if (typing) return;

      // 'g' prefix nav
      if (e.key === 'g') { gKey = true; setTimeout(() => gKey = false, 700); return; }
      if (gKey) {
        if (e.key === 'd') { navigate('ds'); gKey = false; }
        else if (e.key === 'a') { navigate('algo'); gKey = false; }
        else if (e.key === 'j') { navigate('java'); gKey = false; }
        else if (e.key === 'b') { navigate('banking'); gKey = false; }
        else if (e.key === 'p') { navigate('problems'); gKey = false; }
        else if (e.key === 's') { navigate('sysdesign'); gKey = false; }
        else if (e.key === 'n') { navigate('patterns'); gKey = false; }
        else if (e.key === 'q') { navigate('sql'); gKey = false; }
        else if (e.key === 'c') { navigate('concurrency'); gKey = false; }
        else if (e.key === 'e') { navigate('behavioral'); gKey = false; }
        else if (e.key === 'm') { navigate('messaging'); gKey = false; }
        else if (e.key === 'i') { navigate('microservices'); gKey = false; }
        else if (e.key === 'h') { navigate('dashboard'); gKey = false; }
        else gKey = false;
      }
    });

    $('#globalSearch').addEventListener('input', (e) => runSearch(e.target.value));
    $('#searchOverlay').addEventListener('click', (e) => { if (e.target.id === 'searchOverlay') closeSearch(); });
  }

  // ---------- Wire everything ----------
  function renderProfile() {
    const profile = window.PROFILE || {};
    const wins = profile.wins || [];
    if (wins.length) {
      $('#wins').innerHTML = wins.map(w => `<div class="win"><dt>${esc(w.label)}</dt><dd>${esc(w.value)}</dd></div>`).join('');
      $('#winsBlock').hidden = false;
    }
    if (profile.name) {
      $('#ownerLabel').textContent = profile.name;
      const about = [profile.role, profile.location].filter(Boolean).join(', ');
      $('#ownerLine').innerHTML = `Built for <strong>${esc(profile.name)}</strong>${about ? ', ' + esc(about) : ''}`;
      document.title = `Interview Prep Hub, ${profile.name}`;
    }
  }

  function init() {
    applyTheme();
    renderProfile();

    // nav links (topbar + any data-nav)
    $$('[data-nav]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        navigate(el.dataset.nav);
      });
    });

    // theme toggle (desktop sidebar + mobile bar)
    $('#themeToggle').onclick = toggleTheme;
    const themeMobile = $('#themeToggleMobile');
    if (themeMobile) themeMobile.onclick = toggleTheme;

    // mobile sidebar drawer
    const sbToggle = $('#sidebarToggle');
    if (sbToggle) sbToggle.onclick = () => {
      $('#sidebar').classList.contains('is-open') ? closeSidebar() : openSidebar();
    };
    const backdrop = $('#sidebarBackdrop');
    if (backdrop) backdrop.onclick = closeSidebar;

    // tracks / tools on dashboard
    $$('.track, .tool').forEach(el => {
      if (el.dataset.nav) {
        el.addEventListener('click', () => navigate(el.dataset.nav));
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(el.dataset.nav); } });
      }
    });
    $('#searchTool').onclick = openSearch;
    $('#cheatsheetTool').onclick = () => navigate('cheatsheet');

    // render tracks
    TRACKS.forEach(t => {
      topicChips(t.track);
      renderCards(t.track);
      $('#' + t.track + 'Search').addEventListener('input', () => {
        const activeTopic = $$('#' + t.track + 'Chips .chip.is-active')[0]?.dataset.topic || 'all';
        renderCards(t.track, activeTopic, $('#' + t.track + 'Search').value);
      });
      $('#' + t.track + 'MarkAll').onclick = () => markTrackAll(t.track);
    });

    // render coding problems
    problemsChips();
    renderProblems('all');
    $('#problemsSearch').addEventListener('input', () => {
      const activeDiff = $$('#problemsChips .chip.is-active')[0]?.textContent === 'All' ? 'all' : $$('#problemsChips .chip.is-active')[0]?.textContent;
      renderProblems(activeDiff || 'all', $('#problemsSearch').value);
    });
    $('#problemsMarkAll').onclick = markProblemsAll;

    // flashcards
    $('#flashTrack').onchange = (e) => { flashFilter = e.target.value; flashIdx = 0; buildFlashDeck(); };
    $('#flashCard').onclick = () => $('#flashCard').classList.toggle('is-flipped');
    $('#flashPrev').onclick = () => { if (flashDeck.length === 0) return; flashIdx = (flashIdx - 1 + flashDeck.length) % flashDeck.length; renderFlash(); };
    $('#flashNext').onclick = () => { if (flashDeck.length === 0) return; flashIdx = (flashIdx + 1) % flashDeck.length; renderFlash(); };
    $('#flashShuffle').onclick = () => { window.FLASHCARDS = shuffle([...window.FLASHCARDS]); flashIdx = 0; buildFlashDeck(); toast('Shuffled'); };
    $('#flashKnown').onclick = () => {
      const c = flashDeck[flashIdx];
      if (!c) return;
      const k = c.front; // key by front text
      if (!state.flashKnown.includes(k)) state.flashKnown.push(k);
      saveState();
      toast('Got it, moving on');
      $('#flashNext').click();
    };
    $('#flashUnknown').onclick = () => { toast('Marked for review, moving on'); $('#flashNext').click(); };
    buildFlashDeck();

    // quiz
    quizStartScreen();

    // cheatsheets
    renderCheats();

    // reset progress
    $('#resetProgress').onclick = () => {
      if (confirm('Reset all progress (learned concepts, quiz scores)? This cannot be undone.')) {
        state = { ...defaultState };
        applyTheme(); saveState();
        TRACKS.forEach(t => renderCards(t.track, 'all', $('#' + t.track + 'Search').value));
        updateProgress(); quizStartScreen();
        toast('Progress reset');
      }
    };

    // keyboard
    bindKeys();

    // initial progress + route
    updateProgress();
    const hash = location.hash.replace('#', '');
    if (hash && $('#' + hash)) navigate(hash, false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
