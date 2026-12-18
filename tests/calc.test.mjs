/**
 * calc.test.mjs — node --test. worked examples 의 근거:
 * why-local-llm/research/raw/05-kv-attention.md §1 (config 실측 계산),
 * raw/03 §1 (GGUF measured bpw table).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  kvCacheBytes, memoryEstimate, speedCeiling, quantLadderTable, quantBitsHint, GB, GIB,
} from '../src/calc.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `expected ${b}, got ${a}`);

test('GQA per-token: Llama 3.3 70B = 327,680 B/token (raw/05 실측)', () => {
  const r = kvCacheBytes({ type: 'gqa', layers: 80, kvHeads: 8, headDim: 128 }, 1, 1, 2);
  assert.equal(r.bytes, 2 * 80 * 8 * 128 * 2);
  close(r.bytes, 327680);
});

test('GQA totals: Llama 70B 8K = 2.50 GiB, 128K = 40.00 GiB (raw/05 표)', () => {
  const gqa = { type: 'gqa', layers: 80, kvHeads: 8, headDim: 128 };
  close(kvCacheBytes(gqa, 8192, 1, 2).bytes / GIB, 2.5);
  close(kvCacheBytes(gqa, 131072, 1, 2).bytes / GIB, 40.0);
});

test('MLA per-token: DeepSeek-V3 = 70,272 B/token; 8K = 0.536 GiB (raw/05)', () => {
  const mla = { type: 'mla', layers: 61, latent: 512, ropeDim: 64 };
  close(kvCacheBytes(mla, 1, 1, 2).bytes, 61 * (512 + 64) * 2);
  close(kvCacheBytes(mla, 8192, 1, 2).bytes / GIB, 0.536, 2e-3);
});

test('MLA vs GQA 비율 ≈ 4.66× (raw/05 비교 수치)', () => {
  const gqa = kvCacheBytes({ type: 'gqa', layers: 80, kvHeads: 8, headDim: 128 }, 1024, 1, 2).bytes;
  const mla = kvCacheBytes({ type: 'mla', layers: 61, latent: 512, ropeDim: 64 }, 1024, 1, 2).bytes;
  close(gqa / mla, 4.66, 5e-3);
});

test('SWA: 지역 레이어는 창에서 포화, 전역만 T-선형 (Gemma-3 패턴)', () => {
  const swa = { type: 'swa', layersGlobal: 10, layersLocal: 52, window: 1024, kvHeads: 16, headDim: 128 };
  // raw/05: Cache(T) ≈ 8192×(10T + 52·min(T,1024)) / layer = per-pos 8192 B×16×128×2×2 = 8192×(...)... 검증:
  // T=1024: 8192 B/pos-layer? — 계산: H*D*2*s=16*128*2*2=8192; (10*1024+52*1024)=63488 → 5.196e8
  close(kvCacheBytes(swa, 1024, 1, 2).bytes, 8192 * 63488);
  // T=8192: 전역항 10×8192, 지역 52×1024 → 8192×135168 = 1.107e9 ≈ 1.031 GiB (raw/05 표 1.04GiB와 부합)
  close(kvCacheBytes(swa, 8192, 1, 2).bytes / GIB, 1.031, 5e-3);
});

test('flat KV: DeepSeek-V4.1-Flash 공식 890 B/token — 1M 컨텍스트 = 890e6×...', () => {
  const r = kvCacheBytes({ type: 'flat', kvPerToken: 890 }, 1048576, 1, 2);
  close(r.bytes, 890 * 1048576);
  assert.equal(r.estimated, true); // estimated 미지정 flat 은 추정으로 취급
  assert.ok(r.formula.startsWith('공개/추정'));
  const official = kvCacheBytes({ type: 'flat', kvPerToken: 890, estimated: false }, 1048576, 1, 2);
  assert.equal(official.estimated, false); // 공식 공개 수치 (DeepSeek-V4.1-Flash) 는 추정 아님
  assert.ok(official.formula.startsWith('공개 890'));
});

test('overheadGB: 음수·비유한 값 거부, 0 은 허용', () => {
  assert.equal(memoryEstimate({ totalParamsB: 8, bitsPerWeight: 4, overheadGB: -1 }).ok, false);
  assert.equal(memoryEstimate({ totalParamsB: 8, bitsPerWeight: 4, overheadGB: NaN }).ok, false);
  assert.equal(memoryEstimate({ totalParamsB: 8, bitsPerWeight: 4, overheadGB: 0 }).ok, true);
});

test('kv=null 은 weight-only 경고, 숫자는 계속 낸다', () => {
  const r = memoryEstimate({ totalParamsB: 70, bitsPerWeight: 4, availableGB: 96 });
  assert.equal(r.ok, true);
  assert.equal(r.kvGB, null);
  assert.ok(r.warnings.length > 0);
  close(r.weightGB, 35);
});

test('verdict: fits / tight / exceeds 경계', () => {
  const base = { totalParamsB: 70, bitsPerWeight: 4, overheadGB: 0.5 };
  const fits = memoryEstimate({ ...base, availableGB: 64 });      // 35.5/64 → 여유 44%
  const tight = memoryEstimate({ ...base, availableGB: 38 });     // 35.5/38 → 여유 6.6% <10%
  const exceeds = memoryEstimate({ ...base, availableGB: 30 });    // 35.5 > 30
  assert.equal(fits.verdict.cls, 'fits');
  assert.equal(tight.verdict.cls, 'tight');
  assert.equal(exceeds.verdict.cls, 'exceeds');
});

test('speedCeiling: RTX 4090(1008GB/s) × 70B Q4 weight-only ≈ 28.8 tok/s 상한', () => {
  const r = speedCeiling({ totalParamsB: 70, bitsPerWeight: 4, bandwidthGBps: 1008 });
  close(r.ceilingTokS, (1008 * GB) / (70 * GB * 0.5));
  close(r.ceilingTokS, 28.8, 1e-9);
});

test('speedCeiling: MoE 는 활성 파라미터만 읽는다 (3.3B @ 5090)', () => {
  const r = speedCeiling({ activeParamsB: 3.3, totalParamsB: 30.5, bitsPerWeight: 4, bandwidthGBps: 1792 });
  close(r.ceilingTokS, (1792 * GB) / (3.3 * GB * 0.5), 1e-9);
  assert.ok(r.ceilingTokS > 1000); // 3.3B×0.5B=1.65GB → ~1086
});

test('quantBitsHint: 라벨 → 명목 bits', () => {
  assert.equal(quantBitsHint('Q4_K_M'), 4);
  assert.equal(quantBitsHint('MXFP4'), 4);
  assert.equal(quantBitsHint('Q8_0'), 8);
  assert.equal(quantBitsHint('BF16'), 16);
  assert.equal(quantBitsHint('IQ2_XXS'), 2);
  assert.equal(quantBitsHint('weird'), null);
});

test('quantLadder: 8B Q4_K_M = measured 4.58 GiB (raw/05/03 실측 표)', () => {
  const q4 = quantLadderTable(8.03).find((r) => r.id === 'Q4_K_M');
  close((q4.gb * GB) / GIB, 4.58, 2e-3); // 4.913 GB = 4.58 GiB
});

test('invalid input 거부', () => {
  assert.equal(memoryEstimate({ totalParamsB: -1, bitsPerWeight: 4 }).ok, false);
});

test('SWA mixed: Amazon Ergo (64L = 16 global + 48 local W512, 8KV dim128)', () => {
  const swa = { type: 'swa', layersGlobal: 16, layersLocal: 48, window: 512, kvHeads: 8, headDim: 128 };
  // T=64K: per-pos-layer = 8×128×2×2 = 4096 B; (16×65536 + 48×512) = 1,073,152 pos-layer
  close(kvCacheBytes(swa, 65536, 1, 2).bytes, 4096 * 1073152);
  close(kvCacheBytes(swa, 65536, 1, 2).bytes / GIB, 4.09384, 1e-4);
  // 지역 항 포화 확인: T를 4배로 올려도 증가량은 global 항만큼만
  const t2 = kvCacheBytes(swa, 262144, 1, 2).bytes;
  close(t2, 4096 * (16 * 262144 + 48 * 512));
});

test('SWA mixed: Inkling-2-Mini (24L = 4 global + 20 local W1024), 1M 컨텍스트', () => {
  const swa = { type: 'swa', layersGlobal: 4, layersLocal: 20, window: 1024, kvHeads: 8, headDim: 128 };
  close(kvCacheBytes(swa, 1048576, 1, 2).bytes, 4096 * (4 * 1048576 + 20 * 1024));
  close(kvCacheBytes(swa, 1048576, 1, 2).bytes / GIB, 16.0784, 1e-3);
});

test('n-gram 스트리밍: resident/verdict 가 테이블만큼 줄어든다 (Qwen4 57B Q4)', () => {
  const base = {
    totalParamsB: 57, bitsPerWeight: 4, contextTokens: 8192,
    kv: { type: 'gqa', layers: 10, kvHeads: 2, headDim: 256 },
    overheadGB: 0.5, availableGB: 24,
  };
  const noStream = memoryEstimate(base);
  const stream = memoryEstimate({ ...base, ngram: { paramsB: 20, streamed: true } });
  close(noStream.totalGB, 28.5 + 0.16777216 + 0.5);
  assert.equal(noStream.verdict.cls, 'exceeds'); // 24GB 카드 초과
  assert.equal(stream.verdict.cls, 'fits');
  close(stream.weightGB, 28.5);
  close(stream.streamedTableGB, 10);
  close(stream.residentWeightGB, 18.5);
  close(stream.totalGB, 19.16777216, 1e-6);
});

test('n-gram 테이블 > 총 가중치 → 경고하고 스트리밍 안 함', () => {
  const r = memoryEstimate({ totalParamsB: 57, bitsPerWeight: 4, ngram: { paramsB: 100, streamed: true } });
  close(r.streamedTableGB ?? 0, 0);
  close(r.residentWeightGB, 28.5);
  assert.ok(r.warnings.some((w) => w.includes('스트리밍 없이 처리')));
});

test('speedCeiling 스트리밍: min(RAM경로, NVMe경로) — 기본값은 RAM 병목', () => {
  const base = {
    activeParamsB: 3, bitsPerWeight: 4, bandwidthGBps: 273, contextTokens: 8192,
    kv: { type: 'gqa', layers: 10, kvHeads: 2, headDim: 256 },
  };
  const r = speedCeiling({ ...base, ngram: { paramsB: 20, streamed: true } });
  assert.equal(r.boundBy, 'ram');
  assert.ok(r.streaming.ssdCeilingTokS > r.streaming.gpuCeilingTokS);
  close(r.ceilingTokS, (273 * GB) / (3 * GB * 0.5 + 2 * 10 * 2 * 256 * 2 * 8192 - 4096), 1e-9);
  // NVMe 가 극단적으로 느리면 (500 KB/s) SSD 경로가 병목
  const slow = speedCeiling({ ...base, ngram: { paramsB: 20, streamed: true, nvmeGBps: 0.0005 } });
  assert.equal(slow.boundBy, 'ssd');
  close(slow.ceilingTokS, (0.0005 * GB) / 4096, 1e-9);
});

test('n-gram 외부 테이블 (inTotal:false): 스트리밍은 RAM 불변, 미스트리밍만 테이블을 합산 (DeepSeek Engram 계보)', () => {
  const base = { totalParamsB: 552, bitsPerWeight: 4, contextTokens: 0, overheadGB: 0.5 };
  const stream = memoryEstimate({ ...base, ngram: { paramsB: 196.6, inTotal: false, streamed: true } });
  close(stream.weightGB, 276);
  close(stream.residentWeightGB, 276);      // 총량에 없던 것 — 차감할 것이 없다
  close(stream.streamedTableGB, 98.3);
  close(stream.extraTableGB, 0);
  assert.equal(stream.tableExternal, true);
  close(stream.totalGB, 276.5);
  assert.ok(stream.formulaParts.some((p) => p.text.includes('백본과 별도 표기, 합계 불변')));
  const noStream = memoryEstimate({ ...base, ngram: { paramsB: 196.6, inTotal: false } });
  close(noStream.totalGB, 276 + 98.3 + 0.5);
  assert.equal(noStream.streamedTableGB, null);
  close(noStream.extraTableGB, 98.3);
  assert.ok(noStream.formulaParts.some((p) => p.label === '테이블 (RAM)' && p.text.includes('98.30')));
});

test('speedCeiling 외부 테이블: RAM 경로는 활성+KV 그대로 (차감 없음), 내장 테이블보다 느리다', () => {
  const base = {
    activeParamsB: 3, bitsPerWeight: 4, bandwidthGBps: 273, contextTokens: 8192,
    kv: { type: 'gqa', layers: 10, kvHeads: 2, headDim: 256 },
  };
  const ext = speedCeiling({ ...base, ngram: { paramsB: 20, inTotal: false, streamed: true } });
  const noNg = speedCeiling(base);
  close(ext.ceilingTokS, noNg.ceilingTokS, 1e-9); // 조회가 백본 읽기에 얹히지 않는다 — 활성+KV만
  assert.equal(ext.boundBy, 'ram');
  const internal = speedCeiling({ ...base, ngram: { paramsB: 20, streamed: true } });
  assert.ok(internal.ceilingTokS > ext.ceilingTokS); // 내장은 −readBpt 차감으로 약간 더 빠름
});

test('formulaParts: 산식 문자열 노출', () => {
  const r = memoryEstimate({ totalParamsB: 57, bitsPerWeight: 4, ngram: { paramsB: 20, streamed: true } });
  assert.ok(r.formulaParts.some((p) => p.text.includes('57B × 4bit ÷ 8')));
  assert.ok(r.formulaParts.some((p) => p.text.includes('디스크 유지')));
});

/* ── §10 Strata 예시 / §9 Inkling 해부 — 카드에 표시되는 도출 수치 가드 ── */

test('§10 qfn 예시: 180B Q4 — 용량·KV·판정·속도 endpoints 전부 공식 도출값', () => {
  const kv = { type: 'gqa', layers: 12, kvHeads: 2, headDim: 256 };
  const r = memoryEstimate({
    totalParamsB: 180, bitsPerWeight: 4, contextTokens: 131072, batch: 1, kvBytes: 1, kv,
    ngram: { paramsB: 51, streamed: true }, overheadGB: 0.5, availableGB: 96,
  });
  close(r.weightGB, 90); close(r.streamedTableGB, 25.5); close(r.residentWeightGB, 64.5);
  close(r.kvGB, 1.610612736, 1e-6);
  close(r.totalGB, 66.610612736, 1e-6);
  assert.equal(r.verdict.cls, 'fits');
  close(r.verdict.margin, 29.389387264, 1e-6);
  // RAM 경로 (활성 3GB + KV 재읽기) — 카드의 "17–22 tok/s"
  close(speedCeiling({ activeParamsB: 6, bitsPerWeight: 4, bandwidthGBps: 80, contextTokens: 131072, kvBytes: 1, kv }).ceilingTokS, 80 / 4.610612736, 1e-9);
  close(speedCeiling({ activeParamsB: 6, bitsPerWeight: 4, bandwidthGBps: 100, contextTokens: 131072, kvBytes: 1, kv }).ceilingTokS, 100 / 4.610612736, 1e-9);
  // 권장 경로 활성 전용 (KV는 VRAM) — 카드의 "26.7–33.3 tok/s"
  close(speedCeiling({ activeParamsB: 6, bitsPerWeight: 4, bandwidthGBps: 80 }).ceilingTokS, 80 / 3, 1e-9);
  close(speedCeiling({ activeParamsB: 6, bitsPerWeight: 4, bandwidthGBps: 100 }).ceilingTokS, 100 / 3, 1e-9);
});

test('§9 Inkling 해부: 읽기량 1.70/2.70 GB·token — 8.3 KiB·token @128K', () => {
  close(3.4 * (4 / 8), 1.7); // GB per token @Q4
  close(5.4 * (4 / 8), 2.7);
  const swa = { type: 'swa', layersGlobal: 4, layersLocal: 20, window: 1024, kvHeads: 8, headDim: 128 };
  const b = kvCacheBytes(swa, 131072, 1, 1).bytes; // FP8
  close(b, 2048 * (4 * 131072 + 20 * 1024));
  close(b / 131072 / 1024, 8.3125, 1e-4);
  const r = memoryEstimate({ totalParamsB: 26.4, bitsPerWeight: 4, contextTokens: 131072, batch: 1, kvBytes: 1, kv: swa, overheadGB: 0.5, availableGB: 21.6 });
  assert.equal(r.verdict.cls, 'fits');
  close(r.verdict.margin, 6.784315136, 1e-6);
});
