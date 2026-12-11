# 19 입력, 버튼, 토글, 포커스

대상: Minecraft Bedrock Windows 1.26.70.3 (`Minecraft.Windows.exe`). 입력 컴포넌트(`button_mappings`와 입력 관련 불리언), 화면의 버튼 입력 전달, hover, button 컴포넌트의 상태 컨트롤, toggle 컴포넌트, 포커스 기본값, `#hyperlink` 허용 목록을 다룬다. 속성 이름과 오류 메시지 목록은 09 NB-407, NB-410, NB-414, NB-416 에 이미 있고, 여기서는 그 값이 어디에 저장되고 실행 중에 어떻게 쓰이는지 적는다.

RTTI 이름이 거의 지워져 있어서 컴포넌트는 종류마다 하나씩 있는 "컴포넌트 종류 비트" 전역으로 찾았다. 입력 컴포넌트 0x153a7fc28, button 컴포넌트 0x153a7fc40, 포커스 컴포넌트 0x153a7fc88, edit 컴포넌트 0x153a7fc58 이다. 버튼 ID(`button.menu_select` 등)는 문자열로 남지 않고 FNV-1a 32비트 해시로 저장되고 비교된다.

컨트롤 공통 플래그(컨트롤 +0x18)에서 이 노트가 쓰는 비트: 0x02 hover, 0x04 `visible`, 0x08 두 번째 보임 비트, 0x10 실제로 보임(조상 포함), 0x20 `enabled`, 0x40 enabled 와 함께 쓰이는 비트(조상까지 enabled 로 보임, 0x145e40e20 에서 함께 갱신), 0x80 enabled 가 바뀔 때 지워지는 비트.

## NB-800 입력 컴포넌트의 컨트롤 단위 속성

- 함수: 0x145e6ad80 (파서), vtable 0x1504fa820, 컴포넌트 크기 0x90
- 확신도: 높음. 파서가 쓰는 오프셋과 기본값을 직접 읽었다.

| 속성 | 위치 | 기본값 |
| --- | --- | --- |
| `always_handle_pointer` | +0x41 | false |
| `always_handle_controller_direction` | +0x42 | false |
| `always_listen_to_input` | +0x44 | false |
| `modal` | +0x45 | false |
| `inline_modal` | +0x46 | false |
| `hover_enabled` | +0x48 | true |
| `consume_hover_events` | +0x49 | true |
| `prevent_touch_input` | +0x4a | false |
| `gamepad_deflection_mode` | +0x4b | false |

`modal` 값이 바뀌면 컴포넌트가 가상 함수로 화면에 알린다(NB-821). 매핑 목록은 +0x10(일반 매핑)과 +0x28(원천 없는 매핑, NB-803)에 있다.

## NB-801 button_mappings 항목 파싱

- 함수: 0x145e6ad80, 0x140dabe60 (`ignored`, 변수), 0x140dac480 (알 수 없는 속성 검사)
- 확신도: 높음.

`button_mappings` 배열의 객체 원소마다 먼저 `ignored`를 계산하고, 참이면 그 항목을 건너뛴다. 그다음 알 수 없는 키 검사를 거친다. 읽는 필드와 기본값은 다음과 같다.

| 필드 | 기본값 | 저장 위치(28바이트 항목) |
| --- | --- | --- |
| `from_button_id` | 빈 문자열 | +0x0 (해시) |
| `to_button_id` | 빈 문자열 | +0x4 (해시) |
| `mapping_type` | pressed 로 처리 | +0x8 |
| `scope` | 0 | +0xc |
| `button_up_right_of_first_refusal` | false | +0xe |
| `handle_select` | true | +0xf |
| `handle_deselect` | true | +0x10 |
| `alternate_input_scope` | false | +0x11 |
| `consume_event` | true | +0x12 |
| `input_mode_condition` | 0 (조건 없음) | +0x14 |
| `ignore_input_scope` | false | +0x18 |

+0xd 는 실행 중 상태 바이트다(처음 0, 매핑이 맞지 않거나 초기화되면 2). 항목은 JSON 순서대로 목록 끝에 붙으므로 실행 중 검사 순서도 JSON 순서다(NB-805).

## NB-802 mapping_type, scope, input_mode_condition 값

- 함수: 0x145e6ad80, 메시지 0x1425c1c80
- 확신도: 높음. 문자열 비교를 직접 읽었다.

- `mapping_type`: `global` 0, `double_pressed` 1, `pressed` 2, `focused` 3. 그 밖의 문자열은 `Unrecognized mapping type String: %s` UI 오류를 남기고 pressed 로 처리한다.
- `scope`: `view` 1, `global` 2, 그 밖은 0.
- `input_mode_condition`: `not_gamepad` 1, `gamepad` 2, 그 밖의 문자열은 0(조건 없음)이고 로그도 없다. `gamepad_and_not_gaze` 문자열은 실행 파일 어디에도 없다. 그래서 이 값을 주면 조건이 없는 매핑과 같다.

## NB-803 from_button_id "any" 와 원천 없는 매핑

- 함수: 0x145e6ad80, 0x145eb1390, 0x145eb2190
- 확신도: 높음.

- `from_button_id`가 `any`이면 매핑을 저장하지 않고 컴포넌트에 "any" 플래그(+0x43)와 scope(+0x40)만 켠다. 이때 `to_button_id`는 쓰이지 않는다. 실행 중에는 이 컨트롤에 들어온 모든 버튼 입력을 **같은 버튼 ID** 그대로(원천과 대상이 같게, pressed, consume 참) 컨트롤 안의 다른 컴포넌트에 보낸다(NB-805). 다른 버튼 ID로 바꾸어 보내지 않는다.
- `from_button_id`가 비어 있고 `to_button_id`가 있으며 종류가 pressed(또는 알 수 없는 값)이면 두 번째 목록 +0x28 에 대상 해시와 scope 만 넣는다. 이 매핑은 버튼 입력이 아니라 hover 변화로 발동한다(NB-809).
- 둘 중 하나가 비어 있는 그 밖의 경우(대상이 비었거나, 원천 없이 종류가 global, focused, double_pressed)는 버려진다. 로그는 없다.

## NB-804 화면이 버튼 입력을 전달하는 순서

- 함수: 0x1464300e0 (화면 버튼 처리), 0x146435c60 (입력 컨트롤 등록)
- 확신도: 높음.

입력 컴포넌트가 있는 컨트롤은 화면에 등록될 때 `always_listen_to_input`이 거짓이면 일반 목록(화면 +0x70), 참이면 별도 목록(화면 +0x100)에 들어간다. 버튼 입력 하나는 다음 순서로 간다.

1. 화면이 입력을 막는 상태(화면 +0x480, +0x485)면 아무것도 하지 않는다.
2. 포커스된 컨트롤(화면 +0x1f0)이 먼저 처리한다.
3. 일반 목록의 컨트롤을 차례로 처리한다. 앞의 컨트롤이 입력을 소비하면 뒤 컨트롤은 매핑을 발동하지 않고, 그 버튼에 맞는 매핑의 상태만 초기화된다.
4. 별도 목록(`always_listen_to_input`)의 컨트롤은 소비 여부와 상관없이 언제나 처리한다.

버튼을 뗄 때 누른 컨트롤을 기억하는 표(화면 +0x1b0)가 있어 `button_up_right_of_first_refusal`에 쓰인다(NB-806).

## NB-805 컨트롤 하나의 매핑 처리와 consume_event

- 함수: 0x145eb1390
- 확신도: 높음.

1. "any" 플래그가 켜져 있으면 들어온 버튼 ID를 그대로 보낸다(NB-803).
2. 더블 클릭 판정(NB-807)을 한다.
3. 매핑을 JSON 순서대로 본다. `from_button_id`가 이 버튼이고 더블 클릭 여부가 `double_pressed` 종류와 맞는 매핑만 본다.
   - `input_mode_condition`: `gamepad`는 화면 입력 모드가 게임패드 계열(내부 값 3, 5)일 때만, `not_gamepad`는 그 밖일 때만 통과한다.
   - `focused`는 컨트롤 플래그 0x82(hover 비트 또는 0x80) 중 하나가 켜져 있어야 통과한다.
   - `pressed`, `double_pressed`는 위치 검사(NB-806)를 통과해야 한다.
   - `global`은 조건 없이 통과한다.
4. 통과한 첫 매핑에서 이벤트를 보내고(NB-808) **멈춘다.** 한 컨트롤에서 한 번의 입력으로 발동하는 매핑은 하나뿐이다. 같은 원천의 매핑이 여럿이면 앞의 것이 통과하는 한 뒤의 것은 발동하지 않는다.
5. 보낸 결과가 참이면 `consume_event`가 참일 때 "소비", 거짓일 때 "처리했지만 소비하지 않음"을 돌려준다. 소비되지 않으면 화면은 일반 목록의 다음 컨트롤에도 같은 입력을 준다.

원천은 맞지만 조건을 통과하지 못한 매핑은 상태를 2로 돌리고 다음 매핑으로 넘어간다.

## NB-806 pressed 매핑의 위치 검사

- 함수: 0x145eb3240, 0x145eb2ed0, 0x145eb2d00 (잘라내기 검사, NB-614)
- 확신도: 높음.

- `ignore_input_scope`가 참이고 컨트롤이 enabled 이면 바로 통과한다.
- `alternate_input_scope`가 참이면 다른 검사(0x145eb2ed0)를 쓴다.
- 그 밖에는 컨트롤에 hover 비트가 있어야 한다. `always_listen_to_input`이 참이면 hover 가 없어도 포인터가 컨트롤 사각형 안이면 된다.
- 그다음 게임패드 계열 입력 모드면 통과, 아니면 잘라내기 검사(가장 가까운 `clips_children` 조상의 사각형 안인지)를 통과해야 한다.
- 위를 통과하지 못해도, 손을 떼는 입력이고 `button_up_right_of_first_refusal`이 참이며 이 매핑이 눌린 상태로 기억되어 있으면 통과한다. 누를 때 이 매핑이 발동했으면 화면 표(화면 +0x1b0)에 그 컨트롤이 기록된다(0x145eb05e0).

그래서 위치 매핑은 hover 를 가진 컨트롤에서만 발동하고, hover 는 `consume_hover_events`로 한 컨트롤만 가지므로(NB-809), 겹친 컨트롤 중 아래 것은 `consume_event: false`여도 위치 매핑을 발동하지 못한다.

## NB-807 double_pressed 판정

- 함수: 0x145eb18b0
- 확신도: 높음.

컨트롤에 이 버튼의 `double_pressed` 매핑이 있을 때만 판정한다. 같은 버튼의 두 번째 누름이 앞 누름에서 500 ms 안이고 위치 차이가 10.0 미만이면 더블 클릭이다. 더블 클릭이면 `double_pressed` 매핑만, 아니면 그 밖의 종류만 본다.

## NB-808 버튼 이벤트 전달과 handle_select, handle_deselect

- 함수: 0x145eb1660
- 확신도: 높음. 이벤트 구조체 필드 이름은 쓰임새로 붙였다.

발동한 매핑은 이벤트 종류 1 을 만든다. 담는 것은 대상 해시(`to_button_id`), 원천 해시, 직전 상태, 누름 여부, `handle_deselect`, `handle_select`, 매핑 scope, 그리고 "활성화" 바이트다. 활성화 바이트는 상태가 바뀌었고 이번 입력이 그 매핑 종류의 발동 방향과 같을 때 켜진다. 이벤트는 같은 컨트롤의 다른 컴포넌트(button, toggle, 애니메이션 등)에 차례로 전해지고, 화면 이벤트 큐에도 들어간다. 화면은 큐에서 대상 해시로 엔진 처리기를 찾는다. 컴포넌트 중 하나라도 "소비 안 함" 비트를 돌려주면 보낸 결과는 거짓이다.

애니메이션의 `play_event`는 이 이벤트 종류 1 의 대상 해시와 비교된다(NB-607). 그래서 `to_button_id`(버튼 템플릿의 `$pressed_button_name`)를 엔진이 모르는 ID로 두어도 같은 컨트롤의 애니메이션은 그 ID로 재생된다.

## NB-809 hover 계산, consume_hover_events, 원천 없는 매핑

- 함수: 0x145eb1ff0, 0x145eb2620, 0x145eb2190, 0x145eb2810
- 확신도: 높음.

`hover_enabled`가 참인 컨트롤만 hover 를 계산한다. hover 가 되려면 컨트롤이 보이고(0x04, 0x08), enabled 이며(0x20, 일부 컴포넌트는 예외), 포인터가 사각형 안이고 잘라내기 검사를 통과하며, 앞 컨트롤이 hover 를 이미 가져가지 않았어야 한다. hover 가 바뀌면 컨트롤 플래그 0x02 를 바꾸고, 다른 컴포넌트에 hover 이벤트(종류 2)를 보내고, 원천 없는 매핑(NB-803)마다 대상 ID 를 버튼 이벤트로 큐에 넣는다. hover 가 시작되면 누름, 끝나면 뗌이다. hover 된 컨트롤은 `consume_hover_events` 값을 돌려주므로, 참(기본)이면 그 뒤 컨트롤은 hover 를 얻지 못한다.

컨트롤러 방향 입력(종류 0xd)은 `always_handle_controller_direction`이 참인 컨트롤에도 전해진다(0x145eb2810).

## NB-810 prevent_touch_input

- 함수: 0x14642d550, 0x146427070 (화면 갱신), 0x146449630 (목록 읽기)
- 확신도: 중간. 쓰는 곳은 찾았지만 목록을 받는 쪽은 찾지 못했다.

`prevent_touch_input`을 읽는 곳은 화면 갱신 하나뿐이다. 화면은 매 갱신에서 보이는(0x10) 입력 컨트롤 중 이 값이 참인 것의 사각형을 모아 목록(화면 +0x398)을 다시 만들고, 가상 함수 0x146449630 이 이 목록을 복사해 내준다. hover 계산이나 버튼 매핑 처리에는 이 값이 쓰이지 않는다. 이름과 목록 형태로 보아 화면 밖(게임 화면의 터치 입력)이 이 사각형 안의 터치를 무시하는 데 쓰일 것으로 보이지만 받는 쪽은 확인하지 못했다.

## NB-811 button 컴포넌트와 상태 컨트롤 가시성

- 함수: 0x145e5e7f0 (파서), vtable 0x15030bb70, 0x140dd12e0 (표시 갱신), 0x145e40a40 (자식 visible 쓰기)
- 확신도: 높음.

button 컴포넌트(0x58 바이트)는 `default_control` +0x10, `hover_control` +0x20, `pressed_control` +0x30, `locked_control` +0x40 의 자식 참조와 눌림 플래그 +0x50, `consume_event` +0x51 을 가진다. 표시 갱신은 상태 컨트롤 넷의 `visible` 비트(자식 +0x18 의 0x04)를 직접 쓴다.

- enabled(0x20 과 0x40 모두)일 때: 눌림이면 pressed 만, 아니고 hover 가 없으면 default 만, hover 면 hover 만 보인다. locked 는 숨는다.
- enabled 가 아닐 때: `locked_control`이 있으면 locked 만, 없으면 default 만 보인다. hover 와 pressed 는 숨고 hover 상태는 보지 않는다.

상태 컨트롤의 `visible`을 버튼이 매 갱신마다 덮어쓰므로, 같은 상태 컨트롤의 `#visible` 바인딩이나 `visible` 값은 다음 갱신에서 사라진다.

## NB-812 button 컴포넌트의 이벤트 처리

- 함수: 0x140dd1f70 (슬롯 3), 0x140dd12d0
- 확신도: 높음.

enabled 가 아니면 이벤트를 무시한다. 버튼 이벤트(종류 1)에서 누름이면 그 매핑의 `handle_select`가 참일 때, 뗌이면 `handle_deselect`가 참일 때만 눌림 플래그를 바꾼다. hover 가 꺼지는 이벤트(종류 2)나 종류 7 이면 눌림을 지운다. 돌려주는 값은 button 컴포넌트의 `consume_event` 반대이며, NB-808 의 "보낸 결과"에 들어간다.

## NB-813 toggle 컴포넌트의 저장 위치

- 함수: 0x145e73810 (파서), 0x145e32350 (생성자), vtable 0x1504f85f0, 크기 0x130
- 확신도: 높음.

- +0x90 비트: 0x01 켜짐, 0x02 hover, 0x04 `radio_toggle_group`, 0x08 `toggle_default_state`, 0x10 `enable_directional_toggling`.
- `toggle_name` +0xb8 (FNV 해시), `toggle_on_button` +0xbc, `toggle_off_button` +0xc0 (해시).
- `toggle_group_forced_index` +0xc4 (기본 -1, property bag `#toggle_group_forced_index`로도 바뀜), `toggle_group_default_selected` +0xc8 (기본 0).
- `toggle_grid_collection_name` +0x98 (`#collection_name`으로도 바뀜).
- `toggle_on_hover`는 컴포넌트가 아니라 property bag `#toggle_on_hover`에 넣는다.

## NB-814 toggle 의 처음 상태와 라디오 인덱스

- 함수: 0x145e33490, 0x145e32b10 (초기화), 0x145e1b080 (컬렉션 인덱스)
- 확신도: 높음.

라디오가 아니면 처음 상태는 `toggle_default_state`다. 라디오면 자기 인덱스를 `toggle_group_forced_index`(0 이상일 때) 또는 컬렉션 인덱스로 정하고, 그 인덱스가 `toggle_group_default_selected`와 같을 때만 켜진다. 그래서 `toggle_group_default_selected: -1`이면 처음에 아무것도 켜지지 않는다. 초기화(0x145e32b10)는 상태를 `toggle_default_state`로 되돌리고 hover 를 지운다.

## NB-815 toggle 의 이벤트 처리

- 함수: 0x145e33590
- 확신도: 높음.

- 버튼 이벤트(종류 1, enabled 일 때만):
  - 대상 해시가 `toggle_on_button`이면 꺼져 있고 `enable_directional_toggling`이 참이며 활성화 바이트가 켜졌을 때만 켠다.
  - 대상 해시가 `toggle_off_button`이면 켜져 있고 `enable_directional_toggling`이 참일 때만 끈다. 라디오는 꺼지지 않고 다시 선택된다.
  - 그 밖의 대상 해시는 활성화 바이트가 켜지면 라디오가 아니면 뒤집고, 라디오면 켜고 그룹을 갱신한다(NB-818). 대상 ID 가 무엇인지는 보지 않으므로 토글 자신의 매핑이 어떤 ID 로든 발동하면 눌린다.
- hover 이벤트(종류 2): hover 비트를 바꾸고 표시를 갱신한다. `#toggle_on_hover`가 참이고 hover 가 시작되면 클릭과 같이 처리한다.
- 종류 7: hover 를 지운다.
- 방향 입력(종류 0xd, `enable_directional_toggling`일 때만): 가로 성분이 세로보다 크고 문턱을 넘으면 오른쪽은 켜고 왼쪽은 끈다.

## NB-816 toggle 의 8개 상태 컨트롤

- 함수: 0x145e32bb0
- 확신도: 높음.

표시 갱신은 8개 상태 컨트롤을 모두 숨긴 뒤 하나만 보인다. 고르는 번호는 켜짐(1) + hover(4) + enabled 아님(8)이다.

| 번호 | 상태 컨트롤 |
| --- | --- |
| 0 | `unchecked_control` |
| 1 | `checked_control` |
| 4 | `unchecked_hover_control` |
| 5 | `checked_hover_control` |
| 8 | `unchecked_locked_control` |
| 9 | `checked_locked_control` |
| 12 | `unchecked_locked_hover_control` |
| 13 | `checked_locked_hover_control` |

정의하지 않은 상태 컨트롤이 골라지면 대신 보일 것이 없어 아무것도 보이지 않는다.

## NB-817 #toggle_state 와 상태 변경 이벤트

- 함수: 0x145e33850, 0x145e325f0
- 확신도: 높음.

상태를 바꾸면 켜짐 비트를 컨트롤 property bag 의 `#toggle_state`에 쓰고 표시를 갱신한다. 그다음 종류 0xc 이벤트(토글 이름 해시, 라디오 인덱스, 켜짐 값)를 같은 컨트롤의 다른 컴포넌트에 보내고 화면 이벤트 큐에도 넣는다. 다른 컨트롤은 `source_control_name`과 `#toggle_state`로 이 값을 읽는다.

## NB-818 라디오 그룹 갱신은 toggle_name 으로 묶는다

- 함수: 0x145e33a50, 0x145e33d30 (후보 모으기), 0x145e93e80 (판정)
- 확신도: 높음. 모으는 범위(화면 전체인지)는 0x145e789a0 을 보지 않아 중간이다.

라디오 토글이 켜지면 화면에서 다른 toggle 컴포넌트를 모으고, `toggle_name` 해시가 같고 라디오 인덱스가 자기와 **다른** 것을 모두 끄며 `#toggle_state`를 쓴다. 부모 관계는 보지 않는다. 같은 인덱스(같은 `toggle_group_forced_index`)를 가진 다른 토글은 끄지도 켜지도 않으므로 상태가 서로 따라가지 않는다.

## NB-819 포커스 컴포넌트 기본값

- 함수: 0x145e66f20
- 확신도: 높음.

| 속성 | 위치 | 기본값 |
| --- | --- | --- |
| `default_focus_precedence` | +0x18 | 0 |
| `focus_enabled` | +0xc8 bit0 | false |
| `focus_wrap_enabled` | +0xc8 bit1 | true |
| `focus_magnet_enabled` | +0xc8 bit3 | false |

`focus_identifier`, `focus_change_up/down/left/right`, `focus_mapping`, `reset_on_focus_lost`도 같은 파서가 읽는다. `focus_container_custom_up/down/left/right`, `use_last_focus`, `focus_navigation_mode_*`는 컨트롤 공통 파서(0x145e57650)가, 그 안의 `other_focus_container_name`, `focus_id_inside`는 0x145e75a00 이 읽는다.

## NB-820 FOCUS_OVERRIDE_STOP

- 함수: 0x1463ead80, 0x145ea9f90
- 확신도: 중간. 0x145ea9f90 안은 읽지 않았고 결과 쓰임으로 판단했다.

방향 포커스 이동에서 지금 포커스된 컨트롤의 포커스 컴포넌트에 그 방향의 대상이 지정되어 있으면, 대상 값을 `FOCUS_OVERRIDE_STOP`과 비교한다(0x145ea9f90). 같으면 포커스를 지금 컨트롤에 그대로 두고 이동을 끝낸다. 다르면 일반 이동 처리로 간다.

## NB-821 modal 등록

- 함수: 0x146435c60, 0x146435e60, 0x14643a320, 0x145ebe310
- 확신도: 중간. 가상 함수 대상은 따라가지 않았다.

입력 컨트롤을 화면에 등록하거나 다시 등록할 때 hover 비트를 지우고 매핑 상태를 모두 2 로 되돌린다. `modal`이 참이면 이때 화면의 가상 함수를 불러 이 컨트롤을 모달로 알린다. 0x14643a320 과 0x145ebe310 은 `modal`과 `gamepad_deflection_mode`가 함께 참인 컨트롤을 찾는다. 모달이 입력을 이 컨트롤 아래로 가두는 구체적인 범위는 확인하지 못했다.

## NB-822 #hyperlink 허용 목록 (1.26.70.3)

- 함수: 0x143a0aac0 (판정), 0x143a4ee70 (`#hyperlink` 읽기), 0x146452480 (팝업)
- 확신도: 높음.

판정 함수는 두 단계다.

1. 어떤 조건(0x140910050, 에디션이나 플랫폼 판정으로 보임)이 참일 때만, URL 이 `https://education.minecraft.net/`, `https://aka.ms/`, `ms-windows-store:` 중 하나로 **시작하면** 통과한다.
2. 그 밖에는 해시 집합에서 URL 을 찾고 글자 전체가 같아야 통과한다. 1.26.70.3 의 목록은 117개다: `https://www.minecraft.net/<언어>/terms/r1~r3` 87개, `https://aka.ms/...` 21개, 그 밖 9개(`https://account.xbox.com/Settings`, `https://education.minecraft.net/eula`, iTunes 앱 페이지, `https://social.xbox.com/changegamertag`, minecraft.net 의 attribution 2개, eula, licensed-content, `terms/nintendo-switch`).

1.26.65 의 NB-08 은 116개(aka.ms 20개)였다.

## NB-823 hover_text_renderer 는 custom 렌더러로 인식된다

- 함수: 0x145e45510 (custom 분기), 이름 비교 데이터 0x1504f7e40..0x1504f7fb0
- 확신도: 높음.

custom 타입의 `renderer` 이름은 일부를 16바이트 단위 비교로 찾는다. 09 NB-411 목록에 없는 이름으로 `debug_screen_renderer`, `progress_bar_renderer`, `name_tag_renderer`, `live_player_renderer`, `splash_text_renderer`, `background_renderer`, `trial_time_renderer`, `live_horse_renderer`, `hud_player_renderer`, `paper_doll_renderer`, `hover_text_renderer`, `inventory_item_renderer`, `progress_indicator_renderer`가 여기서 비교된다. 렌더러 안의 그리기 동작(커서 따라가기, `#hover_text` 읽기)은 보지 않았다.

## NB-824 text_type 은 저장만 확인

- 함수: 0x145e45510 (edit_box 분기, 0x145e501f2 부근)
- 확신도: 높음(저장), 낮음(쓰임).

`text_type`은 `ExtendedASCII` 0, `IdentifierChars` 1, `NumberChars` 2 로 edit 컴포넌트 +0x18 에 저장된다. 다른 문자열은 저장하지 않는다(기본값 유지). edit 컴포넌트 종류 비트를 쓰는 함수 10개와 화면 갱신에서 이 자리를 읽어 글자를 거르는 코드는 찾지 못했다.

## NB-825 실행 파일에 없는 이름

- 확인 방법: 문자열 전체 검색
- 확신도: 높음.

`gamepad_and_not_gaze`, `hover_state`, `pressed_state` 문자열은 실행 파일에 없다. `$hover_state`, `$pressed_state`는 엔진이 넣는 변수가 아니라 팩이나 바닐라 템플릿이 정의하는 변수다. `button.form_button_click`도 문자열로는 없고 해시(0xed4d38eb)로 한 번 나온다. `button.menu_*` 문자열은 31개다.

## NB-826 #property_field 처리 위치

- 함수: 0x145e2c690, 0x145e2c930, 호출 0x1464340c0, 0x146435020
- 확신도: 중간. 0x145e2c930 안은 읽지 않았다.

화면이 컨트롤을 등록할 때 edit 컴포넌트가 있으면 0x145e2c690 을 부른다. 이 함수는 컨트롤 property bag 의 `#property_field` 값을 읽고, 그 이름과 컨트롤을 0x145e2c930 에 넘긴다. 이름으로 보아 입력한 글을 넣을 property 이름을 정하는 단계지만, 실제로 `#item_name`에 글이 들어가는지는 0x145e2c930 을 읽어야 확인된다.

## 남은 것

- `prevent_touch_input` 사각형 목록(NB-810)을 받는 곳. 게임 화면 터치를 막는지 실측으로도 볼 수 있다.
- `text_type`(NB-824)을 읽는 곳. 터치 키보드 종류 선택에만 쓰일 수 있다.
- `#property_field`(NB-826)의 0x145e2c930 과 0x145e9a9f0.
- 모달(NB-821)이 입력을 막는 범위, `inline_modal`과의 차이.
- `alternate_input_scope` 검사(0x145eb2ed0)와 `scope` 값(view, global)의 실행 중 효과.
- 라디오 후보를 모으는 범위(0x145e789a0): 화면 전체인지, 같은 루트 아래인지.
- `sound_volume`, `sounds`(0x145e6e600)의 기본값과 재생 조건.
- 화면 이벤트 큐에서 대상 해시로 엔진 처리기를 찾는 곳. 엔진이 모르는 ID 가 조용히 버려지는지는 실측(INP-31)으로만 알고 있다.
