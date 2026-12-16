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
  return item;
}

function showLabel(item, label) {
  item.textContent = label;
  item.classList.toggle('negative', label === 'Kein Keks');
}

const steps = [...document.querySelectorAll('#steps li')];
const summary = document.querySelector('#summary');
const percent = new Intl.NumberFormat('de-DE', {style:'percent', minimumFractionDigits:2});

function step(i, state, detail) {
  const item = steps[i];
  item.dataset.state = state;
  item.querySelector('span').textContent =
    ({done:'✓', busy:'', skip:'–', check:'?', error:'!'})[state] ?? String(i+1);
  showLabel(item.querySelector('small'), detail);
}

function clearSteps() {
  steps.forEach((_, i) => step(i, 'waiting', 'Ausstehend'));
  summary.textContent = 'Bereit';
}

async function request(path, id, timeout) {
  const response = await fetch(path, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id}), signal:AbortSignal.timeout(timeout)
  });
  if (!response.ok) throw Object.assign(new Error(), {status: response.status});
  const data = await response.json();
  if (data.id !== id || data.model !== 'v0.1' || !Number.isFinite(data.confidence) ||
      data.confidence < 0.5 || data.confidence > 1 || !['Keks','Kein Keks'].includes(data.label) ||
      !['direct','review'].includes(data.path)) throw new Error();
  return data;
}

function compare(data) {
  const review = data.review;
  if (!review || !['agree','disagree','uncertain'].includes(data.status)) {
    step(3, 'error', 'Nicht verfügbar');
    step(4, 'check', 'Manuell prüfen');
    line('strong', 'Zweitmeinung nicht verfügbar');
    line('p', data.issue === 'limit' ? 'Anfragelimit erreicht. Bitte manuell prüfen.' : 'Das Ersturteil bleibt offen. Bitte manuell prüfen.');
    return 'Prüfung offen';
  }
  const source = review.model?.includes('nemotron') ? 'Nemotron 3.5 Super VL'
    : review.model?.includes('gemini') ? 'Gemini 2.5 Flash Lite'
    : review.model?.includes('gemma') ? 'Gemma 4 31B' : 'Zweitmeinung';
  const [state, verdict, message] = {
    agree: ['done', 'Bestätigt', 'Beide Modelle stimmen überein'],
    disagree: ['error', 'Widerspruch', 'Widerspruch · Manuell prüfen'],
    uncertain: ['check', 'Manuell prüfen', 'Zweitmeinung unklar · Manuell prüfen']
  }[data.status];
  step(3, data.status === 'uncertain' ? 'check' : 'done', review.label);
  step(4, state, verdict);
  const secondLabel = document.createElement('em');
  showLabel(secondLabel, review.label);
  line('strong', source + ' · ').append(secondLabel);
  line('p', review.reason);
  line('strong', message);
  return verdict;
}

async function inspect(tile) {
  if (busy || !tile) return;
  busy = true;
  clearSteps();
  idle.hidden = true;
  reset.hidden = true;
  for (const button of tiles) {
    button.setAttribute('aria-pressed', String(button === tile));
    button.setAttribute('aria-disabled', 'true');
  }
  const photo = tile.querySelector('.photo').cloneNode();
  const id = tile.dataset.id;
  const name = tile.textContent.trim();
  step(0, 'done', name);
  step(1, 'busy', 'Prüft …');
  summary.textContent = 'Lokale Prüfung läuft';
  report.replaceChildren(photo);
  line('p', 'Das Modell prüft das Bild …');
  if (matchMedia('(max-width:760px)').matches) document.querySelector('.process').scrollIntoView({block:'start'});
  const start = performance.now();
  let first;
  try {
    first = await request('/webhook/keks-v01', id, 12000);
    const pending = first.path === 'review';
    const score = percent.format(first.confidence);
    step(1, 'done', first.label);
    step(2, pending ? 'check' : 'done', score + (pending ? ' < 85 %' : ' ≥ 85 %'));
    report.replaceChildren(photo);
    line('small', name + ' · Modell ' + first.model);
    if (pending) line('span', 'Lokales Ersturteil');
    showLabel(line('b', ''), first.label);
    line('p', score + ' Konfidenz');
    const meter = document.createElement('meter');
    meter.value = first.confidence;
    meter.setAttribute('aria-label', 'Konfidenz');
    report.append(meter);
    if (!pending) {
      step(3, 'skip', 'Übersprungen');
      step(4, 'done', 'Direkt entschieden');
      summary.textContent = 'Direkt entschieden';
      line('strong', 'Direkte Entscheidung');
    } else {
      step(3, 'busy', 'Angefordert …');
      summary.textContent = 'Zweitmeinung angefordert';
      // Der zweite Workflow prüft die Eskalation selbst anhand der Bild-ID.
      const result = await request('/webhook/keks', id, 53000);
      if (result.path !== first.path || result.label !== first.label ||
          Math.abs(result.confidence - first.confidence) > 0.00001) throw new Error();
      summary.textContent = compare(result);
    }
  } catch (error) {
    if (first) {
      step(3, 'error', 'Nicht verfügbar');
      step(4, 'check', 'Manuell prüfen');
      line('strong', 'Zweitmeinung fehlt · Manuell prüfen');
    } else {
      report.replaceChildren(photo);
      step(1, 'error', 'Keine Antwort');
      for (const i of [2,3,4]) step(i, 'skip', 'Entfällt');
    }
    summary.textContent = first ? 'Prüfung offen' : 'Prüfung abgebrochen';
    line('p', error.status === 429 ? 'Anfragelimit erreicht. Bitte kurz warten.'
      : error.status === 401 ? 'Bitte neu anmelden.' : 'Keine gültige Antwort. Bitte erneut versuchen.');
  } finally {
    const elapsed = Math.round(performance.now()-start) + ' ms';
    summary.textContent += ' · ' + elapsed;
    line('small', 'Prüfzeit inkl. Netzwerk: ' + elapsed);
    busy = false;
    for (const button of tiles) button.removeAttribute('aria-disabled');
    reset.hidden = false;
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
  clearSteps();
  reset.hidden = true;
  idle.hidden = false;
});
