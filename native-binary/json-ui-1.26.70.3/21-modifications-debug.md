# 21. modifications 적용과 디버깅 관련 코드 근거

대상: Minecraft Bedrock Windows 1.26.70.3. 위키 `rules/02-modifying-vanilla.json`(MOD)과 `rules/13-debugging-and-versions.json`(DBG)을 코드에 묶으면서 03 NB-210~215, 16 NB-691 에 없던 것을 새로 읽었다. 같은 경로 사본 결합 함수는 0x140dbb070 이고, 이 문서의 "사본" 은 같은 경로 `ui/x.json` 을 가진 팩 하나의 파일이다(11 NB-515).

## NB-880 modifications 를 모으는 곳과 적용 시점
- 함수: 0x140dbb070 (사본 결합), 0x140db9ca0 (객체 병합)
- 확신도: 높음 (수집과 적용 순서), 중간 (같은 사본 안 여러 항목의 순서)

- `modifications` 는 두 번째 사본부터, 그 사본의 최상위 멤버(또는 경로 키 `a/b/c` 로 찾은 노드)를 바탕의 같은 컨트롤 객체에 병합할 때만 연산으로 모인다. 병합 함수는 키가 정확히 `modifications` 인 멤버를 일반 병합하지 않고 (바탕 컨트롤 객체, 연산 배열) 쌍으로 모은다.
- 바탕에 같은 키가 없거나(새 정의), 바탕 값이나 덮는 값이 객체가 아니면 병합이 아니라 통째 대입이다. 이때 `modifications` 는 연산이 아니라 정의의 일반 멤버로 남는다. 첫 사본(바탕 파일)에 적힌 `modifications` 도 마찬가지다. 일반 멤버가 된 `modifications` 는 컨트롤 파서가 읽지 않으므로 03 NB-216 의 `Unknown property [modifications]` 대상이 된다.
- 병합 함수가 자기 자신을 재귀 호출할 때(컨트롤 객체 안의 객체 멤버)는 수집기를 넘기지 않는다. 그런 깊은 위치의 `modifications` 멤버는 연산도 일반 멤버도 아니고 그냥 버려진다.
- 수집은 사본의 모든 최상위 멤버 병합이 끝날 때까지 쌓이기만 하고, 병합이 끝난 뒤에 한꺼번에 적용된다. 그래서 같은 사본 안에서 `modifications` 는 일반 속성 병합 뒤에 적용된다.
- 모은 쌍은 정수 키로 정렬된 트리에 들어간다. 키는 최상위 멤버면 0, 경로 키면 조각 수에서 1 을 뺀 값이고, 큰 키가 먼저 나온다. 같은 키는 넣은 순서(사본 JSON 의 멤버 순서, jsoncpp 는 키 사전순)다. 그래서 깊은 경로 키의 연산이 얕은 정의의 연산보다 먼저 적용된다(정렬 방향은 트리 삽입 비교 방향으로 읽었고 실측하지 않았다).
- 각 쌍의 연산 배열은 배열 순서대로 처리하고, 다 처리한 뒤 손댄 배열을 다시 만든다(NB-882). 다음 사본은 이렇게 바뀐 결과 위에 같은 일을 한다. 여러 팩의 `modifications` 가 팩 순서대로 쌓이는 이유다(11 NB-515, 16 NB-691).

## NB-881 대상 배열 고르기와 항목 오류
- 함수: 0x140dbb070
- 확신도: 높음

연산 항목(배열의 원소) 하나마다:

1. `control_name` 이 문자열인지 본다. `array_name` 을 문자열로 읽고, 비어 있는데 `control_name` 이 문자열이면 `controls` 로 채운다.
2. 그래도 `array_name` 이 비어 있으면 팩 오류 5(missingArrayName).
3. `operation` 을 문자열로 읽는다. 비어 있으면 팩 오류 8(missingOperation).
4. 바탕 컨트롤 객체에서 `array_name` 이름의 멤버를 고른다. 멤버가 없으면 이 단계에서 null 멤버가 새로 생긴다. 이름을 고정 목록과 비교하지 않으므로 `controls`, `bindings`, `variables`, `button_mappings` 등 어떤 이름이든 된다.
5. 대상 조건을 정한다. `control_name` 이 문자열이면 그 문자열이 조건이고 `where` 는 읽지 않는다. 문자열이 아니면 `where` 값이 조건이다.
6. `operation` 을 고정 이름표(insert_back 1, insert_front 2, insert_after 3, insert_before 4, move_back 5, move_front 6, move_after 7, move_before 8, swap 9, remove 10, replace 11)에서 찾는다. 대소문자를 구분하는 정확 일치다. 없으면 팩 오류 9(invalidOperationName).

`array_name` 멤버가 바탕에 없어서 새로 생긴 경우 그 배열은 비어 있는 것으로 다룬다. insert 연산이면 결과 배열이 그 정의의 새 멤버로 남는다(NB-894).

## NB-882 원래 원소 기준의 슬롯 목록
- 함수: 0x140dbb070, 0x140db71a0 (배열 상태 만들기)
- 확신도: 높음

- 한 정의의 연산 배열을 처리하는 동안, 처음 손대는 대상 배열마다 상태 하나를 만든다. 상태는 원래 배열의 원소마다 슬롯 하나(원래 번호, 넣을 값 없음, 건너뜀 표시 꺼짐)를 가진다.
- 연산은 원래 배열을 바꾸지 않고 슬롯 목록만 바꾼다. 대상 찾기(NB-883, NB-884)는 늘 원래 배열을 뒤져 원래 번호를 얻고, 그 번호를 가진 첫 슬롯을 찾는다.
- 그래서 같은 연산 배열 안에서 앞 연산이 넣은 원소는 뒤 연산의 대상이 될 수 없다. 넣은 원소의 슬롯 번호는 -1 이다.
- 모든 연산이 끝나면 슬롯 목록을 앞에서부터 돌며 새 배열을 만든다. 건너뜀 표시가 켜진 슬롯은 빠진다. 넣을 값이 없는 슬롯은 원래 원소를 넣는다. 넣을 값이 배열이면 그 원소들을 차례로 펼쳐 넣고, 배열이 아니면(객체, 문자열, 수) 그 값 하나를 넣는다. 그리고 새 배열을 대상 멤버에 대입한다.

## NB-883 control_name 으로 대상 찾기
- 함수: 0x140db7e80
- 확신도: 높음

- 대상 배열 원소 가운데 null 이 아닌 객체만 본다. 그 객체의 첫 멤버 키(jsoncpp 순서로 첫 키)를 첫 `@` 앞까지 자른 이름이 `control_name` 과 바이트 단위로 같으면 맞는다. 대소문자를 구분한다.
- 첫 번째로 맞은 원소의 원래 번호를 쓴다.
- 못 찾으면 팩 오류 4(missingControlTarget, 연산 이름이 인자로 들어감)를 남기고 배열 길이를 돌려준다. 그 번호의 슬롯은 없으므로 연산은 아무 일도 하지 않고, 오류 때문에 사본 전체가 버려진다(NB-888).
- `control_name` 은 `array_name` 이 `bindings` 같은 다른 배열이어도 같은 방식으로 원소의 첫 키를 비교한다.

## NB-884 where 로 대상 찾기
- 함수: 0x140db7e80, 0x140001c40 (JSON 값 같음)
- 확신도: 높음 (객체 경로와 오류 조건), 높음 (배열 경로가 맞지 않는 것, 분기 대상을 역어셈블로 확인)

- 조건 문자열(`control_name`)이 비어 있고 `where` 도 없거나 null 이면 팩 오류 6(missingCondition).
- `where` 가 객체면 대상 배열의 null 아닌 원소마다 `where` 의 멤버를 돈다. 원소에 같은 이름 멤버가 있고 값이 같으면(JSON 종류까지 같아야 함, 03 NB-214) 맞는다. 멤버 하나만 같아도 맞는다. `where: {}` 는 돌 멤버가 없어 아무것도 맞지 않는다.
- `where` 가 배열이면 원소와 같은 값을 찾는 비교는 하지만, 같은 값을 찾았을 때와 끝까지 못 찾았을 때가 같은 곳(다음 원소)으로 이어진다. 결과적으로 배열 `where` 는 어떤 원소도 고르지 못한다.
- `where` 가 문자열이나 수면 비교하지 않고 아무것도 고르지 않는다.
- `where` 로 아무것도 고르지 못했을 때는 오류를 남기지 않는다. 배열 길이를 돌려주므로 연산은 조용히 아무 일도 하지 않고 사본은 버려지지 않는다. `control_name` 을 못 찾은 경우(NB-883)와 다르다.

## NB-885 insert 연산
- 함수: 0x140dbb070
- 확신도: 높음

- 1 에서 4 는 `value` 를 읽는다. 없거나 null 이면 팩 오류 7(missingValue).
- insert_back: 슬롯 목록 끝에 (번호 -1, `value`) 슬롯을 붙인다. 대상 조건이 필요 없다.
- insert_front: 슬롯 목록 맨 앞에 같은 슬롯을 넣는다. 대상 조건이 필요 없다.
- insert_after, insert_before: 조건으로 원래 번호를 찾고(NB-883, NB-884), 그 번호의 첫 슬롯 바로 뒤 또는 바로 앞에 넣는다. 슬롯 위치 기준이므로, 같은 배열에서 앞서 옮긴 원소를 기준으로 하면 옮긴 뒤의 자리 옆에 들어간다. 앞서 지운 원소(건너뜀 표시만 켜짐)를 기준으로 하면 그 원소가 있던 자리 옆에 들어간다.
- `value` 가 배열이면 원소들이 펼쳐져 여러 개가 들어가고, 객체 하나면 그 객체 하나가 들어간다(NB-882).
- insert_front 를 여러 번 하면 뒤 연산의 값이 더 앞에 온다. insert_back 은 적은 순서대로 붙는다.

## NB-886 move, swap 연산과 두 번째 기준
- 함수: 0x140dbb070
- 확신도: 높음 (연산 순서), 중간 (지운 원소를 옮길 때의 결과는 코드로만 읽음)

- 먼저 대상 조건으로 원래 번호를 찾고 그 번호의 첫 슬롯을 찾는다. 슬롯이 없으면 아무 일도 하지 않는다.
- move_front, move_back: 그 슬롯에 표시를 켜고, 같은 원래 번호의 새 슬롯을 맨 앞 또는 끝에 넣은 뒤, 같은 번호이면서 표시가 켜진 첫 슬롯을 목록에서 지운다.
- move_after, move_before, swap: 두 번째 기준을 읽는다. `target_control` 이 문자열이면 그것을 이름 조건(NB-883)으로, 아니면 `target` 값을 `where` 조건(NB-884)으로 쓴다. 둘 다 없으면 팩 오류 6. 찾은 두 번째 원소의 첫 슬롯을 찾는다.
  - move_after 와 move_before 는 그 슬롯 바로 뒤나 앞에 새 슬롯을 넣고, 옛 슬롯을 지운다.
  - swap 은 두 슬롯의 내용(번호, 넣을 값, 표시)을 서로 바꾼다.
- move 계열의 옛 슬롯 찾기는 건너뜀 표시를 보지 않는다. 그래서 같은 연산 배열에서 remove 한 원소를 다시 move 하면, 표시가 켜진 옛 슬롯이 지워지고 표시가 꺼진 새 슬롯이 남아 원소가 다시 나타난다.
- move 계열은 `value` 를 읽지 않는다.

## NB-887 remove, replace 연산
- 함수: 0x140dbb070
- 확신도: 높음

- remove: 대상의 첫 슬롯에 건너뜀 표시를 켠다. 슬롯은 남아 있다가 재구성(NB-882)에서 빠진다.
- replace: `value` 가 없거나 null 이면 팩 오류 7. 있으면 대상의 첫 슬롯 번호를 -1 로 바꾸고 넣을 값으로 `value` 를 둔다. 건너뜀 표시는 그대로다.
- replace 한 슬롯은 번호가 -1 이라 같은 연산 배열의 뒤 연산이 그 원소(원래 번호)를 찾아도 슬롯을 찾지 못한다. replace 뒤의 remove, move, insert_after 등 그 원소를 기준으로 하는 연산은 오류 없이 아무 일도 하지 않는다.
- `value` 가 배열이면 하나를 여러 개로 바꾼다.

## NB-888 uiPackError 코드와 사본 버리기
- 함수: 0x140db7c20 (사본 오류 목록에 추가), 0x141b60060 (코드와 번역 키 표), 0x140dbb070, 0x140db7e80, 0x140deb460 (사본 처리 뒤 오류 전달), 0x140de85a0, 0x140de9910 (전달받는 쪽)
- 확신도: 높음 (코드 표, 버리기 조건), 중간 (전달 뒤 어디에 보이는지)

구조화된 팩 오류(03 NB-215)는 번역 키를 가진다. 코드와 키, 그리고 바닐라 `texts/en_US.lang` 의 문장은 다음과 같다.

| 코드 | 키 | 문장 | 내는 곳 |
| --- | --- | --- | --- |
| 1 | uiPackError.invalidChildNames | `%s: Child controls must have unique names: %s` 뒤에 "앞으로 오류가 되어 파일이 읽히지 않을 것" 이라는 문장 | 사본의 모든 연산 뒤 자식 이름 중복 검사 |
| 2 | uiPackError.parseError | `%s: Unable to parse UI JSON file with stack: %s` | 두 번째 사본부터 파싱 실패 |
| 3 | uiPackError.missingControl | `%s: Can't find the control: %s` | 경로 키 조각을 못 찾음(03 NB-211) |
| 4 | uiPackError.missingControlTarget | `%s (%s): Can't find the control '%s' during operation '%s'` | `control_name`, `target_control` 못 찾음(NB-883) |
| 5 | uiPackError.missingArrayName | `%s (%s): Missing either the field 'array_name' or 'control_name'.` | NB-881 |
| 6 | uiPackError.missingCondition | `%s (%s): Missing condition on operation '%s'.` | NB-884, NB-886 |
| 7 | uiPackError.missingValue | `%s (%s): Missing the value for the operation '%s'.` | NB-885, NB-887 |
| 8 | uiPackError.missingOperation | `%s (%s): Missing operation.` | NB-881 |
| 9 | uiPackError.invalidOperationName | `%s (%s): Invalid operation '%s'.` | NB-881 |

- 첫 `%s` 는 팩 사본 쪽 이름, 괄호 안은 그 연산을 담은 컨트롤 키다(인자 목록 순서로 읽음).
- 코드 2 에서 9 는 사본의 오류 목록에 들어가고, 사본 처리가 끝났을 때 이 목록이 비어 있지 않으면 사본 전체가 버려진다(16 NB-691). 한 연산 항목의 잘못이 그 팩 파일의 모든 정의 덮기와 모든 `modifications` 를 없앤다.
- 코드 1 은 다른 목록(경고 목록)에 들어가 버리기 조건에 들어가지 않는다. 이미 보고한 이름은 다시 보고하지 않는다. 이 검사를 건너뛰는 조건(팩 쪽 플래그)이 있으나 뜻은 확인하지 못했다.
- 두 목록은 사본 처리 뒤 호출되는 함수(0x140deb460)가 호출자에게서 받은 두 콜백으로 넘긴다. 이 콜백은 팩 정보와 함께 오류를 팩별 기록에 넣는다. 이 경로 어디에도 content log 함수(10 NB-440 의 0x1425c1c80) 호출이 없다. 그래서 `modifications` 오류로 파일이 버려져도 content log 의 `[UI]` 줄은 생기지 않는다. 팩별 기록이 화면 어디에 보이는지는 확인하지 못했다.

## NB-889 같은 경로 재선언에서 다른 @base
- 함수: 0x140dbb070, 0x140dea1c0, 0x140d97d30
- 확신도: 중간 (결합 단계는 높음, 어느 쪽이 이기는지는 03 NB-202, NB-205 의 순서 규칙에 기댄다)

- 덮는 사본의 최상위 키는 `/` 가 없으면 바탕 색인(첫 `@` 앞 이름)으로 먼저 찾고, 못 찾으면 키 전체로 바탕 객체의 멤버를 고른다(없으면 새로 생김). `foo` 와 바탕과 같은 `foo@x` 는 기존 멤버와 병합된다.
- 덮는 키가 `foo@y` 처럼 바탕(`foo@x`)과 다른 `@` 를 가지면 기존 멤버와 병합되지 않고 같은 파일에 `foo@x` 와 `foo@y` 두 멤버가 생긴다. 둘 다 같은 (namespace, foo) 기록이 된다.
- 한 파일의 기록은 키 사전순의 역순으로 전역 목록에 들어가고(03 NB-202) 먼저 들어간 기록이 이긴다(03 NB-205). 그래서 두 키 가운데 바이트 사전순으로 뒤인 키가 이긴다. 이긴 쪽은 진 쪽의 속성을 하나도 물려받지 않는다.
- 결과: 새 `@` 키가 사전순으로 뒤면 기존 정의(타입, 바인딩, 팩토리 등)가 통째로 버려지고 새 정의가 쓰인다. 앞이면 재선언이 조용히 무시된다. 어느 경우에도 로그는 없다.

## NB-890 debug 속성
- 함수: 0x145e68c20 (읽기), 0x145e57650 (호출, 모든 컨트롤 공통 속성)
- 확신도: 높음 (값 표), 중간 (20% 불투명도는 이 함수 밖이라 1.26.65 실측에 기댄다)

- 모든 컨트롤에서 `debug` 를 문자열로 읽는다(기본 빈 문자열, 문자열이 아니면 09 NB 의 `expected a string.` 경고). 빈 문자열이면 아무것도 만들지 않는다.
- 비어 있지 않으면 길이로 나눠 비교하고 색(R, G, B)을 정한다. 대소문자를 구분하는 정확 일치다.

| 길이 | 값 | 색 |
| --- | --- | --- |
| 3 | 아무 글자 | (1, 0, 0). `red` 를 비교하지 않으므로 `RED`, `abc` 도 빨강 |
| 4 | `gray` | (0.5, 0.5, 0.5) |
| 4 | `blue` | (0, 0, 1) |
| 5 | `black` | (0, 0, 0) |
| 5 | `white` | (1, 1, 1) |
| 5 | `green` | (0, 1, 0) |
| 6 | `yellow` | (1, 1, 0) |
| 6 | `purple` | (0.5, 0, 0.5) |
| 그 밖 | | (1, 0, 0) |

- `grey`, `orange`, `#ff00ff` 는 빨강이다. 일반 색 속성 파서(0x140db2140, `color` 등)는 `grey`, `orange` 를 받지만 `debug` 는 그 파서를 쓰지 않는다.
- 색을 담은 컴포넌트를 컨트롤에 붙인다. 채우는 불투명도는 이 함수에 없다.

## NB-891 UI 정의 로더는 버전 필드를 읽지 않는다
- 함수: 0x140d98fe0, 0x140de6e80, 0x140dbb070 (UI 정의 로더 범위)
- 확신도: 높음 (문자열 참조 전수 검색)

- `format_version`, `min_engine_version` 문자열을 RIP 상대로 참조하는 코드가 UI 정의 로더와 컨트롤 범위(0x140d80000-0x140e90000, 0x145e30000-0x145f00000)에 없다.
- UI 파일, `_ui_defs.json`, `_global_variables.json` 에 버전 필드를 적어도 UI 파싱은 달라지지 않는다. 최상위에 적은 `format_version` 은 namespace 안의 이름 하나로 들어가 정의 기록이 될 뿐이다(03 NB-202).
- 팩 매니페스트의 `min_engine_version` 은 다른 코드가 읽는다. 그 값이 UI 정의 해석을 바꾸는 경로는 이 범위에서 찾지 못했다.

## NB-892 메시지 문자열 존재 확인
- 함수: 여러 곳 (`messages.json`)
- 확신도: 높음 (실행 파일 문자열 전수 검색)

1.26.70.3 실행 파일의 문자열을 직접 찾았다.

- 있는 것: `JSON UI parse failure - expected a string.`, `JSON UI parse failure - expected an object.`, `Must define bindings as an array.`, `Must define a binding name!`, `Must define a collection name for the binding!`, `Must define a source property name in the binding!`, `Must define a target property name in the binding!`, `resolve_ancestor_scope and resolve_sibling_scope cannot both be set!`, `The factory name should not be empty!`, `factory_variables should all be strings of json variables created higher up the tree.`, `Invalid anim reference!`, `Must define 'images' as an array!`, `Must define state_controls as an array!`, 포커스와 글꼴 문구, `Expected variable not found in ancestor tree: '%s'`, `UI control reference not found: '%s'`, `Unknown property`, `Type not specified (or @-base not found)`, `Invalid expression`, `Assertion failed`. 모두 `JSON UI parse failure: ` 또는 `JSON UI parse failure - ` 로 시작하는 한 문자열이다.
- 없는 것: `expected a bool.`, `expected a number.`, `expected an array.`, `expected an array or a number.`, `expected an array or a string.` 은 어떤 형태로도 없다. 이 판의 형식 검사 경고는 문자열(`expected a string.`)과 객체(`expected an object.`) 두 가지뿐이다(09 문서의 bool, 수 속성은 다른 형식을 경고 없이 기본값으로 처리한다).
- `Full re-layout`, `re-layout`, `layout of` 와 `Debug_Log`(ASCII, UTF-16 모두)는 실행 파일에 없다. 이 판의 Windows 릴리스 클라이언트는 `Full re-layout of N controls` 줄과 `Debug_Log` 파일을 만들지 않는다.

## NB-893 content log 파일 이름
- 함수: 0x1425cac50
- 확신도: 중간 (파일 목록을 거르는 함수로 읽었다. 파일을 만드는 함수는 찾지 못했다)

- 이 함수는 로그 폴더의 파일 이름이 정확히 10 글자 `ContentLog` 로 시작하는지 보고, 나머지를 날짜 형식으로 풀어 content log 파일 목록에 넣는다. 설정의 로그 파일 지우기(ContentLogFileDeleteProgressHandler)와 이어진다.
- 그래서 content log 파일 이름은 `ContentLog` 와 날짜로 이루어진다. 실제 파일 `%APPDATA%\Minecraft Bedrock\logs\ContentLog*.txt` 와 맞는다.
- 파일 쓰기 버퍼 크기(약 4 KB), 첫 줄 전에는 파일이 없는 것, 강제 종료 때 쓰지 않은 줄이 사라지는 것은 실측(measurements.md)이고 코드로는 확인하지 못했다.

## NB-894 상속만 받은 배열에 대한 modifications
- 함수: 0x140dbb070, 0x140db7e80, 0x140de1ff0 (03 NB-204)
- 확신도: 높음

- 연산은 같은 경로 파일 안의 정의 JSON(바탕 파일과 앞 사본을 합친 값)에 적용된다. `@` 상속 펼치기(03 NB-204)는 모든 파일 결합이 끝난 뒤에 일어나므로, 연산 시점에는 `@` 바탕에서 올 배열이 정의 JSON 에 없다.
- 정의가 배열을 직접 적지 않고 바탕에서만 받는 경우:
  - insert 계열은 빈 배열에 넣은 것으로 처리되어 정의에 새 배열 멤버가 생긴다. 상속 펼치기는 자식에 이미 있는 멤버를 바탕에서 채우지 않으므로 바탕의 배열 전체가 가려진다.
  - `control_name` 을 쓰는 remove, move, swap, insert_after, insert_before, replace 는 빈 배열에서 대상을 못 찾아 팩 오류 4 를 남기고 그 사본 전체가 버려진다(NB-888). content log 에는 아무것도 남지 않는다.
  - `where` 를 쓰는 같은 연산은 오류 없이 아무 일도 하지 않는다(NB-884).
- 정의가 배열을 직접 가지면 그 배열 안에서 정상으로 동작한다. 상속받을 배열이 원래 없는 정의(바탕에도 없음)에 insert 하는 것도 가리는 것이 없으므로 문제없다.

## 남은 것

- 사본 처리 뒤 오류 콜백(0x140de85a0, 0x140de9910)이 넣는 팩별 기록이 팩 오류 화면, content log 의 다른 영역, 파일 중 어디에 보이는지.
- 코드 1(invalidChildNames) 검사를 건너뛰는 팩 플래그의 뜻과, 중복 이름 판정의 범위(0x140dbaba0).
- 같은 플래그가 켜진 사본은 최상위 멤버 병합 반복을 처음부터 끝내는 것으로 읽힌다(0x140dbb070 의 멤버 반복 조건). 어떤 팩이 해당하는지 모른다.
- content log 파일을 만들고 쓰는 함수와 버퍼 크기. 실측의 약 4 KB 단위 기록을 코드로 확인하지 못했다.
- 설정 화면 구성 함수 0x1413c7da0 에 `button.reload_ui_definitions` 단추가 있다. 누를 때 무엇을 다시 읽는지(모든 `ui/` 파일 결합과 정의 저장소를 처음부터 다시 하는지)는 따라가지 못했다.
- 20% 불투명도로 채우는 `debug` 그리기 코드.
- NB-880 의 깊이 키 정렬 방향은 트리 삽입 비교로만 읽었다. 경로 키와 최상위 정의가 같은 배열을 함께 고치는 구성으로 실측하면 확인된다.
