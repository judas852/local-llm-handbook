/* app.js — UI 배선. build.mjs 가 data.js + calc.js 뒤 concat 전역을 참조한다 (import 없음). */
'use strict';

/* ── 유틸 ── */
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** 글리치 픽스: 결합 circumflex r̂(r+U+0302) 와 ᵀ(U+1D40) 은 mono/한글 폰트 스택에서
 *  자간이 깨지거나 폴백 박스로 떨어진다 — 마크업으로 렌더해 폰트 의존을 없앤다.
 *  esc 뒤에서 호출하며, 삽입되는 HTML 은 제어된 두 패턴뿐이다. */
const glyphFix = (s) => s.replace(/r̂/g, '<span class="ohat">r</span>').replace(/ᵀ/g, '<sup>T</sup>');
/** escape 후 **강조** 마크만 <strong> 로 되살림 (data.js 서술 필드용). `code` 는 <code> 로 */
const rich = (s) => glyphFix(esc(s)).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');

const nf = (x, d = 1) => new Intl.NumberFormat('ko-KR', { maximumFractionDigits: d, minimumFractionDigits: 0 }).format(x);
const fmtGB = (x) => (x == null || !Number.isFinite(x) ? '—' : nf(x, 2));
const fmtBytes = (b) => {
  if (b == null || !Number.isFinite(b)) return '—';
  if (b >= 1048576) return `${nf(b / 1048576, 2)} MiB`;
  if (b >= 1024) return `${nf(b / 1024, 1)} KiB`;
  return `${nf(b, 0)} B`;
};
const fmtSpeed = (x) => (!Number.isFinite(x) ? '—' : x >= 100 ? nf(x, 0) : x >= 10 ? nf(x, 1) : nf(x, 2));
const fmtTokens = (t) => {
  if (t >= 1000000) return `${nf(t / 1000000, t % 1000000 === 0 ? 0 : 1)}M`;
  if (t >= 1024) { const k = t / 1024; return `${nf(k, Number.isInteger(k) ? 0 : 1)}K`; }
  return nf(t, 0);
};

const STATUS_BADGE = {
  verified: ['st-verified', '직접 확인'],
  cited: ['st-cited', '출처 인용'],
  unverified: ['st-unverified', '미검증'],
  approx: ['st-approx', '추정'],
  estimated: ['st-approx', '추정'],
};
const statusBadge = (st) => {
  const [cls, label] = STATUS_BADGE[st] || ['st-unverified', String(st || '상태 없음')];
  return `<span class="badge ${cls}">${label}</span>`;
};
const ATTN_LABEL = { gqa: 'GQA', mla: 'MLA', swa: 'SWA', flat: 'flat', mqa: 'MQA', mha: 'MHA' };

/* ── 테마 (다크 기본, localStorage) ── */
const THEME_KEY = 'local-llm-handbook-theme';
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  const btn = $('theme-toggle');
  if (btn) {
    btn.textContent = t === 'dark' ? '테마: 다크' : '테마: 라이트';
    btn.setAttribute('aria-pressed', String(t === 'light'));
  }
}
(function initTheme() {
  let t = 'dark';
  try { t = localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; } catch (_) { /* file:// 거부 시 기본 다크 */ }
  applyTheme(t);
})();
$('theme-toggle').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
});

/* ── HERO ── */
(function hero() {
  $('meta-title').textContent = META.title;
  $('meta-tagline').textContent = META.tagline;
  $('meta-asof').textContent = META.asOf;
  const grid = $('why-cards');
  WHY_LOCAL.forEach(([title, body], i) => {
    const card = el('article', 'why-card');
    card.innerHTML = `<span class="why-no mono">0${i + 1}</span><h2>${esc(title)}</h2><p>${esc(body)}</p>`;
    grid.appendChild(card);
  });
})();

/* ── §1 모델 지도 ── */
(function modelMap() {
  const tb = $('model-tbody');
  MODELS.forEach((m) => {
    const tr = el('tr');
    tr.id = `mrow-${m.id}`;
    const tiers = String(m.tier || '').split('/').filter((t) => t && t !== '—')
      .map((t) => `<span class="badge tier-${esc(t)}">${esc(t)}</span>`).join(' ');
    const totalTxt = Number.isFinite(m.totalB) ? nf(m.totalB, 2) : '미확인';
    const activeTxt = m.activeB != null ? `${totalTxt} <span class="dim">|</span> ${nf(m.activeB, 2)}` : `${totalTxt} <span class="dim">|</span> ${m.totalB == null ? '미확인' : 'dense'}`;
    const ratio = m.activeB != null ? Math.max(m.activeB / m.totalB, 0.15) : 1;
    const bar = m.activeB != null
      ? `<span class="moebars" role="img" aria-label="총량 ${nf(m.totalB, 1)}B 대비 활성 ${nf(m.activeB, 1)}B"><span class="moebars-total"></span><span class="moebars-active" style="width:${(ratio * 100).toFixed(1)}%"></span></span><span class="moebars-num mono">${nf(m.activeB / m.totalB * 100, 1)}%</span>`
      : `<span class="moebars" aria-hidden="true"><span class="moebars-total${m.totalB == null ? '' : ' full'}"></span></span><span class="moebars-num mono dim">${m.totalB == null ? '미확인' : '100%'}</span>`;
    const licBadge = m.license.commercial === true ? '<span class="badge ok-tick">상업 가능</span>'
      : `<span class="badge cond">${m.license.commercial === 'conditional' ? '조건부' : esc(m.license.commercial === null ? '미확인' : m.license.commercial)}</span>`;
    const licLink = m.license.url ? `<a href="${esc(m.license.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(m.name)} 라이선스 정보 (새 탭)">${esc(m.license.name)}</a>` : esc(m.license.name);
    const srcLink = m.src ? `<a href="${esc(m.src)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(m.name)} 공식 카드 (새 탭)">src</a>` : '';
    tr.innerHTML =
      `<th scope="row"><span class="m-name">${esc(m.name)}</span>
         <span class="m-sub">${tiers} <span class="dim mono">${esc(m.date)}</span></span>
         <span class="m-sub dim">${esc(m.paramNote)} · ${esc(m.arch)}</span></th>
       <td>${esc(m.dev)} <span class="dim">라이선스</span> ${statusBadge(m.license.status)}</td>
       <td class="num mono nw">${activeTxt}</td>
       <td>${bar}</td>
       <td class="num mono">${m.context == null ? '미확인' : fmtTokens(m.context)}</td>
       <td>${licLink}<br>${licBadge}</td>
       <td>${esc(m.fit)} ${srcLink}</td>`;
    tb.appendChild(tr);
  });
})();

/* ── §2 라이선스 ── */
(function licenses() {
  const grid = $('license-grid');
  LICENSES.forEach((L) => {
    const srcLinks = Array.isArray(L.src)
      ? L.src.map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(name)} 라이선스 출처 (새 탭)">${esc(name)} ↗</a>`).join(' · ')
      : `<a href="${esc(L.src)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(L.family)} 라이선스 출처 원문 (새 탭)">출처 원문 ↗</a>`;
    const card = el('article', 'lic-card');
    card.innerHTML =
      `<h3>${esc(L.family)}</h3>
       <p class="lic-owner dim">${esc(L.owner)} — ${esc(L.license)}</p>
       <p class="lic-comm">상업 사용: ${esc(L.commercial)} ${statusBadge(L.status)}</p>
       <ul class="lic-key">${L.key.map((k) => `<li>${rich(k)}</li>`).join('')}</ul>
       <p class="lic-weights mono dim">가중치: ${esc(L.weights)}</p>
       <p class="lic-note">${rich(L.note)}</p>
       <p class="lic-src">${srcLinks}</p>`;
    grid.appendChild(card);
  });
  const ul = $('misconceptions');
  LICENSE_MISCONCEPTIONS.forEach(({ myth, fact }) => {
    const li = el('li', 'mys');
    li.innerHTML = `<span class="mys-myth">${esc(myth)}</span><span class="mys-fact">${esc(fact)}</span>`;
    ul.appendChild(li);
  });
})();

/* ══ §5 계산기 ══ */
const CTX_MIN = 1024, CTX_MAX = 1048576;

/* 양자화 라벨 스캔 우선순위 (모델 기본 bits 용) — GGUF/FP8 먼저, BF16 마지막 */
const QUANT_PRIORITY = [
  ['Q4_K_M', 4], ['Q4_K_S', 4], ['MXFP4', 4], ['NVFP4', 4], ['Q4_0', 4],
  ['Q3_K_M', 3], ['Q5_K_M', 5], ['Q6_K', 6], ['Q8_0', 8], ['FP8', 8], ['INT8', 8], ['BF16', 16], ['FP16', 16],
];
function defaultBitsFor(model) {
  if (Number.isFinite(model.defaultBits)) return model.defaultBits;
  const blob = (model.quant || []).join(' ').toUpperCase();
  for (const [tok, bits] of QUANT_PRIORITY) if (blob.includes(tok)) return bits;
  return 4;
}

const state = { source: CALC_DEFAULT_MODEL, tokens: 8192, bwWarn: null };

/* — 모델 셀렉트 — */
(function fillModelSelect() {
  const sel = $('c-model');
  const g1 = el('optgroup'); g1.label = '모델 프리셋';
  MODELS.forEach((m) => {
    const attn = m.kv ? ATTN_LABEL[m.kv.type] || m.kv.type : 'KV 미계산';
    const est = m.kv ? (m.kv.estimated ? ' · 추정' : ' · 실측 설정') : '';
    const o = el('option');
    o.value = m.id; o.textContent = `${m.name} — ${attn}${est}`;
    g1.appendChild(o);
  });
  const g2 = el('optgroup'); g2.label = '기타';
  const oc = el('option'); oc.value = 'custom'; oc.textContent = '직접 입력';
  g2.appendChild(oc);
  sel.append(g1, g2);
  sel.value = CALC_DEFAULT_MODEL;
})();

/* — bits / kvBytes 셀렉트 — */
(function fillBitsSelect() {
  const sel = $('c-bits');
    bitsChoices.forEach((b) => {
      const o = el('option'); o.value = String(b);
      o.textContent = b === 16 ? '16 (BF16/FP16)' : String(b);
      sel.appendChild(o);
    });
    const gg = el('optgroup');
    gg.label = 'GGUF 실효 bpw (실측 근사)';
    GGUF_LADDER.forEach((r) => {
      const o = el('option');
      o.value = String(r.baseFileBpw);
      o.textContent = `${r.id} — 실효 ${r.baseFileBpw.toFixed(2)} bpw`;
      gg.appendChild(o);
    });
    sel.appendChild(gg);
    sel.value = '4';
  const kv = $('c-kvbytes');
  kvBytesChoices.forEach((c) => {
    const o = el('option'); o.value = String(c.value); o.textContent = c.label;
    kv.appendChild(o);
  });
  kv.value = '2';
})();

/* — GGUF 사다리 퀵 칩 — */
(function fillQuantChips() {
  const row = $('c-quant-chips');
  row.append(el('span', 'chips-label', 'GGUF 사전값:'));
  GGUF_LADDER.forEach((r) => {
    const b = el('button', 'chip qchip');
    b.type = 'button'; b.textContent = r.id;
    b.title = `${r.nominal} · 실효 ${r.baseFileBpw.toFixed(2)} bpw · ${r.note}`;
    b.dataset.bpw = String(r.baseFileBpw);
    b.addEventListener('click', () => { $('c-bits').value = b.dataset.bpw; recompute(); });
    row.appendChild(b);
  });
})();

/* — 하드웨어 셀렉트 — */
(function fillHwSelect() {
  const sel = $('c-hw');
  HW_CLASSES.forEach(([cls, label]) => {
    const items = HARDWARE.filter((h) => h.class === cls);
    if (!items.length) return;
    const g = el('optgroup'); g.label = label;
    items.forEach((h) => {
      const o = el('option'); o.value = h.id;
      o.textContent = `${h.name} — ${h.memGB}GB · ${nf(h.bwGBps, 0)} GB/s`;
      g.appendChild(o);
    });
    sel.appendChild(g);
  });
  const oc = el('option'); oc.value = 'custom'; oc.textContent = '직접 입력';
  sel.appendChild(oc);
  sel.value = 'rtx-4090';
})();

function applyHardware(quiet) {
  const sel = $('c-hw');
  const h = HARDWARE.find((x) => x.id === sel.value);
  const ram = $('c-ram'), bw = $('c-bw');
  if (!h) { state.bwWarn = null; $('c-bw-warn').hidden = true; $('c-bw-tip').textContent = ''; $('c-hw-note').textContent = '직접 입력 — 가용 RAM과 대역폭을 채워라.'; if (!quiet) recompute(); return; }
  const avail = Number((h.memGB * h.usablePct).toFixed(2));
  ram.value = String(avail);
  bw.value = String(h.bwGBps);
  state.bwWarn = h.bwNote || null;
  const warn = $('c-bw-warn');
  warn.hidden = !h.bwNote;
  $('c-bw-tip').textContent = h.bwNote || '';
  const extra = [h.iface, h.tdpW ? `${h.tdpW}W` : null, h.price ? `$${nf(h.price, 0)} (${h.priceNote})` : h.priceNote, `usable ${Math.round(h.usablePct * 100)}% → ${nf(avail, 2)}GB`]
    .filter(Boolean).join(' · ');
  $('c-hw-note').innerHTML = `${esc(h.name)} — ${rich(h.note)}<br><span class="dim mono">${esc(extra)}</span> ${statusBadge(h.status)}`;
  if (!quiet) recompute();
}

/* — 커스텀 모델 KV 치수 필드 — */
const KV_FIELDS = {
  none: [],
  gqa: [['layers', '레이어 L', 48], ['kvHeads', 'KV 헤드 H', 8], ['headDim', '헤드 차원 D', 128]],
  mla: [['layers', '레이어 L', 61], ['latent', '잠재 r_KV', 512], ['ropeDim', 'RoPE D_r', 64]],
  swa: [['layersGlobal', '전역 레이어', 5], ['layersLocal', '지역 레이어', 25], ['window', '창 W', 1024], ['kvHeads', 'KV 헤드 H', 8], ['headDim', '헤드 차원 D', 256]],
  flat: [['kvPerToken', 'B/token', 890]],
};
let lastKvType = null;
function renderKvFields() {
  const type = $('c-kvtype').value;
  if (type === lastKvType) return;
  lastKvType = type;
  const box = $('c-kvfields');
  box.innerHTML = '';
  KV_FIELDS[type].forEach(([key, label, def]) => {
    const lab = el('label', 'fld kv-fld', `${esc(label)}<input type="number" id="c-kv-${key}" min="0" step="1" value="${def}">`);
    box.appendChild(lab);
  });
}

function currentModel() {
  if (state.source !== 'custom') return MODELS.find((m) => m.id === state.source) || MODELS[0];
  const type = $('c-kvtype').value;
  let kv = null, missing = false;
  if (type !== 'none') {
    kv = { type, estimated: true, note: '직접 입력 치수' };
    for (const [key] of KV_FIELDS[type]) {
      const v = parseFloat($(`c-kv-${key}`)?.value);
      if (!Number.isFinite(v) || v <= 0) missing = true;
      kv[key] = v;
    }
    if (missing) kv = null;
  } else {
    kv = null;
  }
  const activeB = parseFloat($('c-activeb').value);
  return {
    id: 'custom', name: '직접 입력 모델',
    totalB: parseFloat($('c-totalb').value),
    activeB: Number.isFinite(activeB) ? activeB : null,
    kv, quant: [],
    _kvMissing: missing,
  };
}

/* — 모델 프리셋 적용 — */
function applyModel() {
  state.source = $('c-model').value;
  const meta = $('c-model-meta');
  const details = document.querySelector('#calc-form details.manual');
  const nrow = $('c-ngram-row');
  if (state.source === 'custom') {
    renderKvFields();
    if (details) details.open = true;
    nrow.hidden = true;
    meta.innerHTML = '직접 입력 — 총 파라미터와 KV 치수를 채워라. 커스텀 치수는 항상 <span class="badge st-approx">추정</span> 으로 다룬다.';
  } else {
    const m = MODELS.find((x) => x.id === state.source);
    $('c-bits').value = String(defaultBitsFor(m));
    if (Number.isFinite(m.context) && m.context > 0) {
      const ctxCap = Math.min(m.context, CTX_MAX);
      if (state.tokens > ctxCap) $('c-ctx').value = String(tokensToSlider(Math.max(1024 * 2 ** Math.floor(Math.log2(ctxCap / 1024)), CTX_MIN)));
    }
    state.tokens = sliderToTokens(+$('c-ctx').value);
    const ng = m.ngram || null;
    if (ng) {
      if (nrow.hidden) $('c-ngram-stream').checked = true;
      nrow.hidden = false;
      $('c-ngram-note').textContent = ng.note || '';
    } else {
      nrow.hidden = true;
    }
    const attn = m.kv ? `<span class="badge attn">${ATTN_LABEL[m.kv.type] || m.kv.type}</span>` : '<span class="badge attn">KV 미계산 · weight-only</span>';
    const est = m.kv && m.kv.estimated ? ' <span class="badge st-approx">추정</span>' : '';
    const metaSrc = m.src ? ` <a href="${esc(m.src)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(m.name)} 공식 카드 (새 탭)">src ↗</a>` : '';
    const kvWhy = m.kv ? esc(m.kv.note) : esc(m.kvNote || 'KV 치수 미확인 — weight-only로 계산');
    meta.innerHTML =
      `${esc(m.name)} — ${esc(m.arch)}<br>${esc(m.paramNote)}<br>` +
      `양자화 옵션: ${m.quant.map(esc).join(' / ')}<br>` +
      `${attn}${est} ${kvWhy}${metaSrc}`;
  }
  recompute();
}

/* — 컨텍스트 슬라이더 (로그 1K→1M, 100스텝마다 2배; 중간 스텝은 임의 토큰 수) — */
function sliderToTokens(v) { return Math.round(1024 * Math.pow(2, v / 100)); }
function tokensToSlider(t) { return Math.round(100 * Math.log2(t / 1024)); }
function syncCtxLabel() {
  state.tokens = sliderToTokens(+$('c-ctx').value);
  $('c-ctx-label').textContent = `${fmtTokens(state.tokens)} · ${nf(state.tokens, 0)} tok`;
  $('c-ctx').setAttribute('aria-valuetext', `${fmtTokens(state.tokens)} · ${nf(state.tokens, 0)} 토큰`);
}

/* — 출력 포맷 — */
function setRows(res) {
  $('c-weight-gb').textContent = fmtGB(res.weightGB);
  $('c-weight-gib').textContent = fmtGB(res.weightGiB);
  const streamOn = res.streamedTableGB != null && Number.isFinite(res.streamedTableGB) && res.streamedTableGB > 0;
  const ramTableOn = res.extraTableGB != null && Number.isFinite(res.extraTableGB) && res.extraTableGB > 0;
  const ext = res.tableExternal === true;
  $('c-res-row').hidden = !streamOn || ext;
  $('c-stream-row').hidden = !streamOn;
  $('c-ram-table-row').hidden = !ramTableOn;
  if (ramTableOn) {
    $('c-ram-table-gb').textContent = fmtGB(res.extraTableGB);
    $('c-ram-table-gib').textContent = fmtGB((res.extraTableGB * GB) / GIB);
  }
  if (streamOn) {
    $('c-res-gb').textContent = fmtGB(res.residentWeightGB);
    $('c-res-gib').textContent = fmtGB((res.residentWeightGB * GB) / GIB);
    const sp = $('c-stream-gb'), sp2 = $('c-stream-gib');
    const minus = (fn) => ext ? fn : `−${fn}`;
    sp.textContent = minus(fmtGB(res.streamedTableGB));
    sp2.textContent = minus(fmtGB((res.streamedTableGB * GB) / GIB));
    $('c-stream-row').querySelector('th').textContent = ext ? '테이블 (SSD · 백본 별도)' : '스트리밍 (SSD)';
  }
  $('c-kv-gb').textContent = res.kvGB == null ? '미계산' : fmtGB(res.kvGB);
  $('c-kv-gib').textContent = res.kvGB == null ? '미계산' : fmtGB(res.kvGiB);
  $('c-oh-gb').textContent = fmtGB(res.overheadGB);
  $('c-oh-gib').textContent = fmtGB((res.overheadGB * GB) / GIB);
  $('c-total-gb').textContent = fmtGB(res.totalGB);
  $('c-total-gib').textContent = fmtGB(res.totalGiB);
}
function setStack(res) {
  const s = res.shares;
  const pct = (x) => `${((x ?? 0) * 100).toFixed(1)}%`;
  $('c-seg-w').style.width = pct(s.weight);
  $('c-seg-k').style.width = pct(s.kv);
  $('c-seg-o').style.width = pct(s.overhead);
  $('c-share-w').textContent = pct(s.weight);
  $('c-share-k').textContent = s.kv == null ? '미계산' : pct(s.kv);
  $('c-share-o').textContent = pct(s.overhead);
}
function setVerdict(res) {
  const v = res.verdict;
  const badge = $('c-verdict'), margin = $('c-margin');
  badge.classList.remove('fits', 'tight', 'exceeds');
  if (!v) {
    badge.classList.add('tight'); badge.textContent = '판정 불가';
    margin.textContent = '하드웨어 가용 RAM을 채워라';
    $('c-gauge').style.width = '0%';
    $('c-gauge-used').textContent = fmtGB(res.totalGB) + ' GB';
    $('c-gauge-ram').textContent = 'RAM 미입력';
    return;
  }
  badge.classList.add(v.cls);
  const label = { fits: 'fits — 올라간다', tight: 'tight — 턱걸이', exceeds: 'exceeds — 초과' }[v.cls];
  badge.textContent = label;
  margin.textContent = v.cls === 'exceeds'
    ? `가용 ${fmtGB(v.ram)} GB 대비 ${fmtGB(-v.margin)} GB 초과`
    : `여유 +${fmtGB(v.margin)} GB (가용의 ${nf(v.margin / v.ram * 100, 0)}%)`;
  const usedPct = v.used / v.ram;
  const g = $('c-gauge');
  g.style.width = `${Math.min(usedPct, 1) * 100}%`;
  g.classList.remove('fits', 'tight', 'exceeds');
  g.classList.add(v.cls);
  $('c-gauge-used').textContent = fmtGB(v.used) + ' GB';
  $('c-gauge-ram').textContent = fmtGB(v.ram) + ' GB' + (usedPct > 1 ? ` (+${nf((usedPct - 1) * 100, 0)}% 초과)` : '');
}
function showCalcError(verdictText, ram) {
  const badge = $('c-verdict'), margin = $('c-margin');
  badge.className = 'badge verdict tight';
  badge.textContent = verdictText;
  margin.textContent = '—';
  const g = $('c-gauge');
  g.style.width = '0%';
  g.classList.remove('fits', 'tight', 'exceeds');
  $('c-gauge-used').textContent = '—';
  $('c-gauge-ram').textContent = Number.isFinite(ram) && ram > 0 ? `${fmtGB(ram)} GB` : 'RAM 미입력';
}
function setSpeed(m, bits, kvBytes, ctx, ngram) {
  const sp = speedCeiling({
    totalParamsB: m.totalB, activeParamsB: m.activeB,
    bitsPerWeight: bits, bandwidthGBps: parseFloat($('c-bw').value),
    contextTokens: ctx, kvBytes, kv: m.kv ?? null, ngram,
  });
  const out = $('c-speed'), band = $('c-speed-band'), typ = $('c-speed-typ'), moe = $('c-speed-moe');
  if (!sp.ok) {
    out.textContent = '—'; band.style.width = '0%'; band.style.left = '0%';
    typ.textContent = '—';
    moe.hidden = false; moe.textContent = sp.issues.join(' / ');
    return;
  }
  out.textContent = fmtSpeed(sp.ceilingTokS);
  const pos = (x) => Math.min(Math.max((Math.log10(Math.max(x, 0.1)) - 1) / 3, 0), 1);
  band.style.left = `${pos(sp.typicalLow) * 100}%`;
  band.style.width = `${Math.max((pos(sp.typicalHigh) - pos(sp.typicalLow)) * 100, 1.5)}%`;
  typ.textContent = `${fmtSpeed(sp.typicalLow)}–${fmtSpeed(sp.typicalHigh)}`;
  const notes = [];
  if (m.activeB != null && m.totalB != null && m.activeB < m.totalB)
    notes.push(`MoE: 상한은 활성 ${nf(m.activeB, 2)}B 파라미터로 계산 — 총량 ${nf(m.totalB, 2)}B이 아니라 매 스텝 읽히는 양 기준.`);
  if (sp.kvSkipped) notes.push(`KV 재읽기 제외: ${sp.kvSkipped}`);
  if (m._kvMissing) notes.push('커스텀 KV 치수 부족 — weight-only 상한.');
  if (sp.streaming) {
    const st = sp.streaming;
    notes.push(`스트리밍 상한 — RAM 경로 ${fmtSpeed(st.gpuCeilingTokS)} tok/s · NVMe 경로 ${fmtSpeed(st.ssdCeilingTokS)} tok/s (조회 ~${nf(st.readBytesPerToken, 0)} B/토큰 @ NVMe ${nf(st.nvmeGBps)} GB/s) — 병목: ${sp.boundBy === 'ram' ? 'RAM' : 'NVMe'}`);
  }
  moe.hidden = notes.length === 0;
  const caveat = sp.streaming
    ? ` <span class="dim">${esc('실제 병목은 순차 대역폭이 아니라 랜덤 접근 지연(IOPS)이며 OS 페이지 캐시가 완화한다. llama.cpp --lazy-mode 경로 존재, MLX 미지원.')}</span>`
    : '';
  moe.innerHTML = notes.map(esc).join(' ') + caveat;
}
function renderFormula(res, m) {
  const note = state.source !== 'custom' ? (m.paramNote || '') : '';
  const rows = (res.formulaParts || []).map((p, i) =>
    `<div class="fp-row"><span class="fp-label">${esc(p.label)}</span><span class="mono">${i === 0 && note ? `${esc(note)} — ` : ''}${esc(p.text)}</span></div>`);
  $('c-formula-parts').innerHTML = rows.join('') || '<p class="dim">산식 없음 — 입력이 불완전하다.</p>';
}
function setKvDetail(res, m) {
  $('c-kvtok').textContent = res.kvPerToken == null ? '미계산' : `${fmtBytes(res.kvPerToken)} / token`;
  $('c-kv-est').hidden = !res.kvEstimated;
  if (res.kvFormula) {
    $('c-kv-formula').textContent = res.kvFormula;
  } else if (m._kvMissing) {
    $('c-kv-formula').textContent = 'KV 치수 부족 — 계산 안 함';
  } else if (state.source === 'custom' && $('c-kvtype').value === 'none') {
    $('c-kv-formula').textContent = 'KV 항 없음 — weight + 오버헤드만 합산';
  } else {
    $('c-kv-formula').textContent = 'KV 치수 미확인 — weight + 오버헤드만 합산';
  }
}
function setLadder(m) {
  $('c-ladder-model').textContent = m.id === 'custom' ? `직접 입력 ${nf(m.totalB || 0, 2)}B` : `${m.name} (${Number.isFinite(m.totalB) ? nf(m.totalB, 2) : '—'}B)`;
  const body = $('c-ladder-body');
  body.innerHTML = '';
  if (!Number.isFinite(m.totalB) || m.totalB <= 0) {
    body.innerHTML = '<tr><td colspan="5" class="dim">총 파라미터를 채우면 사다리가 나타난다.</td></tr>';
    return;
  }
  quantLadderTable(m.totalB).forEach((r) => {
    const tr = el('tr');
    tr.innerHTML =
      `<th scope="row" class="mono">${esc(r.id)}</th>
       <td>${esc(r.nominal)}</td>
       <td class="num mono">${fmtGB(r.gb)}</td>
       <td class="num mono">${fmtGB((r.gb * GB) / GIB)}</td>
       <td class="mono dim">${esc(r.pplDelta)}</td>`;
    body.appendChild(tr);
  });
}
function setWarnings(res, m, problems) {
  const ul = $('c-warnings');
  ul.innerHTML = '';
  const items = [...(problems || [])];
  if (res) {
    for (const w of res.warnings) items.push(w);
    if (res.kvEstimated && m.kv && m.kv.note) items.push(`KV 추정 근거: ${m.kv.note}`);
    if (state.bwWarn) items.push(`대역폭 주의: ${state.bwWarn}`);
  }
  for (const t of items) ul.appendChild(el('li', 'warn', rich(t)));
}

/* — 메인 재계산 — */
function recompute() {
  const m = currentModel();
  const bits = parseFloat($('c-bits').value);
  const batch = parseFloat($('c-batch').value);
  const kvBytes = parseFloat($('c-kvbytes').value);
  const overheadGB = parseFloat($('c-overhead').value);
  const ram = parseFloat($('c-ram').value);
  const bw = parseFloat($('c-bw').value);
  const problems = [];
  if (!Number.isFinite(m.totalB) || m.totalB <= 0) problems.push('총 파라미터(B) 가 양수가 아니다 — 숫자를 낼 수 없다.');
  if (!Number.isFinite(bits) || bits <= 0) problems.push('bits/weight 값이 유효하지 않다.');
  if (!Number.isFinite(batch) || !Number.isInteger(batch) || batch <= 0) problems.push('배치가 유효하지 않다 — 1 이상의 정수를 채워라.');
  if (!Number.isFinite(overheadGB) || overheadGB < 0) problems.push('오버헤드(GB) 는 0 이상의 수여야 한다.');
  const err = $('c-errors');
  const usable = problems.length === 0;
  const ngram = m.ngram ? { ...m.ngram, streamed: $('c-ngram-stream').checked } : undefined;

  syncCtxLabel();
  setLadder(m);
  setSpeed(m, bits, kvBytes, state.tokens, ngram);

  if (!usable) {
    err.hidden = false;
    err.innerHTML = `<strong>입력 확인</strong><br>${problems.map(esc).join('<br>')}`;
    showCalcError('입력 오류', ram);
    setRows({ weightGB: null, weightGiB: null, kvGB: null, kvGiB: null, overheadGB: Number.isFinite(overheadGB) ? overheadGB : null, totalGB: null, totalGiB: null });
    setStack({ shares: { weight: 0, kv: null, overhead: 0 } });
    setWarnings(null, m, problems);
    $('c-kvtok').textContent = '—';
    $('c-kv-formula').textContent = '—';
    $('c-kv-est').hidden = true;
    $('c-formula-parts').innerHTML = '<p class="dim">산식 없음 — 입력이 불완전하다.</p>';
    return;
  }
  err.hidden = true;
  const res = memoryEstimate({
    totalParamsB: m.totalB, bitsPerWeight: bits,
    contextTokens: state.tokens, batch, kvBytes,
    overheadGB,
    availableGB: Number.isFinite(ram) && ram > 0 ? ram : undefined,
    kv: m.kv ?? null,
    ngram,
  });
  if (!res.ok) {
    err.hidden = false;
    err.innerHTML = `<strong>계산 거부</strong><br>${res.issues.map(esc).join('<br>')}`;
    showCalcError('계산 오류', ram);
    setWarnings(null, m, res.issues);
    $('c-formula-parts').innerHTML = '<p class="dim">산식 없음 — 계산이 거부되었다.</p>';
    return;
  }
  setRows(res); setStack(res); setVerdict(res); setKvDetail(res, m);
  renderFormula(res, m);
  const extra = [];
  if (bw <= 0 || !Number.isFinite(bw)) extra.push('대역폭이 유효하지 않다 — 메모리 판정에는 영향 없고 속도만 비어 있다.');
  if (m._kvMissing) extra.push('커스텀 KV 치수가 부족하다 — weight-only 로 계속 계산했다.');
  if (state.source !== 'custom' && Number.isFinite(m.context) && state.tokens > m.context)
    extra.push(`컨텍스트 ${fmtTokens(state.tokens)} tok 이 이 모델의 최대 컨텍스트(${fmtTokens(m.context)} tok)를 넘는다 — KV 는 요청값 기준으로 계산했다.`);
  setWarnings(res, m, extra);
}

/* — 계산기 이벤트 배선 — */
function markCustomHardware() {
  if ($('c-hw').value === 'custom') return;
  $('c-hw').value = 'custom';
  state.bwWarn = null;
  $('c-bw-warn').hidden = true;
  $('c-bw-tip').textContent = '';
  $('c-hw-note').textContent = '직접 입력 — 가용 RAM과 대역폭을 채워라.';
}
(function wireCalc() {
  $('c-model').addEventListener('change', applyModel);
  $('c-hw').addEventListener('change', () => applyHardware());
  $('c-ram').addEventListener('input', () => { markCustomHardware(); recompute(); });
  $('c-bw').addEventListener('input', () => { markCustomHardware(); recompute(); });
  ['c-bits', 'c-batch', 'c-kvbytes', 'c-overhead', 'c-totalb', 'c-activeb'].forEach((id) =>
    $(id).addEventListener('input', recompute));
  $('c-ctx').addEventListener('input', () => { syncCtxLabel(); recompute(); });
  $('c-ngram-stream').addEventListener('change', recompute);
  $('c-kvtype').addEventListener('change', () => { renderKvFields(); recompute(); });
  $('c-kvfields').addEventListener('input', (e) => { if (e.target.matches('input')) recompute(); });
  $('calc-form').addEventListener('submit', (e) => e.preventDefault());

  applyHardware(true);
  applyModel();
})();

/* ══ §3 양자화 ══ */
(function quantSection() {
  $('quant-why').innerHTML = rich(QUANT_WHY);

  $('formula-hero').innerHTML = QUANT_FORMULA.formulaMath;

  const fp = $('formula-parts');
  QUANT_FORMULA.parts.forEach(([sym, desc]) => {
    const tr = el('tr');
    tr.innerHTML = `<th scope="row" class="mono">${esc(sym)}</th><td>${rich(desc)}</td>`;
    fp.appendChild(tr);
  });
  $('formula-units').textContent = QUANT_FORMULA.units;

  const wr = $('quant-worked');
  QUANT_FORMULA.worked.forEach(({ label, inputs, math, tail }, i) => {
    /* κ 기호 자체는 건드리지 않고 행에 별도 앵커만 건다 (i=0), 계산기 토글 앵커는 행 2 끝 (i=1) */
    const kvLink = i === 0 ? ` <a class="worked-link" href="#kv-cache">κ 치트시트 ↗</a>` : '';
    const calcLink = i === 1 ? ` <a class="worked-link" href="#calculator">계산기에서 토글 보기 ↗</a>` : '';
    const row = el('article', 'worked-row');
    row.innerHTML =
      `<h4>${esc(label)}</h4>
       <p class="worked-inputs mono dim">${esc(inputs)}${kvLink}</p>
       <p class="worked-calc">${math}<span class="worked-tail">→ ${esc(tail)}${calcLink}</span></p>`;
    wr.appendChild(row);
  });

  /* quant 사다리 산점도 — viewBox 고정 좌표계, data.js 앵커/dy 로 라벨 배치 (Qwen4-35B-A3B · BF16 top-1 일치율) */
  const ladder = (() => {
    const W = 720, H = 400, M = { t: 24, r: 20, b: 46, l: 54 };
    const X0 = 6, X1 = 36, Y0 = 78, Y1 = 101.5;
    const px = (s) => M.l + ((s - X0) / (X1 - X0)) * (W - M.l - M.r);
    const py = (p) => M.t + ((Y1 - p) / (Y1 - Y0)) * (H - M.t - M.b);
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
    const svg = mk('svg', {
      viewBox: `0 0 ${W} ${H}`, class: 'ladder-svg', role: 'img',
      'aria-label': '양자화 사다리 산점도 — Qwen4-35B-A3B의 MoE 상주 가중치 대 BF16 top-1 일치율. UD-IQ1_S 에서 80.1% 로 급락했다가 상주 용량이 늘며 회복, UD-Q8_K_XL 95.5%.',
    });

    for (let p = 80; p <= 100; p += 5) {
      svg.appendChild(mk('line', { x1: M.l, x2: W - M.r, y1: py(p), y2: py(p), class: 'ladder-grid' }));
      const t = mk('text', { x: M.l - 8, y: py(p) + 3.5, 'text-anchor': 'end', class: 'ladder-tick' });
      t.textContent = p; svg.appendChild(t);
    }
    for (let s = 10; s <= 35; s += 5) {
      svg.appendChild(mk('line', { x1: px(s), x2: px(s), y1: M.t, y2: H - M.b, class: 'ladder-grid' }));
      const t = mk('text', { x: px(s), y: H - M.b + 16, 'text-anchor': 'middle', class: 'ladder-tick' });
      t.textContent = s; svg.appendChild(t);
    }
    const xl = mk('text', { x: W - M.r, y: H - 6, 'text-anchor': 'end', class: 'svg-note' });
    xl.textContent = QUANT_LADDER.xLabel; svg.appendChild(xl);
    const yl = mk('text', { x: M.l, y: M.t - 10, class: 'svg-note' });
    yl.textContent = QUANT_LADDER.yLabel + ' ↑'; svg.appendChild(yl);

    const base = QUANT_LADDER.baseline;
    svg.appendChild(mk('line', { x1: M.l, x2: W - M.r, y1: py(base.value), y2: py(base.value), class: 'ladder-base' }));
    const bl = mk('text', { x: W - M.r - 4, y: py(base.value) - 5, 'text-anchor': 'end', class: 'ladder-tick' });
    bl.textContent = base.label; svg.appendChild(bl);

    const marker = QUANT_LADDER.marker;
    svg.appendChild(mk('line', { x1: px(marker.x), x2: px(marker.x), y1: M.t, y2: H - M.b, class: 'ladder-base' }));
    const ml = mk('text', { x: px(marker.x) + 4, y: M.t + 12, class: 'svg-note' });
    ml.textContent = marker.label; svg.appendChild(ml);

    QUANT_LADDER.points.forEach((p) => {
      const dot = mk('circle', { cx: px(p.x), cy: py(p.y), r: 5, class: `ladder-dot ${p.emph ? 'ladder-dot-em' : ''}` });
      const title = mk('title', {});
      title.textContent = `${p.label} · MoE ${p.x} GB · BF16 top-1 일치율 ${p.y}%`;
      dot.appendChild(title);
      svg.appendChild(dot);
      const lbl = mk('text', {
        x: px(p.x) + (p.anchor === 'start' ? 8 : p.anchor === 'end' ? -8 : 0),
        y: py(p.y) + p.dy, 'text-anchor': p.anchor,
        class: `ladder-pt ${p.emph ? 'ladder-pt-em' : ''}`,
      });
      lbl.textContent = p.label; svg.appendChild(lbl);
    });

    /* 범례는 상단 중앙 빈 공간 — 좌하단은 UD-IQ1_S 라벨·눈금과, 우상단은 BF16 기준선 라벨(py=45)과 겹친다 */
    const lx = 255;
    const legend = [
      ['line', 'BF16 = 100%'], ['dot', 'UD v3.1 양자화'],
    ];
    legend.forEach(([kind, text], i) => {
      const ly = M.t + 14 + i * 17;
      if (kind === 'line') svg.appendChild(mk('line', { x1: lx, x2: lx + 18, y1: ly, y2: ly, class: 'ladder-base' }));
      else svg.appendChild(mk('circle', { cx: lx + 9, cy: ly, r: 4.5, class: 'ladder-dot' }));
      const t = mk('text', { x: lx + 26, y: ly + 3.5, class: 'ladder-legend' });
      t.textContent = text; svg.appendChild(t);
    });
    return svg;
  })();
  $('ladder-plot').appendChild(ladder);
  $('ladder-caption').innerHTML =
    `${esc(QUANT_LADDER.caption)} ` +
    QUANT_LADDER.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('');

  /* KLD 산점도 — 위 사다리와 같은 9점, x축 동일, y는 로그 스케일 (낮을수록 BF16 근접) */
  const kldPlot = (() => {
    const W = 720, H = 400, M = { t: 24, r: 20, b: 46, l: 54 };
    const X0 = 6, X1 = 36, Y0 = 0.012, Y1 = 0.42;
    const lg10 = Math.log10;
    const px = (s) => M.l + ((s - X0) / (X1 - X0)) * (W - M.l - M.r);
    const py = (k) => M.t + ((lg10(Y1) - lg10(k)) / (lg10(Y1) - lg10(Y0))) * (H - M.t - M.b);
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
    const svg = mk('svg', {
      viewBox: `0 0 ${W} ${H}`, class: 'ladder-svg', role: 'img',
      'aria-label': '양자화 사다리 KLD 산점도 — Qwen4-35B-A3B의 UD v3.1 포맷별 Mean KLD, 로그 축. UD-IQ1_S 0.3008 에서 UD-Q8_K_XL 0.0171 로 단조 감소, 낮을수록 BF16에 가까움.',
    });

    for (const k of [0.02, 0.05, 0.1, 0.2, 0.4]) {
      svg.appendChild(mk('line', { x1: M.l, x2: W - M.r, y1: py(k), y2: py(k), class: 'ladder-grid' }));
      const t = mk('text', { x: M.l - 8, y: py(k) + 3.5, 'text-anchor': 'end', class: 'ladder-tick' });
      t.textContent = k >= 0.1 ? String(k) : k.toFixed(2); svg.appendChild(t);
    }
    for (let s = 10; s <= 35; s += 5) {
      svg.appendChild(mk('line', { x1: px(s), x2: px(s), y1: M.t, y2: H - M.b, class: 'ladder-grid' }));
      const t = mk('text', { x: px(s), y: H - M.b + 16, 'text-anchor': 'middle', class: 'ladder-tick' });
      t.textContent = s; svg.appendChild(t);
    }
    const xl = mk('text', { x: W - M.r, y: H - 6, 'text-anchor': 'end', class: 'svg-note' });
    xl.textContent = QUANT_LADDER.xLabel; svg.appendChild(xl);
    const yl = mk('text', { x: M.l, y: M.t - 10, class: 'svg-note' });
    yl.textContent = QUANT_LADDER.kldYLabel; svg.appendChild(yl);

    const marker = QUANT_LADDER.marker;
    svg.appendChild(mk('line', { x1: px(marker.x), x2: px(marker.x), y1: M.t, y2: H - M.b, class: 'ladder-base' }));
    const ml = mk('text', { x: px(marker.x) + 4, y: M.t + 12, class: 'svg-note' });
    ml.textContent = marker.label; svg.appendChild(ml);

    svg.appendChild(mk('polyline', {
      points: QUANT_LADDER.points.map((p) => `${px(p.x).toFixed(1)},${py(p.kld).toFixed(1)}`).join(' '),
      class: 'kld-curve',
    }));
    QUANT_LADDER.points.forEach((p) => {
      const dot = mk('circle', { cx: px(p.x), cy: py(p.kld), r: 5, class: `ladder-dot ${p.emph ? 'ladder-dot-em' : ''}` });
      const title = mk('title', {});
      title.textContent = `${p.label} · MoE ${p.x} GB · Mean KLD ${p.kld} · top-1 ${p.y}%`;
      dot.appendChild(title);
      svg.appendChild(dot);
      if (!p.kldLbl) return;
      const lbl = mk('text', {
        x: px(p.x) + (p.kldLbl.anchor === 'start' ? 8 : -8),
        y: py(p.kld) + p.kldLbl.dy, 'text-anchor': p.kldLbl.anchor,
        class: `ladder-pt ${p.emph ? 'ladder-pt-em' : ''}`,
      });
      lbl.textContent = p.label; svg.appendChild(lbl);
    });

    const lx = M.l + 8;
    const legend = [
      ['dot', 'UD v3.1 양자화'], ['line', '24 GB 카드'],
    ];
    legend.forEach(([kind, text], i) => {
      const ly = H - M.b - 26 + i * 17;
      if (kind === 'line') svg.appendChild(mk('line', { x1: lx, x2: lx + 18, y1: ly, y2: ly, class: 'ladder-base' }));
      else svg.appendChild(mk('circle', { cx: lx + 9, cy: ly, r: 4.5, class: 'ladder-dot' }));
      const t = mk('text', { x: lx + 26, y: ly + 3.5, class: 'ladder-legend' });
      t.textContent = text; svg.appendChild(t);
    });
    return svg;
  })();
  $('kld-plot').appendChild(kldPlot);
  $('kld-caption').innerHTML =
    `${esc(QUANT_LADDER.kldCaption)} ` +
    QUANT_LADDER.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('');

  /* KLD 설명 · top-1 비교 */
  $('kld-intro').innerHTML = rich(KLD_INTRO);
  $('kld-formula-hero').innerHTML = KLD_FORMULA.formulaMath;
  const kfp = $('kld-formula-parts');
  KLD_FORMULA.parts.forEach(([sym, desc]) => {
    const tr = el('tr');
    tr.innerHTML = `<th scope="row" class="mono">${esc(sym)}</th><td>${rich(desc)}</td>`;
    kfp.appendChild(tr);
  });
  const kvt = $('kld-vs-top1');
  KLD_VS_TOP1.forEach(([view, top1, kld]) => {
    const tr = el('tr');
    tr.innerHTML = `<th scope="row">${esc(view)}</th><td>${rich(top1)}</td><td>${rich(kld)}</td>`;
    kvt.appendChild(tr);
  });
  $('kld-method').innerHTML = rich(KLD_METHOD);

  const hg = $('quant-how');
  QUANT_HOW.forEach(([title, body]) =>
    hg.appendChild(el('article', 'method-card', `<h4>${esc(title)}</h4><p class="method-body">${rich(body)}</p>`)));

  const tg = $('quant-traps');
  QUANT_TRAPS.forEach(([title, body], i) =>
    tg.appendChild(el('article', 'method-card',
      `<h4>${esc(title)}</h4><p class="method-body">${rich(body)}</p>${i === 0 ? '<footer class="bm-links"><a href="#calculator">GGUF 사다리 ↗</a></footer>' : ''}`)));

  $('quant-links').innerHTML = QUANT_FORMULA.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('');
})();

/* ══ §4 KV 캐시 ══ */
(function kvSection() {
  $('kv-why').innerHTML = rich(KV_WHY);

  const cs = $('kv-cheatsheet');
  KV_CHEATSHEET.forEach(([pattern, formula, desc]) => {
    const tr = el('tr');
    tr.innerHTML = `<th scope="row" class="mono">${esc(pattern)}</th><td class="mono kv-cfg-formula">${esc(formula)}</td><td>${esc(desc)}</td>`;
    cs.appendChild(tr);
  });
  $('kv-cheatsheet-note').textContent = KV_CHEATSHEET_NOTE;

  const wg = $('kv-worked');
  KV_WORKED.forEach((w) => {
    const card = el('article', 'kv-card');
    card.innerHTML =
      `<h4>${esc(w.name)} ${w.est ? '<span class="badge st-approx">추정</span>' : '<span class="badge st-verified">config 실측</span>'}</h4>
       <p class="kv-cfg dim">${esc(w.cfg)}</p>
       <p class="kv-formula mono">${esc(w.formula)}</p>
       <table class="kv-mini" aria-label="${esc(w.name)} 컨텍스트별 KV">
         <thead><tr><th scope="col">컨텍스트</th><th scope="col" class="num">GiB</th></tr></thead>
         <tbody>${w.table.map(([ctx, gib]) => `<tr><th scope="row">${esc(ctx)}</th><td class="num mono">${esc(gib)}</td></tr>`).join('')}</tbody>
       </table>
       <p class="kv-note">${rich(w.note)}</p>
       <footer class="bm-links">${w.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('')}</footer>`;
    wg.appendChild(card);
  });

  const rt = $('kv-runtime');
  KV_RUNTIME.forEach(([mech, changes, keeps]) => {
    const tr = el('tr');
    tr.innerHTML = `<th scope="row">${esc(mech)}</th><td>${rich(changes)}</td><td class="dim">${rich(keeps)}</td>`;
    rt.appendChild(tr);
  });

  /* MFlashKV — 프로덕션 사례 (희소 어텐션 KV ↔ NVMe 계층) */
  $('mflash-intro').innerHTML = rich(MFLASH_INTRO);
  const mfh = $('mflash-how');
  MFLASH_HOW.forEach(([title, body]) =>
    mfh.appendChild(el('article', 'method-card', `<h4>${esc(title)}</h4><p class="method-body">${rich(body)}</p>`)));
  const mfn = $('mflash-numbers');
  MFLASH_NUMBERS.forEach(([metric, num, st]) => {
    const tr = el('tr');
    tr.innerHTML = `<th scope="row">${esc(metric)}</th><td class="num mono">${rich(num)}</td><td class="dim">${esc(st)}</td>`;
    mfn.appendChild(tr);
  });
  $('mflash-warn').innerHTML = rich(MFLASH_WARN);
  $('mflash-links').innerHTML = MFLASH_SRC.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('');

  const ctx = $('kv-context');
  KV_CONTEXT.forEach((t) => ctx.appendChild(el('li', 'why-item', rich(t))));

  $('moe-lead').innerHTML = rich(MOE_LEAD);

  const moePlot = (() => {
    const W = 760, H = 400;
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
    const svg = mk('svg', {
      viewBox: `0 0 ${W} ${H}`, class: 'moe-svg', role: 'img',
      'aria-label': 'MoE 서랍장 다이어그램 — 토큰 하나가 라우터를 지나 디코더 레이어 속 128개 전문가 서랍 중 점수가 높은 8개만 연다. 선택되지 않은 서랍은 점선 화살표로 뒤편 CPU RAM 오프로드 대상이 된다. 하단에 저장 총량·토큰당 이동량·오프로드 실측 3갈래 수치가 각 대응 요소 아래 괄선과 함께 놓인다.',
    });

    const defs = mk('defs', {});
    const marker = (id, fill) => {
      const m = mk('marker', { id, markerWidth: '8', markerHeight: '8', refX: '6', refY: '4', orient: 'auto' });
      m.appendChild(mk('path', { d: 'M0,0 L8,4 L0,8 z', fill }));
      return m;
    };
    defs.appendChild(marker('moe-arr', 'var(--accent)'));
    defs.appendChild(marker('moe-arr-dim', 'var(--dim)'));
    svg.appendChild(defs);

    const COL0 = 231, STEP = 30.5, SEL = 8;
    const col = (i) => COL0 + i * STEP;

    const chip = mk('rect', { x: 10, y: 132, width: 68, height: 30, rx: 8, class: 'moe-chip' });
    svg.appendChild(chip);
    const ct = mk('text', { x: 44, y: 151, 'text-anchor': 'middle', class: 'ladder-pt' });
    ct.textContent = '한 토큰'; svg.appendChild(ct);
    svg.appendChild(mk('path', { d: 'M 78 148 L 92 148', class: 'moe-wire', 'marker-end': 'url(#moe-arr)' }));

    svg.appendChild(mk('rect', { x: 96, y: 126, width: 88, height: 44, rx: 6, class: 'moe-router' }));
    const rt = mk('text', { x: 140, y: 153.5, 'text-anchor': 'middle', class: 'svg-step' });
    rt.textContent = '라우터'; svg.appendChild(rt);
    [['128개 점수 →', 186], ['높은 8개 선택 (레이어마다)', 201]].forEach(([s, y]) => {
      const t = mk('text', { x: 140, y, 'text-anchor': 'middle', class: 'ladder-tick' });
      t.textContent = s; svg.appendChild(t);
    });

    svg.appendChild(mk('rect', { x: 218, y: 64, width: 386, height: 168, rx: 10, class: 'moe-layer' }));
    const lt = mk('text', { x: 230, y: 82, class: 'ladder-pt' });
    lt.textContent = '디코더 레이어 하나 (×48 반복)'; svg.appendChild(lt);
    const nt = mk('text', { x: 592, y: 82, 'text-anchor': 'end', class: 'ladder-tick' });
    nt.textContent = '128 중 일부만 그림'; svg.appendChild(nt);

    for (let i = 0; i < 12; i++) {
      const x = col(i), picked = i < SEL;
      svg.appendChild(mk('rect', { x, y: 106, width: 25, height: 104, rx: 2, class: picked ? 'moe-dresser-sel' : 'moe-dresser-dim' }));
      for (const dy of [26, 52, 78])
        svg.appendChild(mk('line', { x1: x + 4, x2: x + 21, y1: 106 + dy, y2: 106 + dy, class: picked ? 'moe-drawer-sel' : 'moe-drawer-dim' }));
      if (picked)
        svg.appendChild(mk('path', { d: `M 184 148 L ${x + 12.5} 208`, class: 'moe-wire', 'marker-end': 'url(#moe-arr)' }));
    }

    svg.appendChild(mk('rect', { x: 626, y: 112, width: 126, height: 80, rx: 8, class: 'moe-cpu' }));
    const it = mk('text', { x: 689, y: 156, 'text-anchor': 'middle', class: 'ladder-pt' });
    it.textContent = '뒤편 · CPU RAM'; svg.appendChild(it);
    [['llama.cpp', 208], ['--n-cpu-moe 12', 223]].forEach(([s, y]) => {
      const t = mk('text', { x: 689, y, 'text-anchor': 'middle', class: 'ladder-tick' });
      t.textContent = s; svg.appendChild(t);
    });
    svg.appendChild(mk('path', { d: `M ${col(10) + 25} 138 L 620 130`, class: 'moe-wire-dim', 'marker-end': 'url(#moe-arr-dim)' }));
    svg.appendChild(mk('path', { d: `M ${col(11) + 25} 166 L 620 158`, class: 'moe-wire-dim', 'marker-end': 'url(#moe-arr-dim)' }));

    const anno = (d, cx, segs, ys) => {
      svg.appendChild(mk('path', { d, class: 'moe-brace' }));
      segs.forEach(([em, rest], i) => {
        const t = mk('text', { x: cx, y: ys[i], 'text-anchor': 'middle', class: 'ladder-tick' });
        if (em) { const s = mk('tspan', { class: 'moe-em' }); s.textContent = em; t.appendChild(s); }
        t.appendChild(document.createTextNode(rest));
        svg.appendChild(t);
      });
    };
    anno('M 218 248 v 8 h 386 v -8', 411, [
      ['①', ' 창고 — 128개 전부가 있어야'],
      ['', '(30.5B → 4bit ≈15.25GB)'],
    ], [278, 293]);
    anno('M 626 248 v 8 h 126 v -8', 689, [
      ['③', ' 모자라면 뒤편으로 —'],
      ['', '11.09→54.04 tok/s'],
      ['', '(PR #15952)'],
    ], [278, 293, 308]);
    anno('M 231 316 v 8 h 239 v -8', 350, [
      ['②', ' 열린 8개 서랍만 이동 — ≈1.65GB/토큰'],
    ], [344]);

    return svg;
  })();
  $('moe-plot').appendChild(moePlot);

  const mn = $('moe-notes');
  MOE_NOTES.forEach(([title, body]) =>
    mn.appendChild(el('li', '', `<strong>${esc(title)}</strong> — ${rich(body)}`)));
  const mb = $('moe-bytes');
  MOE_ACTIVE_BYTES.forEach(([name, active, bf16, q4]) => {
    const tr = el('tr');
    tr.innerHTML = `<th scope="row">${esc(name)}</th><td class="num mono">${esc(active)}</td><td class="num mono">${esc(bf16)}</td><td class="num mono">${esc(q4)}</td>`;
    mb.appendChild(tr);
  });
  $('moe-bytes-note').textContent = MOE_ACTIVE_BYTES_NOTE;
  const MOE_STANCE_BADGE = { implemented: 'st-verified', '함정': 'st-unverified', '미확인': 'st-approx', '특수': 'st-cited' };
  const mo = $('moe-offload');
  MOE_OFFLOAD.forEach(([engine, stance, path, evidence]) => {
    const tr = el('tr');
    tr.innerHTML =
      `<th scope="row" class="mono">${esc(engine)}</th>` +
      `<td><span class="badge ${MOE_STANCE_BADGE[stance] || 'st-unverified'}">${esc(stance)}</span></td>` +
      `<td>${rich(path)}</td><td>${rich(evidence)}</td>`;
    mo.appendChild(tr);
  });
  $('moe-offload-note').textContent = MOE_OFFLOAD_NOTE;
})();

/* ══ §6 벤치마크 ══ */
const bmActive = new Set();
function bmCard(b) {
  const card = el('article', 'bm-card');
  card.dataset.domains = b.domains.join(' ');
  card.dataset.text = `${b.name} ${b.measures} ${b.scoring} ${b.caveat}`.toLowerCase();
  card.innerHTML =
    `<header><h3>${esc(b.name)}</h3><div class="bm-domains">${b.domains.map((d) => `<span class="chip static">${esc(BM_DOMAINS[d] || d)}</span>`).join('')}</div></header>
     <dl>
       <dt>무엇을 재나</dt><dd>${rich(b.measures)}</dd>
       <dt>채점</dt><dd>${rich(b.scoring)}</dd>
       <dt>로컬 기대 범위 <span class="dim">(7–30B 유능 모델·예시)</span></dt><dd class="mono rng">${esc(b.local)}</dd>
       <dt>프런티어 근사 <span class="dim">(2026-12)</span></dt><dd class="mono rng">${esc(b.sota)}</dd>
       <dt>주의</dt><dd class="bm-caveat">${rich(b.caveat)}</dd>
     </dl>
     <footer class="bm-links">${b.urls.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('')}</footer>`;
  return card;
}
(function benchmarks() {
  const grid = $('bm-cards');
  const chips = $('bm-chips');
  BENCHMARKS.forEach((b) => grid.appendChild(bmCard(b)));

  const counts = {};
  BENCHMARKS.forEach((b) => b.domains.forEach((d) => { counts[d] = (counts[d] || 0) + 1; }));
  Object.entries(BM_DOMAINS).forEach(([key, label]) => {
    if (!counts[key]) return;
    const c = el('button', 'chip');
    c.type = 'button'; c.setAttribute('aria-pressed', 'false');
    c.dataset.domain = key;
    c.innerHTML = `${esc(label)} <span class="mono dim">${counts[key]}</span>`;
    c.addEventListener('click', () => {
      if (bmActive.has(key)) { bmActive.delete(key); c.setAttribute('aria-pressed', 'false'); }
      else { bmActive.add(key); c.setAttribute('aria-pressed', 'true'); }
      bmFilter();
    });
    chips.appendChild(c);
  });
  $('bm-search').addEventListener('input', bmFilter);
  bmFilter();

  const rules = $('bm-rules');
  BM_HOW_TO_READ.forEach(([title, body]) =>
    rules.appendChild(el('li', 'rule', `<strong>${esc(title)}</strong> — ${rich(body)}`)));

  const dl = $('aa-serving');
  AA_SERVING_METRICS.forEach(([t, d]) =>
    dl.appendChild(el('div', 'aa-item', `<dt>${esc(t)}</dt><dd>${rich(d)}</dd>`)));

  const bar = $('aa-comp-bar');
  AA_COMP.forEach(({ cat, segs }, ci) => {
    segs.forEach(([name, w]) => {
      const s = el('span', `comp-seg c${ci + 1}`);
      s.style.flexGrow = String(w);
      s.title = `${cat} · ${name} — ${w}%`;
      s.innerHTML = `<span class="comp-w mono">${w}%</span>`;
      bar.appendChild(s);
    });
  });
  const legend = $('aa-comp-legend');
  AA_COMP.forEach(({ cat, segs }, ci) => {
    const g = el('div', 'comp-cat');
    g.innerHTML = `<h4><span class="sw c${ci + 1}"></span>${esc(cat)} <span class="mono dim">25%</span></h4>` +
      segs.map(([n, w]) => `<p class="comp-item"><span class="mono">${w}%</span> ${esc(n)}</p>`).join('');
    legend.appendChild(g);
  });
})();
function bmFilter() {
  const q = $('bm-search').value.trim().toLowerCase();
  let shown = 0;
  for (const card of $('bm-cards').children) {
    const okDom = bmActive.size === 0 || card.dataset.domains.split(' ').some((d) => bmActive.has(d));
    const okTxt = !q || card.dataset.text.includes(q);
    const ok = okDom && okTxt;
    card.hidden = !ok;
    if (ok) shown++;
  }
  $('bm-count').textContent = `${shown}/${BENCHMARKS.length} 표시`;
  $('bm-empty').hidden = shown > 0;
}

/* ══ §8 무검열 & 하네스 ══ */
/* 카드 공식 렌더 — data.js 서술에 등장하는 식 (r̂/ᵀ 는 glyphFix 로 마크업 전환) */
const METHOD_FORMULAS = {
  abliteration: 'x′ = x − r̂(r̂ᵀx) &nbsp;·&nbsp; W′ = W − r̂r̂ᵀW',
  steering: 'x′ = x + αv',
};
(function harness() {
  const grid = $('method-grid');
  UNCENSORED_METHODS.forEach((mm, i) => {
    const card = el('article', 'method-card');
    card.innerHTML =
      `<span class="why-no mono">0${i + 1}</span>
       <h3>${esc(mm.name)}</h3>
       <p class="method-tag">${esc(mm.tagline)}</p>
       ${METHOD_FORMULAS[mm.id] ? `<p class="formula-block mono">${glyphFix(METHOD_FORMULAS[mm.id])}</p>` : ''}
       <p class="method-body">${rich(mm.body)}</p>
       <p class="method-side"><span class="kd-label">대가</span> ${rich(mm.side)}</p>
       <p class="method-lineage dim"><span class="kd-label">계보</span> ${rich(mm.lineage)}</p>
       <footer class="bm-links">${mm.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('')}</footer>`;
    grid.appendChild(card);
  });

  /* 루프 SVG 6 스텝 */
  const svg = $('loop-svg');
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const cx = 230, cy = 225, R = 158;
  const pts = HARNESS_LOOP.map((_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / HARNESS_LOOP.length;
    return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), a };
  });
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const dx = q.x - p.x, dy = q.y - p.y;
    svg.appendChild(mk('line', {
      x1: p.x + dx * 0.42, y1: p.y + dy * 0.42,
      x2: q.x - dx * 0.42, y2: q.y - dy * 0.42,
      stroke: 'var(--line)', 'stroke-width': '1.5', 'marker-end': 'url(#arr)',
    }));
  }
  const defs = mk('defs', {});
  const marker = mk('marker', { id: 'arr', markerWidth: '8', markerHeight: '8', refX: '6', refY: '4', orient: 'auto' });
  marker.appendChild(mk('path', { d: 'M0,0 L8,4 L0,8 z', fill: 'var(--accent)' }));
  defs.appendChild(marker);
  svg.insertBefore(defs, svg.firstChild);
  pts.forEach((p, i) => {
    svg.appendChild(mk('circle', { cx: p.x, cy: p.y, r: '52', fill: 'var(--accent)', 'fill-opacity': String(0.10 + i * 0.03), stroke: 'var(--line)', 'stroke-width': '1' }));
    const num = mk('text', { x: p.x, y: p.y + 5, 'text-anchor': 'middle', class: 'svg-step' });
    num.textContent = String(i + 1);
    svg.appendChild(num);
  });
  const mid = mk('text', { x: cx, y: cy - 4, 'text-anchor': 'middle', class: 'svg-note' });
  mid.textContent = '한 턴'; svg.appendChild(mid);
  const mid2 = mk('text', { x: cx, y: cy + 14, 'text-anchor': 'middle', class: 'svg-note' });
  mid2.textContent = '모델은 ② 한 칸'; svg.appendChild(mid2);

  const ol = $('loop-steps');
  HARNESS_LOOP.forEach(([t, d], i) =>
    ol.appendChild(el('li', 'loop-step', `<span class="loop-no mono">${i + 1}</span><div><strong>${esc(t)}</strong><p>${rich(d)}</p></div>`)));

  const why = $('harness-why');
  HARNESS_UNCENSORED_WHY.forEach((t) => why.appendChild(el('li', 'why-item', rich(t))));

  const tb = $('harness-tbody');
  HARNESS_TABLE.forEach(([name, desc]) => {
    const tr = el('tr');
    tr.innerHTML = `<th scope="row">${esc(name)}</th><td>${rich(desc)}</td>`;
    tb.appendChild(tr);
  });

  const tg = $('tool-formats');
  TOOL_FORMATS.forEach(([t, d]) =>
    tg.appendChild(el('article', 'tool-card', `<h4 class="mono">${esc(t)}</h4><p>${rich(d)}</p>`)));

  const hc = $('heretic-card');
  const H = HERETIC_CASE;
  hc.innerHTML =
    `<article class="method-card heretic-card">
       <h3>${esc(H.title)} ${statusBadge(H.status)}</h3>
       <p class="method-body">${rich(H.body)}</p>
       <p class="method-body"><span class="kd-label">ARA</span> ${rich(H.ara)}</p>
       <p class="method-side"><span class="badge st-approx">교정</span> ${rich(H.correction)}</p>
       <p class="method-body"><span class="kd-label">배포 사례</span> ${rich(H.shipped)}</p>
       <p class="method-body dim"><span class="kd-label">종료</span> ${rich(H.endgame)}</p>
       <footer class="bm-links">${H.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('')}</footer>
     </article>`;
})();

/* ══ §9 루프형 추론 ══ */
(function looped() {
  const defs = $('looped-defs');
  LOOPED_DEFS.forEach(([name, desc, lineage]) => {
    const tr = el('tr');
    tr.innerHTML = `<th scope="row">${esc(name)}</th><td>${rich(desc)}</td><td class="mono dim">${esc(lineage)}</td>`;
    defs.appendChild(tr);
  });

  const lc = $('looped-case');
  const C = LOOPED_CASE;
  lc.innerHTML =
    `<article class="method-card">
       <h3>${esc(C.name)}</h3>
       <ul class="check-list">${C.points.map((p) => `<li>${rich(p)}</li>`).join('')}</ul>
       <p class="caveat">${rich(C.caveat)}</p>
       <footer class="bm-links">
         <a href="#mrow-inkling-2-mini">§1 오픈웨이트 지도 — Inkling 행</a>
         <a href="#calculator">§5 계산기 — 테이블 스트리밍 토글</a>
       </footer>
     </article>`;

  const ia = $('inkling-arch');
  ia.innerHTML =
    `<table class="tbl" aria-label="Inkling 2 Mini 아키텍처 해부">
       <thead><tr><th scope="col">구조</th><th scope="col">내용</th><th scope="col">상태</th></tr></thead>
       <tbody>${INKLING_ARCH.map(([part, text, st]) =>
         `<tr><th scope="row" class="mono">${esc(part)}</th><td>${rich(text)}</td><td>${statusBadge(st)}</td></tr>`).join('')}
       </tbody>
     </table>`;

  const lp = $('inkling-loop');
  const IL = INKLING_LOOP;
  const D = IL.diagram;
  const cell = (x, y, s, loopy, op) =>
    `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="2" fill="${loopy ? 'var(--accent)' : 'var(--bg-2)'}" fill-opacity="${loopy ? op : 1}" stroke="var(--line-strong)" stroke-width=".6"/>`;
  // 저장 스트립: 24칸, 루프 블록 강조
  let row1 = '', x1 = 10;
  for (let i = 1; i <= D.saved; i++) {
    const loopy = i >= D.loopFrom && i <= D.loopTo;
    row1 += cell(x1, 30, 20, loopy, 0.85);
    x1 += 24;
  }
  // 패스 스트립: pre(5) + 루프×3(각 12, 그룹 간 간격) + post(7) = 48
  const pre = D.loopFrom - 1, mid = D.loopTo - D.loopFrom + 1, post = D.saved - D.loopTo;
  let row2 = '', x2 = 10;
  const groups = [
    { n: pre, loopy: false, op: 1 },
    { n: mid, loopy: true, op: 0.85 },
    { n: mid, loopy: true, op: 0.55 },
    { n: mid, loopy: true, op: 0.3 },
    { n: post, loopy: false, op: 1 },
  ];
  groups.forEach((g, gi) => {
    for (let i = 0; i < g.n; i++) { row2 += cell(x2, 112, 11, g.loopy, g.op); x2 += 13; }
    x2 += 10;
    void gi;
  });
  lp.innerHTML =
    `<p class="strata-line">${rich(IL.lead)}</p>
     <div class="table-wrap">
       <table class="tbl" aria-label="루프 산식 — 저장·깊이·읽기">
         <thead><tr><th scope="col">축</th><th scope="col">배수</th><th scope="col">설명</th></tr></thead>
         <tbody>${IL.math.map(([axis, mult, note]) =>
           `<tr><th scope="row">${esc(axis)}</th><td class="mono">${esc(mult)}</td><td>${rich(note)}</td></tr>`).join('')}
         </tbody>
       </table>
     </div>
     <div class="table-wrap inkling-loop-diagram">
       <svg viewBox="0 0 690 164" role="img" aria-label="저장 레이어 24개가 토큰당 48개 레이어 패스로 적용되는 다이어그램 — 루프 블록 6부터 17까지는 세 번 반복">
         <text x="10" y="16" class="svg-note">저장 레이어 24 · 체크포인트 26.4B — 패스와 무관하게 이 그대로</text>
         ${row1}
         <text x="130" y="70" class="svg-note">루프 블록 (6–17)</text>
         <path d="M 272 74 L 272 92 M 267 86 L 272 94 L 277 86" stroke="var(--accent)" fill="none" stroke-width="1.4"/>
         <text x="284" y="88" class="svg-note" fill="var(--accent)">×3</text>
         <text x="10" y="108" class="svg-note">토큰당 적용 = 48 레이어 패스 = 앞 5 + 루프 12×3 + 뒤 7</text>
         ${row2}
         <text x="10" y="140" class="svg-note">패스 1 · 패스 2 · 패스 3 — 같은 블록을 다시 태운다 · 추가는 읽기 1.0 GB/token @Q4 뿐</text>
       </svg>
     </div>
     <p class="caveat">${rich(IL.caution)}</p>`;

  const lin = $('looped-lineage');
  LOOPED_LINEAGE.forEach(([name, id, note]) => {
    const m = String(id).match(/arXiv:(\d{4}\.\d{4,5})/);
    const idCell = m
      ? `<a class="mono" href="https://arxiv.org/abs/${m[1]}" target="_blank" rel="noopener noreferrer">${esc(id)}</a>`
      : `<span class="mono">${esc(id)}</span>`;
    const tr = el('tr');
    tr.innerHTML = `<th scope="row">${esc(name)}</th><td>${idCell}</td><td class="dim">${rich(note)}</td>`;
    lin.appendChild(tr);
  });

  const notes = $('looped-notes');
  LOOPED_NOTES.forEach((t) => notes.appendChild(el('li', 'why-item', rich(t))));
})();

/* ══ §10 실행 환경 ══ */
(function engines() {
  const tb = $('engines-tbody');
  ENGINE_BACKENDS.forEach(([name, ver, metal, cuda, rocm, vulkan, note]) => {
    const stars = (v) => `<td class="mono star${String(v).startsWith('—') ? ' star-none' : ''}">${esc(v)}</td>`;
    const tr = el('tr');
    tr.innerHTML =
      `<th scope="row" class="mono">${esc(name)}</th>
       <td class="mono dim">${esc(ver)}</td>
       ${stars(metal)}${stars(cuda)}${stars(rocm)}${stars(vulkan)}
       <td>${rich(note)}</td>`;
    tb.appendChild(tr);
  });

  const bn = $('backend-notes');
  const BN = BACKEND_NOTES;
  bn.innerHTML =
    `<p class="strata-line">${rich(BN.lead)}</p>
     <div class="spec-grid">${BN.cards.map(([name, family, body]) =>
       `<article class="spec-card"><h3>${esc(name)} <span class="dim card-family">· ${esc(family)}</span></h3><p>${rich(body)}</p></article>`).join('')}
     </div>`;

  const sb = $('strata-body');
  const S = STRATA;
  sb.innerHTML =
    `<p class="strata-what">${rich(S.what)}</p>
     <p class="strata-line"><span class="kd-label">엔진</span> ${rich(S.engine)}</p>
     <p class="strata-line"><span class="kd-label">팩</span> ${rich(S.packs)} <span class="badge st-approx">자가 보고</span></p>
     <div class="table-wrap">
       <table class="tbl strata-forks" aria-label="Strata 포크">
         <thead><tr><th scope="col">포크</th><th scope="col">성격</th></tr></thead>
         <tbody>${S.forks.map(([n, d]) => `<tr><th scope="row" class="mono">${esc(n)}</th><td>${rich(d)}</td></tr>`).join('')}</tbody>
       </table>
     </div>
     <p class="caveat">${rich(S.caution)}</p>
     <footer class="bm-links">${S.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`).join('')}</footer>`;

  /* qfn 작동 예 — 계층/사양/구동가능/득실 */
  const se = $('strata-example');
  const X = STRATA_EXAMPLE;
  // 계층 흐름 다이어그램 — 표시 상수 (배역·산식은 tiers/specs 와 동일 근원)
  const fbox = (y, title, body, bw) =>
    `<rect x="8" y="${y}" width="674" height="50" rx="6" fill="var(--bg-2)" stroke="var(--line-strong)"/>
     <text x="22" y="${y + 20}" class="svg-step">${esc(title)}</text>
     <text x="22" y="${y + 37}" class="svg-note">${esc(body)}</text>
     <text x="668" y="${y + 29}" text-anchor="end" class="svg-note" fill="var(--warn)">${esc(bw)}</text>`;
  const farrow = (yFrom, yTo, label) =>
    `<path d="M 340 ${yFrom} L 340 ${yTo}" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#flow-arr)"/>
     <text x="352" y="${(yFrom + yTo) / 2 + 4}" class="svg-note">${esc(label)}</text>`;
  const flowSvg =
    `<svg viewBox="0 0 690 262" role="img" aria-label="가중치가 SSD에서 RAM, RAM에서 GPU VRAM으로 흐르는 계층 다이어그램 — 대역폭은 SSD(~5 GB/s), RAM(~80–100 GB/s), VRAM(936–1,792 GB/s) 순으로 커지지만, 활성 가중치 스트리밍의 실제 병목은 RAM 대역폭과 랜덤 조회 IOPS다">
     <defs><marker id="flow-arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--accent)"/></marker></defs>
     ${fbox(204, 'NVMe SSD (mmap)', 'n-gram 테이블 51B → ≈25.5GB @Q4 — 참조형, 상주가 아니어도 된다', '실효 ~5 GB/s · IOPS 관건')}
     ${farrow(196, 158, 'mmap 랜덤 조회 ~4 KiB/token — 대역폭 상한 ~1.2M tok/s')}
       ${fbox(104, '시스템 RAM · 96–192GB (DDR5 듀얼채널)', '나머지 전문가 — 매 스텝 활성분만 스트리밍 · 32GB DRAM(가용 ~24)은 상주 64.5GB 초과', '이론 ~80–100 GB/s — 진짜 병목')}
     ${farrow(96, 58, 'PCIe 스트리밍: 활성 3GB/token (Q4)')}
     ${fbox(4, 'GPU VRAM · 12–32GB', 'KV 캐시 + 핫 전문가 + 활성화 — 디코드는 여기서 읽은 속도만큼만 빠르다', '936–1,792 GB/s (3090–5090)')}
     </svg>`;
  se.innerHTML =
    `<p class="strata-what">${rich(X.intro)}</p>
     <div class="table-wrap strata-flow">${flowSvg}</div>
     <div class="table-wrap">
       <table class="tbl" aria-label="가중치 메모리 계층">
         <thead><tr><th scope="col">계층</th><th scope="col">거주하는 것</th><th scope="col">대역폭</th></tr></thead>
         <tbody>${X.tiers.map(([t, w, bw]) =>
           `<tr><th scope="row" class="mono">${esc(t)}</th><td>${rich(w)}</td><td class="mono dim">${esc(bw)}</td></tr>`).join('')}
         </tbody>
       </table>
     </div>
     <div class="table-wrap">
       <table class="tbl" aria-label="qfn 최저/권장 사양">
         <thead><tr><th scope="col">구성</th><th scope="col">하드웨어</th><th scope="col">판정 · 속도 (calc.js 도출)</th></tr></thead>
         <tbody>${X.specs.map(([cfg, hw, verdict, st]) =>
           `<tr><th scope="row">${esc(cfg)}</th><td>${esc(hw)}</td><td>${rich(verdict)} ${statusBadge(st)}</td></tr>`).join('')}
         </tbody>
       </table>
     </div>
     <div class="table-wrap">
       <table class="tbl" aria-label="Strata 소비자 시나리오 구동 가능 모델">
         <thead><tr><th scope="col">모델</th><th scope="col">@Q4 용량</th><th scope="col">24GB VRAM + 96GB RAM</th><th scope="col">최저 실험: 12GB VRAM + 32GB DRAM</th></tr></thead>
         <tbody>${X.runnable.map(([m, cap, note, floor]) =>
           `<tr><th scope="row">${esc(m)}</th><td class="mono">${esc(cap)}</td><td>${rich(note)}</td><td>${rich(floor)}</td></tr>`).join('')}
         </tbody>
       </table>
     </div>
     <div class="gl-grid">
       <div class="gl-col"><h4 class="gl-h gl-gain">얻는 것</h4>
         <ul class="why-list">${X.gain.map((t) => `<li class="why-item">${rich(t)}</li>`).join('')}</ul></div>
       <div class="gl-col"><h4 class="gl-h gl-lose">잃는 것</h4>
         <ul class="why-list">${X.lose.map((t) => `<li class="why-item">${rich(t)}</li>`).join('')}</ul></div>
      </div>`;
})();

/* ══ §11 프론티어 vs 오픈웨이트 ══ */
(function compareSection() {
  $('cmp-intro').innerHTML = rich(COMPARE_INTRO);

  const plot = (() => {
    const W = 720, H = 440, M = { t: 26, r: 24, b: 50, l: 52 };
    const X0 = 0.05, X1 = 12, Y0 = 15, Y1 = 70;
    const lx = Math.log10;
    const px = (v) => M.l + ((lx(v) - lx(X0)) / (lx(X1) - lx(X0))) * (W - M.l - M.r);
    const py = (v) => M.t + ((Y1 - v) / (Y1 - Y0)) * (H - M.t - M.b);
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
    const svg = mk('svg', {
      viewBox: `0 0 ${W} ${H}`, class: 'cmp-svg', role: 'img',
      'aria-label': '품질-가격 산점도 — x축 호스티드 입력가 로그스케일, y축 AA Intelligence Index. 닫힌 프론티어 5종은 우상(높은 품질·높은 가격), 오픈웨이트 10종은 가격 열 배 아래에 index 20~47 로 분포한다.',
    });

    for (const gx of [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10]) {
      svg.appendChild(mk('line', { x1: px(gx), x2: px(gx), y1: M.t, y2: H - M.b, class: 'ladder-grid' }));
      const t = mk('text', { x: px(gx), y: H - M.b + 16, 'text-anchor': 'middle', class: 'ladder-tick' });
      t.textContent = `$${gx}`; svg.appendChild(t);
    }
    for (const gy of [20, 30, 40, 50, 60, 70]) {
      svg.appendChild(mk('line', { x1: M.l, x2: W - M.r, y1: py(gy), y2: py(gy), class: 'ladder-grid' }));
      const t = mk('text', { x: M.l - 8, y: py(gy) + 3.5, 'text-anchor': 'end', class: 'ladder-tick' });
      t.textContent = gy; svg.appendChild(t);
    }

    const xl = mk('text', { x: W - M.r, y: H - 6, 'text-anchor': 'end', class: 'svg-note' });
    xl.textContent = '호스티드 입력가 ($ / Mtok, 로그) →'; svg.appendChild(xl);
    const yl = mk('text', { x: M.l - 40, y: M.t - 12, class: 'svg-note' });
    yl.textContent = '↑ AA Intelligence Index v5.0.2'; svg.appendChild(yl);

    const placed = [];
    COMPARE_POINTS.forEach((p) => {
      const cls = p.side === 'fr' ? 'fr' : 'op';
      const cx = px(p.x), cy = py(p.y);
      const r = p.emph ? 6 : 4.5;
      const collides = placed.some((q) => Math.hypot(q.cx - cx, q.cy - cy) < q.r + r + 1.5);
      const dotR = collides ? r + 1.8 : r;
      const dot = mk('circle', {
        cx, cy, r: dotR,
        class: `cmp-dot cmp-dot-${cls}${collides ? ' cmp-dot-ring' : ''}`,
      });
      const title = mk('title', {});
      title.textContent = `${p.label}${p.eff ? ' · ' + p.eff : ''} — 입력 $${p.x}/Mtok · index ${p.y}`;
      dot.appendChild(title);
      svg.appendChild(dot);
      placed.push({ cx, cy, r: dotR });
      const lbl = mk('text', {
        x: px(p.x) + (p.anchor === 'start' ? 9 : -9), y: py(p.y) + p.dy,
        'text-anchor': p.anchor, class: `cmp-lbl cmp-lbl-${cls}`,
      });
      lbl.textContent = p.label + (p.eff ? ' ·' + p.eff : ''); svg.appendChild(lbl);
    });

    const lx2 = M.l + 8;
    COMPARE_LEGEND.forEach(([side, text], i) => {
      const ly = M.t + 6 + i * 17;
      svg.appendChild(mk('circle', { cx: lx2 + 6, cy: ly, r: 5, class: `cmp-dot cmp-dot-${side}` }));
      const t = mk('text', { x: lx2 + 18, y: ly + 3.5, class: 'ladder-legend' });
      t.textContent = text; svg.appendChild(t);
    });
    return svg;
  })();
  $('cmp-plot').appendChild(plot);

  const tb = $('cmp-tbody');
  COMPARE_ROWS.forEach(([name, side, params, ctx, idx, eff, [inp, cache, outp], cond, url, status]) => {
    const tr = el('tr');
    const sideCls = side === 'fr' ? 'cmp-side-fr' : 'cmp-side-op';
    const sideTxt = side === 'fr' ? '닫힘' : '열림';
    tr.innerHTML =
      `<th scope="row">${esc(name)}</th>
       <td><span class="badge ${sideCls}">${sideTxt}</span></td>
       <td class="mono">${esc(params)}</td>
       <td class="mono dim">${esc(ctx)}</td>
       <td class="num mono" style="color:var(--text-strong);font-weight:650">${esc(idx)}</td>
       <td class="mono dim">${esc(eff)}</td>
       <td class="num mono">$${esc(inp)} · $${esc(cache)} · $${esc(outp)}</td>
       <td>${rich(cond)} ${statusBadge(status)} <a href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(name)} 가격 출처 (새 탭)">↗</a></td>`;
    tb.appendChild(tr);
  });

  const nl = $('cmp-notes');
  COMPARE_NOTES.forEach((t) => nl.appendChild(el('li', 'why-item', rich(t))));

  const ct = $('cloud-tbody'); const usd = (v) => (v === '—' ? '—' : `$${esc(v)}`);
  CLOUD_PRICES.forEach(([model, inp, cacheRead, outp, cond]) => {
    const tr = el('tr');
    tr.innerHTML =
      `<th scope="row">${esc(model)}</th>
       <td class="num mono">${usd(inp)}</td>
       <td class="num mono">${usd(cacheRead)}</td>
       <td class="num mono">${usd(outp)}</td>
       <td>${esc(cond)}</td>`;
    ct.appendChild(tr);
  });
  $('cloud-note').textContent = CLOUD_NOTE;
})();

/* ══ §7 응답 속도 읽기 ══ */
(function metrics() {
  const tb = $('response-metrics');
  RESPONSE_METRICS.forEach(([term, def, unit]) => {
    const tr = el('tr');
    tr.innerHTML = `<th scope="row" class="mono">${esc(term)}</th><td>${rich(def)}</td><td class="mono dim">${esc(unit)}</td>`;
    tb.appendChild(tr);
  });

  const howto = $('metrics-howto');
  METRICS_HOWTO.forEach((t) => howto.appendChild(el('li', 'why-item', rich(t))));

  const sc = $('spec-cards');
  SPEC_DECODE_NOTES.forEach(([title, body]) => {
    const card = el('article', 'spec-card');
    card.innerHTML = `<h3>${esc(title)}</h3><p>${rich(body)}</p>`;
    sc.appendChild(card);
  });

  const ab = $('apple-bench');
  APPLE_BENCH.forEach(([title, body]) =>
    ab.appendChild(el('li', 'why-item', `<strong>${esc(title)}</strong> — ${rich(body)}`)));
})();

/* ══ §12 부록 — 용어 지도 ══ */
(function glossary() {
  $('gloss-intro').innerHTML = rich(GLOSSARY.intro);

  const flow = $('gloss-flow');
  GLOSSARY.flow.forEach(([name, sub], i) => {
    if (i) {
      const arrow = el('span', 'flow-arrow', '→');
      arrow.setAttribute('aria-hidden', 'true');
      flow.appendChild(arrow);
    }
    const step = el('div', 'flow-step',
      `<b><span class="flow-no mono">${i + 1}</span>${esc(name)}</b><span>${rich(sub)}</span>`);
    step.setAttribute('role', 'listitem');
    flow.appendChild(step);
  });
  $('gloss-flow-note').innerHTML = rich(GLOSSARY.flow_note);
  $('gloss-quote').innerHTML = rich(GLOSSARY.quote);

  const steps = $('gloss-steps');
  GLOSSARY.steps.forEach(({ t, body, link }, i) =>
    steps.appendChild(el('li', 'loop-step',
      `<span class="loop-no mono">${i + 1}</span><div><strong>${esc(t)}</strong><p>${rich(body)} ` +
      `<a class="worked-link" href="${esc(link[1])}">${esc(link[0])} ↗</a></p></div>`)));

  const tw = $('gloss-tables');
  GLOSSARY.tables.forEach(({ title, cols, rows }) => {
    const block = el('div', 'sub-block');
    block.innerHTML =
      `<h3>${esc(title)}</h3><div class="table-wrap"><table class="tbl" aria-label="${esc(title)}"><thead><tr>` +
      cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('') + '</tr></thead><tbody>' +
      rows.map(([c0, c1, c2]) => `<tr><th scope="row">${esc(c0)}</th><td>${rich(c1)}</td><td>${rich(c2)}</td></tr>`).join('') +
      '</tbody></table></div>';
    tw.appendChild(block);
  });
  $('gloss-table-note').innerHTML = rich(GLOSSARY.table_note);

  const traps = $('gloss-traps');
  GLOSSARY.traps.forEach(([myth, fact]) =>
    traps.appendChild(el('li', 'mys',
      `<span class="mys-myth">${esc(myth)}</span><span class="mys-fact">${rich(fact)}</span>`)));

  $('gloss-note').innerHTML = rich(GLOSSARY.note);
})();

/* ══ 푸터 ══ */
(function footer() {
  $('foot-asof').textContent = META.asOf;
  const ul = $('foot-credits');
  const credits = [
    `기반 리서치: why-local-llm 발표 프로젝트의 리서치 패스(raw/, ${META.asOf} 접근)를 각색.`,
    '직접 재확인: HF 모델 카드 + NVIDIA/AMD/Apple 사양 페이지 (2026-12-15) — 라이선스 3건(gpt-oss / DeepSeek-V4.1-Flash / Kimi K3.1 Pro)과 하드웨어 사양 원문 대조.',
    '벤치마크 범위·방법론: Artificial Analysis 방법론 페이지, 각 벤치마크 공식 문서 (카드 하단 링크).',
    '양자화 사다리: Unsloth Qwen4 quantization benchmarks (2026-12-16 접근) — 수치와 방법론 원문 대조.',
  ];
  credits.forEach((c) => ul.appendChild(el('li', 'dim', rich(c))));
})();

/* ══ TOC 스크롤 스파이 ══ */
(function scrollSpy() {
  const links = [...document.querySelectorAll('#toc-list a')];
  const list = $('toc-list');
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const setActive = (a) => {
    if (!a || a.classList.contains('active')) return;
    links.forEach((x) => x.classList.remove('active'));
    a.classList.add('active');
    if (list.scrollWidth > list.clientWidth + 1) {
      const lr = a.getBoundingClientRect(), br = list.getBoundingClientRect();
      const delta = (lr.left + lr.width / 2) - (br.left + br.width / 2);
      list.scrollBy({ left: delta, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  };
  const obs = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      setActive(map.get(e.target.id));
    }
  }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });
  for (const id of map.keys()) {
    const sec = document.getElementById(id);
    if (sec) obs.observe(sec);
  }
})();

/* ══ 가로 스크롤 안내 ══ */
(function overflowMarks() {
  const marks = [...document.querySelectorAll('.table-wrap, #cmp-plot, #moe-plot, #ladder-plot, #kld-plot')];
  const update = (w) => {
    const max = w.scrollWidth - w.clientWidth;
    if (max <= 1) { w.removeAttribute('data-ovx'); return; }
    w.dataset.ovx = w.scrollLeft < 4 ? 'start' : w.scrollLeft > max - 4 ? 'end' : 'mid';
  };
  const refresh = () => marks.forEach(update);
  refresh();
  marks.forEach((w) => w.addEventListener('scroll', () => update(w), { passive: true }));
  let raf = 0;
  addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(refresh); }, { passive: true });
})();
