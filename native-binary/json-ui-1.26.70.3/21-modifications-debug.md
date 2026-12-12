# 21. modifications 적용과 디버깅 관련 코드 근거

대상: Minecraft Bedrock Windows 1.26.70.3. 위키 `rules/02-modifying-vanilla.json`(MOD)과 `rules/13-debugging-and-versions.json`(DBG)을 코드에 묶으면서 03 NB-210~215, 16 NB-691 에 없던 것을 새로 읽었다. 같은 경로 사본 결합 함수는 0x140dbb070 이고, 이 문서의 "사본" 은 같은 경로 `ui/x.json` 을 가진 팩 하나의 파일이다(11 NB-515).

## NB-880 modifications 를 모으는 곳과 적용 시점
- 함수: 0x140dbb070 (사본 결합), 0x140db9ca0 (객체 병합)
- 확신도: 높음 (수집과 적용 순서), 중간 (같은 사본 안 여러 항목의 순서)

- `modifications` 는 두 번째 사본부터, 그 사본의 최상위 멤버(또는 경로 키 `a/b/c` 로 찾은 노드)를 바탕의 같은 컨트롤 객체에 병합할 때만 연산으로 모인다. 병합 함수는 키가 정확히 `modifications` 인 멤버를 일반 병합하지 않고 (바탕 컨트롤 객체, 연산 배열) 쌍으로 모은다.
- 바탕에 같은 키가 없거나(새 정의), 바탕 값이나 덮는 값이 객체가 아니면 병합이 아니라 통째 대입이다. 이때 `modifications` 는 연산이 아니라 정의의 일반 멤버로 남는다. 첫 사본(바탕 파일)에 적힌 `modifications` 도 마찬가지다. 일반 멤버가 된 `modifications` 는 컨트롤 파서가 읽지 않으므로 03 NB-216 의 `Unknown property [modifications]` 대상이 된다.
- 병합 함수가 자기 자신을 재귀 호출할 때(컨트롤 객체 안의 객체 멤버)는 수집기를 넘기지 않는다. 그런 깊은 위치의 `modifications` 멤버는 연산도 일반 멤버도 아니고 그냥 버려진다.
- 수집은 사본의 모든 최상위 멤버 병합이 끝날 때까지 쌓이기만 하고, 병합이 끝난 뒤에 한꺼번에 적용된다. 그래서 같은 사본 안에서 `modifications` 는 일반 속성 병합 뒤에 적용된다.
- 모은 쌍은 정수 키로 정렬된 트리에 들어간다. 키는 최상위 멤버면 0, 경로 키면 조각 수에서 1 을 뺀 값이고, 큰 키가 먼저 나온다. 같은 키는 넣은 순서(사본 JSON 의 멤버 순서, jsoncpp 는 키 사전순)다. 그래서 깊은 경로 키의 연산이 얕은 정의의 연산보다 먼저 적용된다. 정렬 방향은 트리 삽입 비교 방향으로 읽었고, 실측 jui70-kc-2(c-nb880-depth)에서 깊은 쪽 빨강과 얕은 쪽 파랑이 둘 다 남아 이 방향과 맞았다.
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
- 확신도: 높음 (객체 경로와 오류 조건), 높음 (배열 경로가 맞지 않는 것, 분기 대상을 역어셈블로 확인), 높음 (문자열 경로, 실측 jui70-kc3-1 과 같음)

- 조건 문자열(`control_name`)이 비어 있고 `where` 도 없거나 null 이면 팩 오류 6(missingCondition).
- `where` 가 객체면 대상 배열의 null 아닌 원소마다 `where` 의 멤버를 돈다. 원소에 같은 이름 멤버가 있고 값이 같으면(JSON 종류까지 같아야 함, 03 NB-214) 맞는다. 멤버 하나만 같아도 맞는다. `where: {}` 는 돌 멤버가 없어 아무것도 맞지 않는다.
- `where` 가 배열이면 원소와 같은 값을 찾는 비교는 하지만, 같은 값을 찾았을 때와 끝까지 못 찾았을 때가 같은 곳(다음 원소)으로 이어진다. 결과적으로 배열 `where` 는 어떤 원소도 고르지 못한다.
- `where` 가 객체도 배열도 아니고 null 도 아니면(문자열, 수, 불리언) 원소를 도는 반복에 들어가지 않는다. 결과 번호가 처음 값 0 그대로 돌아가므로 원래 배열의 첫 원소를 고른다. 실측 jui70-kc3-1: 첫 원소를 지운 뒤 문자열 `where` 로 `insert_after` 하면 지운 원소 자리 바로 뒤, 곧 배열 맨 앞에 들어갔다(NB-885).
- 객체나 배열 `where` 로 아무것도 고르지 못했을 때는 오류를 남기지 않는다. 배열 길이를 돌려주므로 연산은 조용히 아무 일도 하지 않고 사본은 버려지지 않는다. `control_name` 을 못 찾은 경우(NB-883)와 다르다.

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
- 코드 1 은 다른 목록(경고 목록)에 들어가 버리기 조건에 들어가지 않는다. 이미 보고한 이름은 다시 보고하지 않는다. 이 검사를 건너뛰는 조건은 전역 서비스 플래그이고 일반 클라이언트에서는 꺼져 있다(NB-908).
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
- 확신도: 높음 (값 표, 그리기 설정은 NB-903)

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
- 디버그 컴포넌트를 컨트롤에 붙이고, 같은 함수 안에서 그 색으로 image 컴포넌트를 설정한다(NB-903).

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
- 파일을 만들고 쓰는 쪽은 NB-900 이다.

## NB-894 상속만 받은 배열에 대한 modifications
- 함수: 0x140dbb070, 0x140db7e80, 0x140de1ff0 (03 NB-204)
- 확신도: 높음

- 연산은 같은 경로 파일 안의 정의 JSON(바탕 파일과 앞 사본을 합친 값)에 적용된다. `@` 상속 펼치기(03 NB-204)는 모든 파일 결합이 끝난 뒤에 일어나므로, 연산 시점에는 `@` 바탕에서 올 배열이 정의 JSON 에 없다.
- 정의가 배열을 직접 적지 않고 바탕에서만 받는 경우:
  - insert 계열은 빈 배열에 넣은 것으로 처리되어 정의에 새 배열 멤버가 생긴다. 상속 펼치기는 자식에 이미 있는 멤버를 바탕에서 채우지 않으므로 바탕의 배열 전체가 가려진다.
  - `control_name` 을 쓰는 remove, move, swap, insert_after, insert_before, replace 는 빈 배열에서 대상을 못 찾아 팩 오류 4 를 남기고 그 사본 전체가 버려진다(NB-888). content log 에는 아무것도 남지 않는다.
  - `where` 를 쓰는 같은 연산은 오류 없이 아무 일도 하지 않는다(NB-884).
- 정의가 배열을 직접 가지면 그 배열 안에서 정상으로 동작한다. 상속받을 배열이 원래 없는 정의(바탕에도 없음)에 insert 하는 것도 가리는 것이 없으므로 문제없다.

## NB-900 content log 파일 만들기와 쓰기
- 함수: 0x1411b0d10 (로그 설정, 파일 이름 바탕 만들기), 0x1425c3af0 (파일 싱크 생성), 0x1425c4c70 (한 줄 쓰기), 0x1425c5760 (싱크의 flush 칸), 0x140d3b840 (파일 열기)
- 확신도: 높음 (이름, 늦은 열기, 줄마다 flush 없음), 중간 (약 4 KB 는 C 런타임 기본 버퍼 크기로 추론)

- 로그 설정 때 `_time64` 시각을 글로 바꿔 `ContentLog` 뒤에 붙인 경로 바탕을 만든다. 싱크는 이 바탕을 `%` 를 두 번 써서 보관하고, `std::ofstream` 을 열지 않은 채로 만든다.
- 줄을 쓸 때 싱크의 최소 수준 사용 플래그가 켜져 있고 줄 수준이 최소보다 낮으면 버린다.
- 스트림의 파일이 아직 없으면 그때 경로를 `바탕 + "_" + 번호 + ".txt"` 로 만들어 쓰기로 연다. 번호는 열 때마다 1 을 먼저 더한 값이라 첫 파일은 `_1.txt` 다. 그래서 첫 줄이 오기 전에는 파일이 없고, 디스크의 이름은 `ContentLog2026-12-07_13-43-10_1.txt` 꼴이다.
- 줄은 지역 시각(`%T`, 시:분:초)과 메시지를 붙여 `ostream::write` 로 쓴다. 쓰기 함수 안에 flush 호출이 없다. flush 는 싱크의 별도 가상 칸(0x1425c5760)뿐이고 그 칸을 부르는 곳은 가상 호출이라 찾지 못했다.
- 그래서 쓴 줄은 스트림 버퍼에 남았다가 버퍼가 찰 때 파일로 간다. MSVC `filebuf` 는 C 런타임 `FILE` 의 버퍼를 쓰고 그 기본 크기가 4096 바이트이므로 실측의 약 4 KB 단위 기록과 맞는다. 강제 종료하면 버퍼에 남은 줄은 사라진다.

## NB-901 `button.reload_ui_definitions`
- 함수: 0x1413c7da0 (입력 단추 이름 등록), 0x140f1ea00 (단추 처리기 등록), 0x141412e00 (처리기 본문), 0x1420df2a0 (다시 읽기 동작)
- 확신도: 높음 (등록과 호출 순서), 낮음 (무엇을 다시 읽는지)

- 0x1413c7da0 은 설정 화면이 아니라 입력 단추 이름 표를 등록하는 함수다(`button.screenshot`, `button.new_ui_debug`, `button.pick_debug_object` 등과 같은 곳). `button.reload_ui_definitions` 에 처리기 객체(vtable 0x150333090)를 단다.
- 처리기는 0x1420df2a0 을 부른다. 이 함수는 클라이언트 객체의 가상 칸 +0x1c8 이 돌려주는 객체에서 칸 +0x60 을 인자 없이 부르고, 같은 객체의 칸 +0x68 이 돌려주는 공유 객체의 칸 +0x28 을 부른 뒤, 다른 객체의 트리 맵 하나를 비운다.
- 이 실행 파일에는 RTTI 이름이 없어 그 객체의 종류를 정하지 못했다. UI 정의 저장소(vtable 0x15030b950)의 +0x60 칸은 함수 객체를 받는 정의 방문 함수(0x140d9b1b0)라 인자 없는 이 호출과 맞지 않는다. `_ui_defs` 를 읽는 함수(0x140d98fe0)를 부르는 곳은 저장소의 +0x8, +0x10 칸 두 곳뿐이다.
- `#item_id_aux` 다시 쓰기(13 NB-895)는 저장소의 다른 칸(+0x70)이다. 월드 안 UI 리로드 뒤 다시 쓰기가 일어나지 않았다는 1.26.65.1 실측은 이 분리와 어긋나지 않지만, 리로드가 +0x8 이나 +0x10 을 부르는지는 확인하지 못했다.

## NB-902 팩별 오류 기록과 월드 입장 메시지
- 함수: 0x140de85a0, 0x140de9910 (오류 콜백), 0x140de86b0 (팩별 기록 찾기), 0x14765e8e0 (입장 메시지), 0x142eb7320 (오류 있음 판정)
- 확신도: 높음 (각 함수의 동작)

- 두 콜백은 오류 객체의 팩 정보(+0x28 부터)로 팩별 기록을 찾거나 만들고, 팩 정보를 기록에 복사한 뒤 오류 객체를 기록의 목록에 붙인다. 0x140de85a0 은 +0x98 목록, 0x140de9910 은 다른 목록에 붙인다. content log 로 가는 호출은 없다.
- `%multiplayer.packErrors`(바닐라 `en_US.lang`: `At least one of your resource or behavior packs failed to load.`)와 `.realms` 판은 `multiplayer.player.joined` 와 같은 함수 0x14765e8e0 에서 채팅 메시지로 만든다. 조건은 셋이다. 플레이어 권한이 정해진 값 이상이고, 처리 객체의 바이트 +0x1d8 이 0 이고, 0x142eb7320 이 팩별 기록 가운데 오류 목록이 비어 있지 않은 것을 찾아야 한다.
- 판정이 보는 기록은 팩 저장소가 팩을 읽을 때 만든 보고서이고 UI 로더의 기록은 거기에 들어가지 않는다(NB-673).

## NB-903 `debug` 그리기 설정
- 함수: 0x145e68c20, 0x145e1e980 (image 컴포넌트 생성), 0x145e22a30 (texture 설정)
- 확신도: 높음 (값), 중간 (+0x60 을 컨트롤 alpha 로 본 것)

`debug` 값이 비어 있지 않으면 NB-890 의 색을 정한 뒤 같은 함수가 다음을 한다.

- 컨트롤에 image 컴포넌트가 없으면 새로 만들고, 있으면 그 컴포넌트를 그대로 쓴다.
- texture 를 `textures/ui/White` 로, uv 를 (0, 0), uv_size 를 (1, 1), color 를 (R, G, B, 1) 로, nineslice_size 를 네 방향 모두 1 로 두고 nineslice 비트(13 NB-560 의 +0x1e0 비트 1)를 켠다.
- 컨트롤의 +0x60 값을 0.2 로 쓴다. 이것이 20% 불투명도다.
- 그래서 image 컨트롤에 `debug` 를 주면 원래 texture 와 color 가 디버그 값으로 바뀐다. `debug` 를 읽은 뒤에 `alpha` 나 image 속성을 읽는 순서인지에 따라 결과가 달라질 수 있는데, 그 순서는 확인하지 않았다.

## NB-908 invalidChildNames 를 건너뛰는 +0x248 비트는 팩이 아니라 전역 서비스의 플래그다
- 함수: 0x140dbb070 (0x140dbbe20), 0x140dea1c0 (0x140dea46c), 0x145e57650 (0x145e57988, 0x145e57acb), 0x14702d880 (0x14702dc6b, 이미지 파일 로드), 0x147022a60 (텍스처 세트 로드), 0x140b18bc0 (서비스 등록)
- 확신도: 높음 (같은 전역, 쓰이는 곳), 중간 (일반 클라이언트에서 꺼져 있다는 결론은 화면이 그려진다는 사실에서 따름)

- 세 UI 함수가 보는 객체는 팩 객체가 아니다. 전역 서비스 자리(0x153958ce8 의 살아 있음 표시, 0x153958cf8 의 소유 객체)를 공유 잠금으로 읽고, 소유 객체 +0x20 이 가리키는 객체의 +0x248 비트 0 을 본다. 이 자리는 0x140b18bc0 이 등록하고 실행 파일 전체에서 750 곳 넘게 읽는다.
- 같은 비트를 UI 밖에서도 본다: 이미지 파일 로드(0x14702d880, "Specified image could not be found" 를 쓰는 함수)와 텍스처 세트 로드(0x147022a60)는 이 비트가 켜지면 로드를 건너뛴다.
- UI 에서 이 비트가 켜지면 일어나는 일:
  - 0x145e57650: `controls` 배열 반복을 시작하자마자 끝낸다. 자식 컨트롤이 하나도 만들어지지 않는다.
  - 0x140dbb070: 사본의 최상위 멤버 병합 반복을 끝내고, 코드 1 검사(자식 이름 중복)를 하지 않는다.
  - 0x140dea1c0: 결합 단계의 같은 검사를 건너뛴다.
- 일반 클라이언트에서는 화면마다 자식 컨트롤이 만들어지고 텍스처가 읽히므로 이 비트는 꺼져 있다. 그래서 팩에서 보는 동작은 늘 "검사함, 병합함" 이다. 비트가 켜지는 실행 형태(그리기 없는 실행으로 보인다)는 정하지 못했다.

## NB-909 팩별 오류 기록의 모양과 입장 메시지 판정
- 함수: 0x140de86b0 (기록 찾기와 만들기), 0x140de85a0, 0x140de9910 (오류 콜백), 0x142eb7320 (판정), 0x140dc41c0 (0xf8 바이트 항목 정리)
- 확신도: 높음 (오프셋)

- 0x140de86b0 은 팩 정체(이름 문자열 포함, FNV-1a 64 해시와 0x9e3779b9 섞기)를 키로 하는 unordered_map 에서 노드를 찾거나 0x158 바이트 노드를 새로 만든다. 노드는 +0x10 부터 키, +0x60 부터 값이다.
- 값은 0xf8 바이트 팩 보고서다. 값 +0x38 이 오류 목록, +0x50 이 경고 목록이고 +0xf1 이 종류 바이트다. 0x140de85a0(코드 2 에서 9, 버리는 오류)은 오류 목록(노드 +0x98)에, 0x140de9910(코드 1, 경고)은 경고 목록(노드 +0xb0)에 붙인다. 두 콜백 모두 노드 +0x120 에서 +0x148 에 팩 정보를 복사한다.
- 판정 0x142eb7320 은 같은 팩 보고서를 담은 다른 표를 받는다. 그 표의 노드는 키가 짧아 값이 +0x40 에서 시작하므로, 첫 단계가 보는 노드 +0x78 이 값 +0x38 인 오류 목록이다. 비지 않은 것이 있으면 참이다. 없으면 표 객체 +0x40 의 보고서 배열에서 종류 바이트가 12 인 것의 오류 목록을 본다. 경고 목록은 보지 않는다.

## NB-673 입장 메시지는 팩 저장소의 로드 보고서를 보고, UI 사본 오류는 거기에 없다
- 함수: 0x142049850 (`ServerInstance::initializeServer`, 복사하는 자리 0x14204b67b 부터 0x14204b702), 0x14005e760 (팩 저장소 vtable 0x1503643e0 +0x58, +0x68 을 돌려줌), 0x142eb7000 (표에 보고서 넣기), 0x1419fe280, 0x142d54d80 (팩 하나 읽기), 0x141a0b610 (`behavior_packs`, `resource_packs` 폴더의 팩 읽기), 0x141a158a0 (종류 12 보고서), 0x141253d60, 0x141b5dac0 (UI 로더의 기록을 팩 스택에 합치기), 0x14765e8e0, 0x142eb7320
- 확신도: 높음 (표를 채우는 곳과 복사하는 곳). 실측 장비에서 메시지를 띄우는 팩은 찾지 못했다

- 입장 메시지 함수는 가상 호출로 받은 객체의 +0x150 이 가리키는 보고서 표를 판정에 넘긴다. 이 자리를 채우는 것은 `ServerInstance::initializeServer` 이고, 팩 저장소의 로드 보고서(+0x68)를 월드를 열 때 복사해 넣는다.
- 보고서 표에 항목을 넣는 함수 0x142eb7000 을 부르는 곳은 팩 하나를 읽는 0x1419fe280, 0x142d54d80 과 표 합치기 0x142eb66c0 뿐이다. 0x142d54d80 은 매니페스트를 만들지 못하면 빈 팩 정체로 보고서를 넣는다. 저장소의 표이므로 월드에 켜지 않은 팩의 보고서도 들어갈 수 있다. 어떤 보고서가 메시지를 띄우는지는 NB-677 이다.
- UI 로더가 만든 기록(NB-902, NB-909)은 다른 길로 간다. 0x141253d60 이 0x141b5dac0 으로 클라이언트 팩 스택의 팩마다 자기 보고서에 합친다. 이 보고서가 저장소의 표로 돌아가는 호출은 없다. 그래서 `modifications` 오류나 자식 이름 중복 같은 UI 사본 오류는 이 메시지를 띄우지 않는다.
- 실측: UI 오류가 없는 키트에서도 메시지가 나온다(kc-1, kd-1, kb4r-1). 매니페스트가 엄격한 JSON 이 아닌 개발 팩 폴더 둘(주석이 든 것과 끝 쉼표가 든 것)이 있을 때도, 둘을 치운 뒤에도 나왔다(kb4r-1, kb4r-2). 그래서 그 두 폴더만이 원인은 아니다. UI 사본 오류를 일부러 낸 kc4-6 에서도 나왔지만, 늘 나오는 메시지라 UI 오류의 영향은 가르지 못한다.

## NB-677 팩 로드 보고서에서 메시지를 띄우는 오류와 빠지는 보고서
- 함수: 0x142eb7320 (판정), 0x142eb7000 (표에 넣기), 0x142eb70a0 (같은 키의 보고서 덮기), 0x140fe6530 (빈 팩 정체 비교), 0x141b4ccd0 (오류 목록에 더하기), 0x142d773e0 (경고 목록에 더하기), 0x1538fa970 (오류 코드와 글 이름 표), 0x142d6a680 (매니페스트 만들기), 0x142d89100 (형식 0, 1, 2 읽기), 0x142d6de00 (스키마로 먼저 읽힌 매니페스트), 0x142d79a90 (header), 0x142d77780 (판), 0x142d78dc0 (uuid), 0x142d84670 (modules), 0x142d80690, 0x142d7f460, 0x142d74b10, 0x142d88050 (uuid 중복), 0x140fe7560 (모듈 종류 이름 표), 0x142d58ea0 (교육 메타데이터 파일), 0x1419fe280, 0x142d54d80 (팩 하나 읽기), 0x1439eafc0 (의존성 없음)
- 확신도: 높음 (두 목록, 코드 번호, 같은 키 덮기, 모듈 종류 표), 중간 (형식 2 의 모듈 오류가 빈 정체로 남는 것), 낮음 (종류 12 가 어느 팩 폴더인지, 찾지 못함)

판정이 세는 것:
- 팩 정체(uuid 와 판)가 있는 보고서는 종류와 상관없이 오류 목록이 비지 않으면 센다.
- 팩 정체가 빈 보고서는 따로 배열에 들어가고, 종류 바이트 +0xf1 이 12 인 것만 센다. 0x1419fe280 이 만든 보고서의 이 바이트는 0 이고, 0x142d54d80 은 팩 원본이 준 값을 넣는다.
- 경고 목록은 세지 않는다.
- 표의 키가 팩 정체라서 uuid 와 판이 같은 팩이 둘이면 나중 보고서가 앞 보고서를 덮는다. 이것을 알리는 오류 코드는 표에 없다. `duplicate_uuid` 는 매니페스트 하나 안에서 header 와 module 의 uuid 가 겹칠 때다.

오류 목록에 들어가는 것(글 이름은 `packdiscoveryerror.*`):

| 코드 | 이름 | 조건 |
| --- | --- | --- |
| 4 | missing_manifest | 매니페스트 파일이 없음 |
| 5 | manifest_parse_error | JSON 으로 읽지 못함 |
| 6 | puv | 스키마로 읽는 길의 실패. 자세한 조건은 읽지 않았다 |
| 7, 9 | 필수 속성 없음, 타입이 다름 | header, modules, dependencies, 판 |
| 0xc | 값이 잘못됨 | `format_version`, 형식 2 이상에서 종류 표에 없는 모듈 `type` |
| 0xd, 0x12 | uuid 모양, 매니페스트 안 uuid 중복 | 형식 2 |
| 0xf | 판 모양 | 형식 2 이상 |
| 0x14, 0x16 | 모듈 없음, 모듈 종류 섞임 | 형식 2 이상 |
| 0x13 | invalidpacktype | 0x142d54d80 으로 읽은 팩의 모듈 종류가 폴더 종류와 다름 |
| 0x1d, 0x1e | 엔진 판이 너무 높음, 낮음 | |
| 3, 5, 7, 9, 0xa | 교육 메타데이터 파일 | 행동 팩이 `has_education_metadata` 를 켰는데 파일이 없거나 틀림 |

- 형식 1 에서는 uuid 모양, 판 모양, uuid 중복, 모르는 모듈 종류, 모듈 없음, 종류 섞임이 경고로만 남는다.
- 의존성 팩 없음(`missing_dependency`)은 0x1439eafc0 이 다른 보고서의 경고 목록에 넣는다. 저장소의 로드 보고서에는 들어가지 않는다.
- 모듈 종류 표: `resources`, `resourcepack`, `client_script`, `app_script` 는 리소스 쪽, `data`, `behaviorpack`, `script`, `plugin`, `client_data`, `interface` 는 행동 쪽이다. `mandatory` 는 이 표에 없다. 리소스 쪽과 행동 쪽을 한 매니페스트에 섞으면 0x16 이다.
- 형식 2 의 모듈 오류는 header 를 읽기 전에 읽기를 끝낸다. 그래서 그 보고서의 팩 정체는 비고, 종류 12 가 아니면 세지 않는다. 0x1419fe280 은 모듈 종류가 폴더 종류와 다른 팩의 보고서를 아예 넣지 않는다.

실측 장비의 매니페스트 830개(게임 기본 팩 154, 사용자 폴더와 월드와 캐시 676)를 같은 조건으로 훑으면 오류 조건에 닿는 것은 셋이다. `mandatory` 모듈을 쓴 행동 팩 하나와, 행동 쪽과 리소스 쪽 모듈을 섞은 행동 팩 둘이다. 셋 다 형식 2 의 모듈 오류라서, 개발 폴더의 종류가 12 일 때만 메시지의 원인이 된다.

## NB-450 중국판 전용 이름은 이 판에 없고, `gradient_direction` 은 국제판 속성이다
- 함수: 0x145e60d60 (`gradient_direction` 읽기), 0x140dac480 (Unknown property, 03 NB-216), 0x145e45510 (타입 오류, 09 NB-402), 0x140dacee0 (타입 이름 표, 09 NB-401)
- 확신도: 높음 (실행 파일 문자열 전수 검색과 참조 검색)

- 1.26.70.3 실행 파일 문자열에 `is_new_nine_slice`, `nine_slice_top`, `nine_slice_buttom`, `rotate_pivot`, `rotate_angle`, `is_handle_button_move_event`, `is_swallow`, `stack_grid`, `rich_text`, `combox`, `combo_box`, `common_selection_wheels`, `mini_map` 이 하나도 없다. `joystick` 은 터치 조이스틱 옵션과 텍스처 이름에만 있고 타입 이름 표에는 없다.
- 그래서 이 이름들을 속성으로 적으면 컨트롤 파서가 읽지 않아 `Unknown properties found in def[...]` 와 `- Unknown property [이름]` 이 남는다(03 NB-216). 타입으로 적으면 `Type '%s' not recognized for control: %s` 를 남기고 그 컨트롤과 자손을 만들지 않는다(09 NB-402).
- `gradient_direction` 은 다르다. 이 문자열을 참조하는 곳은 0x145e60d60 하나이고, 이 함수는 `custom` 의 `gradient_renderer` 가 부르는 속성 파서다(09 문서, 13 문서). 기본 `vertical`, 정확히 `horizontal` 일 때만 가로다. 국제판에서도 읽는 속성이다.
- `%모듈.메서드` 꼴 매핑 이름은 찾지 않았다.

## NB-451 바닐라에 남은 깨진 값을 엔진이 읽는 결과
- 함수: 0x145e6e0d0, 0x140dce350 (크기 식, 08 NB-301, NB-302), 0x140e74f60 (항 변환, 08 NB-304), 0x140e7f860 (기본 크기와 클램프, 08 NB-305, NB-309), 0x140da8b00 (식 나누기, 17 NB-721), 0x140dabe60 (ignored, 05 NB-260)
- 확신도: 높음 (각 단계는 기존 NB 에서 확인한 규칙), 중간 (`fill%` 의 0% 항이 모드 1 로 남아 0 이 된다는 결합, 실측 kd-3 kd-dbg25-vanilla 로 확인)

DBG-25 가 든 바닐라 값 넷을 기존 규칙에 그대로 넣은 결과다. 넷 모두 로그를 남기지 않는다.

| 값 | 엔진 결과 |
| --- | --- |
| `"size": ["fill%", "100%"]` | `fill%` 는 정확히 `fill` 이 아니어서 문자열 식으로 간다. 구분자가 없는 `fill` 은 수로 못 읽어 0 이 되고 `%` 가 0% 항을 만든다. 0 인 항은 변환 때 버려지므로 그 축 크기는 0 이다(min_size 가 있으면 그 값) |
| `"size": ["100%, 100%"]` | X 는 `100%` 항과, 수로 못 읽는 `, 100` 다음 `%` 의 0% 항이다. 결과는 부모 100%. Y 는 원소가 없어 default 라 부모 100% 다. 우연히 `["100%", "100%"]` 와 같다 |
| `"ignored": "($nx_os or $is_ps4"` | 닫히지 않은 묶음은 식이 끝날 때 가장 안쪽 열린 묶음의 토큰으로 계산된다. 이 경우 그 묶음이 식 전체라 닫은 것과 같은 결과다 |
| `"max_size": []` | 배열이지만 0번, 1번 원소가 없어 두 축 모두 default 다. 경계는 모드 1 일 때만 붙으므로 상한이 없다 |

- 그래서 이 값들은 오류 없이 지나간다. 셋은 적은 사람의 뜻대로 동작하지만 `fill%` 는 fill 이 아니라 0 이다.

## 남은 것

- 팩 스택의 보고서에 합쳐진 UI 사본 오류(NB-673)가 팩 설정 화면 등에 보이는지.
- 보고서 종류 12 가 어느 팩 폴더인지(NB-677). 실측 장비에서 입장 메시지를 띄우는 팩도 찾지 못했다.
- 중복 이름 판정의 범위(0x140dbaba0). 건너뛰는 조건은 NB-908 이다.
- `button.reload_ui_definitions` 가 다시 읽는 대상(NB-901). 가상 칸 +0x1c8 의 객체 종류를 정해야 한다.
- content log 싱크의 flush 칸을 부르는 곳과 시점(NB-900).
- `debug` 와 `alpha` 를 함께 준 컨트롤에서 어느 쪽이 이기는지, 라벨 컨트롤의 글자도 0.2 로 그려지는지(NB-903).
- 규칙 DBG-18: 개발 팩 폴더와 월드 목록을 시작할 때만 읽는지. `development_resource_packs` 문자열은 함수 0x142ed8a80 하나만 참조하고, 그 함수는 직접 호출 없이 포인터(0x150cc7dc0)로만 불려 경로 이름을 만드는 초기화 쪽으로 보인다. 폴더를 다시 훑는 시점은 찾지 못했다.
- 규칙 DBG-35: 누름과 뗌이 바로 붙은 클릭이 무시되는 이유. 버튼 매핑 처리(19 NB-804 부터 NB-806)는 누름과 뗌을 따로 받고, `pressed` 매핑은 컨트롤에 hover 비트가 있어야 발동한다(19 NB-806, NB-809). 포인터 이동으로 hover 를 다시 계산하는 시점이 누름 처리보다 늦으면 이동 직후의 누름이 hover 없이 들어올 수 있다는 것이 후보지만, hover 계산 시점과 운영체제 입력이 게임 입력 이벤트로 바뀌는 단계는 읽지 않았다.

## 실측 제안

`golden-measure/cases` 키트 형식이다. 아래 사례는 키트 kc-2 (c-nb880-depth, c-file29-globals), kc-3 (c-debug-fill, c-debug-alpha), kc-7 (c-packerror-join) 에 들어 있다. MOD 규칙의 사례는 kc-4 다.

```js
import { box, lbl, panel, root } from './lib/jui70.mjs';

export const extraFiles = {
  'ui/toast_screen.json': {
    namespace: 'toast_screen',
    splitscreen_join_popup: { modifications: [{ array_name: 'controls', operation: 'insert_back', value: [{ jui70_shallow: box('b', [20, 8]) }] }] },
    'splitscreen_join_popup/join_prompt_text_panel': { size: [60, 8], modifications: [{ array_name: 'controls', operation: 'insert_front', value: [{ jui70_deep: box('r', [20, 8]) }] }] },
  },
  'ui/_global_variables.json': { '$test_infrastructure_disabled': false, '$jui70_gv_loaded': true },
};

export const cases = [
  { id: 'c-debug-fill', root: root(20, { p: panel([60, 20], [], { debug: 'green' }), i: box('r', [40, 20], { debug: 'blue', offset: [70, 0] }), l: lbl('debug', { debug: 'white', size: [60, 10], offset: [120, 0] }) }) },
  { id: 'c-debug-alpha', root: root(20, { a: box('r', [40, 20], { debug: 'green', alpha: 1 }) }) },
  { id: 'c-nb880-depth', root: root(10, { 'm@toast_screen.splitscreen_join_popup': { size: ['100%c', 8], offset: [0, 0], anchor_from: 'top_left', anchor_to: 'top_left', '$player_join_text': 'J' } }) },
  { id: 'c-file29-globals', root: root(10, { a: box('g', [20, 8], { ignored: '$test_infrastructure_disabled' }), b: box('b', [20, 8], { ignored: '(not $jui70_gv_loaded)', offset: [30, 0] }) }) },
];
```

- c-debug-fill, 코드(NB-903): p 는 초록 20%, i 는 빨강 대신 파랑 20%(texture 와 color 가 바뀜), l 은 흰색 20% 바탕. 실측 jui70-kc-3: 그대로이고 l 의 글자도 함께 흐려진다.
- c-debug-alpha: 초록이 0.2 로 흐리면 `debug` 가 `alpha` 뒤에 적용되고, 진하면 `alpha` 가 뒤에 적용된다. jsoncpp 는 키를 사전순으로 두므로 JSON 에 적는 순서는 결과에 영향이 없다. 실측 jui70-kc-3: 흐리다. `debug` 가 뒤에 적용된다.
- c-nb880-depth, 코드(NB-880): 깊은 경로 키 연산이 먼저 적용되므로 `join_prompt_text_panel` 안의 빨강과 `splitscreen_join_popup` 끝의 파랑이 둘 다 보인다. 얕은 연산이 먼저면 바깥 배열을 다시 만든 뒤라 빨강 쪽 연산이 옛 노드에 적용되어 빨강이 사라질 것으로 본다. 대상은 두 번째 사본이어야 한다. 1.26.70.3 에 없는 파일(예: `perf_turtle`)을 쓰면 첫 파일이 되어 `modifications` 가 연산으로 모이지 않는다(실측 jui70-kc-2 첫 실행). 실측 jui70-kc-2: 자홍, 빨강, `J`, 파랑이 모두 보인다.
- c-file29-globals, 코드(16 NB-904)와 1.26.65 실측: b 가 보이면 팩 전역 변수 파일이 읽힌 것이다. a 가 숨으면 엔진 값(true)이 이기고, 보이면 팩 값이 이긴다. 실측 jui70-kc-2: b 보임, a 숨음. 엔진 값이 이긴다.

팩 오류 알림 확인용(NB-909). 다른 사례의 화면을 가리지 않도록 이 키트만 따로 돌린다.

```js
import { box, root } from './lib/jui70.mjs';

export const extraFiles = {
  'ui/toast_screen.json': { namespace: 'toast_screen', toast_progress_bar: { modifications: [{ array_name: 'controls' }] }, kc7_probe: box('r', [20, 8]) },
};

export const cases = [
  { id: 'c-packerror-join', root: root(10, { a: box('g', [20, 8]), 'p@toast_screen.kc7_probe': { offset: [30, 0] } }) },
];
```

- c-packerror-join: `operation` 이 없는 연산은 코드 8 로 그 사본을 버린다(NB-881, NB-888). 버려지면 같은 사본의 `kc7_probe` 도 없어 x 30 에 빨강이 없다. 실측 jui70-kc-7: 빨강 없음, `kc7_probe` 를 못 찾았다는 줄만 남고 사본 오류 자체의 `[UI]` 줄은 없다. 2026-12-12 실행에서는 사본 오류가 없는 kit 에서도 입장 문장이 나왔으므로, 그 원인을 없앤 월드에서만 아래 판정이 된다. 월드에 들어갈 때 채팅에 `At least one of your resource or behavior packs failed to load.` 가 나오면 UI 팩 오류가 판정에 들어가는 것이고, 나오지 않으면 NB-909 의 다른 목록이라는 읽기와 맞는다. 화면이 열릴 때 뜨는 팩 오류 알림 창(i8-clip 을 가린 것)은 이것과 따로 적는다.

디버깅 규칙의 kit 은 `golden-measure/cases/kd-3.mjs`(DBG-08, 09, 15, 24, 25, 30, 32) 와 `kd-4.mjs`(DBG-34 의 로그 문구) 다. 사례별 코드 예상은 같은 이름의 `.expect.md` 에 있다. kd-dbg30-literals 는 `1e-2` 가 `-` 에서 끊기는지(17 NB-721), kd-dbg25-vanilla 는 NB-451 의 표를 가른다.
