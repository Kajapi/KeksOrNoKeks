'use strict';
const zone = document.querySelector('#zone');
const idle = document.querySelector('#idle');
const report = document.querySelector('#report');
const reset = document.querySelector('#reset');
const tiles = [...document.querySelectorAll('.tiles button')];
let busy = false;

function line(tag, text) {
  const item = document.createElement(tag);
  item.textContent = text;
  report.append(item);
}

async function inspect(tile) {
  if (busy || !tile) return;
  busy = true;
  idle.hidden = true;
  reset.hidden = true;
  for (const button of tiles) button.setAttribute('aria-pressed', String(button === tile));
  const photo = tile.querySelector('.photo').cloneNode();
  report.replaceChildren(photo);
  line('p', 'Das Modell prüft das Bild …');
  const id = tile.dataset.id;
  const waiting = setTimeout(() => {
    report.replaceChildren(photo);
    line('p', 'Die Prüfung läuft noch. Bei niedriger Konfidenz fragen wir über OpenRouter nach einer Zweitmeinung.');
  }, 1300);
  try {
    const start = performance.now();
    const response = await fetch('/webhook/keks', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({id}),
      signal: AbortSignal.timeout(53000)
    });
    clearTimeout(waiting);
    report.replaceChildren(photo);
    if (response.status === 429) return line('p', 'Kurze Pause – bitte in einigen Sekunden erneut versuchen.');
    if (response.status === 401) return line('p', 'Bitte lade die Seite neu und melde dich an.');
    if (!response.ok) throw new Error();
    const data = await response.json();
    const ms = Math.round(performance.now() - start);
    if (data.id !== id || data.model !== 'v0.1' || !Number.isFinite(data.confidence) ||
        data.confidence < 0.5 || data.confidence > 1 || !['Keks', 'Kein Keks'].includes(data.label) ||
        !['direct', 'review'].includes(data.path)) throw new Error();
    const pending = data.path === 'review';
    const percent = new Intl.NumberFormat('de-DE', {style:'percent', minimumFractionDigits:2});
    line('small', tile.textContent.trim() + ' · Modell ' + data.model);
    if (pending) line('span', 'Lokales Ersturteil');
    line('b', data.label);
    line('p', percent.format(data.confidence) + ' Konfidenz');
    const meter = document.createElement('meter');
    meter.min = 0;
    meter.max = 1;
    meter.value = data.confidence;
    meter.setAttribute('aria-label', 'Konfidenz');
    report.append(meter);
    if (!pending) {
      line('strong', 'Direkte Entscheidung');
    } else if (data.review && ['agree', 'disagree', 'uncertain'].includes(data.status)) {
      const source = data.review.model?.includes('nemotron') ? 'Nemotron 3.5 Super VL'
        : data.review.model?.includes('gemini') ? 'Gemini 2.5 Flash Lite'
        : data.review.model?.includes('gemma') ? 'Gemma 4 31B' : 'Zweitmeinung';
      line('strong', source + ' · ' + data.review.label);
      line('p', data.review.reason);
      line('strong', {
        agree: 'Beide Modelle stimmen überein',
        disagree: 'Widerspruch · Manuell prüfen',
        uncertain: 'Zweitmeinung unklar · Manuell prüfen'
      }[data.status]);
    } else {
      line('strong', 'Zweitmeinung nicht verfügbar');
      line('p', data.issue === 'limit' ? 'Anfragelimit erreicht. Bitte manuell prüfen.' : 'Das Ersturteil bleibt offen. Bitte manuell prüfen.');
    }
    line('small', 'Prüfzeit inkl. Netzwerk: ' + ms + ' ms');
  } catch {
    report.replaceChildren(photo);
    line('p', 'Keine gültige Antwort von n8n. Bitte versuche es erneut.');
  } finally {
    clearTimeout(waiting);
    busy = false;
    reset.hidden = false;
    if (matchMedia('(max-width:760px)').matches) zone.scrollIntoView({block:'nearest'});
  }
}

for (const tile of tiles) {
  tile.addEventListener('click', () => inspect(tile));
  tile.addEventListener('dragstart', event => {
    event.dataTransfer.setData('text/plain', tile.dataset.id);
    event.dataTransfer.effectAllowed = 'copy';
  });
}
zone.addEventListener('dragover', event => {
  event.preventDefault();
  zone.classList.add('over');
});
zone.addEventListener('dragleave', event => {
  if (!zone.contains(event.relatedTarget)) zone.classList.remove('over');
});
zone.addEventListener('drop', event => {
  event.preventDefault();
  zone.classList.remove('over');
  const id = event.dataTransfer.getData('text/plain');
  inspect(tiles.find(tile => tile.dataset.id === id));
});
reset.addEventListener('click', () => {
  const selected = tiles.find(tile => tile.getAttribute('aria-pressed') === 'true');
  selected?.focus();
  for (const tile of tiles) tile.removeAttribute('aria-pressed');
  report.replaceChildren();
  reset.hidden = true;
  idle.hidden = false;
});
