const $ = id => document.getElementById(id);
const DEFAULTS = {text: '', speed: 240, random: true, natural: true, countdown: true, saved: {}};
const CHECKS = ['random', 'natural', 'countdown'];
let saved = {}, notice = '';

const clamp = v => Math.max(30, Math.min(12000, Math.round(Number(v)) || 240));
const time = s => s < 60 ? `${Math.ceil(s)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`;

function info() {
  const n = $('text').value.length;
  $('info').textContent = n ? `${n} caracteres · cerca de ${time(n / $('speed').value * 60)}` : '';
}
function persist() {
  const data = {text: $('text').value, speed: Number($('speed').value)};
  CHECKS.forEach(id => data[id] = $(id).checked);
  info();
  return chrome.storage.local.set(data);
}
function renderSaved() {
  $('saved').replaceChildren(...Object.keys(saved).sort().map(n => new Option(n, n)));
}

async function send(type) {
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
  return tab?.id ? chrome.runtime.sendMessage({type, tabId: tab.id}) : {ok: false, error: 'Nenhuma aba encontrada.'};
}
function show(res) {
  const j = res?.job;
  let text = notice;
  if (res?.counting) text = 'Começando... clique no campo de destino.';
  else if (j) {
    const label = {running: 'Digitando', paused: 'Pausado', stopped: 'Interrompido', finished: 'Concluído'}[j.state];
    text = `${label}: ${j.done} de ${j.total}`;
    if (j.state === 'running') text += ` · faltam cerca de ${time((j.total - j.done) / j.speed * 60)}`;
    if (j.reason) text += `. ${j.reason}`;
    if (j.hidden) text += ' A aba está em segundo plano e a digitação fica lenta.';
  }
  $('status').textContent = text;
  $('progress').value = j ? j.done / j.total : 0;
  $('pause').textContent = j?.state === 'paused' ? 'Continuar' : 'Pausar';
}
const refresh = async () => show(await send('STATUS'));

chrome.storage.local.get(DEFAULTS).then(v => {
  $('text').value = v.text;
  $('speed').value = $('speedNumber').value = clamp(v.speed);
  CHECKS.forEach(id => $(id).checked = v[id]);
  saved = v.saved;
  renderSaved();
  info();
  refresh();
  setInterval(refresh, 500);
});

$('text').oninput = persist;
CHECKS.forEach(id => $(id).onchange = persist);
$('speed').oninput = () => { $('speedNumber').value = $('speed').value; persist(); };
$('speedNumber').onchange = () => { $('speed').value = $('speedNumber').value = clamp($('speedNumber').value); persist(); };
$('clear').onclick = () => { $('text').value = ''; persist(); };
$('save').onclick = () => {
  const name = $('name').value.trim();
  if (!name || !$('text').value) { $('status').textContent = notice = 'Informe um nome e um texto para salvar.'; return; }
  saved[name] = $('text').value;
  chrome.storage.local.set({saved});
  renderSaved();
  $('saved').value = name;
};
$('load').onclick = () => { if ($('saved').value) { $('text').value = saved[$('saved').value]; persist(); } };
$('remove').onclick = () => { delete saved[$('saved').value]; chrome.storage.local.set({saved}); renderSaved(); };

$('start').onclick = async () => {
  notice = '';
  await persist();
  const res = await send('START');
  if (!res.ok) notice = res.error;
  refresh();
};
$('pause').onclick = async () => show(await send('PAUSE'));
$('stop').onclick = async () => { notice = ''; show(await send('STOP')); };
