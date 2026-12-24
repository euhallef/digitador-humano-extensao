const DEFAULTS = {text: '', speed: 240, random: true, natural: true, countdown: true};
const pending = new Map(); // abas em contagem regressiva

const inject = tabId => chrome.scripting.executeScript({target: {tabId, allFrames: true}, files: ['content.js']});
const call = (target, method, arg) => chrome.scripting.executeScript({
  target, args: [method, arg ?? null], func: (m, a) => window.__dh?.[m](a) ?? null
});

async function badge(tabId, text, title = 'Digitador Humano') {
  await chrome.action.setBadgeText({tabId, text});
  await chrome.action.setTitle({tabId, title});
}

async function start(tabId, frameId) {
  const token = Symbol();
  pending.set(tabId, token);
  try {
    const o = await chrome.storage.local.get(DEFAULTS);
    if (!o.text) return {ok: false, error: 'Cole um texto antes de iniciar.'};
    await inject(tabId);
    await call({tabId, allFrames: true}, 'stop');
    if (o.countdown) {
      for (let s = 3; s > 0; s--) {
        await badge(tabId, String(s));
        await new Promise(r => setTimeout(r, 1000));
        if (pending.get(tabId) !== token) return {ok: false, error: 'Início cancelado.'};
      }
    }
    await badge(tabId, '');
    await inject(tabId);
    if (frameId === undefined) {
      const found = (await call({tabId, allFrames: true}, 'probe')).filter(r => r.result > 0);
      found.sort((a, b) => b.result - a.result);
      frameId = found[0]?.frameId ?? 0;
    }
    const [r] = await call({tabId, frameIds: [frameId]}, 'start', o);
    return r?.result ?? {ok: false, error: 'Não foi possível acessar este campo.'};
  } catch {
    return {ok: false, error: 'O navegador não permite acessar esta página.'};
  } finally {
    if (pending.get(tabId) === token) pending.delete(tabId);
  }
}

async function handle(type, tabId, frameId) {
  if (type === 'START') {
    const res = await start(tabId, frameId);
    if (!res.ok) await badge(tabId, '!', res.error).catch(() => {});
    else await badge(tabId, '').catch(() => {});
    return res;
  }
  if (type === 'STOP') { pending.delete(tabId); await badge(tabId, ''); }
  try {
    const target = {tabId, allFrames: true};
    await inject(tabId);
    if (type === 'PAUSE') await call(target, 'togglePause');
    if (type === 'STOP') await call(target, 'stop');
    const all = (await call(target, 'status')).map(r => r.result).filter(Boolean);
    const job = all.find(j => j.state === 'running' || j.state === 'paused') ?? all[0] ?? null;
    return {ok: true, job, counting: pending.has(tabId)};
  } catch {
    return {ok: false, error: 'O navegador não permite acessar esta página.'};
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  handle(msg.type, msg.tabId).then(sendResponse);
  return true;
});

chrome.commands.onCommand.addListener(async command => {
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
  if (tab?.id) handle(command.toUpperCase(), tab.id);
});

chrome.runtime.onInstalled.addListener(() => chrome.contextMenus.removeAll(() =>
  chrome.contextMenus.create({id: 'type-here', title: 'Digitar aqui', contexts: ['editable']})));
chrome.contextMenus.onClicked.addListener((info, tab) => handle('START', tab.id, info.frameId ?? 0));
