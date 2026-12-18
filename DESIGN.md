# 로컬 LLM 핸드북 — 페이지 설계 브리프

## 산출물
`index.html` **단일 파일** (CSS/JS 인라인, 외부 요청 0개 — file:// 로 열리고 메일로 보낸다).
빌드: `node build.mjs` 가 `src/sections/*.html`(문서 순서대로) + `src/styles.css` + `src/data.js`,`src/calc.js`,`src/app.js`(하나의 인라인 `<script type="module">` 로 concat) 를 `index.html` 에 합친다. 원본 편집은 `src/` 에서만.

## 페이지 성격
발표 자료가 아니라 **공유용 레퍼런스**. 스크롤로 읽는 한 장. 한국어.
톤: 정확하고 담백하게, 수치에는 출처·날짜·추정 여부를 붙인다. 과장 형용사 금지.

## 섹션 구조 (좌측 고정 TOC + 스크롤 스파이)

1. **HERO** — 제목/태그라인(`META`), as-of 날짜, "이 페이지의 주요 수치는 검증 상태를 태그로 표기" 선언.
   4개 `WHY_LOCAL` 카드를 한 줄 요약으로.
2. **§1 오픈웨이트 지도** — `MODELS` 테이블: 이름/개발사/파라미터(총|활성)/컨텍스트/라이선스/가늠.
   tier 배지 A(소비자)/B(워크스테이션)/C(서버). 활성 파라미터 강조 시각화 (MoE 는 총량 대비 활성 바).
3. **§2 라이선스** — `LICENSES` 카드 그리드 + `LICENSE_MISCONCEPTIONS` "흔한 오해" 줄.
   상태 배지: verified(직접 확인)/cited(공식 런칭포스트)/unverified(체크 필요). 각 카드에 src 링크.
4. **§3 양자화** — `QUANT_WHY` + `QUANT_FORMULA` 산식·기호표 + worked example + quant 사다리 (`QUANT_LADDER`, Unsloth UD v3.1 — MoE 크기 vs BF16 top-1 일치율) + 같은 9점의 KLD 산점도(로그 축, `QUANT_LADDER.kld/kldYLabel/kldCaption`) + KLD 정의·산식 (`KLD_INTRO`·`KLD_FORMULA`) + KLD vs top-1 비교표 (`KLD_VS_TOP1`) + 방법 각주 (`KLD_METHOD`) + 메커니즘 4 (`QUANT_HOW`) + 함정 5 (`QUANT_TRAPS`).
5. **§4 KV 캐시** — `KV_WHY` + `KV_CHEATSHEET` 공식표 + `KV_WORKED` 3카드(config 실측/추정 배지) + `KV_RUNTIME` 메커니즘표 + 프로덕션 사례 "MFlashKV: KV 를 NVMe SSD 에" (`MFLASH_INTRO`·`MFLASH_HOW` 4카드·`MFLASH_NUMBERS` 상태 컬럼 표·`MFLASH_WARN`·`MFLASH_SRC` — arXiv 2612.09588 / 공식 블로그 / GitHub MIT, 2026-12-16 접근) + `KV_CONTEXT`, 서브섹션 "MoE — 계산 ≠ 저장, 숫자 3 갈래" — 리드 ①들어가나(저장) ②얼마나 빨리(대역폭) ③모자라면 어떻게(엔진) 순서 (`MOE_NOTES`), ②표 = 활성 하한 (`MOE_ACTIVE_BYTES`), ③표 = 엔진별 오프로드 엔진/실제(implemented·함정·미확인·특수 배지)/경로·스위치/실증 4열 + `MOE_OFFLOAD_NOTE`.
6. **§5 메모리 & 속도 계산기** (핵심 인터랙티브) — 아래 계약. §3 가중치 산식과 §4 KV 산식을 한 화면에서 합친다. n-gram 테이블 모델(qwen3.8-flash-next / qwen4-35b-a3b / deepseek-v4.1-flash)은 SSD 스트리밍 토글로 테이블을 상주 가중치에서 제외.
7. **§6 벤치마크** — `BENCHMARKS` 카탈로그: 도메인 필터 칩 + 검색. 각 카드는 "무엇을 재나/채점/로컬 기대범위/프런티어/주의".
   `BM_HOW_TO_READ` 6개 리딩 규칙 박스, `AA_SERVING_METRICS` 로 품질-속도-가격 3축 다이어그램(삼각형 SVG).
   LMArena Elo ≠ 백분율 강조.
8. **§7 응답 속도 읽기** — `RESPONSE_METRICS` 용어표 + `METRICS_HOWTO` + `SPEC_DECODE_NOTES` 카드 + `APPLE_BENCH`. (§6 벤치마크 바로 뒤 — 카탈로그를 읽기 전에 구간·조건 읽는 법.)
9. **§8 무검열 & 에이전트 하네스** — `UNCENSORED_METHODS` 4개 카드 (공식 수식 렌더: x′ = x − r̂(r̂ᵀx), W′ = W − r̂r̂ᵀW, x′ = x + αv — r̂/ᵀ 는 `glyphFix` 로 마크업 전환, 합쳐 문자 폰트 의존 금지) +
   `HARNESS_LOOP` 루프 다이어그램 (SVG 6스텝 순환) + "왜 루프 안에서는 거절이 다른 문제인가" (`HARNESS_UNCENSORED_WHY`) +
   `HARNESS_TABLE` 하네스 비교 + `TOOL_FORMATS` + `HERETIC_CASE` 사례 카드(교정·verified 배지).
   하이라이트 한 줄: "모델은 제안하고, 하네스가 실행을 결정한다."
10. **§9 루프형 추론** — `LOOPED_DEFS` 3갈래표 + `LOOPED_CASE` 앵커 카드(체크리스트·caveat·§1/§5 크로스링크) + `INKLING_ARCH` 아키텍처 해부표(카드 원문 verified + calc 공식 도출 approx 구분) + `INKLING_LOOP` 루프 산식(저장 불변/깊이 ×2/읽기 ×1.6 표 + 24→48 레이어 스트립 SVG + "배수는 깊이지 가중치가 아니다" 케벳) + `LOOPED_LINEAGE`(arXiv 링크) + `LOOPED_NOTES`.
11. **§10 실행 환경** — `ENGINE_BACKENDS` 엔진×백엔드 매트릭스(★ 등급, 백엔드 간 동급 아님) + `BACKEND_NOTES` 백엔드 4계보 카드(Metal/CUDA/ROCm/Vulkan 의 정체와 실전 주의) + `STRATA` 생태계(자가 보고 배지) + `STRATA_EXAMPLE` qfn 작동 예(계층 흐름 SVG·메모리 계층표·최저/권장/최저실험 사양·구동 가능 모델 + 12GB VRAM/32GB DRAM 기동 컬럼·얻는 것/잃는 것 2열 — 수치는 calc.js 공식 도출, Strata 실측 아님).
12. **§11 프론티어 vs 오픈웨이트 — 품질의 가격** — 품질-가격 산점도(`COMPARE_POINTS`: x = 호스티드 입력가 로그축, y = AA Intelligence Index v5.0.2, 사이드 2색 — 닫힌 프론티어 `--warn` / 오픈웨이트 `--accent`, 좌표 충돌 점은 anchor/dy 분산 + 겹친 점은 링 마커) + 8열 비교표(`COMPARE_ROWS`: 모델·구분·총/활성·컨텍스트·AA·effort·$입/캐시/출·조건, 행별 조건과 출처 링크와 검증 배지) + 읽는 법(`COMPARE_NOTES`: 로그축 읽기, index≠정답률 §6, effort 스냅숏, 조건 화폐, 로컬 원가≠API 화폐) + `CLOUD_PRICES` 14행 풀 스냅 (왜 로컬의 경제학 — §10 에서 이관). 오픈웨이트 10종은 §1 지도의 상위권 대표, 스펙은 §1 과 같은 `MODELS` 수치에서 인용.
13. **§12 부록 — 용어 지도** — 흐름 7칩 스트립 + 통과 4단계 + 표 4장 + 함정 + owner 하이라이트 한 문장.
14. **푸터** — as-of, 검증 상태 범례, 원 프로젝트 why-local-llm 각색 고지, 주요 출처.

## 공통 UI 계약 (반응형 · 테마)

- **가로 스크롤 affordance**: `app.js` `overflowMarks` 가 `.table-wrap`/SVG plot 중 실제로 오버플로인 것에만 `data-ovx=start|mid|end` 를 부여하고 스크롤/리사이즈에 갱신. CSS 는 상태별 방향 mask 페이드(34px) + ≤560px에서 "← 좌우로 밀어 보기 →" 힌트(`::before`, sticky left)를 켠다 — 오버플로 없는 표에는 아무것도 뜨지 않는다.
- **우선 열**: `data-ovx` 안의 `th[scope=row]` 는 sticky-left (`--bg` 배경 + inset hairline 구분선), hover/.calc-out 배경 매칭 오버라이드 유지. thead 첫 칸은 top+left 동시 고정.
- **터치**: ≤560px 에서 토목 링크/토글 36px, 칩 32px, 입력 38px, 체크박스 22px, disclosure 32px. 표 안 배지·static 칩(장식)은 제외.
- **SVG 가독성**: tick 11px, 포인트 라벨 11.5px — `#cmp-plot` 은 폰트 확대 후 라벨 겹침 0·경계 이탈 0 을 QA로 재확인하는 조건부 (필요 시 anchor/dy만 미세조정, `COMPARE_POINTS` 좌표값 불변).
- **라이트 대비**: 상태색/강조색은 wash 위 4.5:1 을 넘기도록 `:root[data-theme="light"]` 팔레트에서 어둡게 (AA, `#0550ae` 계열 — 인쇄 팔레트 기준). 다크는 토글 시에만 변화, light 변수 조정은 light에만 영향. computed 대비 측정(ancestor 합성) 68샘플 min 5.27 통과로 검증.
- **초광폭**: ≥1560px main/hero 1440px, 라이선스·벤치 카드 3열. 읽기줄 길이는 `92ch` 상한이 이미 방어.


## §5 계산기 인터랙션 계약 (최우선 품질)

입력:
- **모델 프리셋** `MODELS` 전체 + "직접 입력". 선택 시 파라미터/양자화 기본값/KV 서술자 자동 반영.
  각 프리셋 옆에 small label: 어텐션 종류(GQA/MLA/SWA/flat)와 검증 상태. `kv: null` 모델(GLM-5.3, Hy4)은
  weight-only 로 동작하고 "KV 치수 미확인 — weight-only" 배지.
- **양자화**: bits 셀렉트(2/3/4/5/6/8/16 명목 bits + GGUF 실효 bpw optgroup) + GGUF 사다리 quick-chip (클릭 시 실효 bpw 적용).
- **하드웨어 프리셋** `HARDWARE` 전체 + 직접 입력. 선택 시 가용 RAM = memGB × usablePct 자동, 대역폭 자동.
  `bwNote` 있으면 대역폭 입력 옆에 ⚠ 툴팁 ("공식 사양 아님 — 통상 보고치").
- 컨텍스트 토큰 슬라이더 (1K~1M 로그), 배치, KV 바이트, 오버헤드.

출력 (항상 숫자 — 구버전처럼 멈추지 않는다):
- Weight / KV / 합계 GB+GiB, 구성 비율 스택 바.
- 판정 배지: fits/tight/exceeds + 여유 GB. 하드웨어 대비 게이지 (usage bar).
- **KV 토큰당 바이트** + 포뮬라 문자열 (calc.js 의 `kvFormula`) + `estimated` 면 "추정" 배지.
- **속도**: 디코드 상한 tok/s (`speedCeiling`) + "통상 상한의 55–80%" 밴드. MoE 프리셋은 활성 파라미터로 계산한 것임을 명시.
- KV 미계산 시에도 weight-only 수치를 내고 이유를 경고 줄에.

구현: `app.js` 는 `data.js`/`calc.js` 를 import 하지 않고 concat 전역(`MODELS`, `HARDWARE`, `memoryEstimate`, ...) 참조.
모든 입력 변경 → 즉시 재계산. 오류 상태 UI: 비어있음/NaN 금지, calc 가 거부하면 경고로.

## 시각 방향
- 터미널/엔지니어링 저널 무드. 다크 기본 + 라이트 토글 (localStorage).
- 시스템 폰트 스택 + mono (수치). accent 1색 + 상태색(fits=초록/tight=호박/exceeds=빨강).
- 표·카드 밀도 있게. 불필요한 그라디언트/글래스무시 금지. SVG 다이어그램은 인라인.
- 인쇄 CSS 기본 제공. `prefers-reduced-motion` 존중.
- 접근성: 라벨 있는 폼, aria-live 결과, 배지는 텍스트+색.

## 절대 금지
- data.js 에 없는 숫자를 발명하지 말 것. "예시"는 예시라고 쓴다.
- 외부 폰트/CDN/analytics 요청.
- build 없이 index.html 직접 편집.
- 인용부호는 ASCII 직서(") 유지 — data.js 관례. 윤문·교정 중 곡서(" ")로 바꾸지 말 것.
