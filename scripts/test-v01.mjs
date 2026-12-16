// Vom n8n-Container aus mit node --input-type=module ausführen.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const url = 'http://classifier:8000';
const health = await fetch(url + '/health', {signal: AbortSignal.timeout(5000)});
assert.equal(health.status, 200);
assert.equal((await health.json()).ready, true);
const predict = body => fetch(url + '/predict', {
  method: 'POST', headers: {'Content-Type':'image/jpeg'}, body,
  signal: AbortSignal.timeout(10000)
});

for (let i = 1; i <= 6; i++) {
  const name = 'Test-0' + i + '.jpg';
  const data = readFileSync('/gallery/Bilderset-v01/Test/' + name);
  const hash = createHash('sha256').update(data).digest('hex').slice(0,12);
  const start = performance.now();
  const response = await predict(data);
  assert.equal(response.status, 200, name);
  const {label,confidence} = await response.json();
  assert.ok(['Keks','Kein Keks'].includes(label));
  assert.ok(Number.isFinite(confidence) && confidence >= .5 && confidence <= 1);
  console.log(name, hash, label, (100*confidence).toFixed(3), '%', confidence >= .85 ? 'direkt' : 'prüfen', (performance.now()-start).toFixed(1), 'ms');
}
assert.equal((await predict(Buffer.from('kein Bild'))).status, 400);
console.log('Ungültiges Bild abgewiesen');
