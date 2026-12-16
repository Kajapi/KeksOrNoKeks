import assert from 'node:assert/strict';
const url = 'http://127.0.0.1:5678/webhook/keks-v01';
const tests = [
  ['cracker', 'Kein Keks', 51.093],
  ['cookie', 'Keks', 92.710],
  ['apfel', 'Kein Keks', 98.293],
  ['lebkuchen', 'Keks', 82.452],
  ['butterkeks', 'Keks', 99.372],
  ['donut', 'Kein Keks', 89.423],
  ['unbekannt'], [null]
];
for (const [id,label,percent] of tests) {
  const response = await fetch(url, {method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id}), signal:AbortSignal.timeout(12000)});
  const body = await response.text();
  console.log(id, response.status, body.slice(0,180));
  assert.equal(response.status,label ? 200 : 400);
  if (!label) continue;
  const data = JSON.parse(body);
  assert.equal(data.id,id);
  assert.equal(data.model,'v0.1');
  assert.equal(data.label,label);
  assert.ok(Math.abs(data.confidence * 100 - percent) < 0.02);
  assert.equal(data.path,percent >= 85 ? 'direct' : 'review');
}
