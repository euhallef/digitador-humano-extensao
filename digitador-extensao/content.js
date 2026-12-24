// Injetado sob demanda em cada quadro da aba. Guarda o estado da digitação.
(() => {
  if (window.__dh) return;
  const INPUTS = ['text', 'search', 'email', 'url', 'tel'];
  let job = null;

  const deepActive = () => {
    let el = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    return el;
  };
  const isEditable = el => !!el && !el.disabled && !el.readOnly &&
    (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && INPUTS.includes(el.type)) || el.isContentEditable);
  const hostOf = el => {
    while (el?.isContentEditable && el.parentElement?.isContentEditable) el = el.parentElement;
    return el;
  };
  const focused = el => el.getRootNode().activeElement === el;
  const findTarget = () => {
    const el = deepActive();
    return isEditable(el) ? hostOf(el) : null;
  };

  // Retorna false quando o campo recusa o texto.
  function insert(el, char) {
    if (el.isContentEditable) {
      const sel = el.getRootNode().getSelection?.() || window.getSelection();
      if (!el.contains(sel.anchorNode)) { sel.selectAllChildren(el); sel.collapseToEnd(); }
      return char === '\n' ? document.execCommand('insertLineBreak') : document.execCommand('insertText', false, char);
    }
    if (char === '\n' && el.tagName === 'INPUT') char = ' ';
    const before = el.value;
    const selected = (el.selectionEnd ?? 0) - (el.selectionStart ?? 0);
    if (el.maxLength >= 0 && before.length - selected + char.length > el.maxLength) return false;
    if (document.execCommand('insertText', false, char) && el.value !== before) return true;
    // Reserva: setter nativo, para que o React perceba a mudança.
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const start = el.selectionStart ?? before.length, end = el.selectionEnd ?? start;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, before.slice(0, start) + char + before.slice(end));
    try { el.setSelectionRange(start + char.length, start + char.length); } catch {}
    el.dispatchEvent(new InputEvent('input', {bubbles: true, data: char, inputType: 'insertText'}));
    return true;
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const extraPause = c => '.!?\n'.includes(c) ? 5 : ',;:'.includes(c) ? 2 : 0;

  async function run(j) {
    let next = performance.now();
    while (j.done < j.chars.length && j.state !== 'stopped') {
      if (!j.target.isConnected) { j.state = 'stopped'; j.reason = 'O campo saiu da página.'; break; }
      if (j.state === 'running' && !focused(j.target)) { j.state = 'paused'; j.reason = 'O campo perdeu o foco.'; }
      if (j.state === 'paused') { await sleep(100); next = performance.now(); continue; }
      const c = j.chars[j.done];
      if (!insert(j.target, c)) { j.state = 'stopped'; j.reason = 'O campo recusou o texto (limite de caracteres ou editor incompatível).'; break; }
      j.done++;
      let delay = 60000 / j.speed;
      if (j.random) delay *= 0.65 + Math.random() * 0.7;
      if (j.natural) delay *= 1 + extraPause(c);
      next += delay;
      if (performance.now() - next > 100) next = performance.now(); // evita rajadas após atrasos
      await sleep(Math.max(0, next - performance.now()));
    }
    if (j.state !== 'stopped') j.state = 'finished';
    if (j.done) j.target.dispatchEvent(new Event('change', {bubbles: true}));
  }

  window.__dh = {
    probe: () => findTarget() ? (document.hasFocus() ? 2 : 1) : 0,
    start(o) {
      const target = findTarget();
      if (!target) return {ok: false, error: 'Clique em um campo de texto editável e tente novamente.'};
      this.stop();
      const text = o.text.replace(/\r\n?/g, '\n');
      const chars = Array.from(new Intl.Segmenter().segment(text), s => s.segment);
      target.focus();
      job = {target, chars, done: 0, state: 'running', reason: '', speed: o.speed, random: o.random, natural: o.natural};
      run(job);
      return {ok: true};
    },
    togglePause() {
      if (job?.state === 'running') { job.state = 'paused'; job.reason = ''; }
      else if (job?.state === 'paused') { job.target.focus(); job.state = 'running'; job.reason = ''; }
    },
    stop() { if (job && (job.state === 'running' || job.state === 'paused')) { job.state = 'stopped'; job.reason = ''; } },
    status: () => job && {state: job.state, reason: job.reason, done: job.done, total: job.chars.length, speed: job.speed, hidden: document.hidden}
  };
})();
