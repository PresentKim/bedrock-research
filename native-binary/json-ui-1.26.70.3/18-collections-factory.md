# 18. 컬렉션, 팩토리, 컬렉션 인덱스

Windows 1.26.70.3 클라이언트(Minecraft.Windows.exe) 정적 분석. 02, 07, 01 문서의 팩토리와 컬렉션 내용을 생성 경로까지 이어서 읽었다. 컨트롤 필드는 14 문서 표를 따른다(+0x18 플래그, bit 0x10 은 실제 보이기 NB-612, +0x88 부모, +0x98/+0xa0 자식 배열, +0x130 문맥).

팩토리 컴포넌트 필드:

| 위치 | 내용 |
|---|---|
| +0x20 | 팩토리 `name` |
| +0x40 부터 | `control_ids` 표(키는 64비트 FNV-1a) |
| +0x80, +0x88 | `factory_variables` 쌍 목록(쌍 하나 0x30, 이름 +0, 값 +0x20) |
| +0x98 | `control_name` 원형 컨트롤 |
| +0xa8, +0xb0 | 만든 컨트롤 목록(약한 참조) |
| +0xc0 | `type: factory` 가 `control_name`/`control_ids` 를 직접 가질 때 1 |
| +0xc4 | `max_children_size` |
| +0xc8 | `insert_location` (0 앞, 1 뒤) |

컬렉션 컴포넌트 필드: +0x8 소유 컨트롤, +0x10 개수, +0x18 컬렉션 이름, +0x38/+0x40 문자열 목록(항목 0x20).

## NB-760 factory 속성 파싱
- 함수: 0x145e65960
- 확신도: 높음, 키 문자열과 저장 위치, 비교 문자열을 직접 확인했다.

- 읽는 키: `name`, `control_name`, `control_ids`, `factory_variables`, `max_children_size`, `insert_location`.
- `type: factory` 가 `control_name` 이나 `control_ids` 를 직접 가진 형태로 들어오면 +0xc0 을 1로 둔다.
- `control_name` 이 있으면 원형을 0x145e44de0 으로 만들고(부모는 팩토리를 가진 컨트롤, 그 스코프의 변수 사용), 이어서 팩토리를 가진 컨트롤의 자식 배열(+0x98..+0xa0)을 통째로 비운다. 그래서 `control_name` 팩토리 호스트에 선언한 `controls` 는 남지 않는 것으로 읽힌다(실측하지 않음).
- `factory_variables` 는 원형을 만든 뒤 읽어 이름과 값 쌍으로 저장한다. 이 쌍은 `control_ids` 생성(NB-761)에서만 쓰인다.
- `max_children_size`: 값 종류가 정수(종류 1)일 때만 읽고, 아니면 0.
- `insert_location`: 기본 문자열 `"back"`. 값이 정확히 `"front"`(5바이트 비교)면 0(앞), 그 밖은 1(뒤).
- `JSON UI parse failure: The factory name should not be empty!`, `JSON UI parse failure: factory_variables should all be strings of json variables created higher up the tree.` 문자열은 1.26.70.3 에도 있다. 두 문자열을 쓰는 위치는 이번에 확인하지 않았다.

## NB-761 FactoryComponent::create
- 함수: 0x145ea76e0 (생성), 0x145ea8b50 (exclusive 정리), 0x145e452b0 (원형 복제), 0x145e44cb0 (control_ids 정의로 생성), 0x145e41910 (붙이기), 0x145e42080 (첫 자식 제거), 0x145e422c0 (마지막 자식 제거), 0x145ec0d80 (로그)
- 확신도: 높음, 함수 전체 흐름을 읽었다.

인자는 (팩토리, 결과, 요청 JSON, 로그 여부)다. 순서:

1. 만든 컨트롤 목록에서 이미 사라진 항목을 지운다.
2. 요청의 `name` 을 읽는다. 요청의 `exclusive` 가 true 면 이 팩토리가 만든 컨트롤 가운데 이름이 같은 것을 모두 없앤다(0x145ea8b50).
3. 붙일 컨테이너: 팩토리를 가진 컨트롤. +0xc0 이 1이면(직접 형태의 `type: factory`) 그 컨트롤의 부모.
4. 원형(`control_name`)이 있으면 원형을 복제해 컨테이너에 붙인다. `insert_location` 이 뒤(1)면 자식 배열 끝에, 그 밖은 맨 앞에 넣는다.
5. 원형이 없으면(`control_ids`) 요청의 `control_id` 를 표에서 찾는다. 없으면 로그 여부가 켜졌을 때 `FactoryComponent::create - {} was not found in the control_id list!` 를 남기고 아무것도 만들지 않는다. 있으면 새 JSON 객체를 만들어 요청에서 `$` 로 시작하는 키를 넣고, `factory_variables` 쌍을 그 위에 덮어쓴 뒤, 컨테이너의 문맥(+0x130)과 함께 정의를 만들어 붙인다. 이 변수 객체는 생성할 때마다 새로 만든다. 실측에서는 `factory_variables` 를 적지 않은 호스트에도 다른 팩토리 인스턴스의 값이 보였다(jui70-kn-2 col29). 값은 이 객체가 아닌 곳, 아마 함께 넘기는 컨테이너 문맥(+0x130)에서 남는 것으로 추론하며 그 경로는 확인하지 않았다.
6. 요청 `name` 이 비어 있지 않으면 새 컨트롤 이름을 그것으로 바꾸고, 만든 컨트롤 목록에 넣는다.
7. `max_children_size` 가 0보다 클 때만: 컨테이너의 전체 자식 수(선언한 자식, 숨은 자식 포함)가 한도보다 큰 동안 뒤 삽입이면 첫 자식을, 앞 삽입이면 마지막 자식을 없앤다. 0 이하는 한도 없음.

## NB-762 이름으로 팩토리 찾기와 엔진 요청
- 함수: 0x14646f2d0 (이름으로 생성), 0x1465c05f0 (서버 폼), 0x146765480 (HUD 타이틀, 아이템 이름, 팁), 0x146774e50 (액션바), 0x14677c550 (채팅)
- 확신도: 높음 (찾기), 중간 (각 컨트롤러의 요청 키 전체 목록)

- 화면에 등록된 팩토리 컨트롤 목록(화면 +0xd0)을 모두 돈다. 컨트롤 이름이나 팩토리 `name` 이 요청 이름과 같은 것마다 NB-761 을 로그 끔으로 부른다. 멈추지 않으므로 같은 이름의 팩토리가 여럿이면 모두 하나씩 만든다.
- 서버 폼: `server_form_factory` 에 `{name: "popup_dialog", exclusive, control_id: "long_form" 또는 "custom_form", ...}`.
- HUD 타이틀: `hud_title_text_factory` 에 `{name, control_id: "hud_title_text", exclusive, $title_text, $subtitle_text, $title_fade_in_time, ...}`. 같은 함수가 `item_text_factory`, `hud_tip_text_factory` 에도 요청한다.
- 액션바: `{name, control_id: "hud_actionbar_text", exclusive, $actionbar_text, ...}`.
- 채팅: `chat_item_factory` 에 `{name: "chat_grid_item", control_id: "chat_item", $chat_item_lifetime}`. exclusive 가 없어 줄마다 쌓인다.

## NB-763 #collection_length 적용
- 함수: 0x145e9fd70 (해시 0xd2db8f87 분기), 0x140dd2180 (목록 비교와 정리)
- 확신도: 높음, 분기를 모두 읽었다.

컬렉션 컴포넌트가 있는 컨트롤에서만 처리한다.

| 조건 | 결과 |
|---|---|
| 컨트롤 실제 보이기(+0x18 bit 0x10) 꺼짐 | 개수 0, 목록 비움 |
| 값이 정수 또는 부호 없는 정수(종류 1, 2)이고 -1 이 아님 | 개수 = 값, 목록 비움 |
| 값이 배열 | 원소마다 문자열로 바꾼 목록, 개수 = 원소 수 |
| 그 밖(bool, 실수 종류, 문자열, null, -1) | 목록이 빈 문자열 하나가 된다. 팩토리가 있으면 처음 적용 때 개수가 1 이 된다(NB-907) |

종류 검사는 엄격하다(0x140003620 은 종류 1, 0x140003630 은 종류 2 만 참). 그래서 bool 은 1/0 으로 바뀌지 않는다.

목록이 저장된 것과 다르면 0x140dd2180 이 공통 앞부분은 두고, 새 목록이 단순히 늘어난 것이 아니면 처음 달라진 위치부터 만든 항목을 없앤 뒤 개수를 새 목록 길이로, 목록을 새 목록으로 바꾼다. 이 함수는 컨트롤에 팩토리 컴포넌트가 없으면 아무것도 하지 않는다. 이어서 NB-764 동기화를 부르고 바인딩을 다시 건다.

## NB-764 컬렉션 동기화와 #collection_number_size, #grid_number_size
- 함수: 0x140dd2410 (동기화), 0x140dd3090 (값이 다를 때만 쓰기), 0x145ea9180 (뒤쪽 항목 제거), 0x145ead020 (grid)
- 확신도: 높음

1. 다른 컴포넌트에 알림(종류 6)을 보낸다.
2. 팩토리 컴포넌트가 있으면 +0xc0 을 0으로 내린다. 그래서 컬렉션 동기화로 만드는 컨트롤은 팩토리 컨트롤 자신에 붙는다.
3. 목표 개수를 property bag 의 `#collection_number_size` 에 쓴다. 이 이름을 읽는 코드는 없다(07 문서 NB-328).
4. 현재 개수는 소유 컨트롤의 전체 자식 수다(선언한 자식 포함).
5. 목표가 작으면 만든 목록에서 목표 이상 위치의 항목을 없앤다.
6. 목표가 크면 시작 인덱스를 마지막 자식의 collection-index 값 + 1(없으면 0)로 두고, 현재 개수부터 목표 - 1 까지 하나씩 만든다. 요청의 `name` 과 `control_id` 는 목록에 그 위치 문자열이 있으면 그 값이다. 로그 켬으로 NB-761 을 부르고 새 자식의 인덱스를 시작 인덱스부터 차례로 준다.
7. 팩토리가 없으면 아무것도 만들지 않는다. 끝에 모든 자식의 바인딩을 새로 고친다.

결과: 숫자 길이는 이름 없는 요청이 되어 `control_name` 원형만 만든다. `control_ids` 팩토리는 빈 `control_id` 를 찾지 못해 로그만 남긴다. 배열 길이는 원소 문자열이 곧 `control_id` 다. 선언한 자식이 있는 호스트는 그 수만큼 덜 만든다.

grid(0x145ead020)도 같은 방식으로 `#grid_number_size` 에 쓴다(07 문서 NB-322).

## NB-765 #maximum_grid_items 적용
- 함수: 0x145e9fd70 (해시 0xc1e6da12 분기)
- 확신도: 높음

컨트롤 실제 보이기 비트가 켜져 있거나 grid 의 +0x98 바이트가 0이면 정수 값을 읽고, 아니면 0으로 본다. 저장된 값과 다를 때만 바꾼다.

## NB-766 collection_index 파싱 조건
- 함수: 0x145e57650 (0x145e59187 부근)
- 확신도: 높음

컨트롤 종류와 상관없이, `ignoreCollectionItem` 이 true 가 아니고 부모(+0x88)에 이름이 비지 않은 컬렉션 컴포넌트가 있을 때만 `collection_index` 를 읽어 collection-index 컴포넌트를 만든다. 그 밖에는 읽지 않으므로 03 문서 NB-216 경로로 `Unknown property [collection_index]` 가 나온다. `collection_name` 을 읽는 종류는 09 문서 NB-403 대로 stack_panel, collection_panel, grid 뿐이다.

## NB-767 컬렉션 바인딩의 인덱스 찾기
- 함수: 0x145e1b080 (위로 찾기), 0x145ea2e00 (바인딩 등록), 0x1464340c0 (장면 등록, 0x14642eeb0 보이기 처리에서 부름), 0x145e9f900 (평가)
- 확신도: 높음

- `collection` 바인딩 기록(종류 2, 0x108바이트)의 인덱스(+0x100)는 등록 때 0x145e1b080(컨트롤, 컬렉션 이름)으로 정한다.
- 0x145e1b080 은 자기부터 부모로 올라간다. 각 컨트롤에서 grid item 컴포넌트가 있고 부모 grid 의 컬렉션 이름(+0x58)이 같으면 grid item 인덱스(+0x10)를, collection-index 컴포넌트가 있고 부모 컬렉션 이름(+0x18)이 같으면 그 인덱스를 돌려준다. 루트까지 맞는 것이 없으면 0.
- 그래서 인덱스는 아래로 물려받고, 인덱스를 주는 조상이 없으면 0번 항목을 읽는다.
- 평가(0x145e9f900)는 인덱스가 0보다 작거나 이름이 없는 collection 기록을 건너뛴다. once 기록은 인덱스가 -1 인 동안 기다린다.

## NB-768 collection_details 와 #collection_index
- 함수: 0x145ea2e00, 0x145e43860, 0x145ebfef0, 0x1464657a0
- 확신도: 높음 (쓰기), 중간 (0x1464657a0 의 쓰임)

- 키 앞부분은 `#` 에 `binding_collection_prefix` 가 있으면 `<prefix>_` 를 붙인 것이다.
- 컬렉션 이름이 있으면 NB-767 과 같은 방법으로 인덱스를 찾아 컨트롤 자기 bag 에 `#<p>collection_name`(문자열)과 `#<p>collection_index`(정수)를 쓴다.
- 이름이 없으면 하위 트리를 돌아 `#<p>collections` 를 쓴다.
- `#collection_index` 를 bag 에 쓰는 곳은 이것뿐이다. 그리드 칸이나 팩토리 항목도 이 바인딩이 없으면 bag 에 인덱스가 없다.
- 0x1464657a0(함수 객체, 포인터 0x1505235c0)은 보이는 컨트롤 가운데 bag 의 `#collection_name`, `#collection_index` 가 목표와 같은 것을 찾는다. 서버 폼 버튼 누름은 이 함수를 쓰지 않는다(NB-776).

## NB-769 #collection_total_items, #form_button_length 를 쓰는 곳
- 함수: 0x14166c9f0, 0x1465bf520
- 확신도: 높음 (참조 위치), 낮음 (각 함수의 화면)

`#collection_total_items` 문자열은 0x14166c9f0 한 곳만 쓴다. NB-764 의 일반 컬렉션 코드는 이 이름을 쓰지 않으므로 모든 컬렉션에 생기는 값이 아니다. `#form_button_length` 는 서버 폼 컨트롤러 영역의 0x1465bf520 한 곳만 쓴다.

## NB-770 처음 열 때 빈 팩토리의 후보 경로
- 함수: 0x145e9fd70, 0x145e9f900, 0x146427070
- 확신도: 낮음, 각 조각은 확인했지만 시간 순서는 추론이다.

NB-763 은 호스트의 실제 보이기 비트가 꺼져 있으면 길이를 0으로 적용한다. 조건이 기본인 바인딩은 갱신이 들어올 때만 평가되므로, 그때 호스트가 아직 보이기 전이면 0으로 남는다. always 기록은 화면 업데이트마다 다시 평가되어 보이게 된 뒤 바른 길이가 들어간다(06 문서 NB-149). 첫 열기에 비었다가 `always` 로 고쳐진 실측(COL-36, COL-40, COL-47, COL-48)과 맞지만 실제 순서는 확인하지 않았다. 만든 컨트롤 쪽의 보이기 비트는 NB-778.

## NB-775 stack_panel, collection_panel 은 collection_name 없이도 컬렉션 컴포넌트를 만든다
- 함수: 0x145e5f4f0 (stack_panel 과 collection_panel 파서가 부름, 09 문서 NB-409)
- 확신도: 높음

- 0x145e5f4f0 은 `collection_name` 을 읽기 전에 컬렉션 컴포넌트(vtable 0x15030bbf0, 0x50 바이트, 번호 전역 0x153a7fb38)를 조건 없이 만들어 붙인다. `collection_name` 은 그 뒤에 읽어 이름 필드(+0x18)에만 쓴다.
- 그래서 두 종류는 이름이 없어도 NB-763 의 `#collection_length` 를 처리한다. `panel` 은 이 함수를 부르지 않아 컬렉션 컴포넌트가 없고, `factory` 가 있어도 길이 바인딩이 아무것도 만들지 않는다.
- 이름이 빈 컬렉션 컴포넌트는 NB-766 의 조건(이름이 비지 않음)을 넘지 못하므로, 자식의 `collection_index` 는 여전히 `collection_name` 이 있을 때만 읽힌다.

## NB-776 서버 폼 버튼 누름은 누른 컨트롤 자기 bag 의 #collection_index 를 읽는다
- 함수: 0x145eb1660 (버튼 입력 이벤트 만들기), 0x145e192d0 (property bag 얻기), 0x146407180 (이벤트 분배), 0x1465bf520 (서버 폼 컨트롤러 등록), 0x146409b70 (처리기 등록), 0x1466217a0 (처리기 본문, 함수 객체 vtable 0x150534be0)
- 확신도: 높음

- 버튼 입력 이벤트는 매핑을 가진 컨트롤(누른 컨트롤) 자기 property bag 을 싣는다. bag 은 컨트롤 +0x78 에 있고 없으면 이때 만든다.
- 분배기는 `to_button_id` 의 해시로 화면에 등록된 처리기를 찾아 그 bag 과 함께 부른다.
- 서버 폼 컨트롤러는 `button.form_button_click`(해시 0xed4d38eb)에 처리기를 등록한다. 처리기는 bag 에서 `#collection_index` 만 읽고, 값 종류가 정수(1 또는 2)이고 -1 이 아닐 때만 그 버튼을 고른 것으로 표시한다(폼 종류가 따로 정해진 경우 `buttons` 의 그 칸 `option_index` 를 읽는다). 값이 없으면 아무것도 표시하지 않아 응답은 취소가 된다.
- 조상의 bag 은 보지 않는다. `#collection_index` 를 bag 에 쓰는 것은 NB-768 의 `collection_details` 바인딩뿐이므로, 누른 컨트롤 자신에 그 바인딩이 있어야 한다. NB-768 의 짝 찾기 함수 0x1464657a0 은 이 경로에 쓰이지 않는다.
- 같은 컨트롤러가 `form_buttons`(해시 0x8e473f9d) 컬렉션 세 곳과 `#form_button_length`(해시 0x65aa6eda, NB-777)를 등록한다.

## NB-777 #form_button_length 는 읽을 때마다 buttons 배열 길이를 센다
- 함수: 0x1465bf520 (등록, 0x1465bfd8d), 0x146621b70 (값 함수, 함수 객체 vtable 0x150534c40 슬롯 2)
- 확신도: 높음

- 값 함수는 컨트롤러 +0xda0 의 폼 JSON 에서 `buttons` 를 찾아, 배열이면 원소 수, 객체 종류(7)면 그 크기, 그 밖은 0 을 돌려준다.
- 저장된 최댓값이나 이전 폼의 값은 없다. 규칙 COL-34 의 "가장 큰 폼의 수가 남는다" 실측은 이 함수로 설명되지 않는다. 바인딩이 다시 평가되지 않은 경우를 후보로 본다(추론).

## NB-778 만든 컨트롤의 보이기 비트
- 함수: 0x145e3e9b0 (컨트롤 복제), 0x145e41910 (붙이기), 0x145e40f50, 0x14642eeb0 (장면 보이기 처리)
- 확신도: 중간 (복제와 붙이기의 비트 처리), 높음 (만든 직후 bit 0x10 은 꺼짐, NB-905)

- 복제는 원형의 +0x18 플래그 가운데 0x04, 0x08, 0x20, 0x40, 0x80 을 옮기고 0x02 를 지운다. 실제 보이기 bit 0x10 은 옮기지 않는다.
- 붙이기는 bit 0x40(자기 0x20 과 부모 0x40 의 곱)만 다시 계산하고 바뀌었으면 0x145e40f50 을 부른다. bit 0x10 은 계산하지 않고, 장면 보이기 처리(0x14642eeb0)가 나중에 정한다.
- 새 컨트롤은 bit 0x10 이 꺼진 채로 만들어진다(NB-905). NB-764 는 만든 직후 모든 자식의 바인딩을 새로 고치는데, 이때 새 컨트롤의 `visible` 조건 바인딩은 건너뛰고(06 문서 NB-149), 그 컨트롤이 다시 컬렉션 호스트라면 NB-763 이 길이를 0 으로 적용한다. 장면 보이기 처리가 언제 bit 0x10 을 켜는지(같은 업데이트 안인지 다음 업데이트인지)는 정하지 못했다.

## NB-905 새 컨트롤의 처음 플래그는 0x6d 다
- 함수: 0x145e45510 (컨트롤 생성, 0x145e455d8 에서 플래그 저장), 0x145e40a40 (`visible` 두 비트 쓰기), 0x14642eeb0, 0x146433db0 (장면 보이기 처리, 14 문서 NB-612)
- 확신도: 높음. make_shared 블록 안 컨트롤의 +0x18 에 상수를 쓰는 명령을 직접 읽었고, 같은 자리의 +0x60 이 1.0(alpha 기본, 14 문서 표)인 것으로 컨트롤 위치를 맞췄다.

- 0x145e45510 은 0x158 바이트 블록을 만들고 그 +0x10 에 컨트롤을 둔다. 컨트롤 +0x18 은 0x6d, +0x19 는 0x06 으로 시작한다.
- 0x6d 는 bit 0x01, 0x04(`visible`), 0x08(14 문서 NB-969 의 두 번째 보이기 비트), 0x20(`enabled`), 0x40 이다. 실제 보이기 bit 0x10 과 bit 0x02 는 꺼져 있다.
- 생성과 속성 파싱(0x145e57650, 09 문서 파서들), 부모에 붙이기(0x145e41910), `visible` 쓰기(0x145e40a40, bit 0x04 와 0x08 만 바꿈)는 bit 0x10 을 쓰지 않는다. bit 0x10 을 켜는 것은 장면 보이기 처리뿐이다(부모의 실제 보이기, `visible`, bit 0x08 의 곱).
- 그래서 새 컨트롤은 장면 보이기 처리가 돌기 전까지 "실제로 보이지 않음" 이다. 이 동안 `visible`, `always_when_visible` 조건 바인딩은 평가되지 않고(06 문서 NB-149), 컬렉션 호스트에 들어온 `#collection_length` 는 0 으로 적용된다(NB-763). 숨은 조상 아래의 컨트롤은 장면 보이기 처리 뒤에도 bit 0x10 이 꺼진 채로 남는다.
- 자식 생성 반복(0x145e57650)은 부모나 자식의 `visible` 을 보지 않는다. 숨은 패널 아래도 모든 자식이 만들어진다. 레이아웃은 컨트롤 자신의 bit 0x04 와 0x08 만 보고 그 컨트롤의 크기 규칙을 고정한다(11 문서 NB-507 주변). 조상이 숨었다고 자손의 규칙 생성을 건너뛰는 코드는 찾지 못했다.

## NB-906 collection_index 를 읽는 조건에 컨트롤 종류는 없다
- 함수: 0x145e57650 (0x145e59187 에서 0x145e5940f), 0x145e45510 (0x145e457e0 에서 부모에 붙이기), 0x140dae750 (속성 읽기, 자기 값 다음 @ 바탕 값)
- 확신도: 높음 (조건), 낮음 (bedrock-core 측정 조건과의 대응)

- 0x145e45510 은 컨트롤을 만든 직후, 종류별 파서를 부르기 전에 부모에 붙인다. 그래서 0x145e57650 이 `collection_index` 를 볼 때 부모(+0x88)는 종류와 상관없이 정해져 있다.
- 순서: `ignoreCollectionItem` 을 속성 읽기로 읽어 bool true 면 건너뛴다. 부모가 있고, 부모 컴포넌트 비트마스크에 컬렉션 컴포넌트(번호 전역 0x153a7fb38, NB-775)가 있고, 그 이름(+0x18) 길이가 0 이 아닐 때만 collection-index 컴포넌트(인덱스 기본 -1)를 만들고 `collection_index` 를 속성 읽기로 읽는다. 값이 정수 종류이고 -1 이 아니면 저장한다.
- 이 경로 어디에도 컨트롤 종류 검사가 없다. image 파서(0x145e61050)가 만드는 정의 객체는 uv 애니메이션용 두 개뿐이고 `collection_index` 와 관계가 없다.
- 속성 읽기는 자기 정의 다음 @ 바탕 정의를 보므로, 최상위 정의에 적은 `collection_index` 도 그 정의를 바탕으로 쓰는 컨트롤이 컬렉션 이름을 가진 부모 바로 아래에 있으면 읽힌다. 컬렉션 부모가 없는 자리(화면 루트, 일반 패널 아래)에서는 읽지 않으므로 03 문서 NB-216 경로로 `Unknown property [collection_index]` 가 남는다.
- bedrock-core 기록(`jsonui-container-facts.md`)은 "최상위 정의에서 거부", "image 는 어디서든 거부", "label 은 받고 아무 일도 하지 않음" 이라고만 적었고 부모 구성을 적지 않았다. 코드로는 image 만 거부하는 경로가 없다. 그 측정의 image 가 컬렉션 이름을 가진 부모의 직속 자식이 아니었을 가능성이 가장 단순한 설명이다(추론). 아래 실측 제안 C5 로 가른다.
- 실측 jui70-k2(c-colidx-image)에서 image 와 panel 모두 `collection_index` 1 을 읽었고(초록 둘 다 보임), 콘텐츠 로그 파일에는 일반 panel 아래의 `ci_out` 에 대해서만 `Unknown properties found in def[ci_out]` 과 `- Unknown property [collection_index]` 가 남았다. 이 항목은 여러 줄 한 건이고 첫 줄은 부모 경로(`... | c_colidx_image | plain |`)와 구분선뿐이라(10 문서 NB-444), 첫 줄만 모으는 측정 하네스의 요약에는 경고 이름이 보이지 않았다.
- 같은 kit 의 `ci_pan` 이 ui_tree 에서 `unpositioned` 인 것은 컬렉션과 관계없다. 그리는 것도 그리는 자손도 없는 panel 이라 절대 위치를 계산하지 않은 상태다(15 문서 NB-660).

## NB-907 정수가 아닌 #collection_length 는 셀 하나를 만든다
- 함수: 0x145e9fd70 (해시 0xd2db8f87 분기), 0x140dd2180, 0x140dd2410
- 확신도: 높음. 세 함수의 개수 계산을 다시 읽었고 실측 jui70-col 의 col27 네 건과 맞는다.

- 값이 배열이 아니고 길이로 받을 정수도 아니면(bool, 실수 종류, 문자열, null, -1) 새 목록은 빈 문자열 하나다. 0x145e9fd70 은 목록이 "빈 문자열 하나" 이면 개수를 이전 값으로 두지만, 저장된 목록(처음에는 빈 목록)과 다르므로 0x140dd2180 을 부른다.
- 0x140dd2180 은 팩토리 컴포넌트가 있는 컨트롤에서 개수를 새 목록 길이 1 로 바꾸고 목록을 저장한다. 이어서 동기화(0x140dd2410)가 목표 개수 1 로 셀 하나를 만든다. 요청의 `name` 과 `control_id` 는 목록의 빈 문자열이다.
- 결과: `control_name` 팩토리는 원형 셀 하나를 만든다. `control_ids` 팩토리는 빈 `control_id` 를 찾지 못해 NB-761 의 로그를 남기고 아무것도 만들지 않는다.
- 같은 종류의 값이 다시 와도 목록이 같고 개수도 같아 그대로 1 이다. 그 뒤 정수 N 이 오면 저장된 목록(빈 문자열 하나)과 새 빈 목록이 달라 0x140dd2180 이 먼저 개수를 0 으로 두고, 다음 평가에서 개수 N 이 된다. 정수만 오가는 경우는 목록이 계속 비어 있어 바로 N 이 된다.
- 팩토리가 없는 컬렉션 호스트에서는 0x140dd2180 이 일찍 끝나 개수가 이전 값으로 남는다.

## NB-940 바인딩 이름의 `$` 는 일반 속성 읽기와 같은 범위로 푼다
- 함수: 0x140db5a80 (binding_name, source_property_name 읽기, 06 문서 NB-143), 0x140dae750 (속성 읽기), 0x140db12c0 (값 풀기), 0x140da28a0 (변수 찾기)
- 확신도: 높음 (세 함수의 분기), 중간 (BC 측정이 실패한 이유는 기록이 없어 코드로 고른 후보)

- 세 함수 모두 정의 문맥의 +0x68(변수 범위 스택)이 있을 때만 `$` 와 `(` 를 푼다. `$` 는 0x140da28a0 에 같은 인자(문맥 +0x68 스택, +0x58 지역 객체)를 넘긴다. 바인딩 이름 읽기만 다른 범위를 쓰는 분기는 없다.
- 0x140db5a80 은 값이 `$` 면 변수로 바꾸고, `(` 면 식으로 나눈 뒤 `#` 가 없는 상수식이면 계산한 값으로 바꿔 다시 본다. 마지막 값이 `#` 로 시작하는 문자열이 아니면 빈 목록이고, view 바인딩에서는 `Must define a source property name in the binding!` 이 나온다(06 문서 NB-145).
- `modifications` 는 정의 파일을 병합할 때 JSON 배열을 고치는 일이다(21 문서 NB-880). 컨트롤 트리를 만들 때는 삽입된 원소도 다른 `controls` 원소와 같은 길로 정의 객체를 만들고, 범위 스택도 같은 방식으로 쌓인다. 삽입 여부를 기억하는 필드는 찾지 못했다.
- 그래서 삽입한 하위 트리에서도 `$변수` 가 `#이름` 이나 `#` 가 든 식으로 풀리면 바인딩이 된다. failure-probe-chest(2026-11-16, 휴대폰)는 `modifications` 로 상자 화면에 넣은 창 안에서 `('#' + $fpc_v5)` 가 `#hover_text` 로 풀려 값을 그렸고, `$fpc_v3` 처럼 상수식(`('§r' + 'x' + 'y')`)을 담은 변수는 같은 오류를 냈다. 규칙 BND-13 의 "6가지 변형 모두 실패" 는 변형이 기록되지 않았다. 코드로는 변수 값이 `#` 로 시작하지 않거나 `#` 없는 상수식인 경우가 이 오류를 낸다.

## NB-941 HUD 부제목 바인딩은 컨트롤러의 지금 값을 읽는다
- 함수: 0x14676f340 (HUD 화면 컨트롤러 전역 바인딩 값, 해시 0x8c0610a2 `#hud_subtitle_text_string`, 0x26874c54 `#hud_title_text_string`), 0x146765480 (타이틀, 아이템 이름, 팁 팩토리 요청, 18 문서 NB-762), 0x146670970 (대기 타이틀을 현재 상태로 옮김)
- 확신도: 높음 (값 함수와 요청 조건), 중간 (부제목만 바꾸는 패킷이 +0x1000 을 쓰는 곳은 찾지 못함)

- 컨트롤러의 전역 바인딩 함수는 `#hud_subtitle_text_string` 을 평가할 때마다 컨트롤러 +0x1000 의 부제목 문자열(번역 표시 +0x1116 이 켜져 있으면 +0x1020 으로 번역한 글)을 돌려준다. 저장해 둔 값이 아니라 평가하는 순간의 필드다.
- 0x146765480 이 `hud_title_text_factory` 에 `exclusive` 요청을 보내는 것은 타이틀 대기열(+0xed0, 수 +0xee0)에 항목이 있을 때뿐이다. 그때 대기 항목을 +0xfb8 부터의 현재 상태(제목 +0xfd8, 부제목 +0x1000, 시간 +0x1048, +0x104c, +0x1050)로 옮기고 `$title_text`, `$subtitle_text` 를 실은 요청을 만든다.
- 그래서 부제목만 바뀌고 대기열에 새 타이틀이 없으면 컨트롤은 새로 만들어지지 않고, 이미 있는 컨트롤의 `#hud_subtitle_text_string` 바인딩이 다음 평가에서 새 값을 받는다. 그 바인딩이 언제 다시 평가되는지는 조건에 따른다(06 문서 NB-149).

## NB-942 label 의 `##` 로 시작하는 글은 bag 을 읽지 않고 그대로 그린다
- 함수: 0x145e6f7f0 (label 파서, `text` 저장), 0x145e25950 (label 갱신, 그릴 글 +0x200 만들기), 0x1408ba700 (bag 문자열 읽기, 12 문서 NB-936), 0x145e28750 (다른 컴포넌트가 연결된 label 의 글을 읽는 getter)
- 확신도: 높음. 분기를 읽었고 실측 jui70-k2 의 t-dhash 와 맞는다.

- 파서는 `text` 를 문자열로 읽어 label +0x148 에 그대로 넣는다. `#` 를 벗기는 분기는 없다.
- 그릴 글(+0x200)은 갱신 함수 0x145e25950 이 만든다. 글 길이가 2 이상이고 첫 두 글자가 `##` 이면 bag 을 보지 않고 글 전체를 그대로 옮긴다. 두 `#` 가 모두 남는다(`##abc` 는 `##abc`). 그 밖에 첫 글자가 `#` 이면(`#` 한 글자 포함) 글 전체를 키로 자기 property bag 의 문자열을 읽고, 없으면 빈 글이다. `#` 로 시작하지 않으면 그대로 옮긴다.
- 그래서 `##abc` 는 property_bag 에 `"##abc": "ok"` 가 있어도 `##abc` 를 그린다. `#` 하나로 시작하는 글을 그리는 이스케이프는 없고, `§r#abc` 처럼 앞에 다른 글자를 두면 `#abc` 가 그려진다.
- 0x145e28750 은 이 `##` 분기 없이 `#` 로 시작하면 bag 을 읽는다. 부르는 곳은 0x145e2b520, 0x145e2b8e0 두 곳이고, 둘 다 컴포넌트 +0xa8 이 가리키는 label 의 글을 읽는다. +0xa8 은 입력창의 `text_control` 자리(22 문서 NB-922)이므로 입력창이 자기 label 의 글을 읽는 쪽으로 보인다(중간). 그릴 글은 이 함수를 거치지 않는다. 12 문서 NB-936 과 22 문서 NB-922 는 label 이 그릴 때 0x145e28750 을 쓴다고 적었는데, 그릴 글을 만드는 함수는 0x145e25950 이다. 단일 `#` 글에서 bag 의 문자열만 쓰는 결론은 두 함수가 같은 0x1408ba700 을 쓰므로 그대로다.

## NB-943 칸 아이템 바인딩의 값 종류: #inventory_stack_count, #item_custom_color
- 함수: 0x14166c9f0 (컨테이너 화면 컬렉션 바인딩 등록), 0x1416a39c0 (`#inventory_stack_count`, 문자열 등록 함수 0x146415c30), 0x1416a3df0 (`#item_custom_color`, 정수 등록 함수 0x146416890), 0x14676ad10 (HUD 쪽 같은 두 이름)
- 확신도: 높음 (값 만들기), 중간 (ARGB 순서는 SIMD 디컴파일과 상수 표로 읽음)

- `#inventory_stack_count` 는 문자열 값 함수로 등록된다. 아이템 개수 바이트(+0x22)가 0, 1 이면 빈 문자열, 2..9 는 한 자리, 10..99 는 두 자리, 100 이상은 `99+` 다(12 문서 NB-551). 식에서는 문자열이므로 수와의 비교는 17 문서 NB-732 규칙(한쪽만 문자열이면 둘 다 거짓일 때만 참)을 따르고, `(0 + #c)` 는 이어 붙인 `04` 를 다시 분류해 정수 4, `(#c - 0)` 은 지울 글자가 없어 `4` 를 다시 분류해 정수 4 다(NB-733, NB-734, NB-737). 빈 문자열은 `(0 + #c)` 에서 `0` 이 되어 정수 0 이다.
- 이 값은 문자열이라 `text` 에 바로 바인딩하면 label 이 그린다(12 문서 NB-936). failure-probe-chest(2026-11-16, 휴대폰)의 `raw` 칸도 개수 2, 64 에서 `2`, `64` 를 그렸고 1 과 빈 칸은 빈 글이었다.
- `#item_custom_color` 는 정수 값 함수로 등록된다. 아이템에 색이 없으면 -1(0xFFFFFFFF)이다. 있으면 색 네 성분을 [0, 1] 로 자르고 255 를 곱해 정수로 자른 뒤, 첫 성분 x 0x10000 + 둘째 x 0x100 + 셋째 + 넷째 x 0x1000000 으로 합친다. 즉 A 가 맨 위 바이트인 ARGB 32 비트 값이다. A 가 255 면 부호 비트가 켜져 음수가 된다(`0x123456` 은 0xFF123456 = -15584170).

## NB-944 서버 폼 JSON 정규화와 응답 값
- 함수: 0x1465bd940 (받은 폼 JSON 을 컨트롤러 JSON 으로 바꿈), 0x1469884d0 (custom_form 항목 모델 `contentItems`), 0x14698c760 (custom_form 응답 배열), 0x1466217a0 (`button.form_button_click` 처리기, NB-776), 0x1466219e0 (custom_form 제출), 0x1465c1270 (닫을 때), 0x1466227d0 (modal 버튼), 0x142e1f6c0 (응답 보내기), 0x146621b70 (`#form_button_length`, NB-777)
- 확신도: 높음

- `type` 이 `form` 이고 `buttons` 배열이 오면 원소마다 `{type: "button", text, option_index: 위치}` 를 만들어 컨트롤러 JSON 의 `buttons` 에 넣는다. `elements` 배열이 오면 원소마다 `text` 와 `type` 을 옮겨 같은 `buttons` 배열에 넣고, `type` 이 `button` 인 원소에만 따로 세는 버튼 번호를 `option_index` 로 붙인다. label, header, divider 원소도 `buttons` 의 한 칸이 되고 `option_index` 가 없다.
- 그래서 `form_buttons` 컬렉션 인덱스와 `#form_button_length`(NB-777, `buttons` 원소 수)는 모든 행을 세고, `option_index` 는 버튼만 센다.
- 버튼 누름 처리기는 누른 컨트롤 bag 의 `#collection_index` 를 읽어, 폼 id(컨트롤러 +0xd80, 있음 표시 +0xd84)가 있으면 `buttons[인덱스].option_index` 를 응답 값으로 보낸다. 그 칸에 `option_index` 가 없으면(label 같은 행) 아무것도 보내지 않지만 응답 완료 표시(+0xd91)는 켠다. 응답의 선택 번호는 클라이언트가 센 `option_index` 이므로 버튼만 센다.
- custom_form 은 `content` 배열로 항목 모델을 만든다. `type` 별로 `value` 를 넣는 것은 `input`(빈 문자열), `toggle`(false), `slider`(`default`, 없으면 `min`, `min`..`max` 로 자름), `dropdown`(선택 번호), `step_slider`(0), `multiselect`(`default` 가 배열이면 그 배열, 아니면 빈 배열. `options` 원소마다 `default` 에 든 정수 번호인지를 선택 표시로 붙인다) 뿐이다. 그 밖의 형식(label, header, divider)은 `value` 가 없다.
- 제출 응답(0x14698c760)은 `contentItems` 를 차례로 돌며 i 번째 응답 칸에 그 항목의 `value` 를 넣는다. 그래서 응답 배열은 항목과 1:1 이고 label 같은 행 자리에는 null 이 들어간다.
- modal 폼 버튼 처리기(0x1466227d0)는 인자 값이 0 이면 true, 5 가 아닌 다른 값이면 false 를 보낸다. 인자와 버튼의 대응은 확인하지 않았다. 닫을 때 응답이 아직 없으면 custom_form 의 특정 조건(폼 JSON +0xe9, 컨트롤러 +0xd88)에서는 지금 값 배열을, 그 밖에는 취소(0x142e1f880, 이유 0)를 보낸다.

## NB-336 control_name, control_ids 값의 정의 참조 풀기
- 함수: 0x140daf300 (정의 참조 풀기), 0x140dae840 (키 나누기, 03 문서 NB-203), 0x140dabe60 (정의 객체 만들기), 0x145e44cb0 (control_ids 생성, 0x145e44de0 로 넘김), 0x140daf8e0 (비교: controls 원소 키)
- 확신도: 높음 (인자 흐름), 중간 (가상 함수로 하는 정의 조회 자체는 열지 않았다)

- `control_name` 원형과 `control_ids` 표의 값은 `controls` 원소 키를 푸는 0x140daf8e0 이 아니라 0x140daf300 으로 정의를 찾는다. 둘 다 같은 키 나누기 0x140dae840 을 쓴다: 첫 `@` 앞이 이름, 뒤가 바탕, 바탕(또는 `@` 가 없으면 이름)은 첫 `.` 에서 namespace 와 정의 이름으로 나뉜다. namespace 가 비면 호출한 쪽이 넘긴 현재 namespace 를 쓴다.
- 0x140daf300 은 바탕 이름이 비어 있지 않으면 바탕 이름을, 비어 있으면 이름 부분을 정의 이름으로 골라 (namespace, 정의 이름) 으로 정의를 찾는다. 정의 객체를 만들 때 컨트롤 이름 자리에도 이 정의 이름을 넘기고, 같은 정의를 바탕과 자기 JSON 두 자리에 모두 넘긴다.
- 그래서 `"@ns.cell"`, `"inst@ns.cell"`, `"ns.cell"` 은 모두 같은 정의 `ns.cell` 을 만들고, `@` 앞의 인스턴스 이름 `inst` 는 어디에도 쓰이지 않는다. 만든 컨트롤의 이름은 정의 이름 `cell` 이고, 요청의 `name` 이 있을 때만 그것으로 바뀐다(02 문서 NB-124). `controls` 원소 키(0x140daf8e0)는 이름 부분을 컨트롤 이름으로 넘기므로 이 점이 다르다.
- `"cell"` 처럼 `.` 도 `@` 도 없으면 현재 namespace 의 `cell` 이다.

## 실측 제안
- K1 `##` 글(NB-942): 아래 kit 의 `t-dhash`. 실측 jui70-k2 에서 `##abc`, `##abc`, `#abc` 가 그려졌고 0x145e25950 의 `##` 분기와 맞는다.
- K2 삽입 트리의 바인딩 변수(NB-940): `modifications` 로 바닐라 화면에 넣은 패널 안에서 `"$src": "#hover_text"` 를 정의에 두고 view 바인딩 `source_property_name: "$src"`, `"$src2": "hover_text"` 로 `source_property_name: "$src2"` 를 함께 둔다. 코드대로면 첫째는 값이 오고 둘째만 `Must define a source property name in the binding!` 을 낸다.
- K3 `option_index`(NB-944): `ActionFormData` 에 label, button, label, button 순서로 보내고 둘째 버튼을 누른다. 응답 `selection` 은 1, 그 칸의 `#collection_index` 는 3 이다. label 칸에 버튼 매핑이 있는 셀을 눌러 응답이 오지 않는지(취소도 아닌지)도 본다.
- K4 custom_form null(NB-944): `ModalFormData` 에 label, toggle, header, slider 를 보내고 제출한다. 응답은 `[null, false, null, 슬라이더 값]` 이다.

```js
const TL = { anchor_from: 'top_left', anchor_to: 'top_left' };
const lab = (text, offset, extra = {}) => ({ type: 'label', text, color: [1, 1, 1], size: [60, 10], offset, ...TL, ...extra });
const panel = (w, h, controls, extra = {}) => ({ type: 'panel', size: [w, h], controls, ...extra });

export const cases = [
  { id: 't-dhash', root: panel(200, 40, [
    { plain: lab('##abc', [0, 0]) },
    { bagged: lab('##abc', [0, 12], { property_bag: { '##abc': 'ok' } }) },
    { prefixed: lab('§r#abc', [0, 24]) },
  ]) },
];
```

- C1 숫자가 아닌 길이: 실측 jui70-col col27 로 끝났다(NB-907). `true`, `3.0`, `"3"`, `-1` 모두 셀 1개.
- C5 image 의 collection_index (NB-906): `collection_name` 을 가진 stack_panel 바로 아래에 image 와 panel 을 하나씩 두고 둘 다 `collection_index: 1` 과 `collection_details` 바인딩을 준다. 각각을 소스로 `(#collection_index = 1)` 을 `#visible` 에 넣는 초록 표시를 둔다. 코드대로면 초록 둘이 모두 보이고 content log 에 `Unknown property [collection_index]` 가 없다. 일반 panel 아래의 image(ci_out)는 경고를 남긴다.

```js
import { TL, box, root } from './lib/jui70.mjs';

const probe = (type, extra) => ({ type, size: [10, 8], collection_index: 1, bindings: [{ binding_type: 'collection_details', binding_collection_name: 'jui70_ci' }], ...extra });
const mark = (src, x) => box('g', [10, 8], { offset: [x, 10], bindings: [{ binding_type: 'view', source_control_name: src, source_property_name: '(#collection_index = 1)', target_property_name: '#visible' }] });

export const cases = [
  { id: 'c-colidx-image', root: root(30, {
    host: { type: 'stack_panel', orientation: 'horizontal', size: [40, 8], ...TL, collection_name: 'jui70_ci', controls: [{ ci_img: probe('image', { texture: 'textures/ui/white_background', color: [1, 0, 0] }) }, { ci_pan: probe('panel') }] },
    mi: mark('ci_img', 0),
    mp: mark('ci_pan', 20),
    plain: { type: 'panel', size: [10, 8], ...TL, offset: [0, 20], controls: [{ ci_out: probe('image', { texture: 'textures/ui/white_background' }) }] },
  }) },
];
```
- C2 선언한 자식과 길이: `control_name` 팩토리 호스트에 `controls` 로 자식 하나를 두고 길이 3. NB-760 대로면 선언 자식은 사라지고 3개. `control_ids` 팩토리 호스트(배열 길이 `["a","a","a"]`)에 자식 하나를 두면 NB-764 대로 2개만 생기고 선언 자식이 남는다.
- C3 max_children_size 와 앞 삽입: `insert_location: "front"`, `max_children_size: 2` 인 HUD 채팅 복제 팩토리에 메시지 3개. 가장 최근 두 줄이 남고 맨 위가 최신이면 NB-761 과 맞는다.
- C4 같은 이름 팩토리 둘: `hud_title_text_factory` 를 두 곳에 선언하고 `/title`. 두 곳에 모두 생기면 NB-762 와 맞는다.

## 남은 것
- 규칙 COL-02 의 "image 에서는 어디서나 거부": 코드에는 종류 검사가 없다(NB-906). bedrock-core 원문(`docs/spikes/jsonui-container-facts.md`, aee2bbd)은 부모 구성을 적지 않았다. 규칙은 코드 동작으로 고쳐 쓰고 그 기록은 부모 구성이 없는 측정으로 남겼다. 실측 제안 C5 로 확인한다.
- 규칙 COL-10 의 "자기 `binding_condition: \"visible\"` 도 조상이 숨었을 때 평가를 막지 못한다": NB-905 대로면 새 컨트롤과 숨은 조상 아래 컨트롤은 bit 0x10 이 꺼져 있어 `visible` 조건 바인딩은 평가되지 않아야 한다. 근거인 bedrock-core S8 은 이 문장을 측정 기록 없이 한 줄로만 적었고, 그 assert 는 바인딩이 아니라 슬라이더 컴포넌트 생성 쪽일 수 있다. 코드로 설명하지 못해 규칙의 이 문장은 바꾸지 않고 코드와 맞지 않는다는 표시(conflict)를 달았다.
- NB-941: 부제목만 바꾸는 요청(Script API `updateSubtitle`)이 컨트롤러 +0x1000 을 쓰는 함수, 그리고 그 뒤 HUD 컨트롤을 갱신 대기열에 올리는 조건.
- NB-944: modal 처리기 인자와 버튼의 대응, 닫을 때 지금 값 배열을 보내는 조건(폼 JSON +0xe9, 컨트롤러 +0xd88)의 뜻.
- NB-943: `#item_custom_color` 정수가 bag 에 부호 있는 int 로 들어가는지 부호 없는 값으로 들어가는지는 등록 함수 안을 끝까지 읽지 않았다. 실측 -15584170 은 부호 있는 int 와 맞다.
- 규칙 COL-47, COL-48 의 첫 열기 빈 칸: 길이는 NB-763(호스트가 실제로 보이지 않으면 0), 고정 칸은 collection 기록의 인덱스가 장면 보이기 처리 때 정해지는 것(NB-767)과 인덱스가 0 보다 작은 기록을 건너뛰는 평가(06 문서 NB-149)로 설명한 추론이다. 기록의 처음 인덱스 값, 폼 데이터가 들어오는 시점과 장면 보이기 처리의 순서는 읽지 않았다.
- 규칙 COL-34: 큰 값이 남은 실측과 NB-777 이 맞지 않는 이유.
- 규칙 COL-29: 1.26.65.1 역컴파일 설명(변수 객체를 지우지 않음)과 달리 1.26.70.3 은 생성마다 새 변수 객체를 만든다(NB-761). 다른 인스턴스 값이 보이던 실측이 1.26.70.3 에서도 나는지, 함께 넘기는 문맥(+0x130)이 그 경로인지 모른다.
- 규칙 COL-12: 생성 막는 방법 사이의 비용 비교는 코드로 정하지 않았다.
- NB-336: 0x140daf300 이 정의를 찾을 때 부르는 가상 함수의 대상과, 정의를 못 찾을 때 남는 메시지는 열지 않았다. 실측 kit ka-6 의 `col14-title` 이 만든 셀 이름으로 확인한다.
- NB-770 의 시간 순서: 만든 컨트롤의 처음 bit 0x10 은 꺼짐(NB-905)이지만, 장면 보이기 처리가 바인딩 새로 고침보다 먼저 도는지는 정하지 못했다.
- `#collection_total_items` 를 쓰는 0x14166c9f0 이 어느 화면인지.
