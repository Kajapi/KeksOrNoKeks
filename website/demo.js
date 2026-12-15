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
  line('p', 'n8n prüft die Bild-ID …');
  const id = tile.dataset.id;
  try {
    const response = await fetch('/webhook/keks', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({id}),
      signal: AbortSignal.timeout(12000)
    });
    report.replaceChildren(photo);
    if (response.status === 429) return line('p', 'Kurze Pause – bitte in einigen Sekunden erneut versuchen.');
    if (response.status === 401) return line('p', 'Bitte lade die Seite neu und melde dich an.');
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (data.id !== id || data.simulation !== true || !Number.isFinite(data.confidence) ||
        !['direct', 'review'].includes(data.path) || !data.label) throw new Error();
    line('small', 'Simulation · ' + tile.textContent.trim());
    line('b', data.label);
    line('p', 'Ersturteil: ' + data.first + ' · ' + Math.round(100 * data.confidence) + ' % Konfidenz');
    line('strong', data.path === 'review' ? 'KI-Zweitmeinung simuliert' : 'Direkte Entscheidung');
    if (data.reason) line('p', data.reason);
  } catch {
    report.replaceChildren(photo);
    line('p', 'Keine gültige Antwort von n8n. Bitte versuche es erneut.');
  } finally {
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
