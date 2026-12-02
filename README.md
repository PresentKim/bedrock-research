# Bedrock 개발 위키

마인크래프트 배드락 에디션의 JSON UI, Ore UI, 서버 화면(폼), Script API, 애드온 콘텐츠, 렌더링, 서버·프로토콜, 도구를 한국어로 정리한 Docusaurus 위키의 공개용 사본이다. "어디를 보라"는 참조 대신 필요한 내용을 본문에 옮기고 출처와 라이선스를 페이지마다 적었다. 시작 페이지는 [docs/index.mdx](./docs/index.mdx)이고 독자별 읽는 순서가 있다.

공개하기 어려운 출처는 출처 id `private-research`("비공개 조사") 하나로 묶었고, 그 자료에 기대던 문장은 일반 표현으로 고쳤다. 사이트는 저장소 루트에 있다(`package.json`이 루트에 있고 `wiki/` 폴더는 없다).

## 실행

Node 22 이상이 필요하다.

```bash
npm ci
npm start            # 개발 서버 (출처 레지스트리 병합과 출처 목록 생성 후 실행)
npm run build        # 정적 사이트 빌드. 깨진 링크가 있으면 실패한다
npm run check        # frontmatter, 출처 id, 링크, 라이선스, MDX 검사
npm test             # 검사·생성 스크립트 단위 시험
```

`npm run check`의 ERR은 실패, WARN은 출력만 한다. 새 검사의 수준은 `scripts/check.mjs` 맨 위 `SEVERITY`에서 검사 이름마다 `'warn'`이나 `'error'`로 정한다. 문서를 다 고친 검사는 `'error'`로 올린다.

| 검사 이름 | 보는 것 |
| --- | --- |
| `marker-legend` | 한국어 `{…}` 표기의 각 항목이 `docs/index.mdx` "검증 수준 표기" 표에 있는지(`{코드, 추론}`처럼 묶은 것은 항목마다) |
| `marker-bracket` | `[실측]`처럼 대괄호로 쓴 검증 수준 표기 |
| `inline-source` | 본문 `(출처: id)`의 id(또는 출처 제목)가 `sources/*.json`과 그 페이지 frontmatter `sources`에 있는지 |
| `sidebar-position` | 같은 폴더 안에서 겹치는 `sidebar_position`(하위 폴더의 `_category_.json` 위치 포함) |
| `orphan-page` | 다른 페이지에서 들어오는 링크가 없는 페이지(시작 페이지와 출처 목록 제외) |
| `count-claim` | `## 제목 (N개)` 아래 표·목록, "세 가지다." 바로 아래 목록의 개수 |
| `community-date` | 시작 페이지 기준 표의 "커뮤니티 조사" 끝 날짜가 `community*` 페이지의 가장 늦은 날짜보다 이른지 |
| `json-fence` | ` ```json `은 JSON이나 `{ }`·`[ ]`로 감싸면 JSON이 되는 조각, ` ```jsonc `는 주석도 허용. MS Learn 원문 발췌인 `content/reference/`는 원문 그대로라 검사하지 않는다 |
| `stale-english` | 한국어 페이지의 마지막 커밋이 영어 페이지보다 늦다(git 기록 기준). 한국어만 고친 문체 수정도 걸리므로 경고로만 둔다 |

`./`나 `../` 없이 쓴 상대 링크(`](foo.mdx)`)도 다른 상대 링크처럼 대상과 앵커를 확인하고, 깨지면 ERR이다.

출처 목록 페이지(`docs/reference/sources.mdx`)는 `sources/*.json`에서 빌드 전에 자동으로 다시 만들어진다. 출처를 추가하면 `sources/`의 JSON에 항목을 더하고 `npm run check`로 확인한다.

GitHub Pages 배포(`.github/workflows/pages.yml`)는 저장소가 공개일 때만 실행된다. 비공개 상태에서는 빌드와 검사까지만 돈다.

본문에 적은 규칙 ID(`COL-04`, `C-31`, `D-13`, `NB-02` 등)는 빌드할 때 `src/plugins/remark-rule-refs.mjs`가 자동으로 링크로 바꾼다. 데스크탑에서는 마우스를 올리면, 모바일에서는 한 번 누르면 규칙 내용이 담긴 창이 뜬다. JSON UI 규칙(`FILE`, `MOD`, `LAY`, `BND`, `EXP`, `COL`, `INP`, `TXT`, `ANI`, `HOST`, `PAT`, `ALT`, `DBG`)의 원본은 `rules/*.json`이다. `npm run gen-rules`(시작과 빌드 전에 자동 실행)가 이 JSON에서 규칙 ID 전체표, 장별 규칙 페이지, 주제 페이지의 규칙 글머리(`- **[ID]**`)를 만든다. 규칙을 고칠 때는 JSON을 고치고 생성된 페이지는 직접 고치지 않는다. 그 밖의 ID(`C-`, `D-`, `NB-`, `RV-` 등)는 `scripts/rules.mjs`의 `CANONICAL` 페이지에 있는 표에서 읽는다. 표의 첫 칸이 ID, 둘째 칸이 창에 보일 내용이다. 코드, 링크, 제목 안의 ID는 바꾸지 않는다.

## 예제 애드온

페이지에서 내려받는 시험 애드온의 소스는 `addons/<id>/bp`, `addons/<id>/rp`에 있다. `npm run build-addons`(시작과 빌드 전에 자동으로 실행)가 `static/downloads/[bedrock-research]<id>_v<버전>.mcaddon`을 만들고(안의 폴더는 `<id>_bp`, `<id>_rp`), 페이지에서는 `<AddonDownload id="<id>" />`로 내려받기 링크를 단다.

팩 이름(manifest `header.name`)은 `[bedrock-research]<id>-<bp|rp>_v<버전>`이다(예: `[bedrock-research]entity-2048-bp_v1.1.0`). 버전은 BP와 RP manifest의 `version`, 팩 이름 끝의 `v<버전>`, 설명 앞의 `v<버전> - `, BP가 의존하는 RP 버전, 스크립트의 `PACK_VERSION`이 모두 같아야 한다. 하나라도 다르면 빌드가 실패하므로 고칠 때 함께 올린다. 애드온마다 크리에이티브 아이템 분류에 전용 테스트 아이템(`bwiki:<이름>_test`, 태그 `bwiki:test_launcher`)을 두고, 스크립트는 그 아이템을 쓸 때만 메뉴를 연다. 아이템 식별자나 UUID가 애드온끼리 겹쳐도 빌드가 실패한다.

## 바이너리 분석 원자료

사이트의 엔진 내부 페이지와 Ore UI 페이지에는 결론만 싣는다. 함수와 클래스 이름, 주소, 오프셋 같은 세부는 사이트에 빌드되지 않는 [native-notes/](./native-notes/README.md)에 따로 둔다.

## 영어판

한국어가 원문이고 영어판은 `/en/` 경로에 나온다. 상단 메뉴의 언어 선택으로 오간다. 영어 페이지는 `i18n/en/docusaurus-plugin-content-docs/current/`에 `docs/`와 같은 경로로 두고, 분류 이름은 같은 폴더의 `current.json`, 화면 문자열은 `i18n/en/code.json`과 `i18n/en/docusaurus-theme-classic/`에 있다. 출처의 영어 이름은 `sources/*.json` 항목의 `title_en`, `license_en`, `author_en`이고, 영어 출처 목록 페이지도 `npm run gen-sources`가 만든다.

한국어 페이지를 추가하거나 고치면 영어 페이지도 같이 고친다. `npm run check`는 영어 페이지가 없는 한국어 페이지를 오류로 보고한다. 개발 서버는 한 번에 한 언어만 띄우므로 영어판은 `npm start -- --locale en`으로 본다.

## 라이선스 요약

이 프로젝트가 쓴 글, 코드, 시험 애드온은 [MIT 라이선스](./LICENSE)다. 위키는 여러 출처를 조사해 한국어로 다시 쓴 것이고, 일부 페이지는 원문을 `발췌` 상자로 옮겼다. 발췌는 MIT가 아니라 그 출처의 라이선스를 따른다.

| 라이선스 | 처리 |
| --- | --- |
| MIT (이 프로젝트) | 이 프로젝트가 쓴 글, 코드, 시험 애드온 |
| CC BY 4.0 (Bedrock Wiki, MS Learn 문서, Chest-UI) | 출처와 변경 여부를 적고 발췌 |
| MIT, BSD, Apache | 저작권 고지를 유지하고 발췌 |
| GPL-3.0 (AsaJS, StarLibV2) | 기본은 기법 설명. 발췌 블록은 GPL-3.0 그대로 |
| 라이선스 없음, All rights reserved, 비상업 라이선스(Cinnabar), Mojang, NetEase 등 | 원문을 옮기지 않고 사실만 다시 씀 |

제3자 고지 전문은 [NOTICE.md](./NOTICE.md), 적용 방법은 [docs/reference/license.mdx](./docs/reference/license.mdx), 전체 출처 목록은 위키의 "출처 목록" 페이지에 있다.

복사본을 배포할 때는 [LICENSE](./LICENSE), [NOTICE.md](./NOTICE.md)와 각 발췌 상자의 출처·라이선스 표시를 함께 전한다. 이 위키는 Mojang, Microsoft와 관계가 없는 비공식 자료이다.
