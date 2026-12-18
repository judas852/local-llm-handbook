import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  META, MODELS, LICENSES, AA_COMP, AA_SCORING, COMPARE_ROWS, COMPARE_NOTES,
  QUANT_TRAPS, QUANT_HOW, STRATA_EXAMPLE, GLOSSARY,
} from '../src/data.js';

const isHttpUrl = (u) => typeof u === 'string' && /^https:\/\/\S+$/.test(u) && !/\s/.test(u);

test('META as-of is set', () => {
  assert.equal(META.asOf, '2026-12-16');
});

test('MODELS license/src URLs are valid', () => {
  for (const m of MODELS) {
    assert.ok(isHttpUrl(m.src), `invalid src for ${m.id}: ${m.src}`);
    assert.ok(isHttpUrl(m.license.url), `invalid license url for ${m.id}: ${m.license.url}`);
  }
});

test('LICENSES src entries are valid (string or array)', () => {
  for (const L of LICENSES) {
    const urls = Array.isArray(L.src) ? L.src.map(([, url]) => url) : [L.src];
    for (const u of urls) assert.ok(isHttpUrl(u), `invalid license src for ${L.family}: ${u}`);
  }
  const last = LICENSES.find((L) => L.family.includes('GLM'));
  assert.ok(Array.isArray(last.src));
  assert.equal(last.src.length, 5);
});

test('Qwen3.8-27B context aligns with §11 compare row', () => {
  const model = MODELS.find((m) => m.id === 'qwen3.8-27b');
  assert.equal(model.context, 1048576);
  const row = COMPARE_ROWS.find(([name]) => name === 'Qwen3.8-27B');
  assert.equal(row[3], '1M');
});

test('Compare context column does not mix price-tier thresholds', () => {
  for (const row of COMPARE_ROWS) {
    assert.ok(!row[3].includes('≥272K'), `price tier leaked into context: ${row[0]}`);
  }
  assert.ok(COMPARE_NOTES.some((n) => n.includes('컨텍스트 열')));
});

test('kv-null presets explain unconfirmed dimensions', () => {
  const glm = MODELS.find((m) => m.id === 'glm-5.3');
  const hy4 = MODELS.find((m) => m.id === 'hy4');
  assert.equal(glm.kv, null);
  assert.ok(glm.kvNote.includes('미확정'));
  assert.equal(hy4.kv, null);
  assert.ok(hy4.kvNote.includes('미검수'));
});

test('AA_COMP weights sum to 100 and AA_SCORING is generated from it', () => {
  const total = AA_COMP.flatMap((c) => c.segs.map(([, w]) => w)).reduce((a, b) => a + b, 0);
  assert.equal(total, 100);
  for (const cat of AA_COMP) {
    const catTotal = cat.segs.reduce((a, [, w]) => a + w, 0);
    assert.equal(catTotal, 25, `${cat.cat} should sum to 25`);
    for (const [name, w] of cat.segs) assert.ok(AA_SCORING.includes(`${name} ${w}%`));
  }
});

test('bpw terminology is consistent in quant copy', () => {
  assert.ok(!QUANT_TRAPS.some(([title, body]) => `${title} ${body}`.includes('b/w')));
  assert.ok(!QUANT_HOW.some(([, body]) => body.includes('b/w')));
  assert.ok(QUANT_TRAPS[0][0].includes('bpw'));
  assert.ok(QUANT_TRAPS[4][1].includes('effective bpw'));
});

test('Strata example defines qfn and uses 40.5GB (not rounded 41GB)', () => {
  assert.ok(STRATA_EXAMPLE.intro.includes('qfn(Qwen3.8-Flash-Next)'));
  assert.ok(!STRATA_EXAMPLE.specs.some(([, , v]) => v.includes('41GB')));
  assert.ok(STRATA_EXAMPLE.specs.some(([, , v]) => v.includes('40.5GB')));
  assert.ok(STRATA_EXAMPLE.runnable.some(([, , note]) => note.includes('FP8 KV')));
});

test('Glossary bias/trap/source corrections', () => {
  const bias = GLOSSARY.tables[1].rows.find(([term]) => term === '편향 (Bias)');
  assert.ok(bias[2].includes('bias 항이 없고'));
  assert.ok(GLOSSARY.traps[0][0].includes('같은 개념이다'));
  assert.ok(!GLOSSARY.note.includes('Google AI 모드'));
});
