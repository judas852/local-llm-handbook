/**
 * calc.js — 메모리/속도/양자화 계산 코어 (순수 JS, 의존성 없음)
 *
 * why-local-llm 프로젝트의 검증된 공식(memory.ts / speed.ts / quant.ts)을 이식하되,
 * 공유용 계산기의 핵심 결함을 수정했다:
 *   구버전: MLA / SWA / HYBRID 프리셋은 'different-formula'를 반환하고 숫자를 멈췄다.
 *   신버전: 모든 KV 유형에 대해 항상 숫자를 내고, 공식 출처와 추정 여부를 배지로 표시한다.
 *
 * 단위 (단일 진실 공급원):
 *   - 파라미터는 십억(B) 단위. bytes = B × 1e9 × bits / 8.
 *   - GB = 1e9, GiB = 2^30. 두 단위를 한 공식 안에서 섞지 않는다.
 *   - KV 원소 크기 kvBytes: 2 = BF16/FP16, 1 = FP8/INT8, 0.5 = FP4/INT4(실험적).
 *
 * KV 공식 (raw/05-kv-attention.md 치트시트 기준):
 *   GQA  = 2·L·H_kv·D·s·T          MHA = 2·L·H_q·D·s·T      MQA = 2·L·D·s·T
 *   MLA  = L·(r_KV + D_R)·s·T      (DeepSeek식 압축 latent + 분리 RoPE 키)
 *   SWA  = H_kv·D·2·s·(L_g·T + L_l·min(T, W))   (전역 레이어는 T선형, 지역 레이어는 창에서 포화)
 *   FLAT = kvPerToken × T          (공개/측정된 값이 있는 모델. 예: 추정치 포함 가능)
 *
 * N-gram / 조건부 메모리 테이블 스트리밍 (ngram 스트리밍): 테이블은 참조형이라
 *  resident 가중치에서 빼고 SSD 로 우회 가능 (llama.cpp `--lazy-mode` 의 mmap lazy read).
 *   대역폭은 병목이 되기 어렵고 실제 비용은 랜덤 접근 지연(IOPS) — 상한 계산은 두 경로의 min.
 */

export const GB = 1e9;
export const GIB = 1024 ** 3;

export const bytesToGB = (b) => b / GB;
export const bytesToGiB = (b) => b / GIB;

/** "턱걸이" 판정 임계: 남은 여유가 가용 RAM의 10% 미만이면 tight */
export const TIGHT_HEADROOM_RATIO = 0.1;

export const bitsChoices = [2, 3, 4, 5, 6, 8, 16];
export const kvBytesChoices = [
  { value: 2, label: 'BF16/FP16 (2B)' },
  { value: 1, label: 'FP8/INT8 (1B)' },
  { value: 0.5, label: 'FP4/INT4 (0.5B, 실험적)' },
];

/** quant 라벨 → 명목 bits (UI 기본값용. 명목값이며 실측 bpw가 아니다) */
export function quantBitsHint(label) {
  const q = String(label).trim().toUpperCase();
  if (/^(BF16|FP16|F16|16BIT)$/.test(q)) return 16;
  if (/^(FP8|INT8|Q8_?0?)$/.test(q)) return 8;
  if (/^Q6(_K(_M)?)?$/.test(q)) return 6;
  if (/^Q5(_K(_M)?)?$/.test(q)) return 5;
  if (/^(Q4(_K_[MS])?|MXFP4|NVFP4|FP4|INT4|Q4_0)$/.test(q)) return 4;
  if (/^Q3(_K(_M)?)?$/.test(q)) return 3;
  if (/^(Q2_K|Q2|IQ2_XXS|INT2)$/.test(q)) return 2;
  return null;
}

function ok(n) {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

/**
 * KV 캐시 총량(바이트). kv 서술자가 없으면 null.
 * @param {object|null} kv  {type, layers?, kvHeads?, headDim?, latent?, ropeDim?, layersGlobal?, layersLocal?, window?, kvPerToken?}
 * @returns {{bytes: number|null, formula: string|null, estimated: boolean, issues: string[]}}
 */
export function kvCacheBytes(kv, contextTokens, batch, kvBytes) {
  const issues = [];
  if (kv == null) return { bytes: null, formula: null, estimated: false, issues: ['KV 아키텍처 미지정 — weight-only 합산'] };
  const T = contextTokens, B = batch, s = kvBytes;
  if (!(T >= 0) || !ok(B) || !ok(s)) {
    return { bytes: null, formula: null, estimated: false, issues: ['context/batch/kvBytes 값이 유효하지 않습니다'] };
  }
  switch (kv.type) {
    case 'gqa':
    case 'mqa':
    case 'mha': {
      const H = kv.type === 'mqa' ? 1 : kv.kvHeads;
      if (!ok(kv.layers) || !ok(H) || !ok(kv.headDim)) {
        return { bytes: null, formula: null, estimated: false, issues: ['layers/kvHeads/headDim 이 필요합니다'] };
      }
      return {
        bytes: 2 * kv.layers * H * kv.headDim * s * T * B,
        formula: `2 × ${kv.layers}L × ${H}H × ${kv.headDim}D × ${s}B × ${T}tok`,
        estimated: kv.estimated === true,
        issues,
      };
    }
    case 'mla': {
      if (!ok(kv.layers) || !ok(kv.latent)) {
        return { bytes: null, formula: null, estimated: false, issues: ['MLA 는 layers/latent(r_KV) 이 필요합니다'] };
      }
      const rope = ok(kv.ropeDim) ? kv.ropeDim : 0;
      return {
        bytes: kv.layers * (kv.latent + rope) * s * T * B,
        formula: `${kv.layers}L × (${kv.latent}+${rope}) × ${s}B × ${T}tok`,
        estimated: kv.estimated === true,
        issues,
      };
    }
    case 'swa': {
      const Lg = kv.layersGlobal, Ll = kv.layersLocal, W = kv.window;
      if (!ok(kv.kvHeads) || !ok(kv.headDim) || !ok(Lg) || !ok(Ll) || !ok(W)) {
        return { bytes: null, formula: null, estimated: false, issues: ['SWA 는 layersGlobal/layersLocal/window/kvHeads/headDim 이 필요합니다'] };
      }
      return {
        bytes: kv.kvHeads * kv.headDim * 2 * s * (Lg * T + Ll * Math.min(T, W)) * B,
        formula: `${kv.kvHeads}H×${kv.headDim}D×2×${s}B × (${Lg}×${T} + ${Ll}×min(${T},${W}))`,
        estimated: kv.estimated === true,
        issues,
      };
    }
    case 'flat': {
      if (!ok(kv.kvPerToken)) {
        return { bytes: null, formula: null, estimated: false, issues: ['flat KV 는 kvPerToken 값이 필요합니다'] };
      }
      const estimated = kv.estimated !== false;
      return {
        bytes: kv.kvPerToken * T * B,
        formula: `${estimated ? '공개/추정' : '공개'} ${kv.kvPerToken} B/token × ${T}tok`,
        estimated,
        issues,
      };
    }
    default:
      return { bytes: null, formula: null, estimated: false, issues: [`알 수 없는 KV 유형: ${kv.type}`] };
  }
}

/**
 * 메모리 견적: weight + KV + 오버헤드 vs 가용 RAM.
 * 어떤 입력에서도 판정을 멈추지 않는다 — KV 를 계산할 수 없으면 weight-only 로 내고 사유를 경고에 싣는다.
 */
export function memoryEstimate(input) {
  const issues = [];
  const P = input.totalParamsB;
  const bits = input.bitsPerWeight;
  const ctx = input.contextTokens ?? 0;
  const batch = input.batch ?? 1;
  const kvBytes = input.kvBytes ?? 2;
  const overheadGB = input.overheadGB ?? 0.5;
  const ram = input.availableGB;

  if (!ok(P)) issues.push('totalParamsB 는 양수여야 합니다');
  if (!ok(bits)) issues.push('bitsPerWeight 는 양수여야 합니다');
  if (ram !== undefined && !ok(ram)) issues.push('availableGB 는 양수여야 합니다');
  if (typeof overheadGB !== 'number' || !Number.isFinite(overheadGB) || overheadGB < 0) issues.push('overheadGB 는 0 이상의 수여야 합니다');
  if (issues.length) return { ok: false, issues };

  const weightBytes = P * GB * (bits / 8);

  // n-gram 테이블: 참조형 파라미터. 기본(inTotal 생략)은 totalParamsB 에 포함된 것으로 본다
  // (Qwen 계보). inTotal:false 는 백본과 별도 표기된 테이블 (DeepSeek Engram) —
  // streamed 시 그 자체로 디스크에 있으므로 resident 에서 뺄 것이 없고,
  // 미스트리밍 시에만 RAM 요구량으로 더해진다.
  const ng = input.ngram ?? null;
  const external = ng != null && ng.inTotal === false;
  const ngWarnings = [];
  let streamTableBytes = 0; // resident 에서 차감 (총량 내 테이블)
  let extraTableBytes = 0;  // 합계에 가산 (총량 밖 테이블, 미스트리밍)
  let streamedViewBytes = 0; // UI '스트리밍 (SSD)' 행에 보여주는 크기
  if (ng && ok(ng.paramsB)) {
    const tb = ng.paramsB * GB * (((ng.bits ?? bits) > 0 ? ng.bits ?? bits : bits) / 8);
    if (ng.streamed) {
      if (external) streamedViewBytes = tb;
      else if (tb <= weightBytes) { streamTableBytes = tb; streamedViewBytes = tb; }
      else ngWarnings.push(`n-gram 테이블(${bytesToGB(tb).toFixed(1)} GB)이 총 가중치보다 큽니다 — 스트리밍 없이 처리`);
    } else if (external) {
      extraTableBytes = tb;
    }
  } else if (ng && ng.streamed) {
    ngWarnings.push('이 모델의 n-gram 테이블 크기가 검증되지 않아 스트리밍 차감을 건너뜁니다');
  }
  const residentWeightBytes = weightBytes - streamTableBytes;

  const kv = kvCacheBytes(input.kv ?? null, ctx, batch, kvBytes);
  const warnings = [...kv.issues, ...ngWarnings];

  const kvGB = kv.bytes === null ? null : bytesToGB(kv.bytes);
  const totalBytes = residentWeightBytes + extraTableBytes + (kv.bytes ?? 0) + overheadGB * GB;
  const totalGB = bytesToGB(totalBytes);

  let verdict = null;
  if (ram !== undefined) {
    const margin = ram - totalGB;
    const cls = totalGB > ram ? 'exceeds' : margin < ram * TIGHT_HEADROOM_RATIO ? 'tight' : 'fits';
    verdict = { ram, used: totalGB, margin, cls };
  }

  const formulaParts = [
    { label: '총 가중치', text: `${P}B × ${bits}bit ÷ 8 = ${bytesToGB(weightBytes).toFixed(2)} GB` },
  ];
  if (streamedViewBytes > 0) {
    formulaParts.push({
      label: '스트리밍 (SSD)',
      text: `${ng.paramsB}B × ${(ng.bits ?? bits)}bit ÷ 8 = ${bytesToGB(streamTableBytes || streamedViewBytes).toFixed(2)} GB 는 디스크 유지${external ? ' — 백본과 별도 표기, 합계 불변' : ''}`,
    });
  } else if (extraTableBytes > 0) {
    formulaParts.push({
      label: '테이블 (RAM)',
      text: `${ng.paramsB}B × ${(ng.bits ?? bits)}bit ÷ 8 = ${bytesToGB(extraTableBytes).toFixed(2)} GB — 백본과 별도 표기, 미스트리밍이라 RAM 상주로 합산`,
    });
  }
  formulaParts.push({
    label: '상주 가중치',
    text: `${bytesToGB(weightBytes).toFixed(2)}${streamTableBytes > 0 ? ` − ${bytesToGB(streamTableBytes).toFixed(2)}` : ''}${extraTableBytes > 0 ? ` + ${bytesToGB(extraTableBytes).toFixed(2)}` : ''} = ${bytesToGB(residentWeightBytes + extraTableBytes).toFixed(2)} GB`,
  });
  if (kv.formula) formulaParts.push({ label: 'KV 캐시', text: `${bytesToGB(kv.bytes).toFixed(2)} GB — ${kv.formula}` });
  formulaParts.push({ label: '런타임 오버헤드', text: `${overheadGB} GB` });

  return {
    ok: true,
    weightGB: bytesToGB(weightBytes),
    weightGiB: bytesToGiB(weightBytes),
    residentWeightGB: bytesToGB(residentWeightBytes),
    streamedTableGB: streamedViewBytes > 0 ? bytesToGB(streamTableBytes || streamedViewBytes) : null,
    extraTableGB: bytesToGB(extraTableBytes),
    tableExternal: external && (streamedViewBytes > 0 || extraTableBytes > 0),
    formulaParts,
    kvGB,
    kvGiB: kv.bytes === null ? null : bytesToGiB(kv.bytes),
    kvFormula: kv.formula,
    kvEstimated: kv.estimated,
    overheadGB,
    totalGB,
    totalGiB: bytesToGiB(totalBytes),
    shares: {
      weight: (residentWeightBytes + extraTableBytes) / totalBytes,
      kv: kv.bytes === null ? null : kv.bytes / totalBytes,
      overhead: (overheadGB * GB) / totalBytes,
    },
    kvPerToken: ctx > 0 ? (kv.bytes === null ? null : kv.bytes / batch / ctx) : null,
    verdict,
    warnings,
  };
}

/**
 * 디코드 속도 상한: 토큰당 읽기 바이트 = 활성 파라미터 × bits/8 + (스텝당 KV 재읽기).
 * ceiling = 대역폭 ÷ 스텝당 바이트. 100% 대역폭 가정의 상한이며 예측이 아니다.
 */
export function speedCeiling(input) {
  const issues = [];
  const Pa = input.activeParamsB ?? input.totalParamsB;
  const bits = input.bitsPerWeight ?? 16;
  const bw = input.bandwidthGBps;
  const ctx = input.contextTokens ?? 0;
  const kvBytes = input.kvBytes ?? 2;
  if (!ok(Pa)) issues.push('활성 파라미터가 필요합니다');
  if (!ok(bw)) issues.push('대역폭(GB/s) 이 필요합니다');
  if (issues.length) return { ok: false, issues };

  const weightPerStep = Pa * GB * (bits / 8);
  const kv = kvCacheBytes(input.kv ?? null, ctx, 1, kvBytes);
  const kvBytesStep = kv.bytes ?? 0;
  const baseStep = weightPerStep + kvBytesStep;

  const ng = input.ngram ?? null;
  const streaming = ng?.streamed ? {} : null;
  let bytesPerStep = baseStep;
  let boundBy = 'ram';
  if (streaming) {
    // 총량 내 테이블은 활성 읽기의 일부로 조회가 대체하지만 (baseStep − readBpt),
    // 백본 별도 테이블 (Engram) 은 조회가 활성 읽기에 얹히는 별도 경로다.
    const readBpt = ok(ng.readBytesPerToken) ? ng.readBytesPerToken : 4096;
    const nvme = ok(ng.nvmeGBps) ? ng.nvmeGBps : 5;
    bytesPerStep = ng.inTotal === false ? baseStep : Math.max(baseStep - readBpt, 1);
    const gpuCeil = (bw * GB) / bytesPerStep;
    const ssdCeil = (nvme * GB) / readBpt;
    streaming.readBytesPerToken = readBpt;
    streaming.nvmeGBps = nvme;
    streaming.gpuCeilingTokS = gpuCeil;
    streaming.ssdCeilingTokS = ssdCeil;
    streaming.tableGB = ok(ng.paramsB) ? bytesToGB(ng.paramsB * GB * (((ng.bits ?? bits) > 0 ? ng.bits ?? bits : bits) / 8)) : null;
    boundBy = gpuCeil <= ssdCeil ? 'ram' : 'ssd';
  }
  const ceiling = boundBy === 'ram' ? (bw * GB) / bytesPerStep : (streaming?.ssdCeilingTokS ?? (bw * GB) / bytesPerStep);

  return {
    ok: true,
    weightPerStepGB: bytesToGB(weightPerStep),
    kvPerStepGB: kv.bytes === null ? null : bytesToGB(kvBytesStep),
    bytesPerStepGB: bytesToGB(bytesPerStep),
    ceilingTokS: ceiling,
    typicalLow: ceiling * 0.55,
    typicalHigh: ceiling * 0.8,
    boundBy,
    streaming,
    kvSkipped: kv.bytes === null ? kv.issues.join('; ') : null,
  };
}

/**
 * GGUF 사다리: 8B 실측 effective bpw 를 모델 파라미터에 스케일링한 파일 크기 근사.
 * 근거: llama.cpp README measured table (Llama-3.1-8B, effective bpw = 8×파일바이트/파라미터).
 * MoE 는 일부만 양자화되어 이 근사보다 커질 수 있다 — 반드시 근사 라벨과 함께 표시.
 */
export const GGUF_LADDER = [
  { id: 'Q2_K', nominal: '2비트', baseFileBpw: 3.1593, pplDelta: '+3.52 (L3-8B WT2)', note: '표준 2비트는 대폭 저하. imatrix 로 완화' },
  { id: 'IQ2_XXS', nominal: '중요도-인식 2', baseFileBpw: 2.3824, pplDelta: '+7.86 (imatrix)', note: '명목보다 압축률이 높은 IQ 계열' },
  { id: 'Q3_K_M', nominal: '3비트 mixed', baseFileBpw: 3.996, pplDelta: '+0.66', note: '쓸 만한 최저 타협선' },
  { id: 'IQ3_XS', nominal: '중요도-인식 3', baseFileBpw: 3.4977, pplDelta: '+0.93 (imatrix)', note: '용량 대비 효율' },
  { id: 'Q4_K_M', nominal: '4비트 mixed', baseFileBpw: 4.8944, pplDelta: '+0.18', note: '사실상 기본값. "4비트" ≠ 4.0bpw' },
  { id: 'IQ4_XS', nominal: '중요도-인식 4', baseFileBpw: 4.4597, pplDelta: '(명품급 효율)', note: 'Q4_K_M 보다 압축' },
  { id: 'Q5_K_M', nominal: '5비트 mixed', baseFileBpw: 5.7036, pplDelta: '+0.06', note: '여유 있을 때' },
  { id: 'Q6_K', nominal: '6비트', baseFileBpw: 6.5633, pplDelta: '+0.02', note: 'F16과 체감 차이 없음' },
  { id: 'Q8_0', nominal: '8비트', baseFileBpw: 8.5008, pplDelta: '+0.003', note: '양자화 손실 사실상 종료점' },
];

/** 모델 프리셋 → GGUF 사다리 파일 크기(GB) 테이블. MoE 계수는 approx 라벨과 함께. */
export function quantLadderTable(totalParamsB, opts = {}) {
  const scale = opts.moeInfl != null ? opts.moeInfl : 1.0;
  return GGUF_LADDER.map((r) => ({
    id: r.id,
    nominal: r.nominal,
    baseFileBpw: r.baseFileBpw,
    gb: bytesToGB(totalParamsB * GB * (r.baseFileBpw * scale) / 8),
    pplDelta: r.pplDelta,
    note: r.note,
  }));
}
