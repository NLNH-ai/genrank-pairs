# 짝꿍문구 · 빈자리 극장

**가족 영화를 세 편 고른다면, 세 번씩 나온 영화만 고르면 될까요?** 극한직업을 눌러 보세요. 국제시장을 더해도 불 켜진 자리는 그대로 세 개입니다. 두 영화가 똑같은 AI 답변 세 곳에 나왔거든요.

[빈자리 극장 열기](https://nlnh-ai.github.io/genrank-pairs/) · [91초 시연 영상](https://nlnh-ai.github.io/genrank-pairs/demo.mp4) · [공포 영화 두 편으로 도전](https://nlnh-ai.github.io/genrank-pairs/horror.html) · [기존 금지어 쪽지](https://nlnh-ai.github.io/genrank-pairs/film-card-0.html)

**로컬 실행**은 Node.js 22.13 이상에서 다음 두 줄이면 됩니다. [첫 화면](http://127.0.0.1:4717)에서 키나 로그인 없이 공개판과 같은 집계로 플레이합니다.

```sh
npm ci
npm run dev
```

### GenRank.com API가 문제를 만드는 과정

| 빌드 시 요청 | 게임에서 하는 일 |
| --- | --- |
| `GET /api/v2/runs?language=ko` | [완료된 측정 주](src/api.mjs)를 고릅니다. 공개판의 기준일은 2026년 12월 20일입니다. |
| `GET /api/v2/questions/{slug}/results?language=ko&week=YYYY-MM-DD` | [이번 주 질문 6개](scripts/matinee.mjs)와 [가족 영화의 지난 두 주](scripts/rewind.mjs)에서 추출한 이름으로 좌석, 겹침, 정답 조합, 3주 도전의 최고점을 계산합니다. |
| `GET /api/v2/categories/{key}/graph?language=ko&nodes=24&min_answers=1&domains=1` | 보너스 스티커 퍼즐의 짝과 점수를 공동 언급 횟수로 계산합니다. |

<img src="media/seats.png" width="232" alt="여섯 개의 빈 의자와 가족 영화 입장권"> <img src="media/seats-five.png" width="232" alt="빈도 상위 세 편의 5번 빈자리"> <img src="media/seats-six.png" width="232" alt="국제시장을 담보로 바꾸면 여섯 자리 만석">

## 5번 자리를 채우면 무슨 일이 생길까?

주말에 함께 볼 영화를 정할 때, 매번 비슷한 추천 목록이 돌아오면 첫 세 편부터 고르기 쉽습니다. 이 게임은 **다른 답변에만 등장한 선택지**를 찾아서 가족이 직접 투표할 세 편을 만듭니다.

1. [가족 영화](https://nlnh-ai.github.io/genrank-pairs/)에서 **많이 나온 세 편 골라 보기**를 누르세요. 각 세 번, 모두 아홉 번 나왔는데 여섯 답변 중 다섯 개만 채워집니다.
2. 국제시장을 다시 눌러 빼고 빈 5번 자리를 누르세요. 두 번 나온 담보가 표시됩니다. 담보를 넣으면 여섯 자리 모두 켜집니다.
3. 다시 고르기에서 이번엔 겹침 없이 만석을 만드세요. **3주 도전**을 누르면 같은 세 편으로 18자리에 도전할 수 있습니다. 3주간의 합이 가장 큰 조합을 찾으세요.
4. 만석이나 3주 최고점을 달성하면 **함께 투표하고 약속 잡기**를 누르세요. 폰 한 대를 돌려서 각자 하나를 고릅니다. 이전 선택은 가려집니다. 두 표부터 마감할 수 있고 동점이면 공동 1위 중에서 상의해 정합니다.
5. 한국 시간으로 미래 시각을 입력하세요. 약속 문구를 복사하거나 `.ics` 파일을 받아 캘린더에서 열 수 있습니다. 누구에게도 자동으로 전송되지 않습니다.

<img src="media/seats-ballot.png" width="232" alt="가족 투표 시작"> <img src="media/seats-winner.png" width="232" alt="동점 협의로 기적을 정한 뒤 일정 파일 저장"> <img src="media/seats-horror.png" width="232" alt="공포 영화에서 곡성이 채운 다섯 자리">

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

## 빌드와 보관 범위

- `npm run dev`는 [기존 금지어 쪽지와 보너스 게임 집계](examples/published.json)도 함께 읽어 `showcase/offline`을 만듭니다. 플레이 중에 외부 API를 호출하지 않습니다.
- 최신 주를 조회하려면 Git에서 제외한 `.env.local`에 본인의 `GENRANK_API_KEY`를 설정하고 `npm run live`, `node scripts/serve.mjs live` 순으로 실행합니다. 예시와 같은 주는 공개 집계를 재사용합니다. 외부 조회 주소는 `https://www.genrank.com`입니다.
- 정적 배포는 `SITE_URL`에 실제 HTTPS 기본 주소를 지정하고 `npm run build`로 `dist/`를 만듭니다. 새 주에 응답 수나 구성이 달라지면 성립하는 문제만 만듭니다. 이전 주가 필요한데 자료를 검증하지 못하면 빌드를 중단합니다. 웹에서는 [갱신 상태](public/health.mjs)를 확인하며 오류가 나도 이미 열린 판은 유지합니다.
- 공개 파일에 API 키와 답변 원문을 넣지 않습니다. 극장에서는 주차별 만석 여부만 브라우저에 남깁니다. 투표는 창을 닫으면 사라집니다. 초대 링크에는 주차와 고른 후보 번호, 3주 모드 여부가 들어가며 새 주로 교체되면 새 판이 열립니다.
- [금지어 쪽지](https://nlnh-ai.github.io/genrank-pairs/film-card-0.html)에서는 힌트로 쪽지를 주고받고 다음 날 복습할 수 있습니다. [질문 지우개](https://nlnh-ai.github.io/genrank-pairs/eraser.html)와 [스티커](https://nlnh-ai.github.io/genrank-pairs/sticker.html)도 기존 주소에서 열립니다.

## 테스트와 시연

`npm test`로 단위 테스트를, `npm run test:offline`으로 71개 공개 경로를 검사합니다. 이어서 Windows의 Chrome 또는 Playwright Chromium으로 `node tests/theater-ui.mjs`를 실행하면 320·390·1366px에서 좌석, 세 주 점수, 초대 링크, 동점 없는 투표, 한국 시간 일정 파일과 이전 링크를 확인합니다. `--dist`를 붙이면 배포용 폴더를 검사합니다.

[시연 영상](media/demo.mp4)은 실제 Chrome 모바일 화면을 390×844, 픽셀 배율 2로 기록했습니다. [19초](https://nlnh-ai.github.io/genrank-pairs/demo.mp4#t=19)에 5번을 누르고, [40초](https://nlnh-ai.github.io/genrank-pairs/demo.mp4#t=40)에 후보 조건을 바꿔 검산하고, [53초](https://nlnh-ai.github.io/genrank-pairs/demo.mp4#t=53)에 3주 도전, [66초](https://nlnh-ai.github.io/genrank-pairs/demo.mp4#t=66)에 투표와 동점 결정을 시연합니다. 일정 예시는 시연 브라우저 시각을 2026년 12월 23일로 설정했습니다. 배포 빌드와 FFmpeg·FFprobe가 있으면 `node scripts/demo.mjs`로 같은 주차의 영상을 재현할 수 있습니다. `--publish`로 저장소에 복사한 뒤 다시 빌드하면 공개본에 반영됩니다.

## 제작 도구와 출처

데이터는 [GenRank.com](https://www.genrank.com/ko-kr/)에서 가져왔습니다. 기획과 분석, 코드, CSS 좌석과 커튼, 화면 문구, 테스트와 영상 자막 제작에 OpenAI Codex를 사용했습니다. esbuild로 번들하고 Playwright로 Chrome을 조작해 Sharp와 FFmpeg로 무음 시연 영상을 편집했습니다. [Black Han Sans](https://github.com/zesstype/Black-Han-Sans)의 SIL Open Font License 원문은 배포본의 `type/LICENSE`에 들어 있습니다. 짝꿍문구는 독립 공모전 참가작입니다.
