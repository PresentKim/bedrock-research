# 팩토리, grid, 컬렉션이 만든 컨트롤의 이름 (1.26.70.3)

대상: Windows Minecraft 1.26.70.3. 해석 시점과 범위는 `01-view-binding-resolution.md`를 함께 본다.

## NB-120 팩토리 정의 두 가지 형태

- 함수: 0x145e57650, 0x145e65960, 0x140db0be0, 0x140dacee0
- 확신도: 높음, 두 호출 위치의 인자와 타입 번호 표를 확인했다.

0x145e57650은 팩토리 파서 0x145e65960을 두 곳에서 부른다.

- 컨트롤 타입 번호가 5(`"factory"`, 타입 이름 표 0x140dacee0에서 5번은 문자열 factory, 6번은 grid)이고 컨트롤 JSON 자체에 `control_name` 또는 `control_ids`가 있으면, 컨트롤 JSON을 팩토리 정의로 쓰고 이름 필수 검사를 끈다 (두 번째 인자 1).
- 그 밖에는 `factory` 객체를 읽는다. 이 객체는 먼저 0x140dabe60을 거치므로 `ignored`와 `variables`가 통한다. 이 경우 `name`이 비면 에러 "JSON UI parse failure: The factory name should not be empty!"가 나온다.

팩토리 `name`은 팩토리 컴포넌트(+0x20)에 저장되는 팩토리 자체의 이름이다. 만들어지는 컨트롤의 이름이 아니다. 코드 쪽에서 팩토리를 이름으로 찾을 때 쓰인다고 보이지만 이 문서에서는 사용처를 확인하지 않았다.

## NB-121 control_name 과 control_ids 의 우선순위

- 함수: 0x145e65960
- 확신도: 높음

`control_name`이 비어 있지 않으면 그 def로 프로토타입을 하나 만들고 `control_ids`는 읽지 않는다. `control_name`이 비었을 때만 `control_ids` 객체를 읽어 "키 문자열 대 def 참조 문자열" 표를 만든다.

`factory_variables`는 두 경우 모두 읽는다. 배열의 각 원소가 문자열이 아니면 에러 "JSON UI parse failure: factory_variables should all be strings of json variables created higher up the tree."를 남기고, 원소마다 그 시점 조상 트리에서 변수 값을 구해 이름과 값 쌍으로 저장한다. 이 쌍은 control_ids 경로의 런타임 생성 때 def 변수로 넘어간다 (NB-123). control_name 경로에서는 생성 시 쓰이는 곳을 찾지 못했다.

## NB-122 control_name 경로: 프로토타입 복제, 이름은 def 이름

- 함수: 0x145e65960, 0x145e44de0, 0x145e452b0, 0x145e3e9b0, 0x145ea76e0
- 확신도: 높음 (복제), 중간 (def 이름 규칙은 측정 로그와 0x145e44de0의 이름 복사로 판단)

control_name 경로의 셀은 파싱 때 만든 프로토타입을 복제한 것이다. 복제는 이름(+0x20)을 포함해 그대로 복사한다. 프로토타입의 이름은 0x145e44de0이 def 참조를 풀면서 얻은 def의 이름이다. `ns.def` 형태로 참조했으면 네임스페이스를 뺀 `def` 부분이 이름이 된다. 측정 로그의 `referenced by control 'match_move'`가 이 이름이다.

따라서 control_name 셀은 모두 같은 이름을 가진다. 셀 이름을 바꾸는 것은 생성 요청의 `name`뿐이다 (NB-124).

## NB-123 control_ids 경로: 요청의 control_id 로 def 를 골라 새로 만든다

- 함수: 0x145ea76e0, 0x145e44cb0, 0x145ec0d80
- 확신도: 높음

FactoryComponent 생성 0x145ea76e0은 프로토타입이 없으면 요청 JSON의 `control_id`를 `control_ids` 표에서 찾는다 (키 비교, 64비트 FNV-1a 해시 버킷). 못 찾고 호출자가 로그를 요청했으면 "FactoryComponent::create - {} was not found in the control_id list!"를 남긴다.

찾으면 변수 묶음을 만든다. 요청 JSON의 키 중 `$`로 시작하는 것은 모두 변수로 넣고, 그 위에 `factory_variables` 쌍을 덮어쓴다. 그다음 0x145e44cb0으로 def를 새로 실체화한다. 이때 이름은 그 def의 이름이다. 이 경로는 0x145e44de0을 거치므로 생성 직후 해석이 돌고, 부모는 팩토리 소유 컨트롤이라 탐색 루트는 화면 루트다.

## NB-124 요청의 name 이 있으면 셀 이름을 덮는다

- 함수: 0x145ea76e0
- 확신도: 높음

0x145ea76e0은 요청 JSON에서 `name`(기본 빈 문자열)을 읽는다. 컨트롤을 만든 뒤 이 값이 비어 있지 않으면 새 컨트롤의 이름(+0x20)을 이 값으로 바꾼다. 비어 있으면 NB-122, NB-123의 def 이름이 남는다.

`exclusive`가 true이면 만들기 전에 0x145ea8b50을 부른다 (같은 이름의 기존 자식을 정리하는 동작으로 보이나 본문은 확인하지 않았다).

이름 덮기는 해석보다 뒤에 일어난다. control_name 경로(0x145e452b0)와 control_ids 경로(0x145e44cb0) 모두 생성 함수 안에서 해석이 끝난 뒤 돌아와서 이름을 바꾼다. 그래서 해석 에러 메시지의 "referenced by control" 이름은 요청 name이 아니라 def 이름이다. 반대로 셀을 이름으로 찾는 쪽(다른 컨트롤의 source_control_name)은 이름이 바뀐 뒤의 이름으로 찾아야 한다. 단, 그 다른 컨트롤의 해석이 셀 생성보다 먼저 끝났다면 셀은 아직 없다.

## NB-125 요청을 만드는 쪽

- 함수: 0x140dd2410, 0x145e1c380, 0x14646f2d0
- 확신도: 중간, 호출 위치와 요청 키만 확인했다.

0x145ea76e0을 부르는 곳은 세 곳이다.

- 0x14646f2d0: 호출자가 준 요청 JSON을 그대로 넘긴다. 화면 컨트롤러(C++) 쪽에서 팩토리 생성을 요청하는 경로로 보인다. 이 경우 `name`과 `control_id`는 게임 코드가 정한다. JSON UI만 보고는 알 수 없다.
- 0x145e1c380: `control_id` 키를 코드 안의 고정 문자열로 채워 부른다.
- 0x140dd2410: 바인딩 값 적용 함수 0x145e9fd70에서 불린다. 바인딩 값이 문자열 목록일 때 자식 수를 목록 길이에 맞추고 (속성 묶음의 `#collection_number_size`가 있으면 그 값을 쓴다), 모자란 자식마다 요청 `name`과 `control_id`를 목록의 같은 문자열로 채워 만든다. 즉 이 경로의 셀 이름은 그 control_id 문자열과 같다. 어떤 대상 속성 이름의 바인딩이 이 경로로 들어오는지는 특정하지 못했다.

## NB-126 grid 셀 이름

- 함수: 0x145e69f10, 0x145ead020, 0x145e452b0
- 확신도: 높음 (복제), 중간 (이름을 바꾸는 코드가 없다는 판단은 0x145ead020 본문 기준)

grid 파서는 `grid_item_template` def를 프로토타입 하나로 만들고 (0x145e44de0, 부모는 grid 컨트롤) grid 컨트롤의 자식 목록을 비운다. grid 셀은 0x145ead020이 프로토타입을 0x145e452b0으로 복제하거나, 반납된 셀 풀(+0x80)에서 꺼내 붙인다. 이 함수에는 이름을 바꾸는 코드가 없다. 셀은 모두 템플릿 def 이름을 그대로 가진다. 셀마다 다른 것은 컬렉션 인덱스(셀 컴포넌트 +0x10, 처음 -1)다.

grid 템플릿도 팩토리 프로토타입과 같이 파싱 도중 부분 트리로 한 번 해석된다 (01 문서 NB-108).

## NB-127 해석 에러 메시지에 나오는 이름 정리

- 함수: 0x145e43080, 0x145ea76e0, 0x145ead020
- 확신도: 높음

| 생성 경로 | 메시지의 두 번째 이름 |
|---|---|
| 화면 로딩의 보통 컨트롤 | 정의의 컨트롤 이름 (`이름@기반`의 앞부분) |
| 팩토리 control_name 프로토타입과 셀 | control_name이 가리키는 def 이름 |
| 팩토리 control_ids 셀 | control_ids 값이 가리키는 def 이름 (요청 name이 있어도 해석 시점에는 아직 def 이름) |
| grid 템플릿과 셀 | grid_item_template이 가리키는 def 이름 |

바인딩이 템플릿 def의 자손 컨트롤에 있으면 그 자손의 이름이 나온다.

## 남은 것

- `name1`처럼 번호가 붙는 자동 이름을 만드는 코드는 이번에 본 경로(0x145ea76e0, 0x145e452b0, 0x145ead020, 0x140dd2410, 0x145e3e9b0)에서 찾지 못했다. 다른 경로에 있는지는 확인하지 않았다.
- 0x140dd2410에 문자열 목록을 넘기는 바인딩의 대상 속성 이름을 특정하지 못했다.
- 0x145ea8b50(`exclusive`) 본문과 팩토리 `name`의 사용처는 확인하지 않았다.
- def 참조를 이름으로 바꾸는 규칙(0x140daf300)은 작업자 B 영역이라 깊이 보지 않았다. NB-122의 "네임스페이스를 뺀 부분"은 측정 로그와 맞춘 판단이다.
