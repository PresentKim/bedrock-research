# 컨트롤 타입과 타입별 속성 (1.26.70.3)

대상은 Windows 1.26.70.3 클라이언트다. 컨트롤 하나를 만드는 함수는 `0x145e45510`이고, 자식까지 재귀로 만드는 바깥 함수는 `0x145e57650`이다. 이 문서는 `type` 이름 표, 타입마다 붙는 컴포넌트, 타입마다 읽는 속성의 JSON 형식과 기본값, 형식이 틀렸을 때의 처리를 다룬다. 배치(size, offset, anchor 등), 바인딩, 그리드, 팩토리, 컬렉션은 다른 작업자 영역이라 이름과 위치만 적는다.

표기: "bool 계열"은 아래 NB-405의 bool 판정, "수 계열"은 float 판정, "정수 계열"은 int 판정을 뜻한다.

## NB-401 type 이름 표와 내부 번호

- 함수: 0x140dacee0, 0x140dad8c0, 0x140dad940
- 확신도: 높음. 표를 채우는 코드에서 문자열과 번호 쌍을 그대로 읽었다.

`0x140dacee0`는 처음 호출될 때 이름과 번호의 해시 맵을 만들고, 이후 FNV-1a 64 해시와 바이트 비교로 찾는다. 대소문자를 구분하는 정확 일치다. 앞뒤 공백도 그대로 비교한다. 맵에 없으면 24를 돌려준다.

| type 문자열 | 번호 |
|---|---|
| button | 0 |
| custom | 1 |
| collection_panel | 2 |
| dropdown | 3 |
| edit_box | 4 |
| factory | 5 |
| grid | 6 |
| image | 7 |
| input_panel | 8 |
| label | 9 |
| panel | 10 |
| screen | 11 |
| scrollbar_box | 12 |
| scroll_track | 13 |
| scroll_view | 14 |
| selection_wheel | 15 |
| slider | 16 |
| slider_box | 17 |
| stack_panel | 18 |
| toggle | 19 |
| image_cycler | 20 |
| label_cycler | 21 |
| grid_page_indicator | 22 |
| tooltip_trigger | 23 |
| (그 밖) | 24 |

`factory`, `grid`, `scrollbar_box`, `slider_box`는 짧은 문자열이라 문자열 풀 대신 즉시값으로 만들어져서 브리프의 목록에 빠져 있었지만, 똑같이 맵에 들어가고 `0x145e45510`의 switch에도 각자 case가 있다. 즉 리소스 팩에서 `"type": "grid"`, `"type": "factory"`, `"type": "scrollbar_box"`, `"type": "slider_box"`도 받아들인다. `collection_panel`(`0x140dad8c0`)과 `grid_page_indicator`(`0x140dad940`)는 길이가 16을 넘어 별도 함수에서 힙 문자열로 만들 뿐 다른 점은 없다.

## NB-402 type 결정과 타입 오류

- 함수: 0x140db0be0, 0x145e45510
- 확신도: 높음. 두 오류 메시지의 분기를 직접 확인했다.

`0x140db0be0`가 `type` 속성을 읽는다. 이 읽기는 다른 속성과 같은 조회 함수(`0x140dae750`)를 쓰므로 def 자신, 그다음 @-base 상속, 그다음 `$변수` 치환 순으로 찾는다(조회 규칙 자체는 B 영역). 값이 JSON 문자열일 때만 이름 표에서 찾고, 문자열이 아니거나(숫자, bool, 배열 등) 없으면 24가 된다.

24이면 `0x145e45510`의 default 분기에서 `type`을 다시 문자열로 꺼낸다.

- 꺼낸 문자열이 비었으면 `Type not specified (or @-base not found) for control: %s` (인자는 컨트롤 이름)
- 비지 않았으면 `Type '%s' not recognized for control: %s`

둘 다 content log, 영역 UI, 수준 error다(NB-441). 그 뒤 컨트롤을 만들지 않고 null을 돌려준다. `0x145e57650`은 생성 결과가 null이면 곧바로 돌아가므로 그 def의 `controls` 자식, `anims` 등은 전혀 처리하지 않는다. 같은 이름이 여러 부모 아래에서 쓰이면 쓰일 때마다 메시지가 나온다.

`type`이 숫자처럼 문자열이 아닌 값일 때 메시지의 `%s` 자리에 무엇이 찍히는지는 `0x140001dc0`(문자열 변환)의 비문자열 처리를 끝까지 읽지 않아 확인하지 못했다.

## NB-403 타입별 컴포넌트 파서 배정

- 함수: 0x145e45510
- 확신도: 높음. switch의 각 case에서 호출하는 함수를 그대로 옮겼다.

모든 case는 먼저 `0x145e5d9c0`(공통: visible, enabled, layer, alpha 등)를 부른다. 그 밖의 호출은 아래와 같다. 약어: B=바인딩 `0x145e63fe0`, F=포커스 `0x145e66f20`, I=입력 `0x145e6ad80`, L=배치 `0x145e6c800`, S=사운드 `0x145e6e600`, T=TTS `0x145e726b0`(괄호 안은 `tts_value_order_priority` 기본값), BS=버튼 상태 컨트롤 `0x145e5e7f0`, G=그리드 `0x145e69f10`, C=컬렉션 이름 `0x145e5f4f0`, GT=제스처 `0x145e62d20`, IMG=이미지 `0x145e61050`, LBL=라벨 `0x145e6f7f0`, TG=토글 `0x145e73810`, CY=사이클러 버튼 `0x145e76310`.

| type | 컴포넌트 |
|---|---|
| button | BS, B, F, I, L, S, T(1000) |
| custom | `renderer` 문자열로 렌더러를 고르고 렌더러마다 추가 속성. NB-411 |
| collection_panel | C, B, L |
| dropdown | B, F, I, L, S, TG, T(1000), 그리고 dropdown 전용 속성 |
| edit_box | BS, B, F, I, L, 텍스트 편집 컴포넌트, T(1000), 그리고 edit_box 전용 속성 |
| factory | L만 |
| grid | F, G, L, B |
| image | B, L, IMG |
| input_panel | B, F, I, L, GT, S, T(1000) |
| label | B, L, LBL, T(0) |
| panel | B, L |
| screen | B, I, L, screen 전용 속성, S |
| scrollbar_box | I, L, `#is_scroll_bar_box` 바인딩 등록 |
| scroll_track | F, I, L, T(1000) |
| scroll_view | B, I, L, scroll_view 전용 속성 |
| selection_wheel | selection_wheel 전용 속성, B, F, I, L, S, T(1000) |
| slider | F, I, L, slider 전용 속성, B, S, T(1000) |
| slider_box | I, L, slider_box 전용 속성, B |
| stack_panel | C, B, L, `orientation`, `use_child_anchors`, `use_priority` |
| toggle | B, F, I, L, S, TG, T(1000) |
| image_cycler | B, I, L, IMG, CY, `images` 배열 |
| label_cycler | B, L, LBL, T(0), I, CY, `text_labels` |
| grid_page_indicator | F, G, L, B, 사이클러 대상 속성 |
| tooltip_trigger | B, F, I, L, GT, S, 툴팁 속성, T(1000) |

이 표에 없는 컴포넌트의 속성은 그 타입에서 읽지 않는다. 예를 들어 `panel`에 `focus_enabled`나 `sound_name`을 적어도 읽는 코드가 없다. 안 읽힌 속성이 "Unknown properties" 경고로 이어지는지는 `0x140dac480`(B 영역)의 판정에 달려 있다.

## NB-404 공통 재귀와 공통 속성 (0x145e57650)

- 함수: 0x145e57650
- 확신도: 높음(목록), 중간(세부 의미)

`0x145e57650`은 `0x145e45510`으로 컨트롤을 만든 다음 아래 속성을 읽는다. 대부분 다른 작업자 영역이라 이름만 적는다.

- `controls`: 자식 배열. 자식마다 `0x140daf8e0`(UI Control Key 해석)로 def를 찾고 자신을 재귀 호출한 뒤 `0x140dac480`(Unknown properties)로 검사한다. B 영역.
- `anims`: 배열. 원소는 `@`로 시작하는 문자열이어야 한다. 아니면 `JSON UI parse failure: Invalid anim reference!` (error). 참조된 anim은 `0x145e3bfa0` 쪽에서 찾고, 못 찾아도 같은 메시지를 낸다.
- `disable_anim_fast_forward`: bool 계열, 기본 false.
- `animation_reset_name`: 문자열, 기본 "".
- `control_name`, `control_ids`, `factory`: 팩토리. A/C 영역(`0x145e65960`).
- `grid_position`: 정수 2개 배열(`0x140db4430`). C 영역.
- `collection_index`, `ignoreCollectionItem`: C 영역.
- `toggle_manager_behavior`: 문자열 enum `default`, `select`, `gather`, `clear`(`0x140db5360`, 기본 번호 2). 문자열이 아니면 "expected a string." 경고.
- `toggle_manage_groups`, `slider_manage_groups`: 문자열 배열(`0x140db3a00`).
- `slider_manager_behavior`: 문자열(`0x140db5590`). 받는 값 목록은 확인하지 못했다.
- `use_anchored_offset`, `focus_container`: bool 계열.
- `use_last_focus`: bool 계열, 기본 false. `focus_wrap_enabled`(컨테이너 쪽): bool 계열, 기본 true.
- `focus_navigation_mode_up/down/left/right`: 문자열. `focus_container_custom_*` 문자열과 비교하는 코드가 있다. 값 목록 전체는 F 파서와 함께 남은 것에 적는다.

자식 처리 중에는 content log 문맥 스택에 `UI Control: <현재 컨트롤 이름>`을 넣는다. 자세한 것은 10-message-logging.md NB-442.

## NB-405 JSON 값 판정과 변환 규칙

- 함수: 0x140002190, 0x140002120, 0x140001fa0, 0x140001fd0, 0x140003610, 0x140003620, 0x140003630, 0x140003640, 0x140003670, 0x140003690
- 확신도: 높음. 각 판정 함수의 비교 상수와 변환 함수의 분기를 확인했다.

JSON 값의 종류 번호는 0 null, 1 int, 2 uint, 3 real, 4 string, 5 bool, 6 array, 7 object이다. 속성이 없으면 null이다. 파서에 나오는 판정은 다음과 같다.

| 판정 | 통과하는 종류 |
|---|---|
| bool 계열 | bool, int, uint |
| 수 계열 | bool, int, uint, real |
| 정수 계열 | int만 |
| 부호 없는 정수 | uint만 |
| 문자열 | string만 |

속성 형식별 처리:

- bool 속성: 값이 null이 아니고 bool도 아니면 bool 계열 검사를 한 번 하지만 결과를 버린다(로그 없음). 이어서 bool 계열이면 변환하고, 아니면 기본값을 쓴다. 따라서 `"true"` 같은 문자열, `1.0` 같은 real, 배열, 객체는 조용히 기본값이 된다. int 0은 false, 0이 아닌 int는 true다.
- float 속성: 수 계열이면 float로 변환, 아니면 기본값. bool은 0 또는 1이 된다. 문자열 `"5"`는 기본값이다. 로그 없음.
- 정수 속성: int 종류일 때만 읽는다. `5.0`(real)이나 `true`는 기본값이 된다. 로그 없음. `initial_button_slice`만 uint 종류를 요구한다. 작은 양수가 int로 파싱되는지 uint로 파싱되는지는 JSON 파서를 보지 않아 확인하지 못했다(남은 것).
- 문자열 속성(`0x140db37d0`): null이면 조용히 기본값. null이 아닌데 문자열이 아니면 `JSON UI parse failure - expected a string.`을 UI warning으로 남기고 기본값을 쓴다.
- 문자열 enum 속성(`0x140db1c40`, `0x140db1f10`, `0x140db2770`, `0x140db49e0`, `0x140db4c20`, `0x140db5360` 등): 문자열 속성과 같은 경고 규칙. 문자열이지만 목록에 없으면 경고 없이 호출한 쪽이 넘긴 기본값을 쓴다. 비교는 대소문자를 구분한다.
- 2개 수 배열(`0x140db40b0`, `0x140db3020`, `0x140db2df0`): 배열이면 0번과 1번 원소를 float로 변환한다. 원소가 없으면 기본값 원소, 원소가 수가 아니면 0.0. 배열이 아니면 기본값 전체. 로그 없음.
- 2개 정수 배열(`0x140db4430`): 같은 방식으로 int 변환. real 원소는 소수점 아래를 버린다.
- 객체(`0x140db5700`, property_bag 류): null도 객체도 아니면 `JSON UI parse failure - expected an object.` UI warning.

느슨한 bool 변환(`0x140002190`)은 bool 계열 검사 뒤에만 쓰이므로 실제로는 bool과 int, uint만 들어온다.

## NB-406 색 값

- 함수: 0x140db2140, 0x140db0b80
- 확신도: 높음. 상수 테이블 값을 직접 읽었다.

색 속성은 문자열 또는 배열이다.

- 배열: 원소 0~3을 r, g, b, a로 읽는다. 각 원소는 수 계열 변환이고, 빠진 원소는 1.0이다. 그래서 `[r, g, b]`는 알파 1.0이 된다. 수가 아닌 원소는 0.0.
- 문자열: 이름 표에서 찾는다. 0~1 범위 RGBA.

| 이름 | 값 |
|---|---|
| red | 1, 0, 0, 1 |
| grey, gray | 0.5, 0.5, 0.5, 1 |
| blue | 0, 0, 1, 1 |
| white | 1, 1, 1, 1 |
| black | 0, 0, 0, 1 |
| green | 0, 1, 0, 1 |
| yellow | 1, 1, 0, 1 |
| orange | 0.85, 0.5, 0.2, 1 |
| purple | 1, 0, 1, 1 |
| cyan | 0, 1, 1, 1 |
| nil | 0, 0, 0, 0 |
| (그 밖 문자열) | 1, 1, 1, 1 |

`#RRGGBB` 같은 16진 표기는 이 함수에서 다루지 않는다. 목록에 없는 문자열은 흰색이 된다. null, 수, bool, 객체이면 호출한 쪽 기본값이다. 문자열이 아니어도 로그는 없다. `primary_color` 같은 일부 속성은 `0x140db0b80`로 속성 존재 여부를 먼저 확인하고 있을 때만 색을 설정한다.

## NB-407 button과 버튼 상태 컨트롤

- 함수: 0x145e5e7f0
- 확신도: 높음

`default_control`, `hover_control`, `pressed_control`, `locked_control`: 문자열, 기본 "". 이름으로 자식 컨트롤을 찾는다. `consume_event`: bool 계열, 기본 true. 같은 파서를 edit_box도 쓴다.

## NB-408 screen 속성

- 함수: 0x145e45510 (case 11)
- 확신도: 높음. 각 비트의 기본값 분기를 읽었다.

모두 bool 계열이고 기본값은 다음과 같다. `screen_not_flushable` false, `always_accepts_input` false, `render_game_behind` true, `absorbs_input` true, `is_showing_menu` true, `is_modal` false, `should_steal_mouse` false, `low_frequency_rendering` false, `screen_draws_last` false, `force_render_below` false, `send_telemetry` true, `close_on_player_hurt` false, `use_custom_pocket_toast` false, `cache_screen` false, `gamepad_cursor` false, `gamepad_cursor_deflection_mode` false, `load_screen_immediately` false, `render_only_when_topmost` true, `should_be_skipped_during_automation` false. `vertical_scroll_delta`는 수 계열, 기본 20.0.

## NB-409 stack_panel, collection_panel

- 함수: 0x145e45510 (case 2, 18), 0x145e5f4f0, 0x140db4c20
- 확신도: 높음

stack_panel: `orientation` 문자열 enum. `horizontal`은 0, `vertical`은 1, `none`도 받지만 내부 번호는 확인하지 못했다. stack_panel은 기본값 1을 넘기므로 `orientation`이 없거나 목록에 없는 문자열이면 vertical이다. 문자열이 아니면 "expected a string." 경고 뒤 vertical. `use_child_anchors` bool 계열 기본 false, `use_priority` bool 계열 기본 false. stack_panel과 collection_panel 모두 `collection_name`(문자열)을 `0x145e5f4f0`에서 읽는다(C 영역).

## NB-410 edit_box, dropdown, scroll_view, slider, slider_box, selection_wheel

- 함수: 0x145e45510 (case 3, 4, 14, 15, 16, 17)
- 확신도: 높음(형식과 기본값), 중간(이름 참조 해석)

이름 참조 문자열(`*_control`, `*_button`, `scrollbar_box` 등)은 모두 문자열이고 기본 ""이며 `0x145e42a20`로 자식 이름을 해석한다. 못 찾은 이름은 `0x145e43080`에서 `JSON UI control name could not be resolved` 오류가 된다(A 영역 앵커).

edit_box: `text_box_name`, `text_edit_box_grid_collection_name` 문자열. `constrain_to_rect` bool 기본 false. `enabled_newline` bool 기본 false. `text_type` 문자열 enum `ExtendedASCII`(0), `IdentifierChars`(1), `NumberChars`(2). 목록에 없으면 컴포넌트의 기존 값을 유지한다. `max_length` 정수, 기본 0. `virtual_keyboard_buffer_control`, `text_control`, `place_holder_control` 이름 참조. `can_be_deselected` bool 기본 true. `always_listening` bool 기본 false. `place_holder_text_hover_color` 색.

dropdown: `dropdown_name` 문자열, `dropdown_content_control`, `dropdown_area` 이름 참조. 토글 파서도 같이 받는다.

scroll_view: `scrollbar_track_button`, `scrollbar_touch_button` 문자열. `scroll_speed` 수 기본 1.0. `gesture_control_enabled` false, `always_handle_scrolling` false, `touch_mode` false, `allow_scroll_even_when_content_fits` true, `scrollbar_always_visible` false, `jump_to_bottom_on_update` false(모두 bool 계열). `scrollbar_box`, `scrollbar_track`, `scroll_view_port`, `scroll_content`, `scroll_box_and_track_panel` 이름 참조.

slider: `slider_track_button`, `slider_small_decrease_button`, `slider_small_increase_button`, `slider_selected_button`, `slider_deselected_button` 문자열. `slider_steps` 정수 기본 1. `slider_direction` enum(orientation과 같은 읽기 함수, `horizontal` 0, `vertical` 1) 기본 horizontal. `slider_inverted` bool 기본 false. `slider_speed` 수 기본 1.0. `slider_timeout` 수, 속성이 있을 때만 설정한다. 있는데 수 계열이 아니면 steps가 2 이상일 때 0.25, 아니면 0. 없을 때의 값은 슬라이더 컴포넌트 생성자 기본값(확인 못함). `slider_collection_name`, `tts_value_changed`, `slider_name` 문자열. `slider_select_on_hover` bool 기본 false. `slider_box_control`, `background_control`, `background_hover_control`, `progress_control`, `progress_hover_control`, `default_control`, `hover_control` 이름 참조.

slider_box: `default_control`, `hover_control`, `locked_control`, `indent_control` 이름 참조.

selection_wheel: `consume_event` bool 기본 true. `slice_count` 정수 기본 1. `inner_radius` 수 기본 0. `outer_radius` 수 기본 1.0. `state_controls` 배열(null도 배열도 아니면 `JSON UI parse failure: Must define state_controls as an array!` error, 없으면 로그 없음). 원소는 객체이거나 이름 문자열로 `control_name`을 읽는다. `analog_button_name`, `hover_button_name`, `select_button_name`, `iterate_left_button_name`, `iterate_right_button_name` 문자열. `initial_button_slice` 부호 없는 정수, 기본 없음(-1), `slice_count` 이상이면 없음으로 처리.

## NB-411 custom 렌더러

- 함수: 0x145e45510 (case 1)
- 확신도: 높음(이름 목록), 중간(렌더러별 추가 속성)

`renderer` 문자열(기본 "")을 아래 이름과 정확히 비교한다. 어느 것도 아니면 `Unrecognized renderer: '%s'` (UI error)이고 렌더러 없이 컨트롤만 남는다.

hotbar_renderer, hotbar_slots_renderer, hotbar_cooldown_renderer, offhand_cooldown_renderer, flying_item_renderer, heart_renderer, horse_heart_renderer, armor_renderer, horse_jump_renderer, dash_renderer, locator_bar, hunger_renderer, bubbles_renderer, vignette_renderer, cursor_renderer, progress_indicator_renderer, mob_effects_renderer, camera_renderer, equipment_preview_renderer, gradient_renderer, panorama_renderer, 3d_structure_renderer, bohr_model_renderer, web_view_renderer, actor_portrait_renderer, animated_gif_renderer, banner_pattern_renderer, credits_renderer, qr_code_renderer, profile_image_renderer, editor_gizmo_renderer, editor_volume_highlight_renderer, editor_compass_renderer, bundle_tooltip_renderer.

추가 속성: 이름 판정 전에 `text_color`와 `background_color`(색, 있을 때만)를 읽는다. `primary_color`, `secondary_color`, `full_storage_color`는 있을 때만 읽는다. `qr_code_renderer`는 `background_color`, `foreground_color`를 있을 때만 읽는다. `gradient_renderer`는 `0x145e60d60`을 부른다: `gradient_direction` 문자열 기본 `vertical`, `horizontal`일 때만 가로, `color1`, `color2` 색 기본 흰색. 일부 렌더러는 IMG와 GT도 받는다. 렌더러별 나머지 내부 속성(예: actor 변환 `0x145e7a8c0`)은 property bag 키로 읽는 것으로 보이며 NB-416에 적는다.

## NB-412 image 속성

- 함수: 0x145e61050, 0x140db6100
- 확신도: 높음(형식과 기본값), 중간(텍스처 경로 처리)

- `texture`, `uv`, `uv_size`: `0x140db6100`이 읽는다. `uv`, `uv_size`는 2개 수 배열. 또 `@anim` 문자열이나 `anim_type`이 든 객체를 주면 애니메이션으로 연결한다.
- `color`: 색, 기본 흰색. `@anim` 문자열이나 anim 객체도 받는다.
- `texture_file_system`: 문자열, 기본 "". `zip_folder`: 문자열.
- `nineslice_size`: 수 하나 또는 수 4개 배열(`0x140db4280`). 배열 길이가 4가 아니면 기본값.
- `tiled`: bool이면 true는 양축, false는 없음. 문자열이면 `x` 가로, `y` 세로, `xy`나 `yx` 양축, 그 밖 문자열은 없음. 수 등 그 밖 형식도 없음.
- `tiled_scale`: 2개 수 배열, 기본값은 상수(확인 못함).
- `clip_direction`: 문자열 enum `left`, `right`, `up`, `down`, `center`. 기본 번호 0. `center`의 내부 번호는 확인하지 못했다.
- `clip_pixelperfect` bool 기본 true. `pixel_perfect` bool 기본 true. `keep_ratio` bool 기본 true. `fill` bool 기본 false. `default_size_scales_to_ratio` bool 기본 false. `grayscale` false. `bilinear` false. `force_texture_reload` false. `allow_debug_missing_texture` true. `color_corrected` false.

## NB-413 label과 label_cycler

- 함수: 0x145e6f7f0, 0x140db49e0, 0x140db2770
- 확신도: 높음(형식), 중간(enum 번호)

- `text`: 문자열 기본 "". 저장된 텍스트가 `#`으로 시작하면 그대로 복사하지 않고 `0x140dd3160`으로 따로 처리한다(속성 백 또는 바인딩 값 조회로 보임, A 영역).
- `text_tts`: 문자열.
- `color`: 색, 기본 흰색. `locked_color`: 색, 기본은 `color` 결과.
- `shadow` false, `hide_hyphen` false, `localize` true, `enable_profanity_filter` false, `notify_ellipses_sibling` false (bool 계열).
- `locked_alpha` 수 기본 1.0. `font_scale_factor` 수 기본 1.0. `line_padding` 수 기본 0.
- `font_size`: 문자열 enum `small`, `normal`, `large`, `extra_large`. 호출 기본 번호 1. `small`은 0.
- `font_type`, `backup_font_type`: 문자열. null이 아닌데 문자열이 아니면 각각 `JSON UI parse failure: Expected a string for 'font_type'.` / `'backup_font_type'.` (UI error). 이 두 속성은 공통 문자열 리더를 쓰지 않아 수준이 warning이 아니라 error다.
- `notify_on_ellipses`: 문자열 배열.
- `text_alignment`: 문자열 enum `left`, `right`, `center`. 기본 번호 0.

label_cycler는 LBL에 더해 `text_labels`(문자열 배열)를 읽는다.

## NB-414 toggle

- 함수: 0x145e73810
- 확신도: 높음

`radio_toggle_group` bool 기본 false. `tts_toggle_on`, `tts_toggle_off`, `toggle_name`, `descriptive_text` 문자열. `toggle_default_state` bool 기본 false. `toggle_group_forced_index` 정수 기본 -1. `toggle_group_default_selected` 정수 기본 0. `toggle_on_hover` bool 기본 false. `enable_directional_toggling` bool 기본 false. `toggle_on_button`, `toggle_off_button`, `toggle_grid_collection_name` 문자열. `checked_control`, `unchecked_control`, `checked_hover_control`, `unchecked_hover_control`, `checked_locked_control`, `checked_locked_hover_control`, `unchecked_locked_control`, `unchecked_locked_hover_control` 이름 참조. 내부에서 `#toggle_state`, `#toggle_on_hover`, `#toggle_group_forced_index`, `#collection_name` 바인딩을 등록한다(A 영역).

## NB-415 image_cycler, grid_page_indicator, tooltip_trigger

- 함수: 0x145e45510 (case 20, 22, 23), 0x145e76310
- 확신도: 높음

image_cycler: `images` 배열(null도 배열도 아니면 `JSON UI parse failure: Must define 'images' as an array!` error, 없으면 로그 없음). 원소에서 `texture_path`, `texture_file_system` 문자열과 `InUserPackage`를 읽는다. CY 파서는 `next_sub_page_button_name`, `prev_sub_page_button_name`, `target_cycler_to_compare` 문자열을 읽는다.

grid_page_indicator: `cycler_manager_size_control_target` 이름 참조, `grid_item_when_current`, `grid_item_when_not_current` 문자열.

tooltip_trigger: `tooltip_name`, `tooltip_tts_value` 문자열, `tooltip_top_content_control`, `tooltip_bottom_content_control`, `tooltip_area` 이름 참조.

## NB-416 input, focus, sounds, tts, anim

- 함수: 0x145e6ad80, 0x145e66f20, 0x145e6e600, 0x145e726b0, 0x145e3b190, 0x145e35870, 0x145e7a8c0
- 확신도: 높음(형식), 중간(일부 기본값)

입력(I): `button_mappings` 배열. 배열이 아니면 조용히 무시. 원소는 객체만 처리하고 객체마다 def처럼 `0x140dabe60`(ignored와 변수 처리, B 영역)를 거친다. 원소 속성: `from_button_id`, `to_button_id` 문자열. `mapping_type` 문자열 enum `global`, `pressed`, `double_pressed`, `focused`. 그 밖(빈 문자열 포함)이면 `Unrecognized mapping type String: %s` (UI error)를 남기고 `pressed`로 처리한다. 즉 `mapping_type`을 빼먹은 매핑도 빈 문자열로 이 오류를 낸다. `scope` 문자열: `view`, `global`, 그 밖은 기본(controller). `input_mode_condition` 문자열: `gamepad`, `not_gamepad`, 그 밖은 조건 없음. `from_button_id`가 `any`이면 모든 버튼 매핑. `button_up_right_of_first_refusal`, `handle_select`(기본 true), `handle_deselect`(기본 true), `alternate_input_scope`(false), `consume_event`(true), `ignore_input_scope`(false) bool. 컨트롤 수준: `modal`, `inline_modal`, `gamepad_deflection_mode`(false), `always_listen_to_input`(false), `always_handle_pointer`(false), `always_handle_controller_direction`(false), `hover_enabled`(true), `consume_hover_events`(true), `prevent_touch_input`(false).

포커스(F): `default_focus_precedence` 정수 기본 0. `focus_enabled` false. `focus_wrap_enabled` true. `focus_magnet_enabled` false. `reset_on_focus_lost` true. `focus_identifier`, `focus_change_up/down/left/right` 문자열. `focus_mapping` 배열이 아니면 `JSON UI parse failure: Expected an array for property 'focus_mapping'.`, 원소가 객체가 아니면 `...Expected an object inside array for property 'focus_mapping'.`, 원소에 `focus_identifier`가 없으면 `Expected a focus identifier.`, 방향 값이 빈 문자열이면 `Up/Down/Left/Right Override set to blank string...`, 그리고 `Expected a focus direction override.`가 있다(이 마지막 메시지의 정확한 조건은 읽지 않았다). 모두 UI error.

사운드(S): 단일 `sound_name` 문자열, `sound_volume` 수 기본 1.0, `sound_pitch` 수 기본 1.0. 또는 `sounds` 배열 원소마다 `sound_name`, `sound_volume`, `sound_pitch`, `min_seconds_between_plays`(수), `event_type`, `button_name`(문자열).

TTS(T): `tts_name`, `tts_control_header`, `tts_section_header`, `tts_override_control_value`, `tts_message_interruptible_id` 문자열. `tts_inherit_siblings` false, `tts_message_interruptible` true, `tts_ignore_subsections` false, `tts_ignore_count` false, `tts_skip_message` false, `tts_skip_children` false, `tts_skip_enumeration` false, `tts_play_on_unchanged_focus_control` false. `tts_index_order` 정수 0, `tts_index_priority` 정수 150, `tts_control_type_order_priority` 정수 -100, `tts_value_order_priority` 정수, 기본은 타입마다 다름(NB-403 괄호).

anim 정의(`0x145e3b190`, `0x145e35870`): `anim_type` 문자열 enum `alpha`, `clip`, `color`, `flip_book`, `aseprite_flip_book`, `offset`, `size`, `uv`, `wait`. `duration` 수 기본 1.0. `next`, `destroy_at_end`, `end_event`, `play_event`, `reset_event`, `easing` 문자열. `wait_until_rendered_to_play` false. `resettable` true. `from`/`to`는 anim_type에 따라 수(alpha 기본 1.0), 색(color), 2개 수 배열(offset, size, uv 등). `scale_from_starting_alpha` bool. flip_book: `fps` 수 기본 0, `frame_count` 정수 기본 1, `frame_step` 수 기본 1.0, `reversible` false, `looping` true, `orientation` enum 기본 horizontal(0).

actor/렌더러 변환(`0x145e7a8c0`): `scale_x/y/z`, `rotate_x/y/z`, `translate_x/y/z`, `actor_id`(int), `use_live_animation`(bool), `rotate_mode`(`auto` 등), `skin`, `variant`(int), `mark_variant`(int). 이 값은 def 속성이 아니라 객체 멤버 조회(`0x140002b80`)로 읽혀서 property bag에서 오는 것으로 보인다. 확신도 낮음.

## NB-417 visible, enabled, layer, alpha 등 공통 컴포넌트 속성

- 함수: 0x145e5d9c0, 0x145e5e230
- 확신도: 높음

`visible` bool 기본 true. `enabled` bool 기본 true. `layer` 정수 기본 0(real이면 0). `alpha` 수 기본 1.0, 또는 `@anim` 문자열이나 anim 객체. `propagate_alpha` false. `clips_children` false. `clip_offset` 2개 수 배열 기본 [0, 0]. `allow_clipping` bool, 기본은 부모의 값(최상위는 true). `enable_scissor_test` false. `property_bag`, `property_bag_for_children` 객체(아니면 "expected an object." warning). `clip_state_change_event` 문자열. `selected` bool 기본 false.

## 남은 것

- `initial_button_slice`가 요구하는 uint 종류가 실제 JSON 파싱에서 나오는지(작은 양수가 int로 파싱되면 이 속성은 사실상 항상 기본값이다).
- enum 번호와 문자열 대응 일부(`orientation`의 `none` 번호, `clip_direction`의 `center`, `font_size`의 normal/large/extra_large, `text_alignment`). 받는 문자열 목록은 확인했다.
- `slider_manager_behavior`, `focus_navigation_mode_*`의 받는 값 전체.
- `type`이 문자열이 아닐 때 오류 메시지에 찍히는 텍스트.
- `tiled_scale`, `button_up_right_of_first_refusal`, `modal`, `inline_modal`, `min_seconds_between_plays`의 기본값.
- 렌더러별 내부 속성 전체 목록.
