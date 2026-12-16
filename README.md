# 로컬 LLM & 오픈웨이트 핸드북

발표용이 아닌 **공유용 단일 HTML 페이지**. 라이선스·메모리/속도 계산기·벤치마크 카탈로그·무검열·에이전트 하네스를
2026-12-15 검증 데이터로 담았다. `index.html` 한 파일로 어디서든 열린다 (외부 요청 0).

## 명령

```sh
node build.mjs                    # src/ → index.html (생성물)
node --test tests/calc.test.mjs   # 계산 코어 worked examples 검증
```

문장 윤문은 `humanize-korean` 플러그인(`/humanize`) — 편집 대상은 `src/`뿐(섹션 텍스트 노드 + data.js 문자열),
run 산출물(진단·게이트 JSON)은 `_workspace/` 에 남기고 추적하지 않는다.

## 구조

```
src/
  data.js      모든 콘텐츠의 단일 진실 공급원 (수치+출처+검증 상태 태그)
  calc.js      메모리/속도/양자화 공식 코어 (테스트: tests/calc.test.mjs)
  app.js       UI 배선 (concat 전역 참조, import 없음)
  styles.css
  sections/    섹션 HTML (파일명 순 = 문서 순)
build.mjs      단일 파일 인라이너
index.html     생성물 — 직접 편집 금지
_workspace/    윤문 run 산출물 — 추적 제외
```

## 데이터 규율

- 모든 수치에 `verified`(직접 원문) / `cited`(출처 문서 인용) / `approx`·`estimated`(추정) / `unverified` 상태 중 하나.
- 추정은 UI에서 배지로 노출 — 숨기면 버그.
- 계산기는 어떤 프리셋에서도 숫자를 멈추지 않는다: KV 공식이 다르면 weight-only + 사유 표시.
- 라이선스는 체크포인트별 확인이 원칙. 페이지 문구는 2026-12-15 기준.

## 기반

`why-local-llm`(발표용) 프로젝트의 리서치(raw/, 2026-12-15 접근)를 토대로 하되 별개로 유지·갱신한다.
라이선스 3건(gpt-oss/DeepSeek-V4.1-Flash/Kimi K3.1 Pro)과 하드웨어 사양은 HF/제조사 원문으로 직접 재확인.
