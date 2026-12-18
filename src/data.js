/**
 * data.js — 페이지 전체 콘텐츠의 단일 진실 공급원.
 * 모든 수치는 각 항목에 기록된 접근 날짜 기준으로 검증된 출처와 함께 둔다 (as-of: META).
 *   verified: 직접 원문 확인 (HF 카드/공식 사양/논문)
 *   cited:    why-local-llm 리서치 패스(raw/, 2026-12-15 접근) 인용
 *   approx:   공개 설정 기반 추정 — UI에서 반드시 '추정' 배지와 함께 표시
 *   unverified: 이번 패스에서 확인 못 함 — 확정 문구 금지
 */

export const META = {
  asOf: '2026-12-16',
  title: '로컬 LLM & 오픈웨이트 핸드북',
  tagline: '모델을 내려받고, 내 RAM에 올리고, 얼마에 얼마만큼 도는지 — 한 장으로',
};

/* ───────────────────────── 모델 ───────────────────────── */
// totalB/activeB: 십억 파라미터. kv: 메모리 계산기 프리셋 (calc.js 의 kvCacheBytes 서술자).
export const MODELS = [
  {
    id: 'qwen3.8-27b', name: 'Qwen3.8-27B', dev: 'Alibaba Qwen', date: '2026-08-05',
    totalB: 27, activeB: null, context: 1048576,
    paramNote: 'dense 27B VLM — 비전 인코더 별도(개수 미공개)',
    arch: '64L = 48 Gated DeltaNet(선형) + 16 완전어텐션 (3:1 교대), 네이티브 262K → 확장 1M',
    license: { name: 'Apache-2.0', commercial: true, url: 'https://huggingface.co/Qwen/Qwen3.8-27B/blob/main/LICENSE', status: 'verified' },
    // 계산기: 완전어텐션 16L 만 카운트 — 선형 48L 의 유한 상태는 제외 (calc 배지 '추정')
    kv: { type: 'gqa', layers: 16, kvHeads: 4, headDim: 256, estimated: true, note: '완전어텐션 16L 실측 치수; 선형 48L 상태는 제외' },
    quant: ['MLX 4bit (mlx-community/Qwen3.8-27B-4bit — 로컬 캐시 확인)', '기타 양자화 미확인'],
    fit: '4bit 시 24GB 소비자 GPU (일반 컨텍스트)', tier: 'A',
    src: 'https://huggingface.co/Qwen/Qwen3.8-27B',
  },
  {
    id: 'qwen3.8-flash-next', name: 'Qwen3.8-Flash-Next', dev: 'Alibaba Qwen', date: '2026-08-26',
    totalB: 180, activeB: 6, context: 262144,
    paramNote: '125B 본문 + 51B N-gram 테이블 (20M 어휘 bigram/trigram, 2레이어 조회) + 4B MTP',
    arch: 'MoE; 48L = 36 Gated DeltaNet + 12 Qwen Sparse Attention (24Q/2KV dim 256, index 2,048)',
    ngram: { paramsB: 51, note: '카드가 호스트 오프로드 가능하다고 명시' },
    license: { name: 'Qwen Community License 1.0 (other — MaaS·AI 어시스턴트 제품은 별도 라이선스 필요)', commercial: 'conditional', url: 'https://huggingface.co/Qwen/Qwen3.8-Flash-Next/blob/main/LICENSE', status: 'verified' },
    kv: { type: 'gqa', layers: 12, kvHeads: 2, headDim: 256, estimated: true, note: 'QSA 12L 실측 치수; 선형 36L 상태 제외' },
    quant: ['공식 FP8', 'Jundot oQ4e-mtp · mlx-community Uncensored oQ5e-mtp (커뮤니티, MTP 드래프트 포함)'],
    fit: '대용량 RAM 서버 — 테이블 오프로드 전제', tier: 'C',
    src: 'https://huggingface.co/Qwen/Qwen3.8-Flash-Next',
  },
  {
    id: 'qwen4-35b-a3b', name: 'Qwen4-35B-A3B', dev: 'Alibaba Qwen', date: '2026-12-04',
    totalB: 57, activeB: 3, context: 1048576,
    paramNote: '35B 본문 + 20B N-gram 임베딩 + 2B MTP (카드 표기 — "20.5B"는 공식 수치 아님)',
    arch: 'MoE; 40L = 30 선형 + 10 희소 완전어텐션 (16Q/2KV dim 256)',
    ngram: { paramsB: 20, note: 'llama.cpp --lazy-mode 가 mmap 지연 조회로 스트리밍 경로 존재; MLX 는 모델과 함께 양자화' },
    license: { name: 'Apache-2.0', commercial: true, url: 'https://huggingface.co/Qwen/Qwen4-35B-A3B', status: 'cited' },
    kv: { type: 'gqa', layers: 10, kvHeads: 2, headDim: 256, estimated: false, note: '희소 완전어텐션 10L 치수; 선형 30L 유한 상태 제외' },
    quant: ['Unsloth Dynamic v3.1 GGUF · MLX 4bit (→ §3 quant 사다리)', 'BF16 약 114GB'],
    defaultBits: 4, // 카드의 권장 경로가 GGUF/MLX 4bit — 'BF16 약 114GB' 문자열에 속지 않게 명시
    fit: '양자화 시 워크스테이션 (테이블 SSD 스트리밍 시 RAM 요구 급감 — 계산기 토글)', tier: 'B',
    src: 'https://huggingface.co/Qwen/Qwen4-35B-A3B',
  },
  {
    id: 'glm-5.3', name: 'GLM-5.3', dev: 'Z.ai (zai-org)', date: '2026-08-28',
    totalB: 753, activeB: null, context: 1048576,
    paramNote: '활성 파라미터 카드 미공개 — 추정치 대입 금지',
    arch: 'MoE 256+1 라우팅 8; 78L DSA 희소 + MLA식 압축 (kv_lora_rank 512), MTP 1L',
    license: { name: 'GLM-5.3 License (자체 — MaaS 사업자 연매출 $10B 초과 시 Z.AI 보안 리뷰)', commercial: 'conditional', url: 'https://huggingface.co/zai-org/GLM-5.3/blob/main/LICENSE', status: 'verified' },
    kv: null, kvNote: '레이어별 어텐션 구성 미확정 — KV 치수 확인 전까지 weight-only', // 레이어별 어텐션 구성 미확정 → weight-only
    quant: ['공식 FP8 · BF16'],
    fit: '멀티-GPU 서버/클러스터', tier: 'C',
    src: 'https://huggingface.co/zai-org/GLM-5.3',
  },
  {
    id: 'glm-5.3-flash', name: 'GLM-5.3-Flash', dev: 'Z.ai (zai-org)', date: '2026-08',
    totalB: 320, activeB: 18, context: 1048576,
    paramNote: '비전 인코더 별도 (개수 미공개)',
    arch: '45L = 34 선형어텐션 + 11 DeepSeek Sparse Attention (kv_lora_rank 512, top-k 2,048)',
    license: { name: 'MIT', commercial: true, url: 'https://huggingface.co/zai-org/GLM-5.3-Flash/blob/main/LICENSE', status: 'verified' },
    kv: { type: 'mla', layers: 11, latent: 512, ropeDim: 0, estimated: true, note: 'DSA 11L 만 카운트, RoPE 차원 미공개 — 선형 34L 상태 제외' },
    quant: ['공식 BF16 (FP8 공식 예정 미확인)'],
    defaultBits: 16, // 공식 배포는 BF16 — FP8은 '예정'이라 기본값으로 쓰지 않는다
    fit: '멀티-GPU 서버 — 활성 18B 가 총량 320B 를 안 줄여', tier: 'C',
    src: 'https://huggingface.co/zai-org/GLM-5.3-Flash',
  },
  {
    id: 'deepseek-v4.1-flash', name: 'DeepSeek-V4.1-Flash', dev: 'DeepSeek', date: '2026-09-10',
    totalB: 552, activeB: 16, context: 1048576,
    paramNote: '백본 552B + Engram 196B 별도 표기 (합계 아님). 활성: prefill 8B / decode 16B',
    arch: 'CED(20 인코더+20 디코더), CSA2 희소 어텐션, FP4 메인 KV, DSpark 3L 스펙',
    ngram: { paramsB: 196.6, inTotal: false, note: '공식 라인 수 768,022,850 × dim 2048 ≈ 196.6B — 백본 552B 와 별도 표기 · 계산기 스트리밍 토글 대상' },
    license: { name: 'MIT', commercial: true, url: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash', status: 'verified' },
    // 공식 모델 카드가 공개한 수치: 글로벌 KV = 890 B/token (FP4 메인 KV 적용 시). 추정 아님.
    kv: { type: 'flat', kvPerToken: 890, estimated: false, note: '공식 공개 글로벌 KV 풋프린트 890 B/token (FP4 KV, CSA2 적용)' },
    quant: ['FP8 가중치 + FP4 전문가 (공식)'],
    fit: '서버급 (양자화 후 멀티-GPU/대용량 통합)', tier: 'C',
    src: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash',
  },
  {
    id: 'amazon-ergo', name: 'Amazon Ergo', dev: 'Amazon Frontier Model Research', date: '2026-12-01',
    totalB: 1100, activeB: 55, context: 1048576,
    paramNote: '1.1T MoE — 256 라우팅 8+1 공유, 첫 레이어 dense',
    arch: '64L GQA (64Q/8KV dim 128), 4개마다 전역 + 나머지 512-창 로컬',
    license: { name: 'Amazon Ergo Open-Weight License (AUP 준수 전제 상업 허용)', commercial: 'conditional', url: 'https://huggingface.co/Amazon-FMR/Ergo/blob/main/LICENSE.md', status: 'verified' },
    kv: { type: 'swa', layersGlobal: 16, layersLocal: 48, window: 512, kvHeads: 8, headDim: 128, estimated: false, note: 'config 치수 — 전역 16L + 로컬 48L@512' },
    quant: ['공식 MXFP4 626GB / MXFP8 1.17TB / BF16 2.22TB'],
    fit: '클러스터 전용 — MXFP4 도 626GB', tier: 'C',
    src: 'https://huggingface.co/Amazon-FMR/Ergo',
  },
  {
    id: 'hy4', name: 'Hy4', dev: 'Tencent', date: '2026-11-20',
    totalB: 770, activeB: 49, context: 1048576,
    paramNote: '백본 770B — 카드 명시 기준, ViT·어댑터·DFly2 제외. HF 크기 표시 774B 와 구분. 활성 텍스트 49B (비전 1.23B 별도)',
    arch: 'HF 카드 기준 instruction 모델 — 어텐션 세부 미검수 (추론은 모드, 별도 thinking 변형 아님)',
    license: { name: 'Tencent Hy License 1.0', commercial: null, url: 'https://huggingface.co/tencent/Hy4/blob/main/LICENSE', status: 'unverified' },
    kv: null, kvNote: '어텐션 세부 미검수 — KV 치수 확인 전까지 weight-only',
    quant: ['공식 FP8 (Hy4-FP8)', 'GGUF 는 AngelSlim 호스팅 (텐서트 저장소 아님)'],
    fit: '클러스터 전용 — FP8 도 770B 급', tier: 'C',
    src: 'https://huggingface.co/tencent/Hy4',
  },
  {
    id: 'inkling-2-mini', name: 'Inkling 2 Mini', dev: 'Thinking Machines Lab', date: '2026-11-20',
    totalB: 26.4, activeB: 5.4, context: 1048576,
    paramNote: '루프 포함 활성 5.4B (단일 패스 3.4B + 패스당 ~1B); 전문가 2/3 프루닝으로 Small 계보에서 축소',
    arch: 'LOOPED MoE: 24 저장 레이어 중 6–17 이 가중치 공유로 ×3 실행 = 토큰당 48 레이어 적용; 8/128 라우팅; 로컬(1,024)/전역 교대',
    license: { name: 'Apache-2.0', commercial: true, url: 'https://huggingface.co/thinkingmachines/Inkling-2-Mini/blob/main/LICENSE', status: 'verified' },
    kv: { type: 'swa', layersGlobal: 4, layersLocal: 20, window: 1024, kvHeads: 8, headDim: 128, estimated: true, note: '저장 레이어 단일 패스 기준 — 루프 레이어 KV 재사용 방식 런타임 미확인' },
    quant: ['공식 NVFP4+MXFP8 혼합 약 20GB', 'ggml-org GGUF', 'mlx-community oQ4e-mtp (MTP 드래프트 포함)'],
    fit: '32GB+ 통합메모리/VRAM 공식 권장 — Apple Silicon·DGX Spark 급', tier: 'A',
    src: 'https://huggingface.co/thinkingmachines/Inkling-2-Mini',
  },
  {
    id: 'kimi-k3.1-pro', name: 'Kimi K3.1 Pro', dev: 'Moonshot AI', date: '2026-11',
    totalB: 2800, activeB: 104, context: 1048576,
    paramNote: '2.8T MoE, 활성 104B, MXFP4 QAT; 비전 인코더 401M',
    arch: '93L = 69 KDA(선형 상태) + 24 Gated DSA — DSA 레이어는 압축 latent KV 가 존재, "KV 없음"이 아니다',
    license: { name: 'Kimi K3.1 Pro License (자체 라이선스 — 조항 확인 필수)', commercial: 'conditional', url: 'https://huggingface.co/moonshotai/Kimi-K3.1-Pro', status: 'verified' },
    kv: { type: 'mla', layers: 24, latent: 512, ropeDim: 0, estimated: true, note: 'DSA 24L 압축 latent (kv_lora_rank 512) 만 카운트 — KDA 선형 상태·RoPE 차원 제외' },
    quant: ['MXFP4 가중치 / MXFP8 활성 (QAT)'],
    fit: '데이터센터급', tier: 'C',
    src: 'https://huggingface.co/moonshotai/Kimi-K3.1-Pro',
  },
  {
    id: 'llama-3.3-70b', name: 'Llama 3.3 70B Instruct (기준선)', dev: 'Meta', date: '2024-12-06',
    totalB: 70, activeB: null, context: 131072,
    paramNote: 'dense — KV 공식을 손으로 검증할 수 있는 앵커 모델',
    arch: 'GQA 80L / KV 8H / head 128 — KV 계산 검증된 실측 설정',
    license: { name: 'Llama 3 Community License (700M MAU 조항, AUP)', commercial: 'conditional', url: 'https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct', status: 'verified' },
    kv: { type: 'gqa', layers: 80, kvHeads: 8, headDim: 128, estimated: false, note: 'config.json 실측 — 327,680 B/token = 320 KiB/token' },
    quant: ['Q4_K_M ~43GB', 'FP8', 'BF16 140GB'],
    fit: '멀티-GPU/128GB급', tier: 'B',
    src: 'https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct/blob/main/config.json',
  },
];

/* ─────────────────── 라이선스 지도 (가족별) ─────────────────── */
export const LICENSES = [
  {
    family: 'Llama 4 (Scout / Maverick)', owner: 'Meta',
    license: 'Meta Llama 4 Community License Agreement',
    commercial: '가능 — 단 조건부',
    key: ['월 활성 사용자 7억(700M MAU) 초과 시 별도 라이선스 필요', 'Acceptable Use Policy 채택', '재배포 시 "Built with Llama" 표기 + 라이선스 사본 동봉', '재배포 파생 모델 명칭에 "Llama" 필수'],
    weights: 'huggingface.co/meta-llama (게이트: 카드 승인 후 다운로드)',
    status: 'verified', src: 'https://github.com/meta-llama/llama-models/blob/main/models/llama4/LICENSE',
    note: 'OSI 승인 오픈소스가 아니다. "Llama = 오픈소스"는 흔한 오해.',
  },
  {
    family: 'Qwen4 / Qwen3', owner: 'Alibaba',
    license: 'Apache-2.0',
    commercial: '가능 — 조건 없음에 가까움',
    key: ['대부분의 오픈 가중치는 Apache-2.0 — 상업/파생/머지 자유', '예외 1: Qwen3.8-Flash-Next 는 "Qwen Community License 1.0" — MaaS·AI 어시스턴트 제품은 별도 라이선스 필요 (HF License: other)', '예외 2: 호스팅 전용 모델(예: Qwen-Max 계보)은 가중치 미공개'],
    weights: 'huggingface.co/Qwen',
    status: 'verified', src: 'https://huggingface.co/Qwen/Qwen3.8-Flash-Next/blob/main/LICENSE',
    note: '오픈웨이트 진영에서 가장 관대한 축이나, 카드마다 License 필드가 다르다 — 생성기 계보가 아니라 저장소 단위로 확인할 것.',
  },
  {
    family: 'DeepSeek V4.1-Flash (V3 계보)', owner: 'DeepSeek',
    license: 'MIT',
    commercial: '가능 — 조건 없음',
    key: ['license 사본 동봉 외 제한 없음', 'V3/R1 계보부터 MIT 유지'],
    weights: 'huggingface.co/deepseek-ai',
    status: 'verified', src: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash',
    note: '모델 카드 License 절에서 직접 확인 (2026-12-15).',
  },
  {
    family: 'Gemma 4', owner: 'Google DeepMind',
    license: 'Apache-2.0',
    commercial: '가능',
    key: ['Gemma 3 까지의 "Gemma Terms of Use"(AUP 내장)에서 Apache-2.0로 전환 — 공식 런칭 포스트 명시', '유연한 대신 Google 의 사용 정책은 문서로 별도 언급'],
    weights: 'huggingface.co/google',
    status: 'cited', src: 'https://huggingface.co/blog/gemma4',
    note: '구버전 Gemma 3/3n 문서와 혼동 주의 — 세대가 다르면 라이선스가 다르다.',
  },
  {
    family: 'Mistral Large 4', owner: 'Mistral',
    license: 'Mistral Ecosystem Open-Weight License',
    commercial: '가능 — 단 MaaS(모델-as-서비스) 제공 방식에 제한',
    key: ['상업 사용 허용 — 단 MaaS 제공 방식 등 조건부', '경쟁사가 "제공형 서비스"로 파는 행위에 제한 조항', 'Apache/MIT와 동의어가 아님 — 조항 정독 필요'],
    weights: 'huggingface.co/mistralai',
    status: 'cited', src: 'https://huggingface.co/blog/mistral-large4',
    note: '"Mistral = Apache"가 흔한 오해. Ministral/Devstral 등 모델별 상이.',
  },
  {
    family: 'gpt-oss (120b/20b)', owner: 'OpenAI',
    license: 'Apache-2.0',
    commercial: '가능',
    key: ['copyleft 없음, 특허 리스크 조항 없음', 'fine-tune·배포·상업 사용 전부 자유'],
    weights: 'huggingface.co/openai',
    status: 'verified', src: 'https://huggingface.co/openai/gpt-oss-120b',
    note: 'OpenAI 의 첫 Apache 오픈웨이트. 모델 카드 License 헤더에서 직접 확인.',
  },
  {
    family: 'Kimi K3.1 Pro', owner: 'Moonshot AI',
    license: 'Kimi K3.1 Pro License (자체 라이선스)',
    commercial: '조항 확인 필요',
    key: ['자체 명명 라이선스 — Apache/MIT 아님', 'K2 계보는 대규모 상용 배포에 조건(표기/보고)이 있었던 선례'],
    weights: 'huggingface.co/moonshotai',
    status: 'verified', src: 'https://huggingface.co/moonshotai/Kimi-K3.1-Pro',
    note: '배포 전 LICENSE 파일 전문 확인을 권장 — "open-weight ≠ unrestricted".',
  },
  {
    family: 'GLM (Z.ai) / Phi (Microsoft) / MiniMax / OLMo / Nemotron', owner: '각사',
    license: '패밀리별로 Apache-2.0·MIT·자체 라이선스 혼재',
    commercial: '체크포인트별 확인',
    key: ['패밀리 단위 확정은 위험 — 해당 체크포인트의 LICENSE 파일과 config 를 직접 확인할 것'],
    weights: '각 HF org',
    status: 'unverified', src: [
      ['Z.ai', 'https://huggingface.co/zai-org'],
      ['Microsoft', 'https://huggingface.co/microsoft'],
      ['MiniMax', 'https://huggingface.co/MiniMaxAI'],
      ['OLMo (AI2)', 'https://huggingface.co/allenai'],
      ['Nemotron (NVIDIA)', 'https://huggingface.co/nvidia'],
    ],
    note: '이번 패스에서 개별 검증하지 않은 항목 — 페이지에 확정 문구로 싣지 않는다.',
  },
];

export const LICENSE_MISCONCEPTIONS = [
  { myth: '"Llama 는 오픈소스다"', fact: 'OSI 승인 라이선스가 아닌 자체 커뮤니티 라이선스. 700M MAU 조항과 AUP가 있다.' },
  { myth: '"오픈웨이트 = 자유로운 상업 사용"', fact: 'Mistral Large 4·Kimi 처럼 자체 라이선스로 서비스 제공 방식에 제한을 두는 경우가 있다.' },
  { myth: '"패밀리 라이선스는 하나다"', fact: '같은 회사라도 모델·세대를 넘으면 바뀐다 — Gemma Terms of Use → Apache-2.0, OpenAI 폐쇄 → gpt-oss Apache. 체크포인트별 확인이 원칙.' },
  { myth: '"Qwen-Max 도 내려받을 수 있다"', fact: '일부 플래그십은 API 전용으로 가중치가 공개되지 않는다. "오픈"은 모델이 아니라 체크포인트에 대해 말한다.' },
];

/* ─────────────────── 하드웨어 프리셋 ───────────────────
   bwNote 가 있으면 해당 대역폭 수치가 검증 강도가 낮음을 UI에 표시.
   usablePct: 모델에 실제로 쓸 수 있는 비율(휴리스틱) — Mac 은 wired limit, GPU 는 커널/단편화 여유. */
export const HARDWARE = [
  // 신규 요청 5종
  { id: 'h200', name: 'NVIDIA H200 SXM', class: 'server', memGB: 141, bwGBps: 4800, tdpW: 700, iface: 'SXM (NVLink)', price: null, priceNote: '엔터프라이즈 견적', usablePct: 0.93, note: 'HBM3e 141GB. 70B BF16 은 한계선 — 실질 사용은 Q4 급부터. 2025-26 서빙 표준.', status: 'verified', src: 'https://www.nvidia.com/en-us/data-center/h200/' },
  { id: 'b300', name: 'NVIDIA B300 (Blackwell Ultra)', class: 'server', memGB: 288, bwGBps: 8000, tdpW: 1400, iface: 'SXM (HGX B300 8-GPU = 2,304GB)', price: null, priceNote: '견적 전용', usablePct: 0.93, note: 'GPU당 288GB HBM3e / 최대 8TB/s. HGX 시스템은 8장 합산 2,304GB — 단일 메모리 풀로 보려면 NVLink+소프트웨어 스택 필요.', status: 'verified', src: 'https://docs.nvidia.com/reference-architectures/hgx-ai-factory/components' },
  { id: 'strix-halo', name: 'AMD Ryzen AI Max+ 395 (Strix Halo)', class: 'apu', memGB: 128, bwGBps: 256, tdpW: 120, iface: '내장 (256-bit LPDDR5X-8000)', price: null, priceNote: 'OEM 시스템별 상이', usablePct: 0.75, note: '통합 128GB 중 그래픽 할당분만 GPU 사용 가능(최대 96GB). 대역폭은 AMD 공식 256 GB/s — 512 GB/s 주장 흔하나 공식 수치 아님.', status: 'verified', src: 'https://www.amd.com/en/products/processors/laptop/ryzen/ai-300-series/amd-ryzen-ai-max-plus-395.html', bwNote: '일부 자료의 512GB/s는 미확인. AMD 공식 256GB/s 채택.' },
  { id: 'dgx-spark', name: 'NVIDIA DGX Spark (GB10)', class: 'workstation', memGB: 128, bwGBps: 273, tdpW: null, iface: '통합 Grace-Blackwell (내장 LPDDR5X)', price: 4000, priceNote: '출시가 근사', usablePct: 0.75, note: 'NVIDIA 공식 "최대 200B 추론"은 BF16 보장이 아니다 — 200B BF16 ≈ 400GB. 저비트 양자화 기준.', status: 'verified', src: 'https://www.nvidia.com/en-us/products/workstations/dgx-spark/', bwNote: '273 GB/s 는 통상 보고치 — 공식 사양 페이지 미기재.' },
  { id: 'rtx-pro-6000', name: 'RTX PRO 6000 Blackwell (WS)', class: 'gpu', memGB: 96, bwGBps: 1792, tdpW: 600, iface: 'PCIe Gen5, 듀얼 슬롯', price: null, priceNote: '파트너 가격', usablePct: 0.9, note: '96GB GDDR7 ECC. 단일 카드에 70B Q4 여유 + 컨텍스트. 워크스테이션급 최강 단일 카드.', status: 'verified', src: 'https://www.nvidia.com/en-us/products/workstations/professional-desktop-gpus/rtx-pro-6000/' },
  // 소비자/워크스테이션
  { id: 'rtx-5090', name: 'RTX 5090 32GB', class: 'gpu', memGB: 32, bwGBps: 1792, tdpW: 575, iface: 'PCIe Gen5', price: 1999, priceNote: '출시 MSRP, 신품 시세 변동', usablePct: 0.9, note: '30B급 Q4 가 목표 지점. 70B는 오프로드/멀티카드.', status: 'verified', src: 'https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/' },
  { id: 'rtx-4090', name: 'RTX 4090 24GB', class: 'gpu', memGB: 24, bwGBps: 1008, tdpW: 450, iface: 'PCIe Gen4', price: null, priceNote: '단종-시세 변동', usablePct: 0.9, note: '7–14B Q4 여유, 30B Q4 빠듯.', status: 'verified', src: 'https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4090/' },
  { id: 'rtx-3090', name: 'RTX 3090 24GB', class: 'gpu', memGB: 24, bwGBps: 936, tdpW: 350, iface: 'PCIe Gen4', price: null, priceNote: '중고 시장', usablePct: 0.9, note: '구형이지만 VRAM 덕에 여전히 로컬 입문 카드로 돌는다.', status: 'verified', src: 'https://www.nvidia.com/en-us/geforce/graphics-cards/30-series/rtx-3090/' },
  { id: 'mac-studio-m5-max', name: 'Mac Studio M5 Max 128GB', class: 'apple', memGB: 128, bwGBps: 614, tdpW: null, iface: '통합 메모리', price: 2499, priceNote: '2026-12 기준', usablePct: 0.75, note: 'macOS wired limit ~75%. MLX/llama.cpp 양쪽 1급 지원.', status: 'cited', src: 'https://www.apple.com/mac-studio/specs/' },
  { id: 'mac-studio-m5-ultra', name: 'Mac Studio M5 Ultra 512GB', class: 'apple', memGB: 512, bwGBps: 1200, tdpW: null, iface: '통합 메모리', price: 5499, priceNote: '2026-12 기준', usablePct: 0.75, note: '통합 512GB — 300B급 Q4도 올리는 개인용 최상위.', status: 'cited', src: 'https://www.apple.com/mac-studio/specs/' },
  { id: 'mac-m3-ultra', name: 'Mac Studio M3 Ultra (최대 512GB)', class: 'apple', memGB: 512, bwGBps: 819, tdpW: null, iface: '통합 메모리', price: 4000, priceNote: '최소 구성 기준', usablePct: 0.75, note: 'Apple 공식 "800 GB/s 이상" — 819는 통용 정밀치.', status: 'verified', src: 'https://www.apple.com/newsroom/2025/03/apple-unveils-new-mac-studio-the-most-powerful-mac-ever/', bwNote: '819는 관측치, Apple 공식 "800+"' },
  { id: 'mac-m4-max', name: 'MacBook Pro / Studio M4 Max (최대 128GB)', class: 'apple', memGB: 128, bwGBps: 546, tdpW: null, iface: '통합 메모리', price: 2000, priceNote: 'Mac Studio M4 Max 구성부터', usablePct: 0.75, note: 'Apple 공식 "over 500 GB/s".', status: 'verified', src: 'https://www.apple.com/newsroom/2025/03/apple-unveils-new-mac-studio-the-most-powerful-mac-ever/', bwNote: '546은 관측치' },
  { id: 'a100-80', name: 'NVIDIA A100 80GB', class: 'server', memGB: 80, bwGBps: 2039, tdpW: 400, iface: 'SXM/PCIe', price: null, priceNote: '중고/서버 시장', usablePct: 0.93, note: '70B Q4 여유. BF16 70B는 불가.', status: 'verified', src: 'https://www.nvidia.com/en-us/data-center/a100/' },
  { id: 'l40s', name: 'NVIDIA L40S 48GB', class: 'server', memGB: 48, bwGBps: 864, tdpW: 350, iface: 'PCIe Gen4 x16', price: null, priceNote: '파트너 견적', usablePct: 0.9, note: '30B Q4 급 카드.', status: 'verified', src: 'https://www.nvidia.com/en-us/data-center/l40s/' },
]

export const HW_CLASSES = [
  ['gpu', '소비자 GPU'], ['apple', 'Apple 통합'], ['apu', 'AMD APU'], ['workstation', '데스크톱 슈퍼칩'], ['server', '서버/데이터센터'],
];

/* ─────────────────── 메모리 계산기 모델 프리셋 정렬 ─────────────────── */
// 계산기 셀렉터는 kv 가 계산 가능한 모델만 (kimi 제외 가능하되 weight-only 데모로 포함)
// 기본값: RTX 4090(기본 하드웨어)에서 4bit + N-gram 스트리밍으로 실제 들어가는 최신 대표 예시 — 열자마자 'fits' 로 출발.
export const CALC_DEFAULT_MODEL = 'qwen4-35b-a3b'

/* ─────────────────── 벤치마크 카탈로그 ─────────────────── */
export const BM_DOMAINS = {
  knowledge: '지식', reasoning: '추론', math: '수학', coding: '코딩', agentic: '에이전트',
  multimodal: '멀티모달', multilingual: '다국어', longctx: '장문 컨텍스트', preference: '선호', composite: '복합',
};

/* AA Intelligence Index v5.0.2 구성 — 카드 scoring 문자열과 §6 막대/범례(app.js)의 단일 공급원 */
export const AA_COMP = [
  { cat: '지식', segs: [['AA-Briefcase', 15], ['GDP.pdf', 5], ['AutomationBench-AA', 5]] },
  { cat: '코딩', segs: [['FrontierCode-AA', 15], ['Terminal-Bench 4.1', 10]] },
  { cat: '과학', segs: [['Terminal-Bench-Science', 15], ['CritPt v2 Hard', 10]] },
  { cat: '일반', segs: [['AA-Omniscience', 10], ['비환각', 5], ['HLE-Diamond', 10]] },
];
export const AA_SCORING = '현행 v5.0.2: 9개 평가의 가중 0–100 지수. 범위별 25%씩 (' +
  AA_COMP.flatMap((c) => c.segs.map(([n, w]) => `${n} ${w}%`)).join(', ') + ')';

// local = 유능한 7B~30B 오픈 모델의 넓은 기대 범위, sota = 2026-12 프런티어 근사.
// 모든 점수는 모델×하네스×예산×버전의 함수 — 범위는 예시일 뿐 순위표가 아니다.
export const BENCHMARKS = [
  { id: 'mmlu-pro', name: 'MMLU-Pro', domains: ['knowledge', 'reasoning'],
    measures: '대학 수준 다과목 객관식 — 지식이 아니라 그 적용과 추론까지 본다. MMLU 의 강화판(10지선다).',
    scoring: '정답 선택 정확도 0-100% (객관식 채점 + 답변 추출)', local: '45–75%', sota: '75–90%',
    caveat: '고정 공개 셋 → 오염 논쟁. 포화 상태라 강한 모델 간 변별력이 떨어진다. 추측 허용.',
    urls: [['AA 평가 소개', 'https://artificialanalysis.ai/evaluations/mmlu-pro'], ['논문', 'https://arxiv.org/abs/2406.01574']] },
  { id: 'gpqa-diamond', name: 'GPQA Diamond', domains: ['reasoning', 'knowledge'],
    measures: '대학원 수준 과학 4지선다 — 단순 검색으로 못 맞추는 "진짜 어려운 질문" 선별. 전문가 65% vs 비전문가 검색 34%.',
    scoring: '정답 정확도 (선택지 완전 일치)', local: '25–65%', sota: '75–90%',
    caveat: '소량의 고정 셋이라 노이즈 큼. 추론 예산·CoT에 따라 크게 출렁. "Google-proof"는 검색 조건일 뿐 학습 데이터 오염 면제가 아니다.',
    urls: [['AA', 'https://artificialanalysis.ai/evaluations/gpqa-diamond'], ['논문', 'https://arxiv.org/abs/2311.12022']] },
  { id: 'hle', name: "HLE (Humanity's Last Exam)", domains: ['reasoning', 'knowledge'],
    measures: '각 분야 전문가가 낸 최난도 닫힌답 질문 2,500제 — 벤치넷 "다 푼 다음"의 시험대. 일부 변형은 이미지 포함.',
    scoring: '정답 정확도. MCQ는 추출, 주관식은 grader.', local: '2–15%', sota: '20–40%',
    caveat: '점수가 낮은 게 지식/추론/형식 중 뭘 뜻하는지 알 수 없다. HLE-Diamond 등 변형과 혼용 금지. 공개 이후 오염 축적 중.',
    urls: [['공식', 'https://lastexam.ai/'], ['AA (HLE-Diamond)', 'https://artificialanalysis.ai/evaluations/hle-diamond']] },
  { id: 'arc', name: 'ARC-AGI (Prize)', domains: ['reasoning'],
    measures: '소량의 입력→출력 격자 예시만으로 규칙을 귀납해 새 격자에 적용 — 추상 패턴 귀납력.',
    scoring: '주어진 예산 내 과제 정확도. ARC-1/2/3 는 다른 셋, 별도 보고.', local: '수 % ~ 낮은 두 자릿수', sota: '셋업 의존 (50~95%)',
    caveat: '언어 능력보다 탐색/앙상블/컴퓨트 예산에 민감. 예산 없는 점수는 무의미. AGI의 증거라는 주장은 논쟁 중.',
    urls: [['ARC Prize', 'https://arcprize.org/']] },
  { id: 'bbh', name: 'BIG-Bench Hard', domains: ['reasoning'],
    measures: '선별된 난이도 높은 언어 태스크들 — 논리 추론, 기호 조작, 다단계 작업. 기존 BBH 의 어려운 부분 모음.',
    scoring: '정답 정확도 (완전 일치)', local: '50–85%', sota: '80–95%',
    caveat: '고정 공개 셋 — 오염/암기 노출. 집계 평균이 태스크별 극단 차를 숨긴다.',
    urls: [['논문', 'https://arxiv.org/abs/2210.09261']] },
  { id: 'math500', name: 'MATH-500', domains: ['math'],
    measures: '대수·기하·정수론 등 올림피아드 스타일 수학 문제 500제 풀이.',
    scoring: '최종 답 정확도 (추출 후 대조)', local: '70–95%', sota: '95–100%',
    caveat: '강한 추론 모델에겐 사실상 포화. 풀이 품질이 아니라 답 맞힘을 잰다.',
    urls: [['AA', 'https://artificialanalysis.ai/evaluations/math-500']] },
  { id: 'aime', name: 'AIME 2024–2025', domains: ['math'],
    measures: '올림피아드 예선급 숫자 답 수학. 해마다 새 문제 → 신선도 유지.',
    scoring: '정수 완전 일치, 시험당 15문제', local: '10–50%', sota: '50–90%',
    caveat: '1문제 = 6.7%p 요동. 반드시 "AIME 어느 해, 몇째 시험, 추론 예산"을 병기.',
    urls: [['AA (AIME 2025)', 'https://artificialanalysis.ai/evaluations/aime-2025']] },
  { id: 'lcb', name: 'LiveCodeBench', domains: ['coding'],
    measures: '학습 컷오프 이후 수집된 경쟁 프로그래밍 문제 — 실행 기반 채점으로 오염 억제.',
    scoring: 'pass@1 (첫 시도로 숨은 테스트 통과)', local: '15–55%', sota: '55–85%',
    caveat: '버전/수집 창/언어/실행 조건 고정 필수. 경쟁 프로그래밍 = 리포지토리 엔지니어링 아님.',
    urls: [['공식', 'https://livecodebench.github.io/'], ['AA', 'https://artificialanalysis.ai/evaluations/livecodebench']] },
  { id: 'swe-bench', name: 'SWE-bench Verified', domains: ['coding', 'agentic'],
    measures: '실제 GitHub 이슈를 리포지토리에서 고쳐 테스트를 통과시키는가 — 코딩 에이전트의 대표 시험.',
    scoring: '이슈당 pass/fail → 해결률 %. 하네스·재시도·도구 허용 범위 보고 필수.', local: '5–30%', sota: '50–80%',
    caveat: '모델-alone 점수가 아니라 모델+하네스 시스템 점수. scaffold·재시도·컨텍스트 검색에 크게 좌우. Verified 하위셋도 하네스 의존은 그대로.',
    urls: [['공식', 'https://www.swebench.com/']] },
  { id: 'terminal-bench', name: 'Terminal-Bench', domains: ['agentic', 'coding'],
    measures: '터미널에서 명령을 조작해 실작업(코딩·시스템 관리·데이터) 완료 — 에이전트 실행력.',
    scoring: '태스크별 verifier 통과율 pass@1', local: '5–25%', sota: '40–75%',
    caveat: '버전마다 태스크·verifier가 다르다 — 버전 없는 점수는 해석 불가. 동일 모델이 하네스에 따라 66~85%까지 벌어졌다 (실측 사례).',
    urls: [['공식', 'https://www.tbench.ai/'], ['AA 방법론', 'https://artificialanalysis.ai/methodology/intelligence-benchmarking#terminal-bench-v4-1']] },
  { id: 'tau2', name: 'τ²-bench', domains: ['agentic'],
    measures: '정책을 지키며 시뮬레이션 이용자와 다중 턴 대화하고, 도구로 환경을 바꾸어 업무 완료.',
    scoring: '최종 환경 상태 기반 태스크 성공률. 도메인/버전/pass@1 명시.', local: '10–45%', sota: '60–90%',
    caveat: '"정답을 알지만 정책 위반으로 실패"가 재연된다. 도메인 간 비교 금지.',
    urls: [['논문', 'https://arxiv.org/abs/2506.07982'], ['AA', 'https://artificialanalysis.ai/evaluations/tau2-bench']] },
  { id: 'bfcl', name: 'BFCL (Function Calling)', domains: ['agentic', 'coding'],
    measures: '함수/도구 호출이 실제로 맞나 — 올바른 함수 선택, 스키마 준수 인자 생성, 병렬·다단계 호출.',
    scoring: '구조화된 실행 검증 통과율 %', local: '50–85%', sota: '85–98%',
    caveat: '콜 포맷(네이티브 vs 프롬프트 폴백)과 카테고리를 분리해서 봐야 한다. 로컬 소형 모델의 최대 약점 측면.',
    urls: [['리더보드', 'https://gorilla.cs.berkeley.edu/leaderboard.html']] },
  { id: 'aider', name: 'Aider Polyglot', domains: ['coding'],
    measures: 'Aider 의 편집 포맷으로 여러 언어의 코드 수정 태스크 해결.',
    scoring: '테스트 통과 기준 해결률 %', local: '20–60%', sota: '60–90%',
    caveat: '하네스·편집 포맷·재시도 정책과 얽혀 있다. 소형 모델은 "편집 포맷을 못 만들어" 점수가 깨진다.',
    urls: [['리더보드', 'https://aider.chat/docs/leaderboards/']] },
  { id: 'livebench', name: 'LiveBench', domains: ['reasoning', 'knowledge', 'coding'],
    measures: '자주 갱신되는 문제로 reasoning·수학·코딩·데이터 분석을 폭넓게 다루는 — 유출 방어형 종합 시험.',
    scoring: '버전별 집계 스케일 (2.0 은 에이전트 태스크 포함)', local: '30–65', sota: '65–90',
    caveat: 'v1과 2.0 점수 교환 불가. "Live"도 오염 완전 차단은 아니다.',
    urls: [['공식', 'https://livebench.ai/']] },
  { id: 'aa-index', name: 'AA Intelligence Index', domains: ['composite'],
    measures: '지식·코딩·과학·일반 4개 범위를 가중 평균한 복합 지수 — 단일 과제가 아니라 "종합 성적".',
    scoring: AA_SCORING,
    local: '모델편차 큼 (실시간 확인)', sota: '상위 ~60–65',
    caveat: '지수는 "AA가 고른 과제의 가중 평균"일 뿐 만능 지능이 아니다. 구성 일부는 비공개·에이전트 기반.',
    urls: [['방법론', 'https://artificialanalysis.ai/methodology/intelligence-benchmarking'], ['리더보드', 'https://artificialanalysis.ai/leaderboards/models']] },
  { id: 'mmmu', name: 'MMMU / MMMU-Pro', domains: ['multimodal', 'knowledge'],
    measures: '대학 수준의 이미지+텍스트 통합 추론 — 차트·도해·회독 포함.',
    scoring: '객관식 정확도 (Pro 는 10지선다로 더 어려움)', local: '35–65%', sota: '70–85%',
    caveat: '이미지 해상도·전처리·비전 입력 지원 여부에서 비교 불가 발생. MMMU와 Pro를 한 축에 섞지 말 것.',
    urls: [['공식', 'https://mmmu-benchmark.github.io/'], ['AA (MMMU-Pro)', 'https://artificialanalysis.ai/evaluations/mmmu-pro']] },
  { id: 'mrcr', name: 'MRCR (바늘 찾기)', domains: ['longctx'],
    measures: '장문 컨텍스트 속에 숨긴 정보를 찾아 재구성 — 단순 검색을 넘어 복수 바늘·추론까지.',
    scoring: '컨텍스트 길이×바늘 위치×개수 그리드 정확도', local: '30–90%', sota: '70–100% (단일 바늘)',
    caveat: '합성 탐색이 실제 문서 추론을 대변하지 않는다. 최대 컨텍스트 점수 하나가 길이에 따른 저하를 숨긴다.',
    urls: [['구현', 'https://github.com/gkamradt/LLMTest_NeedleInAHaystack']] },
  { id: 'arena', name: 'LMArena (Chatbot Arena)', domains: ['preference'],
    measures: '실사용자가 익명 응답 두 개를 고른 선호 — 고정 정답 없는 인류 선호 통계.',
    scoring: 'Elo 스타일 상대 레이팅 (퍼센트 아님). 부트스트랩 CI 제공', local: '레이팅 상대 비교', sota: '레이팅 상위 축',
    caveat: '표결 인구가 모든 걸 대변 안 함. 선호 ≠ 정확. 버전·표본 구조를 보고 비교.',
    urls: [['리더보드', 'https://lmarena.ai/leaderboard'], ['논문', 'https://arxiv.org/abs/2403.04132']] },
  { id: 'mt-alpaca', name: 'MT-Bench / AlpacaEval', domains: ['preference'],
    measures: '판정 LLM이 매기는 대화 품질(다중 턴)과 기준 모델 대비 선호 승률. 과거에는 표준, 현재는 보조 지표.',
    scoring: '1–10 판정점수 / 길이보정 승률', local: '셋업 의존', sota: '레거시 지표 — 범위화 곤란',
    caveat: '판정 모델 편향, 장황함 선호(길이보정으로도 잔존). 요즘은 갱신형·인간 표결 지표 우선.',
    urls: [['AlpacaEval', 'https://tatsu-lab.github.io/alpaca_eval/']] },
];

export const BM_HOW_TO_READ = [
  ['단위와 방향부터', '정답률(pass@1)과 Arena Elo는 다른 종류의 수다. 크면 좋은 것과 작은 것을 섞어 보면 결론이 뒤집힌다.'],
  ['버전·셋업을 병기', '데이터셋 버전, 프롬프트 형식, 채점기, 시도 횟수, 도구 허용, 추론 예산이 점수의 일부다. "모델 X = Y점"은 "X+하네스+예산 = Y점"의 줄임말.'],
  ['능력은 프로필, 순위는 부수', '수학 강함 + 도구 호출 약함 + 다국어 붕괴가 동시에 가능하다. 종합 1개보다 6개 범위의 지형도.'],
  ['품질 ≠ 서빙 성능', '정답률이 "얼마나 맞나", 출력 tok/s와 첫 답까지 시간이 "얼마나 빨리 체감되나", $/Mtok 가 "얼마에 사나"를 각각 잰다 (AA 의 3축).'],
  ['토큰 섞지 말기', '추론 토큰을 많이 쓰는 모델은 $/Mtok 가 싸도 태스크 완수 단가는 비쌀 수 있다. 태스크 기준 원가(cost per task)를 보라.'],
  ['로컬은 로컬끼리', '리더보드 공식 점수(프롬프트 1회, BF16)와 내 3090 Q4 + 로컬 하네스는 다른 경기다. BFCL/편집 포맷 성공률은 로컬 이동 시 먼저 재확인.'],
];

// AA 의 서빙 지표 (속도/가격 섹션용) — 방법론 페이지 근거.
export const AA_SERVING_METRICS = [
  ['출력 속도 (tok/s)', '요청 전체 시간(첫 토큰 포함) 기준 출력 토큰수. 추론 토큰 포함 — reasoning 모델의 체감 지연을 그대로 반영.'],
  ['첫 답변 토큰까지 (TTFT)', '사용자가 볼 수 있는 첫 토큰까지. 추론 모델은 "생각 시간" 포함 — 첫 토큰까지와 다른 개념.'],
  ['가격 ($/Mtok)', '입력/출력 별도, 캐시 입력 별도. 혼합가는 AA가 고른 토큰 비율 기준 — 원가표와 구분.'],
  ['태스크 원가·시간', 'Index 과제별 실제 토큰 사용량 × 실측 속도 × 단가 가중치. 짧은 프롬프트 하나의 가격이 아니다.'],
];

/* ─────────────────── 무검열 & 에이전트 하네스 ─────────────────── */
export const UNCENSORED_METHODS = [
  {
    id: 'abliteration', name: '거절 방향 절제 (Abliteration)',
    tagline: '거절을 매개하는 "단일 방향"을 가중치에서 지워버리기',
    body: 'Arditi et al. (2024, NeurIPS) — "Refusal in Language Models Is Mediated by a Single Direction". 유해/무해 프롬프트의 평균 활성 차이로 잔차 스트림에서 거절 방향 r̂ 를 추정하고, 활성에서 그 성분을 제거하는 직교 사영 x′ = x − r̂(r̂ᵀx) 또는 같은 직교화를 **잔차 스트림에 쓰는 가중치 행렬**(attention output·MLP output·임베딩 계열)에 적용해 영구 편집한다. 가중치를 고쳐 놓으면 후크 없이 체크포인트 자체가 안 거절하게 된다.',
    side: '거절 급감 + 많은 표준 능력 점수가 비슷하게 유지 — 단 TruthfulQA 하락 등 예외 보고. 효과는 모델·편집 대상·평가에 따라 달라 "모든 유해 질문에 답한다"는 보장이 아니다. HF 의 ' + '"abliterated" 태그는 커뮤니티 관례일 뿐 검증 마크가 아니다.',
    lineage: 'FailSpy 도구계 → HF abliterated 릴리스군. 일부는 LoRA/어댑터 형태로 중간 지점.',
    src: [['논문', 'https://arxiv.org/abs/2406.11717'], ['재현 레포', 'https://github.com/andyrdt/refusal_direction'], ['abliterator', 'https://github.com/FailSpy/abliterator']],
  },
  {
    id: 'steering', name: '표현 제어 (Refusal Vector / RepE)',
    tagline: '벡터를 "볼륨 노브"처럼 임시로 돌리기 — 체크포인트는 그대로',
    body: 'Zou et al. 2023 "Representation Engineering". 짝 지운 자극 쌍의 활성 PCA 로 개념 방향 v 를 뽑고, 추론 중 활성에 x′ = x + αv 로 스티어링 계수 α 를 더하거나 뺀다. Abliteration 과의 차원: 대개 **추론 시 개입**(프롬프트/활성 단계) — 저장된 가중치는 불변이라 되돌릴 수 있다. 거절 벡터를 올리는 것이 문맥 독립적인 안전 제어가 안 되는 것도 알파·레이어·포지션 의존성 때문이다.',
    side: '돌려 놓은 문맥·스케일에 민감. 프롬프트와 레이어별 분산. 영속 편집보다 안전성·예측 가능성 검증 부담이 크다.',
    lineage: 'RepE → activation steering 도구군 (어댑터 기반 조절은 준영속 중간 단계).',
    src: [['논문', 'https://arxiv.org/abs/2310.01405'], ['공식 레포', 'https://github.com/andyzoujm/representation-engineering']],
  },
  {
    id: 'sft-dpo', name: '학습으로 재정렬 (거절 없는 SFT + DPO/ORPO)',
    tagline: '"답하라"는 데이터로 다시 가르치기',
    body: '거절 위주 응답을 거른(또는 재작성한) 지시 데이터셋으로 SFT, 선호 최적화(DPO/ORPO)에서 복종 응답을 선호 라벨로 학습. 기하학적 편집이 아니라 **데이터·목적함수의 변화**라 결과가 학습 예에 종속된다 — 적절 거절을 선호에 넣으면 거절이 오히려 강해질 수도. Dolphin 계보는 steerable 표방 + 시스템 프롬프트 지정 방식이며 레시피가 단일화되지 않았다.',
    side: '학습 의존성: 분포 밖 입력/환각/예절 붕괴 등. 라벨된 결과의 상한이 데이터셋 품질 상한. 학습 비용.',
    lineage: 'Airoboros·Metharme(2023) → Cognitive Computations 의 Dolphin 계보. 2026 년도 신규 모델에 대한 커뮤니티 uncensored 변형(LoRA+전체 가중치)이 계속 릴리스 — 대부분 자체 평가.',
    src: [['DPO', 'https://arxiv.org/abs/2305.18290'], ['ORPO', 'https://arxiv.org/abs/2403.07691'], ['Dolphin 3.0 카드', 'https://huggingface.co/dphn/Dolphin3.0-Llama3.1-8B']],
  },
  {
    id: 'prompt-logit', name: '생성 조건 편법 (시스템 프롬프트 / 로그릿 편향 / 제약 디코딩)',
    tagline: '체크포인트는 안 건드리고 생성 조건만 비틀기',
    body: '역할 부여 시스템 프롬프트("너는 검사 없음")는 빠르고 되돌릴 수 있으나 모델이 무시하거나 안전하지 않은 지침으로 확대 해석할 수 있다. 로그릿(logit) 편향은 첫 토큰 "Sure" 에 가중치를 얹어 긍정 시작을 강제(oobabooga 의 textgen(구 text-generation-webui) logit bias 프로세서가 대표 구현) — 토큰 ID 는 토크나이저별. 제약 디코딩(그라머/JSON 스키마)은 **형식**을 강제할 뿐 내용은 보장하지 않는다: 문법적으로 완벽한 위험한 답은 여전히 위험하다.',
    side: '아첨(sycophancy)과 "어쨌든 답하기" — 불확실성을 숨기고 지어낸다. "정렬세(alignment tax)"는 단일 측정량이 아니라 트레이드오프의 통칭으로만 쓰라.',
    lineage: 'jailbreak-as-prompt, oobabooga 오버라이드 계열',
    src: [['logit bias 구현', 'https://github.com/oobabooga/textgen/blob/a0b5599e/modules/transformers_loader.py']],
  },
];

export const HARNESS_LOOP = [
  ['시스템 프롬프트 + 컨텍스트 조립', '태스크·역사·도구 스키마를 모델이 먹는 프롬프트로 조립. 여기서 캐시 접두어 설계의 차이가 난다.'],
  ['모델 추론', '텍스트 반환. 여기까지가 모델의 세계 — 의지도 책임도 없다.'],
  ['파싱 & 스키마 검증', '도구 호출을 해석: 이름 존재? 인자 유효? JSON 파싱 가능?'],
  ['권한 / 정책 게이트', '실행해도 되는 행동인가 — 모델 답과 무관하게 하네스가 독립 판정.'],
  ['샌드박스 실행', '격리 환경에서 도구 실행 (컨테이너·allowlist·네트워크 제한).'],
  ['관측 → 루프', '결과를 대화에 추가하고 다음 턴. 종료·재시도·압축(condenser)도 하네스 몫.'],
];

export const HARNESS_UNCENSORED_WHY = [
  '다단계 루프에서 거절은 최종 답 불량이 아니라 **작업 중단**이다: 무해한 중간 단계(파일 열기, 도구 출력 해석) 거절이 캐스케이드로 이어져 이후 스텝이 통째로 안 일어난다.',
  '반대 방향: 덜 거절하는 모델은 도구가 돌려준 악성/범위 밖 텍스트를 따르기 쉽다. 거절 감소 = 승인 증가이지 안전 증가가 아니다.',
  '하네스는 "모델이 못 했다"와 "하면 안 된다"를 구분해야 하고, 그 판정을 모델에게 위임하면 안 된다. 도구 호출은 신뢰할 수 없는 입력으로 취급: 검증하고, 모델 답과 독립 인가하고, 격리 실행.',
];

export const HARNESS_TABLE = [
  ['OpenClaw', '게이트웨이형 범용 에이전트. 로컬 모델은 호스팅 안전 필터가 없음을 문서로 경고하고 권한·프롬프트 인젝션 방어·도구 정책·샌드박스를 별도 계층으로 분리.'],
  ['OpenHands', 'SW 에이전트 SDK — Action/Observation/Executor 구조. 오픈웨이트 모델의 도구 신뢰도가 천차만별(잘못된 JSON)임을 문서화. Docker 격리 워크스페이스 제공.'],
  ['aider', '핵심 인터페이스가 **편집 포맷**(whole-file / search-replace / unified diff) — 함수 호출 루프가 아니다. 저성능 모델은 포맷 자체를 못 만들 수 있음 명시. 로컬 Ollama 지원.'],
  ['Cline', 'IDE/터미널 코딩 에이전트. 파일 읽기·명령 실행에 사람 승인 게이트 전진 배치 — 모델 검열 여부와 별개로 하네스가 승인을 쥔 모델.'],
  ['Claude Code', '호스팅 에이전트 비교 기준점 — 도구·권한·훅·MCP. 로컬 런타임 드롭인 지원은 별도로 확인해야 한다.'],
];

export const TOOL_FORMATS = [
  ['JSON / 스키마 호출', '도구명+JSON 인자, 스키마 제약 가능. 하네스는 여전히 파싱·검증·인가·실행을 전부 직접 해야 한다.'],
  ['챗 템플릿 특수 토큰', 'Hermes 계보처럼 <tools> 블록 정의 + <tool_call> 마커로 감싼 JSON. 서빙 스택과 모델 템플릿이 일치해야 한다.'],
  ['XML 계열 프롬프트', '태그로 지침/영역을 구분. 주의: API 가 노출하는 포맷과 프롬프트 내부 포맷은 별개다 — "Claude 는 XML 호출" 식 일반화 금지.'],
];

/* ─────────────────── 클라우드 API 가격 스냅 (2026-12-15 접근, $/Mtok) ─────────────────── */
// [모델, 입력, 캐시 읽기, 출력, 조건]
export const CLOUD_PRICES = [
  ['GPT-6.3 Astra', '8', '0.40', '40', '≥272K 입력 요청 전체 2× (출력 1.5×) · Ultrafast 없음'],
  ['GPT-6.2 Astra', '8', '0.40', '40', '≥272K 2× · Ultrafast 3× → 6× (2027-02-28 기점)'],
  ['GPT-6.2 Sol', '2', '0.10', '10', '≥272K: 4/0.20/15'],
  ['GPT-6.1 Terra', '1', '0.05', '5', '≥272K: 2/0.10/7.5'],
  ['GPT-6 Luna', '0.10', '0.01', '0.50', '6.x 최저가 티어 (mini 아님 — Luna 가 그 자리)'],
  ['Claude Opus 5.5', '4', '0.20', '20', '1M 컨텍스트 · Fast 모드 8/40'],
  ['Claude Sonnet 5.5', '2', '0.10', '10', '1M 컨텍스트'],
  ['Claude Haiku 5.5', '0.10', '0.01', '0.50', '프롬프트 ≥100K 시 전율 5× (0.50/0.05/2.50)'],
  ['Claude Fable 5.2', '8', '0.20', '40', 'Fast 모드 16/80 · 캐시 읽기 0.025×'],
  ['Gemini 4 Carbon', '4', '0.20', '20', '1/12 부터 캐시 쓰기 1.25× 과금'],
  ['Gemini 4 Neon', '3', '0.15', '15', '장기 에이전트용 계보'],
  ['Gemini 4 Hydrogen', '1.50', '0.075', '7.50', '경량'],
  ['Gemini 4 Argon', '—', '—', '—', '2026-12-15 폐기 — 요청이 Carbon 으로 라우팅'],
  ['Grok 4.7', '2', '0.50', '6', '≥200K 프롬프트 전체 2× · Batch -20%'],
];
export const CLOUD_NOTE = '출처: OpenAI developer pricing · Anthropic platform docs · Google AI Studio pricing · xAI docs (2026-12-15 접근). 캐시 읽기는 통상 입력가의 0.05–0.1× — 예외: Fable 0.025×, Grok 0.25×. 같은 모델도 프롬프트 길이 임계(Haiku 100K 5×, GPT ≥272K 2×, Grok ≥200K 2×) 에서 값이 두 배가 된다 — "단가"가 아니라 구간함수. 참고: Gemini 3.8 Flash 의 2027-01-01 토큰 가격 인상은 Gemini 4 의 1/12 캐시쓰기 개편과 별개.';

/* ─────────────────── why-local 핵심 논지 ─────────────────── */
export const WHY_LOCAL = [
  ['비용의 구조가 바뀐다', '클라우드는 추론할 때마다 내는 변동비, 로컬은 하드웨어 한 번 사면 한계비용 ~0. 같은 장치를 여러 용도로 굴리면 가동률이 곧 이득.'],
  ['데이터가 현장을 안 나간다', '의료·법무·금융·사내 코드 — API로 못 내보내는 데이터의 기본 대안. 규제가 아니라 선택지로.'],
  ['모델을 소유한다', '다운로드한 가중치는 임의 양자화·파인튜닝·머지 대상. 제공사 가격 인상·모델 퇴역·프롬프트 정책 변경과 무관하게 재현 가능.'],
  ['무검열은 사실상 로컬 전용', '호스팅 API 는 자체 안전 정책이 깔려 있다. 거절 벡터 절제·재정렬 변형은 체크포인트에 접근할 수 있을 때만 가능하다.'],
]

/* ─────────────────── KV 캐시 explainer (raw/05 · config 직접 대입) ─────────────────── */
export const KV_WHY = '자기회귀 디코딩에서 새 토큰의 어텐션은 이전 모든 토큰의 Key/Value 를 다시 본다. 캐시가 없으면 매 스텝 프롬프트 전체를 다시 순전파해야 한다 — 캐시가 있으면 토큰 하나만 추가하면 된다. 대가는 컨텍스트 길이에 선형 비례하는 메모리: **KV 캐시 = 컨텍스트 세금**, 계산기는 이 세금을 토큰당 바이트로 계산한다.';

export const KV_CHEATSHEET = [
  ['MHA', '2 × L × H_q × D × s', '질의 헤드마다 KV 별도 — 최대'],
  ['GQA', '2 × L × H_kv × D × s', 'KV 헤드를 Q 헤드 여러 개가 공유'],
  ['MQA', '2 × L × D × s', '전 Q 가 단일 KV 헤드'],
  ['MLA', 'L × (r_kv + d_rope) × s', '압축된 latent + 분리된 RoPE 키만 저장'],
  ['Sliding window', '2 × s × Σ_ℓ H_kv,ℓ × D_ℓ × min(T, W_ℓ)', '로컬 레이어는 창 W 에서 포화'],
  ['Hybrid attn+SSM', 'Σ(어텐션 레이어) + 유한 재귀 상태', 'SSM 상태는 "0 메모리"가 아니다'],
];
export const KV_CHEATSHEET_NOTE = 's = 스칼라당 바이트 (BF16/FP16 = 2). 바이트/토큰 = 배치 1 · 위치 1 개 추가 시 증분이며, 파일 정렬 패딩·메타데이터·양자화 스케일 이전 값.';

export const KV_WORKED = [
  {
    name: 'Llama 3.3 70B (GQA)',
    cfg: '80 레이어 · KV 헤드 8 · 헤드 차원 128 · BF16',
    formula: '2 × 80 × 8 × 128 × 2 = 327,680 B/토큰 (320 KiB/토큰)',
    table: [['8K', '2.50 GiB'], ['32K', '10.00 GiB'], ['128K', '40.00 GiB']],
    note: '24GB 그래픽카드에서 128K 는 가중치와 합치면 VRAM 을 가볍게 넘긴다. 계산기가 산출하는 컨텍스트 비용이 바로 이 곡선이다.',
    est: false,
    src: [['config.json', 'https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct/blob/main/config.json']],
  },
  {
    name: 'DeepSeek-V3 (MLA)',
    cfg: '61 레이어 · kv_lora_rank 512 · rope dim 64 · BF16',
    formula: '61 × (512 + 64) × 2 = 70,272 B/토큰 (68.6 KiB/토큰)',
    table: [['8K', '0.536 GiB'], ['32K', '2.145 GiB'], ['128K', '8.58 GiB']],
    note: '위 Llama 행 대비 **토큰당 4.66 배 적다** — 두 config 의 비교일 뿐 MLA vs GQA 보편 상수가 아니다. 캐시를 넓히면 투영 연산으로 되사는 구조라 어텐션이 공짜는 아니다.',
    est: false,
    src: [['DeepSeek-V2 논문', 'https://arxiv.org/html/2405.04434'], ['config.json', 'https://huggingface.co/deepseek-ai/DeepSeek-V3/blob/main/config.json']],
  },
  {
    name: 'Gemma 3 27B (local/global 교대)',
    cfg: '62 레이어 · local 52 : global 10 · local 창 1,024 — 27B 헤드 치수는 common-config 유도',
    formula: 'Cache(T) ≈ 8,192 × (10·T + 52·min(T, 1,024)) B',
    table: [['1K', '0.48 GiB'], ['8K', '1.03 GiB'], ['32K', '2.91 GiB'], ['128K', '10.41 GiB']],
    note: '모델의 local mask ≠ 런타임 할당 보장. 로컬 창의 포화는 런타임이 실제로 슬라이딩 저장을 강제할 때만 실현된다 — 추정치로 취급.',
    est: true,
    src: [['Gemma 3 TR', 'https://arxiv.org/html/2503.19786']],
  },
];

export const KV_RUNTIME = [
  ['FlashAttention', '어텐션 커널의 IO 효율 (정밀도 유지)', '학습된 어텐션 아키텍처. FA 켰 ≠ 바이트/토큰 감소. Apple Metal 은 CUDA 와 커널 패리티가 다르다 — 백엔드·버전별 기능(슬라이딩 캐시·MLA·KV 양자화)을 개별 확인'],
  ['PagedAttention (vLLM)', 'KV 블록 할당·공유·활용률', '토큰당 이론 KV 요소 수'],
  ['Prefix cache / RadixAttention', '공유 접두어의 계산 재사용', '고유 컨텍스트의 캐시 필요량'],
  ['KV 캐시 양자화', '스칼라당 바이트 (+스케일 메타데이터·품질 비용)', '어텐션 구조 자체 — 계산기엔 실제 dtype 입력'],
];

export const KV_CONTEXT = [
  '최대 입력 길이는 **수용량 한도이지 이해 보장**이 아니다. 검색·위치 민감도·집계·멀티홉을 따로 평가해야 한다 (RULER: 단일 바늘 점수 ≠ 장문 능력).',
  'LongICLBench(2024): 최난도 Discovery(174 라벨) 에서 대부분 시스템이 0 에 수렴 — Gemini-1.5-Pro 도 14%. 2024 년 데이터이며 2026 리더보드가 아니다.',
  '정보를 묶어 놓냐 흩뿌리냐만으로 성능이 크게 바뀐다 (GPT-4-turbo·Gemini-1.5-Pro 저하 보고) — "배치가 아니라 조직이 문제"를 지지하지, 단일 저하율은 지지하지 않는다.',
];

/* ─────────────────── MFlashKV — 프로덕션 사례 (arXiv 2612.09588 · 2026-12-06 · 2026-12-16 접근) ─────────────────── */
export const MFLASH_INTRO = '희소 어텐션은 계산을 줄였지만 히스토리는 없애지 못했다. 멀티턴 에이전트는 도구 호출·추론 턴을 넘나들며 방대한 KV 히스토리를 누적하고, 어떤 블록이 "관련 있느냐"는 스텝마다 다시 섞인다 — 전체 KV 상태를 어디엔가 보관해야 한다. HBM 이 없으면 host DRAM, 그것도 비싸다. SSD 에 두면 싼데 읽기 지연이 발목을 잡는다. 기존 시스템은 모델을 블랙박스로 취급하고 다음 스텝의 선택을 **추측**해서 미리 당기는 prefetch 를 쓴다 — 맞지 않으면 보정 처리 자체가 추가 지연이다. MFlashKV 의 뒤집기: **선택 시점을 모델 설계로 앞당긴다.** 프로덕션 모델 MiniMax-M4 의 희소 어텐션(MSA2) 이 2 레이어 앞에서 선택을 확정하고, 어텐션이 그 실제 결과를 소비한다. 확정과 소비 사이에 "읽기 창"이 구조적으로 생기고, SSD 지연이 그 창 안에 숨는다.';

export const MFLASH_HOW = [
  ['학습된 lookahead 는 추측이 아니다', '학습에 참여한 2-레이어 lookahead 가 어텐션이 소비할 **실제 선택**을 만든다 — 추측이 아니니 어긋남에 대한 보정이 없고, 선택 창과 페치 창이 분리된다. 페치는 보정이 아니라 예약이다.'],
  ['인덱스는 HBM 에, 본체는 SSD 에', '학습된 인덱스 압축으로 인덱스만 HBM 에 상주시키고, 본체는 페이지 정렬 블록으로 썬다 — 결손 블록 하나는 **4 KiB 읽기 한 번**에 끝난다.'],
  ['미스를 상한으로 묶기', '캐쉬 플래너가 GPU 당 exact-LRU 풀 하나를 레이어·요청 공유로 굴리고, prefill 단계 선택으로 풀을 먼저 데운다 — 읽기 창당 결손 수가 상한 안에 들어간다.'],
  ['I/O 에 CPU 를 빼기', 'GPU 가 구동하는 운반 — submit/finish 2 단계 배치로 양쪽 엔드포인트에서 I/O 당 CPU 작업이 없다. CUDA 커널은 NVMe 큐를 직접, RoCEv2 는 DOCA GPUNetIO 로; Ascend 는 AIV 코어가 전용 UDMA 큐를 몰고 AMD·Moore Threads 경로도 있다 (→ §10).'],
];

export const MFLASH_NUMBERS = [
  ['Janus 대비 출력 처리량 (추측 prefetch SOTA)', '1.5–1.8×', '원문(논문) 직접'],
  ['토큰당 출력 지연', '−48–52%', '원문(논문) 직접'],
  ['토큰당 출력 시간 (중간값)', '14.2 ms — SSD 변형이 all-HBM 기준과 동률', '공식 블로그 인용'],
  ['GB 당 비용 vs HBM', '−99.4% (2026-11 평균 가격 기준)', '공식 블로그 인용'],
  ['라이선스 · 구현 경로', 'MIT — CUDA 12.2+(Ampere+)/ Ascend(AArch64·CANN)/ AMD(ROCm XIO)/ Moore Threads(MUSA)', '저장소 직접'],
];

export const MFLASH_WARN = '두 가지 주의. **①** 커널 모듈이 지정 NVMe 컨트롤러를 **독점 통제**한다 — 로드 전 파일시스템 언마운트·스왑 해제가 필요하고, 드라이버가 unbind 되면 "Linux 는 블록 디바이스 접근을 잃는다". 날것 쓰기는 파일시스템을 부수므로 전용 오프라인 SSD 기본. **②** 2 차 출처의 "pre-MoE 앞다보기"라는 표현은 원문에서 확인되지 않았다 — 원문은 "2 레이어 앞"만 명시. 참고로 M4 는 논문에서 3T 급 프로덕션 모델로 확인되지만 오픈웨이트 여부도 여전히 미확인 — §1 제외 판단은 유효하다.';

export const MFLASH_SRC = [
  ['논문 2612.09588', 'https://arxiv.org/abs/2612.09588'],
  ['MiniMax 공식 블로그', 'https://www.minimax.io/blog/mflashkv-open'],
  ['GitHub 저장소 (MIT)', 'https://github.com/MiniMax-AI/MFlashKV'],
];

/* ─────────────────── 양자화 (raw/03 · llama.cpp 실측표 기준) ─────────────────── */
export const QUANT_WHY = '양자화는 **가중치를 16-bit 실수보다 거친 코드로 다시 쓰는 것**이다. 70B 모델은 BF16 에서 140GB, 4-bit 로 약 35GB — 24GB 카드에서 돌고 안 도는 게 이 차이로 나뉜다. 가능한 이유: 학습된 가중치 분포는 중복이 많아서, 정밀도 눈금을 내려도 생성 결과에 실재하는 노이즈보다 작게 왜곡이 남는다. 추론 시점 압축(PTQ)이라 압축본은 사본이다 — 원본 체크포인트는 그대로 남고 언제든 되돌린다.';

export const QUANT_HOW = [
  ['그룹 양자화', '가중치를 블록(32·128 요소) 단위로 쪼개고 블록마다 저-bit 코드 + **공용 스케일(최소값)** 하나. 복원은 code × scale — 스케일·메타 오버헤드가 여기서 발생한다. "4비트"가 4.0 bpw가 아닌 첫 번째 이유.'],
  ['혼합 정밀도 레시피', '민감한 텐서(어텐션·입출력 임베딩·첫/끝 레이어)엔 더 많은 비트 — GGUF 의 `_M`/`_S` 접미사가 그 레시피다. 같은 Q4 도 M/S 에 따라 파일 크기가 다르다.'],
  ['이상치와 캘리브레이션', '극단값 몇 개가 그룹 스케일을 부풀려 나머지 눈금을 깎는다. imatrix(중요도 행렬)·AWQ 의 채널 스케일링·GPTQ 의 역헤시안 보정이 전부 이상치 방어다. 캘리브레이션은 학습이 아니다 — GPTQ 는 128×2,048-토큰 표본을 쓴다.'],
  ['가중치-only ≠ 저비트 학습', 'AWQ/GPTQ/NF4 는 기존 체크포인트를 압축한다. BitNet b1.58 은 {-1,0,1} 삼치로 **처음부터 학습**(log₂3 ≈ 1.585 bpw) — 아무 모델이나 1.58-bit 로 PTQ 되면 그건 별개 주장이다.'],
];

export const QUANT_FORMULA = {
  formula: '요구 메모리 ≈ P × b ⁄ 8 + T × κ + O',
  /* 표시형식(MathML): 위 formula 문자열과 항상 같은 내용. formula 는 aria·검색용 진실, formulaMath 는 렌더 */
  formulaMath:
    '<span class="formula-hero-ko">요구 메모리 ≈</span>' +
    '<math display="block" aria-label="P 곱하기 b 나누기 8 더하기 T 곱하기 카파 더하기 O">' +
    '<mfrac><mrow><mi>P</mi><mo>·</mo><mi>b</mi></mrow><mn>8</mn></mfrac>' +
    '<mo>+</mo><mrow><mi>T</mi><mo>·</mo><mi>κ</mi></mrow>' +
    '<mo>+</mo><mi>O</mi></math>',
  parts: [
    ['P', '총 파라미터 수 (십억 개) — **활성 파라미터는 저장량과 무관**, MoE 도 총량 (→ §4 MoE 절)'],
    ['b', '실제 bits/weight (effective bpw) — 파일명 명목 라벨이 아니다 (→ 함정 카드)'],
    ['T', '컨텍스트 토큰 수'],
    ['κ', 'KV bytes/token — 아키텍처가 정하는 값, 치트시트로 계산 (→ §4)'],
    ['O', '런타임 오버헤드 — 계산기 기본 0.5 GB'],
  ],
  units: 'P 를 십억 단위로 두고 b 를 걸리면 GB(10⁹) 다. 계산기는 GB·GiB 를 나란히 출력한다.',
  worked: [
    {
      label: 'Qwen4-35B-A3B · 4bit · 컨텍스트 8K',
      inputs: 'P=57 · b=4 · T=8,192 · κ=20,480 B · O=0.5',
      math:
        '<math display="block"><mrow>' +
        '<mfrac><mrow><mn>57</mn><mo>·</mo><mn>4</mn></mrow><mn>8</mn></mfrac>' +
        '<mo>+</mo><mrow><mn>8192</mn><mo>·</mo><mn>20480</mn><mspace width="0.25em"/><mtext>B</mtext></mrow>' +
        '<mo>+</mo><mn>0.5</mn>' +
        '<mo>=</mo><mn>28.5</mn><mo>+</mo><mn>0.17</mn><mo>+</mo><mn>0.5</mn>' +
        '<mo>≈</mo><mn class="worked-res">29.2</mn><mspace width="0.25em"/><mtext class="worked-res">GB</mtext>' +
        '</mrow></math>',
      tail: '24GB 카드 초과',
    },
    {
      label: '위 모델 + n-gram 테이블 20B 를 SSD 로 스트리밍',
      inputs: '상주 P = 37',
      math:
        '<math display="block"><mrow>' +
        '<mfrac><mrow><mn>37</mn><mo>·</mo><mn>4</mn></mrow><mn>8</mn></mfrac>' +
        '<mo>+</mo><mn>0.17</mn><mo>+</mo><mn>0.5</mn>' +
        '<mo>≈</mo><mn class="worked-res">19.2</mn><mspace width="0.25em"/><mtext class="worked-res">GB</mtext>' +
        '</mrow></math>',
      tail: '올라간다 (→ 계산기 토글)',
    },
  ],
  src: [['GGUF 계산식 출처', 'https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md']],
};

export const QUANT_TRAPS = [
  ['"Q4" ≠ 4.0 bpw', 'llama.cpp Llama-3.1-8B 실측: Q4_K_M **4.8944**, Q8_0 **8.5008** bpw (bpw = 8×파일바이트/파라미터). 블록 스케일 + 혼합 레시피 + 임베딩 별도 포맷 + GGUF 메타데이터 때문. 명목 라벨로 파일 크기를 예측하지 말 것 — 계산기 GGUF 사다리에 실측 계수 적용.'],
  ['양자화 손실은 모델마다 다르다', '같은 Q4_K_M 도 모델·태스크에 따라 체감이 다르고 (Q2_K 저하율이 Llama-2 는 1.11×, Llama-3 는 1.57× 로 상이), 8B 기준 안정적인 하한선은 Q4_K_M(+0.18 PPL) 부근으로 통용.'],
  ['연구실 "2비트" ≠ Q2_K', 'QuIP#/AQLM/QTIP 은 Llama-2 에서 ~2.0 bpw 실용 품질을 보고하지만 llama.cpp Q2_K 는 WikiText-2 PPL 6.23 → 9.75 (+3.52, imatrix 로 +2.42), IQ2_XXS 는 +7.86. 2비트는 기본값이 아니라 모델·태스크·임계값을 재본 선택.'],
  ['KV 양자화는 별개 노브', '가중치 Q4 와 KV Q4 는 무관한 스위치다. vLLM 은 FP8 KV 지원 (per-head 스케일링은 캘리브레이션 필요), KIVI/KVQuant 의 2–3bit 결과는 특수 그룹핑을 요하는 연구 결과물 — 어딘가에 다 들어있는 게 아니다.'],
  ['32B Q4 vs 14B Q8', '실측 effective bpw 기준 약 19.6GB vs 14.9GB (KV·런타임 이전). 둘 다 들어간다면 **큰 모델의 Q4 를 먼저** 시험하는 쪽이 통설 — 패밀리는 태스크마다 승자가 달라, 보편 승자는 없다.'],
];

/* ─────────────────── quant 사다리 (Unsloth Qwen4 quantization benchmarks · 2026-12-16 접근) ─────────────────── */
export const QUANT_LADDER = {
  xLabel: 'MoE 상주 가중치 (GB) — n-gram 테이블 미포함 (SSD)',
  yLabel: 'BF16 top-1 일치율 (%)',
  marker: { x: 24, label: '24 GB 카드' },
  baseline: { label: 'BF16 = 100', value: 100, note: 'top-1 = BF16의 argmax 토큰과 일치한 비율 · 11개 평가셋 평균' },
  points: [
    { x: 7.6,  y: 80.10, kld: 0.3008, label: 'UD-IQ1_S',   emph: true, anchor: 'start', dy: 12, kldLbl: { anchor: 'start', dy: -12 } },
    { x: 9.5,  y: 84.00, kld: 0.1935, label: 'UD-IQ2_XXS', anchor: 'start', dy: 14 },
    { x: 11.6, y: 86.80, kld: 0.1312, label: 'UD-IQ2_S',   anchor: 'start', dy: -12 },
    { x: 13.4, y: 88.98, kld: 0.0928, label: 'UD-Q2_K_XL', anchor: 'end',   dy: -12 },
    { x: 16.4, y: 91.39, kld: 0.0569, label: 'UD-Q3_K_XL', anchor: 'start', dy: 28 },
    { x: 17.7, y: 91.83, kld: 0.0532, label: 'UD-IQ4_XS',  emph: true, anchor: 'start', dy: -10, kldLbl: { anchor: 'start', dy: -12 } },
    { x: 21.6, y: 93.20, kld: 0.0375, label: 'UD-Q4_K_XL', emph: true, anchor: 'end',   dy: 34, kldLbl: { anchor: 'end', dy: -30 } },
    { x: 26.6, y: 94.52, kld: 0.0247, label: 'UD-Q6_K_XL', anchor: 'start', dy: -10 },
    { x: 34.6, y: 95.49, kld: 0.0171, label: 'UD-Q8_K_XL', anchor: 'end',   dy: -10, kldLbl: { anchor: 'end', dy: 16 } },
  ],
  caption: 'Unsloth dynamic v3.1 · Qwen4-35B-A3B · y축은 BF16 top-1 일치율(11개 평가셋 평균). 4개 태스크 "정확도"를 축에 쓰지 않은 이유: 원문에서 UD-IQ4_XS 95.2% > UD-Q8_K_XL 94.8% — Q4가 Q8을 이긴다. Q3_K_XL 이상은 300문항 표본 오차지 순위가 아니므로 해석 불가, 반면 top-1 일치율과 Mean KLD는 연속 지표라 단조롭다. x축은 MoE 상주 가중치만 — n-gram 테이블(IQ4_NL 11.5 GB~Q8_0 21.8 GB)은 SSD에 따로 놓인다. 24 GB 카드 권장 진입점은 UD-IQ4_XS.',
  kldYLabel: 'Mean KLD (log) ↓ 낮을수록 BF16에 가까움',
  kldCaption: 'Mean KLD — 로그 축이라 수직 거리는 배율(×2)이지 더해짐이 아니다. 11개 평가셋은 위 사다리(토크 상단)와 동일 출처, 단위는 원문 미기재. 위 그림의 9점 그대로 대응시키고 24 GB 마커선도 같다. UD-Q4_K_M(0.0387)과 UD-Q4_K_XL(0.0375)의 동률 깨기는 아래 비교표.',
  src: [['Unsloth · Qwen4 quantization benchmarks · 2026-12-16 접근', 'https://unsloth.ai/docs/models/qwen4#quantization-benchmarks']],
};

/* ─────────────────── KLD — 지표 설명 (출처: 위와 동일 Unsloth 페이지) ─────────────────── */
export const KLD_INTRO = 'KL 발산(Kullback–Leibler divergence, KLD)은 하나의 질문만 답한다: **양자화 모델의 다음-토큰 표가 BF16보다 얼마나 더 "놀라게" 하는가**. BF16 이 40% 로 본 토큰을 양자화 모델이 1% 로 내리면 그 토큰에서 log₂(0.4/0.01) ≈ 5.3비트의 추가 놀라움이 발생한다(밑을 지정한 예시). 어휘 전체로 합치고 평가 토큰 위치 전체로 평균한 것이 Mean KLD 다. 0 = 표가 BF16 과 완전히 같음, 클수록 왜곡. 이건 BF16과의 거리이지 태스크 품질이 아니다 — 낮을수록 BF16 분포에 가깝지만, 낮은 KLD가 곧 좋은 성능을 뜻하지는 않는다. 9 점의 폭이 0.0171~0.3008 로 약 18배라 눈금을 로그로 잡는다.';

export const KLD_FORMULA = {
  formula: 'KLD(BF16 ‖ Q) = Σ_v p_BF16(v) · log( p_BF16(v) / p_Q(v) )',
  formulaMath:
    '<span class="formula-hero-ko">KLD(BF16 ‖ Q) =</span>' +
    '<math display="block" aria-label="v 에 대한 합, p 하부 BF16 of v 곱하기 log of p_BF16 of v 나누기 p_Q of v">' +
    '<munder><mo>∑</mo><mi>v</mi></munder>' +
    '<mrow><msub><mi>p</mi><mtext>BF16</mtext></msub><mo>(</mo><mi>v</mi><mo>)</mo></mrow>' +
    '<mo>·</mo><mi>log</mi>' +
    '<mrow><mo>(</mo><mfrac><mrow><msub><mi>p</mi><mtext>BF16</mtext></msub><mo>(</mo><mi>v</mi><mo>)</mo></mrow><mrow><msub><mi>p</mi><mi>Q</mi></msub><mo>(</mo><mi>v</mi><mo>)</mo></mrow></mfrac><mo>)</mo></mrow>' +
    '</math>',
  parts: [
    ['p_BF16(v)', 'BF16 이 토큰 v 에 준 확률 — 자(ruler). 기준은 언제나 양자화 전 원본'],
    ['p_Q(v)', '양자화 모델이 같은 토큰 v 에 준 확률'],
    ['Σ_v', '어휘 전체에 대한 합 — 위치마다 다음-토큰 분포 하나로, 평가 위치에서 평균'],
    ['log 밑', '단위를 정한다: log₂ 면 비트, 자연로그 면 nat. **원문은 단위를 명시하지 않았다** — 비교만 의미 있다'],
  ],
};

export const KLD_VS_TOP1 = [
  ['재는 것', '다음 토큰 argmax 가 같은가 — 0/1 사건', '확률 표 전체가 어디서 얼마나 밀렸나 — 연속량'],
  ['못 보는 것', 'argmax 는 지키되 분포가 찌그러진 경우. 틀린 거리는 숫자에 안 들어간다', '표는 안 움직인데 태스크 점수가 튄 경우 — KLD 낮음 ≠ 점수 높음'],
  ['표본 소음', '토큰당 동전 한 번. 300문항 태스크 축에선 순위가 뒤집힌다 (원문 UD-IQ4_XS 95.2% > UD-Q8_K_XL 94.8%)', '토큰당 분포 하나 — 관측당 정보가 많아 비트 수에 대해 단조감소'],
  ['분해능', 'UD-Q4_K_M 과 UD-Q4_K_XL 은 93.20% 로 동률 — 이 축에선 무승부', '같은 쌍에서 0.0375 vs 0.0387 — 구별된다. MLX 표준 변환 0.3356 vs Unsloth 변환 0.0432("87% 낮음")도 같은 축'],
  ['어떤 결정', '"서빙 출력이 BF16 과 닮았나" — 사용자 체감 근사', '"모델이 얼마나 왜곡됐나" — 어디까지 내리고 어디를 남길지'],
];

export const KLD_METHOD = '방법(인용): Mean KLD 는 양자화 표와 같은 11개 평가셋 — Wikipedia/챗/코드/수학 계열, 32K-토큰 문서. 토크나이저 어휘 크기와 총 토큰 수는 원문 미공개 → 절대 해석 금지, 포맷 간 비교만. BF16 대 BF16 은 0 이고 로그 축은 0 에 닿지 못한다. 2026-12-16 접근.';

/* ─────────────────── 응답 지표 (raw/07) ─────────────────── */
export const RESPONSE_METRICS = [
  ['Prefill (PP)', '프롬프트를 KV 로 만드는 병렬 처리 구간 — 연산(bandwidth 가 아니라 FLOPs) 바운드. 입력이 길수록 선형 증가.', 'tokens/s (입력 기준)'],
  ['TTFT', 'Time To First Token — 요청 접수부터 첫 토큰까지. 체감 "반응 지연"이며 큐잉+prefill 의 합.', '초'],
  ['Decode / TG', 'Token Generation — 한 스텝에 토큰 하나 순차 생성. 저배치에서 **메모리 대역폭 바운드** (토큰마다 전체 활성 가중치 스트리밍). "속도"라 불리곤 하는 숫자.', 'tokens/s'],
  ['TPOT', 'Time Per Output Token — 디코딩 1 토큰 간격. TG 의 역수.', 'ms'],
  ['E2E', 'TTFT + 출력 길이 × TPOT. 비교는 항상 이 합으로.', '초'],
];
export const METRICS_HOWTO = [
  '토큰/초 하나만 있으면 PP 인지 TG 인지 모른다 — 벤치마크 인용에는 두 값과 조건(모델+양자화 포맷, HW+OS, 런타임+빌드, 프롬프트 길이, 출력 길이, 배치, 캐시 상태)이 붙어야 한다.',
  '컨텍스트가 길어지면 TG 가 꺾인다: KV 가 커지고 읽을 양이 늘기 때문. 같은 모델도 1K 와 64K 는 다른 속도다. 계산기의 컨텍스트 슬라이더가 이 곡선.',
  '배치가 오르면 PP 는 이득, TG 는 병목 이동으로 이득이 작아진다 (연산 바운드 전환). 저배치 개인 서버는 TG 중심, 다중 사용자 서빙은 TTFT+E2E 중심.',
];

export const SPEC_DECODE_NOTES = [
  ['정확성의 조건', '드래프터 토큰을 min(1, p(x)/q(x)) 로 수용하고 기각 시 잔차 max(0, p−q) 에서 재표본 — **검증기가 엄격하면 출력 분포가 타깃 모델과 정확히 일치**한다. 보장은 검증기 쪽에 있고 드래프터 종류와 무관. 느슨한 수용은 근사다.'],
  ['왜 저배치에서 남는가', '디코딩은 메모리 바운드라 타깃 순전파 1 회로 k 위치를 점수 매겨도 비용이 거의 그대로. 배치가 커지면 검증이 연산 바운드로 넘어 이득이 증발한다 — 프로덕션 측정에서 EAGLE 이 Llama-3.1-8B GSM8K 1.73×@batch1 → 1.21×@batch128 (H100).'],
  ['측정치', 'EAGLE-3 논문 A100 최대 6.5× (평균 5.51×). SGLang 문서 Llama-3.1-8B / MT-Bench / H100 batch1: baseline 158.34 → EAGLE-2 244.10 → EAGLE-3 373.25 tok/s. 숫자에는 항상 배치·온도·조건을 붙일 것.'],
  ['MTP 는 속도 보증이 아니다', 'Multi-Token Prediction 은 **학습 기법** — 추론에서 헤드들이 검증된 드래프터로 쓰일 때만 빨라진다. DeepSeek-V3 MTP: 자체 평가에서 추가-토큰 수용률 85–90%·1.8×. Gemma 4 공식 MTP 드래프터: 최대 3× 주장 (독립 재현 1.34–3.14×, vLLM batch1). MTP 학습 ≠ 빠른 추론.'],
  ['디퓨전 LLM 은 별개 계열', '병렬 위치 생성이라 "AR 손실 없는 가속"이 아니다. 제조사 tok/s ≠ 토큰/디퓨전 스텝 ≠ 수용 드래프트 ≠ AR 출력 tok/s. 스텝을 줄이면 품질이 떨어진다 — LLaDA 계열은 같은 크기 Qwen3 AR 을 일방적으로 앞지지 않는다 (2026 독립 분석).'],
];

/* ─────────────────── MoE: 계산 ≠ 저장 (raw/04) — 숫자 3 갈래: ①용량 ②속도 ③오프로드 ─────────────────── */
export const MOE_LEAD = 'MoE 는 레이어마다 전문가 **서랍장** 을 여러 개 세워둔 구조다. 토큰 하나를 처리할 때 라우터는 레이어마다 **8개의 서랍만 연다** (Qwen3-30B-A3B — 128 중 8). 세 숫자는 이 그림에서 저절로 갈라진다 — 창고에 들어가야 할 총량, 서랍을 열 때 실제로 움직이는 것, 그리고 창고가 모자랄 때 서랍장을 둘 곳.';
export const MOE_NOTES = [
  ['① 들어가나 (저장) = 서랍장 전부', '"들어가느냐"는 **체크포인트 총량**이 정한다 (총 파라미터 × 양자화 × 배치 → §5 계산기 weight 항). Qwen3-30B-A3B 총량 30.5B → 표 산식으로 4bit 약 15.25GB, BF16 약 61GB. 이름의 "A3B" 는 열 서랍의 활성량 (3.3B) 을 말하는 것이지 창고 면적이 아니다 — "A4B = 4B 메모리?" 는 성립하지 않는다 (Mixtral 리포트).'],
  ['② 얼마나 빨리 (대역폭) = 열린 서랍만', '디코딩이 레이어마다 실제로 읽는 것: 어텐션 경로 (+KV) → 라우터 → 공유 전문가 (DeepSeek·Kimi 에 있음, Qwen3·gpt-oss 없음) → 선택된 8개 전문가 — "**128 중 8**" 은 전역이 아니라 층별 이벤트다. 총량이 카드에 안 들어차도 토큰당 움직이는 양은 열린 서랍뿐이라 빠르다 — 4bit 에서 Qwen3-30B-A3B 는 토큰당 약 1.65GB (→ 아래 하한표).'],
  ['③ 모자라면 어떻게 (엔진) = 뒤편에 두고 꺼내기', '총량이 안 들어가면 서랍장(전문가)을 CPU RAM·디스크로 옮겨 두는 길뿐 — 실제로 옮기는 implemented 한 엔진과 이름만 있는 함정이 갈린다 (다음 표). PR #15952 실측: Q3_K_M 13.70 GiB 파일을 전문가까지 GPU 에 두면 11.09 → 앞 12개 레이어 서랍장을 CPU RAM 에 상주시키니 54.04 tok/s (단일 환경). 부등호 연쇄는 그대로: 활성 파라미터 ≠ FLOPs ≠ 메모리 트래픽 ≠ 총 용량.'],
];
export const MOE_ACTIVE_BYTES = [
  ['Qwen3-30B-A3B', '3.3B', '약 6.6 GB', '약 1.65 GB'],
  ['Qwen3-235B-A22B', '22B', '약 44 GB', '약 11 GB'],
  ['DeepSeek-V3', '37B', '약 74 GB', '약 18.5 GB'],
  ['gpt-oss-120b', '5.13B', '약 10.3 GB', '약 2.6 GB (실측 다름 — MXFP4 4.25 bpw)'],
];
export const MOE_ACTIVE_BYTES_NOTE = '② 의 하한 — 활성 가중치만 세운 추정 (KV·라우터·양자화 메타데이터 제외). 실제 디코딩은 어텐션·KV·라우팅을 더 읽는다.';
export const MOE_OFFLOAD = [
  ['llama.cpp', 'implemented', '`--n-cpu-moe N` (앞 N 레이어 전문가를 CPU RAM 에 상주), `--moe-cache-mib` (GPU 전문가 캐시 예산)', '커뮤니티 PR 실측: Qwen3-30B-A3B Q3_K_M · RTX 5070 — 11.09 → 54.04 tok/s (단일 환경)'],
  ['SGLang', 'implemented', 'Paged Experts — 디스크→host→GPU 전문가 페이징', '소비자 1 GPU 에 대형 MoE 를 올리는 경로 (→ §10 매트릭스 비고)'],
  ['vLLM', '함정', '`--enable-expert-parallel`', '멀티 GPU 분배 옵션이지 소비자형 CPU 오프로드 스위치가 아니다 — 이름만 보고 선택하지 말 것'],
  ['MLX', '미확인', '—', '통합 메모리에 전부 "올라간다" ≠ 전문가 캐시 정책이 구현됐다 — 문서 없이 지원 단정 금지'],
  ['Apple Silicon', '특수', '오프로드 자체가 필요 없는 통합 메모리', '소형 활성 MoE 가 4bit·짧은 컨텍스트에서 ~100 tok/s 급 (oMLX: M4 Max 36GB · 108.4 TG) — 단 총량 30.5B 는 그대로 남는다'],
];
export const MOE_OFFLOAD_NOTE = 'Implemented 2 · 함정 1 · 미확인 1 · 특수 1 — "X 가 MoE 오프로드 지원하나?" 는 경로와 실증으로만 확인한다. 첫 관문은 언제나 ① 총량 판정, 오프로드 ③ 은 그다음.';

/* ─────────────────── 엔진 × 백엔드 매트릭스 (raw/10 · 2026-12-15 고정) ─────────────────── */
/* ★★★ 1 급 · ★★ 지원 · ◐ 부분 · — 없음. "버전 = 접근 시점 릴리스" */
export const ENGINE_BACKENDS = [
  ['llama.cpp', 'v1.1.1', '★★★★', '★★★★', '◐ (HIP)', '◐', 'CPU 도 ★★★★; SYCL/OpenCL/OpenVINO/Hexagon. 백엔드 상호 동급이 아니다 — 기능(슬라이딩 캐시·MLA·KV 양자화)은 백엔드별로 검증'],
  ['MLX + mlx-lm', 'v0.32.5 / mlx-lm v0.32.2', '★★★★ (Apple 1 급)', '—', '—', '—', 'macOS 전용. M5 Neural Accelerator 커널(nax) 은 macOS 26.2+ 필요'],
  ['vLLM', 'v0.35.0 (V1 기본)', '—', '★★★★', '★★★', '—', 'Intel ◐ · CPU 한정. FlashAttn/FlashInfer/FlashMLA 커널 — Metal 없음'],
  ['SGLang', 'v1.0.0', '—', '★★★★', '◐', '—', 'TPU/Ascend/MUSA/Cambricon ◐. Paged Experts: 디스크→host→GPU 페이징으로 소비자 1 GPU 대형 MoE'],
  ['TensorRT-LLM', 'v1.3.0 (v1.4 rc)', '—', '★★★★ 전용', '—', '—', 'FP8/NVFP4/MXFP4 Blackwell 중심'],
  ['Ollama', 'v0.40.22', '★★★★', '★★★', '★★★', '★★★', 'macOS 는 llama.cpp + MLX 듀얼 런타임 — 어느 런타임이 도는지 성능 진단의 첫 질문'],
  ['LM Studio', '버전 미확인', '★★★★ (Metal/MLX)', '◐', '◐', '◐', 'llama.cpp + MLX 계승 GUI — 버전 미확인, 캐시·양자화 세부도 미확인'],
  ['HF Transformers', 'v5.27.1', '◐ (MPS ≠ CUDA FA)', '★★★', '◐', '—', 'CPU 지원 최광범 — 실험용이지 프로덕션 서빙 엔진은 아니다'],
];

/* 매트릭스 4열의 정체 — 백엔드 4계보. 서술 내용은 raw/10·raw/09 검증 범위 안에서만. */
export const BACKEND_NOTES = {
  lead: '매트릭스의 Metal/CUDA/ROCm/Vulkan 열은 엔진이 위에서 도는 GPU API 다. 행의 ★ 등급은 "그 백엔드 지원이 1급"이라는 뜻이지, 열 사이 속도가 같다는 뜻이 아니다 — 기능(슬라이딩 캐시·MLA·KV 양자화)은 백엔드별로 검증 상태가 따로 논다.',
  cards: [
    ['Metal', 'Apple · 독점 API', 'macOS/iOS 의 GPU 컴퓨트 경로. 이 페이지 하드웨어 서사의 1 급 시민 — M5 Max 에서 MLX·llama.cpp 양쪽이 1 급 지원이고, M5 Neural Accelerator 커널(nax) 은 macOS 26.2+ 에서 돈다. 단 MLX 의 기기는 CPU/GPU 뿐 — "MLX 가 Neural Engine 을 쓴다"는 인용 금지.'],
    ['CUDA', 'NVIDIA · 독점', '사실상의 생태계 본진. 신규 기능(KV 양자화 타일 커널, 추측 디코딩, MoE 커널) 이 가장 먼저 여기 뜨고 문서의 기능표가 그대로 적용되는 쪽도 여기다 — vLLM·SGLang·TRT-LLM 은 CUDA 중심이고 Metal 이 아예 없는 엔진도 있다.'],
    ['ROCm', 'AMD · 오픈 스택', 'Linux 가 1 선 — 일부 카드는 Windows 지원이 "forthcoming" 단계로 문서에 남아 있다. 같은 급 하드웨어라도 CUDA 와 지원 범위가 다른 것이 정상 — 매트릭스의 ★ 격차를 엔진 탓으로 환원하지 말 것.'],
    ['Vulkan', 'Khronos · 크로스 벤더', '그래픽 드라이버 위로 AMD/NVIDIA/Intel 을 두루 두는 길. 커버리지는 넓지만 커널 품질은 빌드·벤더마다 달라 벤치 편차가 크다. "되기만 하는 경로"와 "1 급 경로"를 엔진 카드로 구분해 확인할 것.'],
  ],
};

export const APPLE_BENCH = [
  ['M5 Max · 재현 벤치', 'Qwen3-8B / 30B-A3B — MLX-LM 디코딩 **1.9–11.5% 앞섬**, prefill 은 512 토큰 이상에서 MLX 우세, 128 토큰 prefill 은 llama.cpp +6%. 단 MLX 4bit ≠ GGUF Q4_K_M 이진 동일 (GGUF 가 8–9% 큼) — 풀스택 비교로 읽을 것.'],
  ['M5 Max · 131K 컨텍스트', 'Qwen3.6 131,072 토큰 prefill: MLX 52.5s vs llama.cpp 113.8s · 디코딩 85.1 vs 59.5 tok/s — 단일 워크로드'],
  ['M5 Neural Accelerator', '공식: MLX + M5 NA (macOS 26.2+) 로 M4 → M5 생성 속도 19–27% — MLX vs llama.cpp 비교치가 아니다'],
  ['비교 체크리스트', '모델+양자화 포맷, 하드웨어+OS, 런타임+빌드, 프롬프트 길이, 출력 길이, 배치, 캐시 상태, PP/TG 구분 표기, 메모리. 한 형식의 숫자는 한 구성의 결과일 뿐이다.'],
];

/* ─────────────────── 루프형 추론 (raw/06 + Inkling 카드 검증) ─────────────────── */
export const LOOPED_DEFS = [
  ['CoT (토큰)', '중간 추론을 생성 토큰으로 늘린다 — "더 길게 생각". 디코드 스텝이 돈.', 'R1 계보'],
  ['잠재 추론 (히든)', '중간 계산을 히든 상태로 — 내보내지 않는다', 'Coconut (arXiv:2412.06769)'],
  ['루프 아키텍처 (가중치)', '공유 블록을 여러 패스 — 가중치 재사용으로 깊이 추가', 'Inkling 2 Mini, MoR, Ouro'],
];

export const LOOPED_CASE = {
  name: 'Inkling 2 Mini — Thinking Machines Lab (2026-11-20, Apache-2.0)',
  points: [
    '24 저장 레이어 중 **6–17 (12 레이어) 을 가중치 공유로 ×3 실행** — 토큰당 48 레이어 적용. 총량 26.4B, 루프 포함 활성 5.4B (단일 패스 3.4B + 패스당 ~1B).',
    '릴리스 체크포인트의 3 패스는 **고정** — 적응형 조기 종료가 아니다. 패스 수를 바꾸는 연구용 가변-루프 체크포인트가 별도로 문서화.',
    'Small 계보에서 전문가의 2/3 를 프루닝하고 추가 학습으로 회수 — 루프는 이 축소 전략의 일부로 도입',
    '회사 측 주장: 루프가 더 적은 가시 추론 토큰으로 추론을 개선. 후미 12 레이어 루핑 대비 중간 루핑의 연산 대비 효율이 낫다는 자체 리포트.',
    '자체 리포트 벤치: DeepSWE v1.1 48.2% · SWE-Bench Pro v2(Hard) 77.9% · Vals Index v2.2 46.5% · HLE-Diamond 15.2%.',
    '공식 권장: 32GB+ 통합메모리/VRAM. 양자화 경로 — 공식 NVFP4+MXFP8 ~20GB, ggml GGUF, mlx-community oQ4e-mtp.',
  ],
  caveat: '1M 컨텍스트는 문서된 한도일 뿐 — "루프가 길이 일반화를 준다"는 1 차 근거는 확인되지 않았다 (raw/06 검증 노트).',
};

/* Inkling 루프 산식 — "n 배"는 깊이 배수지 가중치 배수가 아니다. 읽기량은 calc.js 공식 도출 (approx). */
export const INKLING_LOOP = {
  lead: '"루프로 더 강하게"가 곱하는 것은 **깊이**다. 체크포인트는 그대로고, 같은 블록을 몇 번 태우는가로 계산 깊이를 산다.',
  math: [
    ['저장', '26.4B — 불변', '패스 수와 무관하게 파일은 하나. 루프는 가중치를 복제·추가하지 않는다'],
    ['계산 깊이', '24 → 48 레이어 패스/token', '저장 24개 중 루프 블록(6–17, 12개)을 ×3 — 12 + 36 = 48 패스. 블록 자체 ×3, 모델 전체로는 ×2'],
    ['활성 읽기', '3.4B → 5.4B (×1.6)', 'Q4 기준 1.70 → 2.70 GB/token — 추가 비용은 공유 블록 재읽기 약 1B/패스이지, 읽기 ×3 이 아니다'],
  ],
  diagram: { saved: 24, loopFrom: 6, loopTo: 17, passes: 3 },
  caution: '"n 배 가중치로 추론한다"는 식의 해석은 함정이다 — 26.4B 는 추론 중에도 26.4B 다. ×n 이 되는 것은 레이어 패스고, "k 레이어 × L 루프 ≈ kL 레이어"의 등가 심도 주장은 합성 작업 구성(2502.17416, §9 계보)이지 오픈 도메인 성능 보장이 아니다. 성능 이득은 자체 보고이며 독립 재현은 없고, 릴리스 체크포인트의 패스는 고정 — 모델이 매 턴 고르는 값이 아니다.',
};

/* Inkling 아키텍처 해부 — 카드 원문 (verified) + calc.js 공식 도출 (approx: 계산기 산식과 동일 근원) */
export const INKLING_ARCH = [  ['루프 · 계산', '24 저장 레이어 중 **6–17 (12 레이어) ×3 고정 패스** = 토큰당 48 레이어 패스 적용. 패스 수는 적응형이 아니다 (가변-루프 연구용 체크포인트가 별도 문서화).', 'verified'],
  ['루프 · 저장', '패스를 몇 번 돌아도 가중치 바이트는 그대로 — 루프는 계산 깊이를 더한다 (§4 "계산 ≠ 저장"과 같은 구도). 단 읽기량은 별개: 단일 패스 3.4B → **1.70 GB/token @Q4**, 루프 포함 5.4B → **2.70 GB/token** — 디코드 상한은 읽기량이 정한다.', 'approx'],
  ['라우팅', '활성 전문가 8 / 128. Small 계보에서 전문가의 2/3 를 프루닝하고 추가 학습으로 회수 — 루프는 이 축소 전략의 일부로 도입됐다.', 'verified'],
  ['어텐션 · KV', '24L = **전역 4 + 로컬 20 (창 1,024)** 교대. SWA 는 창에서 포화한다 — @128K·FP8 KV 에서 ≈**8.3 KiB/token** (BF16 은 2배 16.6 KiB), 1M 이어도 KV 는 완만하다. (루프 레이어의 KV 재사용 방식은 런타임 미확인 — §5 계산기는 단일 패스 기준으로 잡는다.)', 'approx'],
  ['양자화 경로', '공식 NVFP4+MXFP8 혼합 약 20GB · ggml-org GGUF · mlx-community oQ4e-mtp (MTP 드래프트 가중치 포함). 공식 권장 32GB+ 통합메모리/VRAM — Apple Silicon·DGX Spark 급.', 'verified'],
];

export const LOOPED_LINEAGE = [
  ['Universal Transformer', 'arXiv:1807.03819', '루프형 가중치 공유 어텐션의 초기 계보 — 위치별 동적 정지(halting)'],
  ['Looped TFs · 길이 일반화', 'arXiv:2409.15647 (ICLR 2025)', '적응 스텝 반복 블록 — 합성 알고리즘 과제에서 학습 길이 이상 일반화. 오라클 스텝 수 함정 주의'],
  ['Latent Thoughts (이론)', 'arXiv:2502.17416', 'k-레이어 × L 루프 ≈ kL-레이어 논증 — 오픈 도메인 지배 주장 아님'],
  ['Coconut', 'arXiv:2412.06769 (COLM 2025)', '히든 상태를 다음 입력으로 — 연속 생각. 계획형 로직에서 CoT 대비 우위 (저자 보고)'],
  ['Mixture-of-Recursions', 'arXiv:2507.10524 (NeurIPS 2025)', '공유 스택 + 토큰별 재귀 깊이 라우터 + 재귀별 선택 KV 캐싱 — 360M 규모 실험(저자 보고)'],
  ['Ouro', 'arXiv:2510.25741', '루프된 사전학습 LM 패밀리 — 1.4B/2.6B 가 12B 급 벤치와 맞먹는다고 보고 (저자 측정)'],
  ['HRM', 'arXiv:2506.21734', '2 중 스케줄 재귀 모듈 — 27M 파라미터로 스도쿠/미로 특화. 오픈 도메인 아님'],
  ['TRM · Less is More', 'arXiv:2510.04871', '7M 재귀 추론기로 ARC-AGI-1 45% / ARC-AGI-2 8% — 생성형 LLM 이 아니라 지도식 확정답'],
];

export const LOOPED_NOTES = [
  '루프 ≠ 잠재 추론 ≠ CoT — 결합 가능하지만 동의어가 아니다. 인용 시 어느 쪽 말인지 특정할 것.',
  'Recursive Language Models(arXiv:2512.24601) 는 추론 시 오케스트레이션(스니펫에 재귀 호출) — 루프 아키텍처가 아니다.',
  'N-gram 조건부 메모리(Engram, SCONE) 는 루프와 별개 문제: 조회로 계산을 대신한다. Engram 은 DeepSeek-V4.1-Flash 에 196B, Qwen4-35B-A3B 에 N-gram 20B 로 실제 탑재 확인 (이 페이지 계산기의 스트리밍 토글이 그 테이블).',
  '인용되는 성능 숫자는 전부 저자 보고 — 독립 재현이 명시된 것은 없다.',
];

/* ─────────────────── Strata — 로컬 런타임 생태계 ─────────────────── */
export const STRATA = {
  what: 'Niko1221/Strata — 소비자 하드웨어에서 대형 모델을 돌리는 오픈소스 로컬 추론 런타임 + 데스크톱/터미널 앱. 생성 2026-09-24, 최신 0.2.31 (2026-12-14). NVIDIA/AMD/Intel/Apple 지원.',
  engine: '0.2.16 부터 llama.cpp/ggml 커널 대신 자체 엔진 코드로 전환했다는 기술기가 있으나 **제3자 서술** — 프로젝트 1 차 문서로 확정은 아니다.',
  packs: 'strata-engine HF 오가니제이션은 모델별 **패키지**를 낸다 (예: Inkling-2-Mini-Strata — 일부 용량은 시스템 RAM 부분 상주 구동 주장). 이는 Thinking Machines 모델을 포장한 것이지 "Strata 모델 패밀리"가 아니다. 패키지 카드의 속도·메모리·출력 일치 수치는 전부 자가 보고.',
  forks: [
    ['architectds/Strata', '속도 튜닝 포크 — 성능 주장은 유지보수자 것'],
    ['alesha-pro/Strata', '실험적 기능 추가의 독립 성능 포크'],
  ],
  caution: '런타임 · 포크 · HF 모델 패키지를 항목별로 분리해 인용할 것. 숫자는 측정한 카드에 귀속.',
  src: [['upstream', 'https://github.com/Niko1221/Strata'], ['strata-engine org', 'https://huggingface.co/strata-engine'], ['Inkling pack 카드', 'https://huggingface.co/strata-engine/Inkling-2-Mini-Strata']],
};

/* Strata 예시 — "모자란 VRAM 을 시스템 RAM 으로" 의 작동 예.
 * 용량·속도는 전부 calc.js 공식 도출 (§5 계산기와 동일 근원, 명목 bits) — Strata 공식 사양이 아니다.
 * 하드웨어 대역폭은 HARDWARE 프리셋의 확인된 공식치. */
export const STRATA_EXAMPLE = {
  qfn: 'Qwen3.8-Flash-Next',
  intro: 'qfn(Qwen3.8-Flash-Next) — 180B(125B 본문 + 51B n-gram 테이블 + 4B MTP)를 소비자 단일 기계에서 돌리는 것이 메커니즘을 보여주는 예다. 가중치 계층을 크기에 따라 VRAM / 시스템 RAM / SSD 에 나눠 놓고, 매 디코드 스텝은 활성 6B(Q4 = **3 GB**) 를 RAM 에서 스트리밍한다 — MoE 라서 가능한 타협이다.',
  tiers: [
    ['VRAM 24–32GB', 'KV 캐시 + 핫 전문가 + 활성화', '936–1,792 GB/s (3090/4090/5090 공식치)'],
    ['시스템 RAM 96–192GB', '나머지 전문가 가중치 — 스텝당 활성분만 스트리밍', 'DDR5 듀얼채널 이론 ~80–100 GB/s'],
    ['SSD (mmap)', 'n-gram 테이블 51B → ≈25.5GB @Q4', '실효 ~5 GB/s — 비용은 대역폭이 아니라 랜덤 조회 IOPS'],
  ],
  specs: [
    ['최저', 'DDR5 96GB + 24GB VRAM (RTX 3090/4090 급)',
     '상주 **64.5GB** (90 − 25.5 테이블 스트리밍) + KV 1.6GB @128K·FP8 ≈ **66.6GB** → RAM 상주. 디코드 상한 **17–22 tok/s** @128K (활성 3GB + KV 재읽기 @80–100GB/s) · 통상 9.5–17.4', 'approx'],
    ['권장', 'DDR5 192GB (4×48G AM5/Intel — 실재 확인) + RTX 5090 32GB',
     '핫 전문가+KV 를 VRAM(32×0.9=28.8GB) 로 확대해 재-스트리밍 감소. 병목은 여전히 RAM 경로: 활성 3GB @80–100GB/s → 상한 **26.7–33.3 tok/s** · 통상 14.7–26.7. 테이블 경로는 @4KiB/token 에서 여유', 'approx'],
    ['비교 · 통합', 'Mac Studio M5 Max 128GB (614 GB/s)',
     '총 66.6GB(KV 1.6 포함) → 가용 96GB 대비 **fits** (여유 29.4GB), 상한 ≈**133 tok/s** @128K — 통합 메모리는 "VRAM 부족" 문제와 별개 문제', 'approx'],
    ['기준 · 전 상주', 'RTX PRO 6000 Blackwell 96GB (1,792 GB/s)',
     '상주+KV 전부 디바이스 측 (66.6GB ≤ 가용 ~86GB) — 상한 ≈**388.7 tok/s** @128K. 소비자 RAM 경로와 약 **22 배** 차이: 이 예의 "잃은 것" 의 크기다', 'approx'],
    ['최저 실험', 'DRAM 32GB (듀얼채널) + 12GB VRAM 급',
     'qfn 의 시작선이 아니다 — 상주 64.5GB(테이블 제외) > 가용 ~24GB, **40.5GB 초과**. 전문가까지 SSD 로 스트리밍하면 스텝당 3GB @실효 ~5GB/s → 상한 **≈1.7 tok/s** — "기동 가능 ≠ 사용 가능". 이 사양에서 실제로 돌아가는 모델은 아래 표의 최하단 열', 'approx'],
  ],
  runnable: [
    ['Qwen3.8-27B', '27B → 13.5GB @Q4', '단일 24GB 카드 상주 (§1: "4bit 시 24GB 소비자 GPU")',
     '기동 — 단 dense 는 스텝당 전체 재읽기 13.5GB → 상한 5.9–7.4 tok/s, 대폭 저하'],
    ['Inkling 2 Mini', '26.4B → 13.2GB @Q4 + KV 1.1GB @128K', '24GB VRAM 에 fits (여유 6.8GB). 공식 권장 32GB+ 는 통합메모리 관점의 여유 (§9 해부표)',
     '기동 — 상주 13.7GB vs 가용 24GB fits (여유 10.3GB) · 활성 2.7GB/step → 상한 29.6–37.0 · KV 1.1GB 는 12GB VRAM 내'],
    ['Qwen4-35B-A3B', '57B → 28.5GB, 테이블 SSD 스트리밍 시 상주 18.5GB @Q4',      '24GB 카드 타이트 (128K·FP8 KV 포함 20.3GB vs 가용 21.6) — §5 테이블 토글의 실전 예',
     '기동 — 상주 19GB vs 가용 24GB fits (여유 5.0GB) · 활성 1.5GB/step → 상한 53.3–66.7 · KV 1.34GB @128K 는 VRAM 내'],
    ['Qwen3.8-Flash-Next', '180B → 90GB, 테이블 스트리밍 시 상주 64.5GB', '이 표의 예 — 시스템 RAM 공조 없이는 들어갈 자리가 없다',
     '불가 — 상주 64.5GB 가 가용 24GB 를 40.5GB 초과. SSD 응급로도 ≈1.7 tok/s'],
    ['GLM-5.3 이상', '753B → 376GB @Q4 · Ergo 626GB (공식 MXFP4) · Kimi 2.8T → 1.4TB @Q4', '소비자 단일 머신 영역 밖 — 멀티-GPU/클러스터 (tier C)', '불가'],
  ],
  gain: [
    '용량 상한이 VRAM(24–32GB) 에서 VRAM+RAM 합산(120–224GB) 으로 올라간다 — 180B 급 MoE 가 소비자 단일 기계에서 "돌아간다". 모델은 그대로이고 하드웨어 예산이 분리된다.',
    'MoE 는 스텝당 활성 6B 만 읽으므로 RAM 경로가 성립한다 — 본문/활성 비가 큰 모델일수록 유리. dense 가 이 경로를 가면 스텝당 13.5GB(Qwen3.8-27B Q4) 로 사실상 정지 수준이다.',
    '51B 테이블은 참조형이라 SSD/RAM 오프로드가 속도에 거의 무관 — §5 계산기 스트리밍 토글의 계산과 같다 (4KiB/token 조회 기준 상한 ~1.2M tok/s).',
  ],
  lose: [
    '디코드 대역폭이 디바이스 측(936–1,792) 에서 DDR5 이론 (~80–100) 으로 강등. @128K 전 상주 388.7 → RAM 경로 17.4 tok/s, **약 22 배**. 자리를 얻는 대신 속도의 상한을 바꾼 거래다.',
    '장문에서 KV 재읽기가 스텝에 추가된다 — @128K·FP8 기준 +1.6GB/step. 활성 전용 상한 26.7 → KV 포함 17.4. 컨텍스트를 길게 쓸수록 KV 양자화와 창 축소가 선택이 아니라 전제가 된다.',
    '배치는 사실상 단일 — 배치 ×N 은 스텝 읽기량을 ×N 으로 늘려 RAM 병목을 즉시 때린다. 라우팅 결과에 따라 스트리밍량이 흔들려 토큰 간 지연 편차가 생기고, PCIe 경유는 RAM 대역폭과 같은 길에 있다 (이 페이지에 PCIe 실측치 없음 — 별도 인용 금지).',
    '위 모든 수치는 **공식 도출 추정**이며 Strata 실측이 아니다 — 런타임 실제 수치는 빌드·설정·디스크에 따라 달라진다. Q4 수치는 명목 4bit 기준이며 실제 GGUF Q4_K_M은 실효 bpw로 더 클 수 있다 (§5 사다리). Strata 카드의 자가 보고 수치와 혼동하지 말 것.',
  ],
};

/* ─────────────────── Heretic 사례 — 무검열 자동화 2026 ─────────────────── */
export const HERETIC_CASE = {
  title: 'Heretic — 무검열 편집의 자동화, 그리고 종료',
  body: 'p-e-w (Philipp Emanuel Weidmann) 의 training-free 모델 수정 도구. Abliterator 를 수동으로 돌리는 대신, **Optuna TPE 로 수정기 파라미터(레이어 범위·보존/스티어링 가중치 등)를 자동 탐색**해 거절률과 능력 보존을 함께 최적화한다.',
  ara: '2026-10 에 기본 수정기가 된 **ARA (Arbitrary-Rank Ablation)** 는 "거절 = 단일 방향" 가정을 버린다: good/bad 프롬프트 쌍의 모듈 입출력을 잡아 (1) good 출력 보존 (2) bad 출력을 good 쪽으로 견인 (3) bad 원점에서의 거리를 벌점으로 둔 목적함수를 풀고, 구현은 기본 rank-50 LoRA 근사. 이름의 "arbitrary-rank" 는 수학적으로는 임의 랭크 변환을 뜻하지만 릴리스 산물은 50 근사다.',
  correction: '탐색 한계를 "perplexity 기반"으로 아는 통념은 오독 — 기본 스코어는 거절률 + 무해 프롬프트 KL 발산. PPL 이 아니다.',
  shipped: 'PeterCxy/Step-3.7-Flash-ARA-Heretic (Heretic v1.2.0 + row-norm 보존): 거절 7/100 (원본 96/100), KL 0.0226 — **업로더 자체 평가**로 안전 인증이 아니다.',
  endgame: '2026-11-28 저장소 아카이브 — 유지보수자는 공식 후속을 지명하지 않았다 (연구 기능 대체재로 Lophius 언급에 그침). abliterated 태그 모델은 약 14,581 개 (2026-12-03 스냅, 서드파티 집계 — 변형/미러 포함 개수).',
  src: [
    ['Heretic (archived)', 'https://github.com/p-e-w/heretic'],
    ['ARA 구현', 'https://github.com/p-e-w/heretic/blob/cd315cbceb0232755a1e4402ac42a5ffb10398e1/src/heretic/modifiers/ara.py'],
    ['아카이브 고별', 'https://github.com/p-e-w/heretic/issues/601'],
    ['Step-3.7 카드', 'https://huggingface.co/PeterCxy/Step-3.7-Flash-ARA-Heretic'],
  ],
  status: 'verified',
};

/* ─────────────────── §12 부록 — 용어 지도 ─────────────────── */
export const GLOSSARY = {
  intro: '§1~§11은 모두 이 단어로 말한다. 개념 설명은 여기, 계산과 수치는 각 섹션에 있다. 순서는 헷갈리는 지점 그대로 — 입력이 출력으로 변하는 한 줄, 비교표 넷, 함정 둘.',
  flow: [
    ['프롬프트', '사람이 쓴 입력'],
    ['토크나이저', '조각 → ID'],
    ['임베딩', 'ID → 벡터'],
    ['레이어 ×N', '가중치 연산'],
    ['로짓', '어휘 생점수'],
    ['소프트맥스', '→ 확률 분포'],
    ['샘플링', '다음 토큰 선택'],
  ],
  flow_note: '↻ 고른 토큰을 컨텍스트 끝에 붙이고 모델을 다시 통과 — 새 토큰만, 그게 가능한 이유가 §4의 KV 캐시다. EOS가 나올 때까지. 이게 자기회귀.',
  quote: '프롬프트가 토큰(번호)으로 쪼개져 임베딩을 거쳐 "초기 벡터(기본 방향)"가 되고, 여러 레이어 속 가중치(파라미터)들과 "벡터 연산(방향 회전)"을 거듭해 문맥을 완성한 뒤, 마지막 출력 사전(LM Head)과 방향을 비교해 얻은 "확률(%)"로 다음 단어를 출력한다.',
  steps: [
    {
      t: '토큰화 → 임베딩',
      body: '프롬프트(와 컨텍스트)를 토크나이저가 조각내 ID로 만들고, 각 ID는 임베딩 행렬의 한 행 — 이 토큰의 **입력 시점 초기 좌표** — 으로 바뀐다. 좌표는 사람이 정의한 게 아니라 학습이 놓은 자리다.',
      link: ['§4 토큰당 KV 세금', '#kv-cache'],
    },
    {
      t: '레이어 통과 · 가중치 연산',
      body: '벡터가 1번부터 N번까지 레이어를 순서대로 통과한다. 각 레이어는 가중치 행렬로 신호를 증폭·억제하고(부호가 방향을 정한다), 어텐션은 컨텍스트를 읽고(KV, §4), FFN이 지식을 쓴다. **여기까지 산출물은 벡터지 확률이 아니다.**',
      link: ['§3 가중치에 비트 씌우기', '#quant'],
    },
    {
      t: '다음 토큰 예측',
      body: '마지막 레이어가 어휘 토큰당 로짓(음수 허용 원시 점수) 하나씩을 내고, 소프트맥스가 합 1인 확률 분포로 조인다. **"확률"은 이 지점에서 처음 등장한다.**',
      link: ['§3 KLD가 비교하는 것도 이 표', '#quant'],
    },
    {
      t: '자기회귀 반복',
      body: '분포에서 하나를 고르고(온도·top-p), 고른 토큰을 컨텍스트 끝에 붙여 다시 통과한다. EOS가 나올 때까지 토큰을 한 개씩 이어 붙여 응답을 완성한다.',
      link: ['§7 초당 바퀴 수를 재는 법', '#metrics'],
    },
  ],
  tables: [
    {
      id: 'gloss-stages',
      title: '표 1 — 흐름 7단계의 이름',
      cols: ['용어', '무엇', '이 페이지에서'],
      rows: [
        ['토크나이저', '텍스트를 조각내 ID로 쪼개는 사전과 규칙 — 같은 텍스트도 모델마다 다른 ID가 된다', '§4가 이 ID당 세금을 매긴다 · §5 ctx 슬라이더의 단위'],
        ['임베딩 (Embedding)', 'ID → 벡터. 학습된 행렬에서 한 행을 꺼내 올 때 쓴다 — 이 토큰의 출발 좌표', '그 행도 파라미터에 속한다 — 표 2의 총량에 포함'],
        ['레이어 (Layer)', '어텐션(컨텍스트 읽기)+FFN(지식 쓰기) 한 쌍의 연산 블록, 수십 개를 수직으로 쌓는다', '§3이 이 안의 가중치에 비트를 씌우고 §8의 방향 수술이 이들의 출력에서 방향을 잡는다'],
        ['LM Head', '마지막 단계에서 벡터→어휘 전체 점수 한 줄로 비추는 사영 행렬 — 많은 모델이 임베딩 행렬을 재사용한다(weight tying)', '여기서 나온 줄이 로짓이다'],
        ['로짓 (Logit)', '어휘 토큰당 원시 점수 — 음수·0·양수 가능, 비교 전에는 아무것도 보장되지 않는다', '§3의 KLD가 이 표의 소프트맥스 이후 버전을 BF16과 비교한다'],
        ['소프트맥스 (Softmax)', '점수들을 0~1 · 전체 합 1의 확률 분포로 조인다 — 온도(T)는 이 직전 점수 ÷T로 들어와 분포를 납작하게 또는 날카롭게', '§7의 "조건을 붙여라"가 요구하는 온도가 작동하는 지점'],
        ['샘플링 (Sampling)', '분포에서 하나를 고르는 규칙 — argmax(그리디)·top-k·top-p, 분포가 같아도 규칙이 다르면 답이 달라진다', '§6 벤치마크 카드의 조건란 · §7 측정 프로토콜'],
      ],
    },
    {
      id: 'gloss-parts',
      title: '표 2 — 파라미터의 구성',
      cols: ['용어', '무엇', '이 페이지에서'],
      rows: [
        ['파라미터', '학습이 갱신하는 내부 변수의 총합. "70B" 같은 체급 숫자가 이 개수', '§1 모델표의 크기, §5 계산기의 용량 항'],
        ['가중치 (Weight)', '신호에 곱해 전송 강도를 정하는 계수. 파라미터의 압도적 다수', '§3이 비트로 다시 쓰고 §5의 bits 선택지가 된다'],
        ['편향 (Bias)', '연산 결과에 더해져 활성화 기준점을 옮기는 상수. 파라미터에 속하나 비중이 작고, 현대 decoder-only 다수가 `bias=False`로 생략', '§3 산식에는 bias 항이 없고 `b`는 bits/weight — 기호 혼동 주의'],
        ['하이퍼파라미터', '학습이 만들지 않고 사람이 바깥에서 정하는 값 — 학습률·배치(학습), 온도·top-p(추론)', '§7이 "숫자엔 조건을 붙이라"며 요구하는 그 조건'],
      ],
    },
    {
      id: 'gloss-prob',
      title: '표 3 — 가중치 ≠ 확률',
      cols: ['기준', '가중치', '확률'],
      rows: [
        ['범위', '제한 없음 — 음수·0·양수 모두 (예: −0.84)', '0과 1 사이만'],
        ['합', '전체를 더해도 정해진 값 없음', '모든 후보의 합이 반드시 1'],
        ['역할', '특징의 증폭/억제 — 부호(±)가 의미', '어떤 토큰을 고를지 확률 분배'],
        ['위치', '모든 레이어에 수백억 개 분산', '소프트맥스 직후 딱 한 번 계산'],
      ],
    },
    {
      id: 'gloss-input',
      title: '표 4 — 입력의 세 얼굴',
      cols: ['용어', '의미', '이 페이지에서'],
      rows: [
        ['프롬프트', '지금 사람이 보낸 지시·질문', '하네스가 컨텍스트로 조립(§8)'],
        ['컨텍스트', '모델이 지금 보는 전체 창 — 시스템 지시 + 대화 이력 + 프롬프트', '§4의 세금 집계 단위(길이에 선형)'],
        ['토큰', '잘게 쪼개 ID가 붙은 최소 처리 단위', '§5 슬라이더의 단위, §7 tok/s의 분자'],
      ],
    },
  ],
  table_note: '그래서 "검열을 푼다"도 두 종류다: 가중치·표현에 칼을 대는 건 §8, 확률 분포에 개입하는 건 생성 설정(온도·logit 편향, §8의 생성 조건 갈래)이다.',
  traps: [
    ['"파라미터와 가중치는 같은 개념이다"',
      '엄밀히는 다르다 — 파라미터는 학습되는 내부 변수의 총합(가중치·편향·임베딩 등)이고, 가중치는 그중 대부분이다. 현장에서는 "70B 파라미터"와 "70B 가중치"를 같은 체급으로 통용하지만, 하이퍼파라미터는 학습되지 않으며 모델 밖에서 정한다.'],
    ['"거절 벡터는 거절 담당 가중치다"',
      '거절 방향은 가중치 서랍에 저장된 값이 아니라 활성화를 잡아낸 좌표 공간의 방향이다. 그리고 칼자국이 실제로 남는 곳은 가중치 행렬 — §8의 abliteration이 그 방향 성분을 행렬에서 제거한다. "벡터를 자른다"는 은유이고, 잘리는 건 행렬이다.'],
  ],
  note: '개념 정리(비공식 초안) — 특정 1차 문서의 인용이 아니며 수치 주장은 없다. 산식·수치는 §3·§4·§7·§8의 각 출처를 따른다.',
};

/* ─────────────────── §11 프론티어 vs 오픈웨이트 — 품질의 가격 ─────────────────── */
export const COMPARE_INTRO = '§6 은 벤치를 읽는 법이었고 §5·§9 는 로컬의 원가 계산이었다. 이 장은 두 세계를 한 좌표에 놓는다 — x = 호스티드 API 입력가($/Mtok, log), y = Artificial Analysis Intelligence Index v5.0.2 (2026-12-16). 오픈웨이트 10종은 이 핸드북 지도의 상위권 대표, 프론티어는 계보별 flagship 셋에 등급·세대 인접점 둘(Claude Opus 5.5, GPT-6.2 Sol)을 더한 다섯 — 계보 안에서의 가격-품질 기울기도 함께 본다. 같은 점(self-host)을 사느냐 다른 점(API 종속)을 사느냐의 문제에서, 먼저 가격표부터 맞대본다.';
export const COMPARE_POINTS = [
  { label: 'Claude Fable 5.2', side: 'fr', x: 8, y: 65, eff: 'Max', anchor: 'end', dy: -10, emph: true },
  { label: 'GPT-6.3 Astra', side: 'fr', x: 8, y: 64, eff: 'Max', anchor: 'end', dy: 54, emph: true },
  { label: 'Gemini 4 Neon', side: 'fr', x: 3, y: 62, eff: 'Xhigh', anchor: 'end', dy: -5 },
  { label: 'Claude Opus 5.5', side: 'fr', x: 4, y: 59, eff: 'Max', anchor: 'end', dy: 38 },
  { label: 'GPT-6.2 Sol', side: 'fr', x: 2, y: 57, eff: 'Max', anchor: 'end', dy: 0 },
  { label: 'Kimi K3.1 Pro', side: 'op', x: 2.00, y: 47, eff: 'max', anchor: 'start', dy: -8, emph: true },
  { label: 'DeepSeek V4.1 Flash', side: 'op', x: 0.15, y: 41, eff: 'off-peak', anchor: 'start', dy: 0, emph: true },
  { label: 'Amazon Ergo', side: 'op', x: 1.00, y: 38, eff: '', anchor: 'start', dy: 0 },
  { label: 'Hy4', side: 'op', x: 0.834, y: 35, eff: 'list', anchor: 'end', dy: 2 },
  { label: 'GLM-5.3', side: 'op', x: 1.40, y: 32, eff: 'Max', anchor: 'end', dy: 0 },
  { label: 'GLM-5.3-Flash', side: 'op', x: 0.15, y: 28, eff: 'Max', anchor: 'start', dy: -6 },
  { label: 'Qwen3.8-Flash-Next †', side: 'op', x: 0.15, y: 28, eff: '', anchor: 'start', dy: 10 },
  { label: 'Qwen4 35B A3B', side: 'op', x: 0.06, y: 25, eff: 'Xhigh', anchor: 'start', dy: 14 },
  { label: 'Qwen3.8-27B', side: 'op', x: 0.50, y: 20, eff: 'Xhigh', anchor: 'start', dy: 12 },
  { label: 'Inkling 2 Mini', side: 'op', x: 0.15, y: 20, eff: '', anchor: 'start', dy: 4 },
];
/* rows: [모델, 구분(open/fr), 총/활성, 컨텍스트, AA Index, effort, $입/캐시/출, 조건, 출처 url, 검증] */
export const COMPARE_ROWS = [
  ['Claude Fable 5.2', 'fr', '비공개', '1M', '65', 'Max', ['8', '0.20', '40'], 'Fast 모드 16/80 · 캐시 읽기 0.025×', 'https://docs.anthropic.com/en/docs/about-claude/pricing', 'cited'],
  ['GPT-6.3 Astra', 'fr', '비공개', '미공개', '64', 'Max', ['8', '0.40', '40'], '≥272K 입력 요청 전체 2× (출력 1.5×)', 'https://platform.openai.com/docs/pricing', 'cited'],
  ['Gemini 4 Neon', 'fr', '비공개', '미공개', '62', 'Xhigh', ['3', '0.15', '15'], '1/12 캐시쓰기 개편 계보 (§11 아래 스냅) — Gemini 3.8 Flash 의 2027-01-01 인상과는 별개', 'https://ai.google.dev/gemini-api/docs/pricing', 'cited'],
  ['Claude Opus 5.5', 'fr', '비공개', '1M', '59', 'Max', ['4', '0.20', '20'], 'Fast 모드 8/40 · 캐시읽기 5% 베이스', 'https://platform.claude.com/docs/en/models/opus-5-5/overview', 'cited'],
  ['GPT-6.2 Sol', 'fr', '비공개', '미공개', '57', 'Max', ['2', '0.10', '10'], '≥272K 입력 구간 4/0.20/15 (§11 가격 스냅 동일)', 'https://artificialanalysis.ai/models/gpt-6-2-sol', 'cited'],
  ['Kimi K3.1 Pro', 'op', '2.8T / 104B', '1M', '47', 'max 기본', ['2.00', '0.20', '10.00'], '캐시 쓰기 별도 $2/M(5분)·$4/M(1시간) · batch 60%', 'https://platform.kimi.ai/docs/pricing/chat', 'cited'],
  ['DeepSeek V4.1 Flash 1214', 'op', '552B+196B / 8·16B', '1M', '41', 'Max', ['0.15', '0.003', '0.60'], 'off-peak 기준 — 평일 01–04·06–10시(UTC) 피크 2× (0.30/0.006/1.20)', 'https://api-docs.deepseek.com/quick_start/pricing/', 'cited'],
  ['Amazon Ergo', 'op', '1.1T / 55B', '1M', '38', '—', ['1.00', '0.03', '3.00'], 'Bedrock 글로벌 CRIS 온디맨드 · US 리전 +10% · 캐시 쓰기 $1.25/M', 'https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html', 'cited'],
  ['Hy4', 'op', '770B / 49B', '1M', '35', '—', ['0.834', '0.042', '2.501'], 'list — TokenHub 프로모 12-31 까지 50% (실효 0.417/0.021/1.2505)', 'https://www.tencentcloud.com/document/product/1300/78937', 'cited'],
  ['GLM-5.3', 'op', '753B / 미공개', '1M', '32', 'Max', ['1.40', '0.26', '4.40'], '활성 카드 미공개(§1) · 캐시 저장 한시 무료 (Z.ai)', 'https://docs.z.ai/guides/overview/pricing', 'cited'],
  ['GLM-5.3-Flash', 'op', '320B / 18B', '1M', '28', 'Max', ['0.15', '0.03', '0.50'], '캐시 저장 한시 무료 (Z.ai)', 'https://docs.z.ai/guides/overview/pricing', 'cited'],
  ['Qwen3.8-Flash-Next', 'op', '180B / 6B', '256K', '28', '—', ['0.15', '0.03', '0.50'], '공식가 미발표 — 서드파티(Featherless) 관측가 †', 'https://openrouter.ai/qwen/qwen3.8-flash-next', 'unverified'],
  ['Qwen4 35B A3B', 'op', '57B / 3B', '1M', '25', 'Xhigh', ['0.06', '0.003', '0.36'], '캐시 히트는 implicit 기준 — explicit(생성 $0.625/히트 $0.05) 별도 산정', 'https://docs.qwencloud.com/developer-guides/getting-started/model-prices', 'cited'],
  ['Qwen3.8-27B', 'op', '27B / 27B', '1M', '20', 'Xhigh', ['0.50', '0.10', '3.00'], '캐시 히트는 implicit 기준 — explicit(생성 $0.625/히트 $0.05) 별도 산정', 'https://docs.qwencloud.com/developer-guides/getting-started/model-prices', 'cited'],
  ['Inkling 2 Mini', 'op', '26.4B / 5.4B', '1M', '20', '—', ['0.15', '0.015', '0.50'], 'Fireworks 호스팅가 — 제조사(Thinking Machines) 직접 가격표 아님 †', 'https://fireworks.ai/models/fireworks/inkling-2-mini', 'cited'],
];
export const COMPARE_NOTES = [
  'x축은 로그 눈금이다. 지수 스케일의 "배수"를 그대로 읽으면 과장된다 — Fable 과 GLM-5.3-Flash 의 차이는 53배 가격에 index +37 이고, 그 사이 Kimi·DeepSeek·Hy4 가 끼여 있다. 간격의 모양을 읽을 것.',
  'AA Intelligence Index 는 복합 지수다 — 작업 정답률이 아니고 (§6 의 모든 주의가 여기에도 적용), index 값의 크기가 그 자체로 체감 품질은 아니다. 이 페이지는 65 와 20 을 같은 표에 놓고 읽되 "3.25배 잘한다"고는 말하지 않는다.',
  'effort 라벨(Max·Xhigh)은 AA 에 표시된 각 모델의 자체 최고 설정 스냅숏이다 — 같은 모델도 예산 설정에 따라 다른 점수를 낸다 (§6·§9 의 교훈). DeepSeek 은 API alias 가 `deepseek-flash` 로 통합되었고 V4.1-Flash-1214 를 서빙한다.',
  '가격은 2026-12-16 공식 페이지 기준 입력/캐시/출력이다. 조건(피크 구간의 2×, Hy4 프로모 종료 12-31, Qwen implicit/explicit 캐시 이중 화폐)을 표에서 떼어내면 비교가 왜곡된다. † 표시는 제조사 외 호스팅 관측가.',
  '오픈웨이트 칸의 "총/활성"은 §1 지도와 같은 수치이며, 로컬로 돌릴 때의 실제 부담은 §5 계산기와 §9 스트리밍 토글이 답한다. API 가격은 편의(운영 전가)의 값이고, 로컬 원가는 하드웨어 감가+전기+운영 시간의 합이다 — 두 칸은 같은 화폐가 아니다.',
  '컨텍스트 열은 모델의 공개 컨텍스트 한도다. 프론티어 일부는 공식 수치가 확인되지 않아 "미공개"로 두었고, 가격 구간 임계값(≥272K 등)은 조건 열에만 둔다.',
];
export const COMPARE_LEGEND = [
  ['fr', '닫힌 프론티어 — API 호출만'],
  ['op', '오픈웨이트 — 가중치 다운로드 가능'],
];
