# JSON UI 엔진 리버싱: Windows 1.26.70.3

대상은 설치된 `Minecraft.Windows.exe` 1.26.70.3(이미지 기준 0x140000000)이다. 주소는 이 빌드의 가상 주소이고 판이 바뀌면 달라진다. 디컴파일 코드와 바이너리는 저장소에 넣지 않았다. 문서는 코드가 하는 동작만 적는다.

목적은 mcbe-json-ui-tester가 바닐라 클라이언트 없이 같은 결과를 내도록 엔진 규칙을 코드에서 정하는 것이다.

## 방법

- Ghidra 헤드리스, 분석 없이 가져온 프로젝트에서 주소로 디컴파일했다. 함수 경계는 `.pdata`에서 얻었다.
- 함수는 오류 문구와 속성 이름 문자열을 RIP 상대로 참조하는 위치로 찾았다. 링커가 문자열 꼬리를 합치므로(`anchor_from`이 `$tip_anchor_from` 안에 있다) 접미 일치도 찾았다.
- 호출자는 `E8`/`E9` 호출과 8바이트 포인터를 직접 스캔해 찾았다.
- 실측 대조는 `%APPDATA%\Minecraft Bedrock\logs\ContentLog*.txt`(1.26.70.3에서 남은 로그)를 읽었다. 게임을 새로 조작해 얻은 측정은 없다.

## 파일

| 파일 | 주제 | NB |
| --- | --- | --- |
| `01-view-binding-resolution.md` | view 바인딩 `source_control_name` 해석 시점과 범위, 1.26.65 대비 변경 | NB-101~113 |
| `02-factory-cell-names.md` | 팩토리, grid 셀의 이름과 오류 문구에 찍히는 이름 | NB-120~127 |
| `03-definitions.md` | `_ui_defs`, namespace, `@` 상속, 경로 키, `modifications`, 팩 병합 | NB-201~217 |
| `04-variables.md` | `$` 변수 범위, `requires`, `|default`, 식 문법, 엔진이 넣는 변수 | NB-230~241 |
| `05-ignored.md` | `ignored` 값 형식별 처리 | NB-260~261 |
| `06-bindings.md` | `binding_type`, `binding_condition`, 바인딩 오류, 전파 깊이 제한 | NB-140~151 |
| `07-collections-grid-stack.md` | 컬렉션, grid, stack_panel, 재구성 시점 | NB-320~335 |
| `08-layout.md` | size/offset/min/max 식, 앵커, 레이아웃 해결기 | NB-301~315 |
| `09-control-types.md` | type 이름표, 타입별 컴포넌트와 속성, 잘못된 JSON 형식 처리 | NB-401~417 |
| `10-message-logging.md` | 로그 함수, 영역과 수준, 문맥 사슬, 중복 억제 없음 | NB-440~446 |
| `messages.json` | 엔진이 내는 JSON UI 메시지 46개. 형식 문자열 그대로, 내는 함수와 조건 | |
| `properties.json` | 구역(컨트롤 타입, common, binding, factory, layout, def 등)별 속성, 형식, 기본값 | |

`messages.json`의 한 항목은 `format`, `log`, `area`, `emitters`(함수, 조건, NB, 확신도)를 가진다. 같은 문구를 여러 함수가 내면 `emitters`에 모두 들어 있다. `properties.json`은 `{구역: {속성: {type, default, parser, notes, confidence}}}`이고 `default`가 `null`이면 기본값을 정하지 못한 것이다.

## 우선순위별 결론 요약

1. view 바인딩 해석 (NB-101~113). 파서는 소스를 바로 찾지 않고 보류 목록에 넣는다. 화면 트리는 다 만든 뒤 한 번 해석하므로 생성 순서와 상관없이 뒤쪽 형제와 먼 컨트롤도 찾는다. 기본(scope 없음)은 트리 루트 전체를 너비 우선으로, `resolve_sibling_scope`는 부모 서브트리 전체를, `resolve_ancestor_scope`는 자기와 조상만 본다. 팩토리와 grid 프로토타입은 만드는 도중의 부분 트리로 해석하므로 뒤에 정의된 컨트롤을 못 찾고, 이때 "JSON UI control name could not be resolved"가 화면을 열 때마다 한 번 나온다. 실제 셀은 복제 뒤 화면 전체로 다시 해석해 대개 찾는다. 1.26.65와의 차이는 실패 때 로그를 남기는 것뿐이다(해석과 탐색 함수 정규화 비교).
2. 셀 이름 (NB-120~127). `control_name` 팩토리 셀과 grid 셀은 def 이름 그대로다. 요청의 `name`이 있으면 생성과 해석이 끝난 뒤 덮는다. 번호를 붙이는 자동 이름 코드는 찾지 못했다.
3. 정의 로드 (NB-201~217). `_ui_defs`는 모든 팩 목록을 합쳐 정렬, 중복 제거한다. namespace 기본값은 `_root`. 최상위 상속은 얕은 채우기(자식 우선, 배열은 섞지 않음)이고 순환은 로그 없이 멈춘다. 같은 파일 경로는 최상위 키 단위로 병합한다.
4. 변수 (NB-230~241). 지역, 스택 안쪽에서 바깥쪽 순으로 찾고 그다음 `|default`를 같은 순서로 찾는다. `variables`는 모든 항목을 앞에서부터 적용해 뒤 항목이 덮는다. 엔진이 넣는 변수 89개와 Windows 값을 정리했다.
5. `ignored` (NB-260~261). int, uint, bool만 판정하고 실수, 문자열(`"true"` 포함), 배열, 객체는 거짓이다. 전용 메시지는 없다. 문구 `An invalid value was provided for "ignored" field.`는 이 바이너리에 없다.
6. 바인딩 (NB-140~151). `binding_type`은 none, global, collection, collection_details, view이고 모르는 값은 global. `binding_condition`은 none, once, always, always_when_visible, visible, visibility_changed이고 모르는 값은 조용히 none. "binding loop detected"는 순환 탐지가 아니라 전파 깊이 19 제한이다.
7. 컬렉션, grid (NB-320~335). 재구성은 이전 값과 비교한 뒤에만 일어나고 매 프레임 다시 만드는 경로는 없다. `collection_length` 속성은 없고 바인딩 대상 `#collection_length`가 있다.
8. 레이아웃 (NB-301~315). size 문자열 문법, `default`와 `fill`의 정확 일치, `%cm`/`%sm`은 계수를 무시함, 앵커 9개와 기본값 center, unsolvable 메시지 형식(이름 최대 5개).
9. 컨트롤 타입 (NB-401~417). type 이름 24개(factory, grid, scrollbar_box, slider_box 포함), 대소문자 구분 정확 일치. bool 속성은 bool/int/uint만 받고, 문자열 속성에 다른 형식이 오면 "expected a string." 경고 뒤 기본값을 쓴다.

## 실측 대조

- 1.26.70.3 콘텐츠 로그에 `[UI][error]-UI Control: small_chest_screen | ... | UI Control: inventory | JSON UI control name could not be resolved: 'sg_quick_ids' (referenced by control 'match_move')`가 상자 화면을 열 때마다 한 번씩 16회 있다. 팩토리 프로토타입 해석 실패(NB-106, NB-108)와 사슬 규칙(NB-442)으로 설명된다.
- 같은 로그 폴더에 `JSON UI control name could not be resolved: 'entity_ui_hide_vanilla' (referenced by control 'root_panel')`가 1회 있다. 어떤 생성 경로였는지는 정하지 못했다.
- 바닐라 day_one_experience_intro 화면의 tab_content 패널 4개는 보통 화면 트리 컨트롤이라 규칙상 메시지가 나오지 않는다(NB-113). 남은 로그에는 이 화면을 연 기록이 없어 게임에서 확인하지 못했다.

## 남은 것

각 문서의 `남은 것` 절에 모았다. 큰 것만 적는다.

- 팩 사본 순서(어느 팩이 이기는지)를 정하는 0x1419d9ee0.
- `variables` 항목 안의 `$` 값이 찾지 못한 변수를 가리킬 때 반복이 끝나지 않는 것으로 읽힌다(NB-233, 확신도 중간). 실측이 필요하다.
- grid 셀 위치 규칙과 `grid_fill_direction`의 실제 효과, `max_children_size`의 런타임 효과.
- `FactoryComponent::create` 메시지가 content log에 가는지.
