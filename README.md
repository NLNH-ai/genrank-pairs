# 짝꿍문구 · 빈자리 극장

**지난주에 여섯 자리를 가득 채운 영화 세 편이 이번 주엔 세 자리만 채웠습니다.** 가족이 고른 영화 한 편을 기억해 두고 다음 주에는 어느 후보를 바꿔야 다시 만석이 될지 함께 풀어 보는 게임입니다.

[지금 플레이하기](https://nlnh-ai.github.io/genrank-pairs/) · [지난주 실측판부터 시작](https://nlnh-ai.github.io/genrank-pairs/previous-family.html) · [81초 모바일 시연](https://nlnh-ai.github.io/genrank-pairs/demo.mp4) · [금지어 쪽지](https://nlnh-ai.github.io/genrank-pairs/film-card-0.html)

**로컬 실행**은 Node.js 22.13 이상에서 다음 두 줄이면 됩니다. [첫 화면](http://127.0.0.1:4717)에서 키나 로그인 없이 공개판과 같은 집계로 플레이합니다.

```sh
npm ci
npm run dev
```

### GenRank.com API가 문제를 만드는 과정

| 빌드 시 요청 | 게임에서 하는 일 |
| --- | --- |
| `GET /api/v2/runs?language=ko` | [완료된 측정 주](src/api.mjs)를 고릅니다. 공개판의 기준일은 2026년 12월 20일입니다. |
| `GET /api/v2/questions/{slug}/results?language=ko&week=YYYY-MM-DD` | [이번 주 질문 6개](scripts/matinee.mjs)와 [가족 영화의 지난 두 주](scripts/rewind.mjs)에서 추출한 이름으로 좌석과 3주 최고점을 정합니다. [주간 갱신](scripts/weekly-feed.mjs)은 같은 경로로 가족 영화·공포 영화의 다음 주 등장 횟수를 계산합니다. |
| `GET /api/v2/categories/{key}/graph?language=ko&nodes=24&min_answers=1&domains=1` | 보너스 스티커 퍼즐의 짝과 점수를 공동 언급 횟수로 계산합니다. |


<img src="media/family-previous.png" width="232" alt="12월 13일 주의 상위 세 편으로 여섯 좌석을 채운 화면"> <img src="media/family-change.png" width="232" alt="저장한 극한직업이 등장한 답변이 4개에서 3개로 변한 모습"> <img src="media/family-restore.png" width="232" alt="같은 세 편을 다시 불러오니 세 자리만 켜짐">

## 다음 주까지 기다리지 않고 두 주를 플레이하는 방법

1. 첫 화면에서 **지난주부터 해보기**를 누르세요. 2026년 12월 13일 시작 주의 [가족 영화 질문](https://www.genrank.com/ko-kr/q/film-korean-best-general-6)으로 돌아갑니다. 의자 하나가 AI 답변 하나입니다.
2. **많이 나온 세 편 골라 보기**를 누르세요. 수상한 그녀·극한직업·국제시장은 각각 4번 나왔고, 함께 고르면 여섯 답변 모두에 적어도 한 편이 등장합니다.
3. **함께 투표하고 약속 잡기**에서 폰 한 대를 돌려 투표하세요. 두 표부터 마감할 수 있고 동점이면 공동 1위끼리 상의해 정합니다. 영상에서는 두 사람이 극한직업을 선택합니다.
4. **가족 기록 보기**를 누르세요. 같은 질문의 12월 20일 시작 주에서 극한직업은 4/6에서 3/6으로 바뀝니다. 화면을 닫았다가 같은 브라우저에서 열어도 기록이 남습니다.
5. **12/20 주에 다시 맞추기**를 누르면 세 영화가 2·4·6번 답변에만 몰립니다. 극한직업을 남기고 국제시장을 마당을 나온 암탉으로, 수상한 그녀를 담보로 교체해 보세요. 3자리에서 5자리, 다시 6자리가 됩니다.
6. 다음 영화로 담보를 고르면 12월 27일 시작 주의 실제 측정을 기다립니다. 비교할 수요일의 확인 일정을 파일로 받아 캘린더에 넣을 수 있습니다. 주소를 다시 열면 선택한 영화가 몇 번 등장했는지 표시됩니다. **본 영화로 표시**한 작품은 다른 후보 목록에서 빠집니다.

| 동일한 세 제목 | 12/13 주 | 12/20 주 |
| --- | ---: | ---: |
| 수상한 그녀 | 4/6 | 2/6 |
| 극한직업 | 4/6 | 3/6 |
| 국제시장 | 4/6 | 3/6 |
| 세 편 중 하나 이상 등장한 서로 다른 답변 | **6/6** | **3/6** |

같은 영화의 변화와 **조합 전체의 변화**는 다릅니다. 이번 주에 극한직업과 국제시장은 등장한 세 답변이 같고, 수상한 그녀가 나온 두 답변도 그 안에 있습니다. 이 차이를 [두 주의 집계](examples/archive.json)와 [재방문 테스트](tests/family-ui.mjs)에서 검산할 수 있습니다. 예시 투표는 시연용 선택이며 각 주의 등장 횟수는 GenRank.com 실측입니다.

<img src="media/family-saved.png" width="232" alt="득표 결과와 기기에 저장한 영화 티켓"> <img src="media/family-waiting.png" width="232" alt="12월 27일 주 실측 대기와 캘린더 확인 일정"> <img src="media/family-history.png" width="232" alt="다시 방문해 확인한 두 주의 선택">

## 한 손으로 플레이하기

화면 폭이 750px 이하이면 좌석과 후보를 위아래로 배치하고, 고른 제목과 점수가 후보 목록 위에 붙습니다. 제목을 터치해 선택을 취소할 수 있습니다. 작품을 하나 고른 뒤부터 다른 입장권 오른쪽에 표시되는 **+자리**는 그 영화를 추가하면 새로 켜질 답변 수입니다. 아무 자리나 누르면 거기에 등장한 영화만 강조됩니다. 화면 높이가 699px 이하일 때는 극장과 안내문 여백을 줄입니다. 데스크톱에서는 왼쪽 좌석을 고정하고 오른쪽에 후보를 놓습니다.

## 한 주의 정답이 세 주의 정답도 될까?

[가족 영화 질문](https://www.genrank.com/ko-kr/q/film-korean-best-general-6)에 대한 GenRank.com 한국어 측정입니다. 12월 20일 시작 주의 후보 8편을 고정하고, 같은 질문과 같은 제목을 앞선 두 주에서 찾았습니다. 한 주에 정상 답변 6개입니다.

| 세 편을 택한 기준 | 고정한 제목 | 12/20 | 12/13 | 12/06 | 합계 |
| --- | --- | ---: | ---: | ---: | ---: |
| 12/20 등장 횟수 상위 | 마당을 나온 암탉 · 극한직업 · 국제시장 | 5 | 5 | 6 | 16 |
| [12/20 겹침 없이 만석](https://nlnh-ai.github.io/genrank-pairs/#week=2026-12-20&pick=3.5.7) | 완득이 · 기적 · 담보 | **6** | 2 | 2 | 10 |
| [3주 합계 단독 최고](https://nlnh-ai.github.io/genrank-pairs/#week=2026-12-20&pick=0.1.7&span=3) | 마당을 나온 암탉 · 극한직업 · 담보 | **6** | 5 | 6 | **17** |

완득이·기적·담보는 12월 20일 주에 각각 1·2번, 3·4번, 5·6번을 채웁니다. 앞선 두 주에는 기적과 담보가 매주 단 하나의 같은 답변에 등장했습니다. **한 주의 빈틈을 메우는 선택과 여러 주에 걸쳐 자주 나타나는 선택이 갈립니다.** 3주 도전은 8편 안에서 56개 조합을 모두 비교한 결과입니다. 각 주의 좌석 번호는 해당 주 안에서만 유효합니다.

<img src="media/seats-perfect.png" width="232" alt="세 작품이 서로 다른 두 자리씩을 채움"> <img src="media/seats-ten.png" width="232" alt="주별 6 2 2 합계 10"> <img src="media/seats-best.png" width="232" alt="3주 최고 17점">

### 담보가 꼭 필요하다는 결론은 언제 깨질까?

| 가족 영화의 후보 기준 | 세 편 조합 수 | 만석 | 담보가 들어간 만석 | 겹침 없이 만석 |
| --- | ---: | ---: | ---: | ---: |
| 답변 2개 이상에서 등장한 8편 | 56 | 3 | 3 | 1 |
| 한 번 등장한 작품까지 33편 | 5,456 | 19 | 3 | 1 |

후보를 늘리면 담보 없이도 만석이 되는 조합이 16개 생깁니다. 그래도 겹침 없는 만석은 여전히 한 조합입니다. **56개 조합의 비밀**을 누르면 두 조건을 비교할 수 있습니다.

## 여섯 판의 검산표

| 문제 | 선택 | 후보 수 | 전체 조합 | 만석 | 겹침 없이 만석 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [가족 영화](https://nlnh-ai.github.io/genrank-pairs/) | 3 | 8 | 56 | 3 | 1 |
| [공포 영화](https://nlnh-ai.github.io/genrank-pairs/horror.html) | 2 | 8 | 28 | 11 | 0 |
| [가족 보드게임](https://nlnh-ai.github.io/genrank-pairs/board.html) | 3 | 8 | 56 | 10 | 1 |
| [초등 보드게임](https://nlnh-ai.github.io/genrank-pairs/school.html) | 2 | 7 | 21 | 1 | 0 |
| [다섯 살 보드게임](https://nlnh-ai.github.io/genrank-pairs/five.html) | 3 | 6 | 20 | 2 | 0 |
| [두뇌 보드게임](https://nlnh-ai.github.io/genrank-pairs/brain.html) | 2 | 9 | 36 | 9 | 1 |

- **표본**은 기존 영화·보드게임 16문항에서 골라 둔 6개 질문입니다. 12월 20일 주 36개 답변과 과거 가족 영화 12개 답변을 사용합니다. 전체 AI나 이용자를 대표하지 않습니다. 등장 여부는 추출 이름의 정확한 일치로 판단해 동명 작품이나 표기 차이가 결과에 영향을 줄 수 있습니다.
- **한 자리**는 이름이 추출된 정상 답변 하나입니다. 같은 이름이 한 답변에 두 번 나와도 한 번으로 처리합니다. 이름별로 여섯 자리의 등장 여부를 비트로 저장합니다. [판정 함수](src/matinee.mjs)는 선택작들의 합집합 크기를 세고, 등장 횟수 합에서 그 값을 빼 겹침을 구합니다.
- **검산**은 선택 순서를 무시합니다. 여섯 판에서 두 답변 이상 등장한 후보로 217개, 한 번 나온 이름까지 넣어 18,300개 조합을 각각 셌습니다. 3주 합계는 주별 점수를 더합니다. 이는 과거 기록을 재생한 결과입니다. 실제 관객 선호나 작품 품질, 가족 적합성, 이후 주의 성적을 예측하지 않습니다.
- **재현 범위**는 [게임판](examples/matinee.json)과 [과거 두 주](examples/rewind.json)의 파생 집계입니다. 한 번 등장한 이름은 개별 공개하지 않아 확대 조건의 재계산에는 원자료가 필요합니다. [단위 테스트](tests/matinee.test.mjs)에서 기본 조합은 공개 좌석표를 풀어 다시 계산합니다.

## 다음 주 갱신과 개인 기록

- [가족 기록](src/family.mjs)은 날짜, 영화 주제, 선택한 이름, 후보 조합과 등장 횟수, 관람 표시를 같은 브라우저에 최근 24건까지 보관합니다. 개별 표나 약속 시각은 저장하지 않습니다. 기록 하나씩 삭제할 수 있습니다. 브라우저 데이터를 지우거나 다른 기기에서 열면 동기화되지 않습니다. 저장 차단 시에도 투표와 일정 기능은 계속됩니다.
- [공개 집계 파일](https://nlnh-ai.github.io/genrank-pairs/weekly.txt)은 모든 방문자에게 동일합니다. 제목마다 등장한 **서로 다른 답변 수**만 기록합니다. 방문자의 선택은 브라우저 안에서 이 파일과 대조합니다. 정확히 7일 뒤의 측정과 가장 최근 측정을 구분합니다. 확인한 답변에 제목이 없으면 0회, 자료가 불충분하면 대기 또는 비교 불가로 표시합니다.
- [주간 실행기](scripts/weekly.mjs)는 완료된 한국어 측정 중 아직 없는 주를 조회합니다. 같은 질문 문구와 서로 다른 정상 응답 6개가 확인된 주제만 반영합니다. 최대 12주를 유지합니다. 최신 추천에서 본 작품을 제외한 다음 후보를 저장해 이후 주에도 비교할 수 있습니다.
- 비교 자료와 새 추천 목록은 독립적으로 갱신합니다. 재현용 퍼즐과 세 주 도전은 배포 시점 자료를 유지합니다. 다음 측정이 아직 없거나 불러오지 못하면 기존 판을 계속 풀 수 있습니다. [검증 조건](scripts/archive.mjs)과 [갱신 테스트](tests/weekly.test.mjs)를 참고하세요.
- 로컬에서 `GENRANK_API_KEY`를 Git 제외 파일 `.env.local`에 넣고 `npm run weekly:check`로 확인합니다. `npm run weekly:publish`는 원본 저장소의 게시 권한이 있는 운영 환경에서 바뀐 `weekly.txt`만 `gh-pages`에 반영합니다. 기존 페이지, 재심사와 응모 정보는 건드리지 않습니다. 갱신에는 PC의 로그인 세션, 인터넷, Git 자격 증명이 필요합니다.

## 빌드와 검증

- `npm run dev`는 [공개 집계](examples/published.json)와 주차별 파일을 읽어 `showcase/offline`을 만듭니다. 브라우저는 같은 출처의 파일만 요청합니다. 키와 AI 답변 원문은 공개하지 않습니다.
- 최신 자료로 전체 판을 새로 만들 때는 `npm run live` 다음 `node scripts/serve.mjs live`를 실행합니다. 정적 배포는 `SITE_URL`에 공개 HTTPS 기본 주소를 지정하고 `npm run build`로 `dist/`를 만듭니다. 배포 전 원격의 주간 자료가 더 최신이면 해당 이력을 유지하세요. 갱신 시점에 따라 풀 수 있는 문제가 달라질 수 있습니다.
- `npm test`로 단위 테스트를, `npm run test:offline`으로 72개 경로를 검사합니다. 이어서 `node tests/family-ui.mjs`와 `node tests/theater-ui.mjs`로 Chrome 320·390·1366px에서 저장, 복원, 삭제, 일정 파일, 저장 차단, 이전 링크를 검사합니다. 미래 주차 검증은 테스트에서만 모의 자료를 사용합니다.
- [시연 영상](media/demo.mp4)은 390×844 Chrome 화면을 픽셀 배율 2로 기록했습니다. [14초](https://nlnh-ai.github.io/genrank-pairs/demo.mp4#t=14)에 투표, [26초](https://nlnh-ai.github.io/genrank-pairs/demo.mp4#t=26)에 4→3회, [34초](https://nlnh-ai.github.io/genrank-pairs/demo.mp4#t=34)에 6→3칸, [51초](https://nlnh-ai.github.io/genrank-pairs/demo.mp4#t=51)에 새 만석, [62초](https://nlnh-ai.github.io/genrank-pairs/demo.mp4#t=62)에 다음 주 대기와 확인 일정을 볼 수 있습니다. 12월 20일 주 빌드에서 FFmpeg와 FFprobe 설치 후 `node scripts/demo.mjs --publish`로 제작하고 다시 빌드합니다. 실제로 날짜가 지난 일정 버튼은 표시하지 않습니다.

## 제작 도구와 출처

데이터는 [GenRank.com](https://www.genrank.com/ko-kr/)에서 가져왔습니다. 기획과 분석, 코드, CSS 좌석과 커튼, SVG 팝콘 캐릭터, 화면 문구, 테스트와 영상 자막 제작에 OpenAI Codex를 사용했습니다. esbuild로 번들하고 Playwright로 Chrome을 조작해 Sharp와 FFmpeg로 무음 시연 영상을 편집했습니다. [Black Han Sans](https://github.com/zesstype/Black-Han-Sans)의 SIL Open Font License 원문은 배포본의 `type/LICENSE`에 들어 있습니다. 짝꿍문구는 독립 공모전 참가작입니다.
