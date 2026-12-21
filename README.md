# 짝꿍문구

두 이름이 같은 AI 답변에 얼마나 자주 나올까요? 외식 브랜드, 한국 영화, 보드게임 중 한 주제를 골라 스티커 여섯 장을 세 쌍으로 묶습니다. 짝을 다시 누르면 풀립니다. 내 조합과 최고 조합을 영수증으로 번갈아 보고 친구에게 문제를 보낼 수 있습니다.

## 바로 실행

Node.js 24와 npm이 필요합니다.

```sh
npm ci
npm run dev
```

[로컬 연습판](http://127.0.0.1:4717)을 열거나 `npm run practice` 실행 후 `preview/index.html`을 직접 엽니다. 연습판은 규칙 설명을 위한 가상 수치를 사용합니다. 오프라인에서는 공유 링크 대신 이미지 저장을 사용하세요.

## 실제 데이터 빌드

[GenRank API 문서](https://www.genrank.com/data/api) · [출처: GenRank.com](https://www.genrank.com/ko-kr/contest)

`.env.local`에 `GENRANK_API_KEY`와 `SITE_URL`을 설정합니다. SITE_URL은 마지막 슬래시를 제외한 공개 HTTPS 주소이며 하위 경로도 가능합니다. 키는 빌드 과정에서만 사용합니다. 파일과 캐시를 공개하지 마세요.

```sh
npm run build
npm start
```

빌드 성공 시에만 `dist/`를 정적 호스팅에 배포합니다. 미리보기는 `preview/`에 따로 생성됩니다. 네트워크 지연, 키 오류, 측정 주 불일치, 데이터 부족 시 빌드를 중지합니다. 기존 공개본은 유지하고 다음 측정이 끝난 뒤 다시 빌드하세요. 정적 페이지는 방문자 기기에서 API를 호출하지 않습니다.

* `GET /api/v2/runs?language=ko`로 측정이 끝난 최근 주를 확인합니다.
* `GET /api/v2/categories/{key}/graph?language=ko&nodes=24&min_answers=1&domains=1`로 4주간의 공동 언급 횟수를 받습니다. 키는 `services-restaurant-brands`, `content-film-korean`, `products-baby-boardgames`입니다.
* 매 빌드에서 측정 주를 확인합니다. 같은 주의 문제는 로컬 `.cache/packs.json`에서 재사용합니다. 자동 갱신에는 주기적인 빌드와 재배포가 필요합니다.
* 전체 API 응답은 배포하지 않습니다. 각 판에 쓰이는 여섯 이름과 열다섯 쌍의 공동 언급 수만 보냅니다. 수치는 판매량이나 품질을 의미하지 않습니다.

## 채점과 도전장

공동 언급 답변 하나에 1점입니다. 같은 답변에 여러 쌍이 나오면 각 쌍에 점수를 줍니다. 이름 여섯 개를 겹치지 않게 둘씩 묶는 방법은 15가지입니다. 모든 경우를 비교하고 동점은 같은 등수로 처리합니다. 순위는 다른 이용자와 비교한 값이 아닙니다. 도전장에는 주제, 판 번호, 주차, 점수만 남고 계정이나 개인정보는 수집하지 않습니다. 친구끼리 쓰는 링크의 점수는 검증된 대회 기록으로 사용할 수 없습니다.

## 검증과 영상

`npm test`는 점수, 문제 생성, 캐시, 잘못된 응답 처리를 검사합니다. `npm run test:ui`는 Windows의 Chrome 또는 다른 운영체제에서 Playwright Chromium을 사용합니다. 필요한 경우 `npx playwright install chromium`을 실행합니다.

FFmpeg가 설치된 환경에서 `node scripts/demo.mjs --practice`는 연습판을, 실제 빌드 후 `node scripts/demo.mjs`는 출품판을 직접 실행해 플레이 과정을 MP4로 만듭니다. 시연 영상 저장 위치는 `showcase/`입니다.

## 제작 도구 및 권리

기획, 코드, SVG 캐릭터, 화면 문구, 테스트, 영상 자막과 합성 효과음 제작에 OpenAI Codex를 사용했습니다. Playwright로 로컬 게임을 실행하고 Sharp와 FFmpeg로 시연 영상을 제작합니다. 글꼴은 Black Han Sans 프로젝트의 [Black Han Sans](https://github.com/zesstype/Black-Han-Sans)를 사용합니다. 배포본의 `type/LICENSE`에 SIL Open Font License 원문을 포함합니다. GenRank.com의 공식 서비스와 구별되는 공모전 참가 작품입니다.
