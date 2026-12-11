# 07. 컬렉션, 그리드, 스택 패널

Windows 1.26.70.3 클라이언트(Minecraft.Windows.exe)의 컬렉션(collection), 그리드(grid), 팩토리 자식 수, 스택 패널(stack_panel) 동작을 정리한다. 모두 정적 분석 결과이며 실측하지 않았다. 레이아웃 용어(규칙, 항, 크기 식 모드)는 08-layout.md 를 따른다.

## NB-320 grid 속성 파싱
- 함수: 0x145e69f10 (grid 파서), 0x140db4430 (정수 쌍), 0x140db4c20 (열거)
- 확신도: 높음, 각 속성의 읽는 함수와 기본값을 확인했다.

| 속성 | 형태 | 기본값 | 처리 |
|---|---|---|---|
| `grid_dimensions` | `[x, y]` 정수 배열 | `[0, 0]` | 배열이 아니면 (0, 0). 원소가 없으면 그 축은 0. |
| `maximum_grid_items` | 정수 | 0 | 숫자가 아니면 0. |
| `grid_dimension_binding` | 문자열 | 빈 문자열 | 바인딩 대상 이름으로 저장 (NB-323). |
| `collection_name` | 문자열 | 빈 문자열 | grid 컴포넌트 안에도 따로 저장한다. |
| `grid_rescaling_type` | `horizontal`, `vertical`, `none` | `none` | NB-321. |
| `grid_fill_direction` | `horizontal`, `vertical`, `none` | `none` | NB-321. |
| `grid_item_template` | 컨트롤 참조 | 없음 | NB-324. |

`grid_dimension_binding` 이 `#` 으로 시작해야 하는지 검사하는 코드는 보이지 않았다. 문자열을 그대로 저장하고, 바인딩 적용 단계에서 대상 이름과 비교한다.

## NB-321 grid_rescaling_type, grid_fill_direction 값
- 함수: 0x140db4c20
- 확신도: 높음, 문자열 표와 오류 처리를 확인했다.

| 문자열 | 내부 값 |
|---|---|
| `horizontal` | 0 |
| `vertical` | 1 |
| `none` | 2 |

- 대소문자를 구분하는 정확한 일치.
- 표에 없는 문자열은 로그 없이 기본값(`none`)이 된다.
- null 이 아닌 비문자열은 `JSON UI parse failure - expected a string.` 를 남기고 기본값.
- 같은 파서가 다른 곳(예: orientation 계열)에서도 쓰이는지는 확인하지 않았다.

## NB-322 그리드 셀 수와 셀 생성, 삭제
- 함수: 0x145ead020 (그리드 셀 갱신), 0x14641a1e0 (호출자), 0x140dd3090 (속성 백에 정수 쓰기, 값이 다를 때만)
- 확신도: 높음 (개수 결정과 변경 시에만 갱신), 중간 (보이는 범위 인자의 출처).

셀 개수 결정:
1. `grid_rescaling_type` 이 `horizontal` 또는 `vertical` 이면 `maximum_grid_items`.
2. `none` 이면 `grid_dimensions` 의 x 곱하기 y.
3. 정한 개수를 컨트롤 속성 백의 `#grid_number_size` 에 쓴다. 저장된 값과 같으면 쓰지 않는다.

`collection_length` 라는 문자열은 바이너리에 없다. 그리드 셀 개수는 위 1, 2 로만 정해진다. `#grid_number_size` 는 엔진이 쓰는 출력 값이고, 팩이 이 이름에 값을 넣어도 셀 수는 바뀌지 않는다(18 문서 NB-764). 쓰기 함수 0x140dd3090 은 새 값을 bag 에 넣은 뒤 바인딩 퍼뜨리기를 부르므로, 이 이름을 읽는 바인딩은 셀 수를 받는다.

생성과 삭제:
- 호출자가 넘기는 시작, 끝 인덱스(보이는 범위로 보임)를 [0, 개수] 로 자른다.
- 저장해 둔 이전 범위와 같으면 아무것도 하지 않는다. 즉 매 프레임 호출되어도 범위가 바뀔 때만 셀을 만든다.
- 셀이 더 필요하면 재사용 풀에서 꺼내고, 풀이 비면 grid_item_template 을 복제해서 만든다.
- 남는 셀은 삭제하지 않고 재사용 풀로 옮긴다.
- 각 셀의 grid item 컴포넌트에 인덱스를 넣고, 새 범위와 x 곱하기 y 값을 저장한다.

셀 이름 규칙과 셀 바인딩은 이 문서 범위가 아니다.

## NB-323 grid_dimension_binding 과 #maximum_grid_items 바인딩
- 함수: 0x145e9fd70 (바인딩 값 적용), 0x145ea3ad0
- 확신도: 높음 (값 비교 후 갱신), 낮음 (특수 플래그 의미).

- 바인딩 대상 이름이 그 그리드의 `grid_dimension_binding` 문자열과 같으면 값을 `[x, y]` 로 읽는다. 이전 차원과 다를 때만 저장하고, 그리드 크기 규칙(XGridDimension, YGridDimension)과 Width, Height 규칙을 다시 계산하도록 표시한다.
- `#maximum_grid_items` 대상은 정수를 읽어 이전 값과 다를 때만 `maximum_grid_items` 를 바꾸고 같은 규칙들을 표시한다.
- 특수 경우: 컨트롤 플래그(+0x18 의 0x10)가 꺼져 있고 grid 컴포넌트의 특정 플래그(정의 객체에서 복사한 바이트)가 켜져 있으면 차원 값을 (0, 0) 으로 취급한다. 두 플래그의 의미는 확인하지 못했다.

결론: 그리드 재구성은 바인딩 값이 실제로 바뀐 경우에만 일어난다.

## NB-324 grid_item_template 은 선언된 자식을 지운다
- 함수: 0x145e69f10, 0x145e44de0 (컨트롤 참조 해석), 0x145e42490
- 확신도: 높음, 분기를 확인했다.

`grid_item_template` 이 컨트롤로 해석되면 그리드에 `controls` 로 선언되어 있던 자식들을 비우고 템플릿만 저장한다. 템플릿이 있는 그리드에 일반 자식을 함께 선언해도 남지 않는다. 템플릿을 해석하지 못하면 선언된 자식은 그대로 둔다.

템플릿 그리드에서는 크기 식의 `%c` 항이 무시된다(08 문서 NB-304).

## NB-325 grid_position
- 함수: 0x145e57650 (공통 속성 파싱), 0x140db4430
- 확신도: 중간, 저장 위치는 확인했고 레이아웃에서 쓰는 방식은 해석하지 않았다.

`grid_position` 은 `[x, y]` 정수 쌍으로 읽어 grid item 컴포넌트에 저장한다. 배열이 아니면 (0, 0). grid item 컴포넌트가 있는 컨트롤에는 XGridPosition, YGridPosition 레이아웃 규칙이 생긴다(08 문서 NB-311). 템플릿으로 만든 셀은 NB-322 에서 인덱스를 받는다. 부모 그리드에 템플릿이 없으면 그리드 위치는 `grid_position` 값 그대로이고, 템플릿이 있으면 인덱스에서 행 먼저로 계산해 `grid_position` 을 무시한다(15 문서 NB-665). 셀 좌표와 크기는 15 문서 NB-666.

## NB-326 collection_name 과 컬렉션 컴포넌트
- 함수: 0x145e5f4f0 (컬렉션 컴포넌트 파싱), 0x145e45510 (호출자, 컨트롤 생성 분기)
- 확신도: 중간, 파싱은 높음. 어떤 컨트롤 종류가 이 파서를 부르는지는 호출 함수가 디컴파일되지 않아 확인하지 못했다.

이 파서는 컬렉션 컴포넌트를 만들고 `collection_name` 문자열을 저장한다. 컴포넌트에는 자식 수(정수), 이름, 팩토리 변수용 문자열 목록이 들어간다. grid 파서도 `collection_name` 을 자기 컴포넌트에 따로 저장한다(NB-320).

컬렉션 이름 자체가 바인딩 해석에 어떻게 쓰이는지(`collection_details` 등)는 이 문서 범위가 아니다.

## NB-327 #collection_length 바인딩
- 함수: 0x145e9fd70 (해시 0xd2db8f87 분기), 0x140dd2180, 0x140dd2410
- 확신도: 높음 (분기 존재와 갱신 조건), 중간 (값 형태 해석).

`collection_length` 라는 맨 문자열은 없지만 바인딩 대상 이름 `#collection_length` 는 대상 이름 해시 분기로 존재한다. 이 대상은 컬렉션 컴포넌트가 있는 컨트롤에 적용된다.

- 바인딩 값에서 문자열 목록을 만든다. 목록이 빈 문자열 하나뿐이면 개수는 같은 값에서 읽은 정수, 그렇지 않으면 목록 길이가 개수다.
- 목록이 저장된 목록과 다르면 개수와 목록을 바꾸고 목록 갱신 처리(0x140dd2180)를 한다.
- 목록은 같고 개수만 다르면 개수만 바꾼다.
- 그 다음 자식 수 맞추기(NB-328)를 부른다.

값 형태(숫자 하나 또는 문자열 배열)가 어떤 바인딩에서 오는지는 확인하지 않았다. 숫자를 주면 개수, 문자열 배열을 주면 각 항목이 자식 하나의 팩토리 변수가 되는 구조로 보인다(추론, NB-328).

## NB-328 컬렉션 자식 수 맞추기
- 함수: 0x140dd2410, 0x145ea9180 (자식 제거), 0x145ea76e0 (팩토리 생성), 0x145ea3f10, 0x145ea4200 (바인딩 갱신)
- 확신도: 높음, 개수 출처와 생성/제거 분기를 확인했다.

1. 목표 개수 = 컬렉션 컴포넌트의 개수. 이 값을 속성 백의 `#collection_number_size` 에 쓴다(값이 다를 때만, 0x140dd3090). 이 이름은 읽지 않으므로 팩이 넣은 값은 목표 개수를 바꾸지 않는다(18 문서 NB-764).
2. 현재 자식이 더 많으면 남는 자식을 제거한다.
3. 더 적으면 팩토리로 새 자식을 만든다. 만들 때 팩토리 변수 `name` 과 `control_id` 를 목록 항목에서 넘긴다. 새 자식의 collection_index 는 마지막 기존 자식의 인덱스 다음 값부터 이어진다.
4. 마지막으로 모든 자식의 바인딩을 다시 갱신한다.

이 함수는 `#collection_length` 값이 바뀌었을 때 호출된다(NB-327). 매 프레임 자식을 다시 만드는 경로는 보이지 않았다.

## NB-329 collection_index
- 함수: 0x145e57650
- 확신도: 중간, 생성 조건을 읽었으나 부모 참조 필드가 부모인지는 구조 추정이다.

- `ignoreCollectionItem` 이 true 가 아니고, 부모 컨트롤(으로 보이는 참조)에 컬렉션 컴포넌트가 있고 그 컬렉션 이름이 비어 있지 않을 때만 collection index 컴포넌트를 만든다.
- 초기값은 -1. `collection_index` 가 숫자이고 -1 이 아니면 그 값을 넣는다.
- 그래서 `collection_name` 이 없는 부모 아래의 `collection_index` 는 저장되지 않는다.
- 팩토리로 만든 자식은 NB-328 에서 인덱스를 받는다.

자식 컨트롤로 인덱스가 더 깊이 전파되는지(손자 컨트롤이 조상의 인덱스를 쓰는지)는 바인딩 해석 쪽이라 확인하지 않았다.

## NB-330 factory 의 max_children_size 와 insert_location
- 함수: 0x145e65960 (factory 파싱)
- 확신도: 높음 (파싱), 낮음 (런타임 효과).

| 속성 | 형태 | 기본값 | 처리 |
|---|---|---|---|
| `max_children_size` | 정수 | 0 | 숫자가 아니면 0. |
| `insert_location` | 문자열 | `back` | 정확히 `front` 일 때만 앞쪽(값 0), 그 밖의 모든 문자열과 없음은 뒤쪽(값 1). |

`insert_location` 은 대소문자를 구분하고, 알 수 없는 값에 대한 로그가 없다. `"Front"` 는 back 으로 처리된다.

`max_children_size` 가 0일 때 무제한인지, 넘칠 때 오래된 자식을 지우는지는 팩토리 실행 쪽을 해석하지 않아 확인하지 못했다.

factory 파싱 중 오류 메시지:
- `JSON UI parse failure: The factory name should not be empty!`: factory 의 `name` 이 빈 문자열일 때.
- `JSON UI parse failure: factory_variables should all be strings of json variables created higher up the tree.`: `factory_variables` 항목이 문자열이 아닐 때.

## NB-331 stack_panel 의 자식 배치: fill 은 남은 공간을 같은 몫으로 나눈다
- 함수: 0x140e79600 (stack panel 분기), 0x140e70fe0 (평가), 0x140e70c40 (fill 몫)
- 확신도: 높음 (fill 규칙, 몫, 위치 항, 실측 50/50 과 일치, orientation 값표).

orientation 은 `horizontal` 0, `vertical` 1, `none` 2 이고 기본값과 모르는 값은 vertical 이다. 배치는 0 만 가로(Width 방향으로 쌓음), 그 밖은 세로로 처리한다(15 문서 NB-670).

쌓는 축 크기:
- 쌓는 축 크기가 `fill` 인 자식: (부모 크기 - 보이는 fill 아닌 형제들의 같은 축 크기 합) / 보이는 fill 자식 수. 반올림 없음. 최소 0 으로 클램프되고(자기 `min_size` 는 쓰지 않음), `max_size` 상한은 축과 상관없이 max_size X 모드가 유효할 때만 붙는다(11 문서 NB-502, NB-503).
- 실측(1.26.70.3): 120 px 가로 스택에 20 px, fill, fill 이면 fill 둘이 각 50.
- 이전 판은 "각 fill 자식이 남은 공간 전체를 받는다"고 적었다. 항 계수 1.0 만 보고, 평가 때 곱해지는 몫 1/(fill 수)(0x140e70c40)를 놓친 잘못된 읽기였다.
- fill 이 아닌 자식은 일반 규칙(08 문서)을 쓴다. 그래서 쌓는 축의 `"100%"` 는 남은 공간이 아니라 부모 전체 크기다(실측 120 px 로 확인).

쌓는 축 위치:
- 두 번째 자식부터 위치 = 앞 형제 위치 + 앞 형제 크기(Stack panel item offset 항). 앞 형제가 숨어 있으면 크기 몫은 0.
- 스택 자식의 위치 규칙에는 `offset` 항과 오프셋 변화량 항이 붙지 않는다(11 문서 NB-504).
- `use_child_anchors` 가 false 이면 자식 컨트롤에 저장된 위치 값(컨트롤 +0x40, +0x44)이 0이 아닐 때 0으로 되돌린다(0x145e40a00).
- 교차 축 위치는 아래 NB-332.

## NB-332 stack_panel 의 use_child_anchors
- 함수: 0x140e79600, 0x140e76800
- 확신도: 높음, 두 앵커 항 호출의 대상 컨트롤과 계수를 축별로 대조했다.

`use_child_anchors` 가 true 이면 축마다 앵커 항 두 개를 붙인다. 교차 축: anchor_from 계수 곱하기 부모 크기, 빼기 anchor_to 계수 곱하기 자기 크기. 쌓는 축: 두 항 모두 자기 크기 기준이라 (from 계수 - to 계수) 곱하기 자기 크기만큼 밀리고, 이 이동은 뒤 형제 위치에도 이어진다. false 이면 앵커 항이 없어 자식은 교차 축의 시작(왼쪽 또는 위)에 붙는다. 자세한 것은 11 문서 NB-505.

## NB-333 stack panel 에서 숨은 자식
- 함수: 0x140e70fe0 (항 종류 11, 12, 13, 20 평가), 0x140e70c40
- 확신도: 중간, 평가 분기를 읽었고 실측은 없다.

보이지 않는 자식(컨트롤 +0x18 의 보임 비트 0x04, 0x08 이 모두 켜져 있지 않음)은 쌓는 위치 계산에서 크기 0 으로 다뤄져 자리를 차지하지 않고, fill 몫 계산에서도 빠진다(11 문서 NB-502, NB-504, NB-507). 항 종류 20(Stack Panel Visibility)은 `use_priority: true` 일 때만 생기며 `priority`, `priority_rule` 로 넘치는 자식을 숨기는 규칙이다(11 문서 NB-513, 15 문서 NB-669). 부모의 `%c`, `%cm` 에는 숨은 자식의 고정 크기가 들어간다(15 문서 NB-671). `ignored` 컨트롤은 정의 로드 단계에서 빠지는 것으로 보이며 다른 작업자 영역이다.

## NB-334 collection_panel 과 grid_page_indicator
- 함수: 0x140dacee0 (컨트롤 종류 이름표), 0x140dad8c0, 0x140dad940
- 확신도: 높음 (이름과 종류 번호), 낮음 (동작).

종류 이름표에서 `collection_panel` 은 종류 번호 2, `grid_page_indicator` 는 종류 번호 22 다. 두 함수는 이름-번호 쌍을 만드는 일만 한다. 컨트롤 생성 분기 함수 0x145e45510 이 디컴파일 시간 제한을 넘겨, 이 종류들에 어떤 컴포넌트(컬렉션, 그리드 등)가 붙는지 확인하지 못했다.

## NB-335 재구성 시점 정리
- 함수: 0x145e9fd70, 0x145ead020, 0x140dd2410
- 확신도: 높음, 세 경로 모두 이전 값과 비교한 뒤에만 갱신한다.

| 대상 | 재구성 조건 |
|---|---|
| 그리드 차원 | `grid_dimension_binding` 값이 이전과 다를 때 |
| 그리드 최대 개수 | `#maximum_grid_items` 값이 이전과 다를 때 |
| 그리드 셀 | 보이는 범위나 개수가 이전과 다를 때. 개수는 `#grid_number_size` 로 덮어쓸 수 있다. |
| 컬렉션 자식 | `#collection_length` 목록 또는 개수가 바뀔 때. 개수는 `#collection_number_size` 로 덮어쓸 수 있다. |
| 크기 | `#size_binding_*` 값이 이전 size 와 다를 때 (08 문서 NB-314) |

## 남은 것
- 어떤 컨트롤 종류가 컬렉션 컴포넌트, grid 컴포넌트를 만드는지(collection_panel, grid, grid_page_indicator 대응).
- grid_page_indicator 동작.
- `max_children_size` 의 런타임 효과.
- `#grid_number_size`, `#collection_number_size` 를 쓰는 바인딩이 어디서 오는지.
- grid 컴포넌트에 정의 객체에서 복사되는 바이트(NB-323 특수 경우)의 의미.
