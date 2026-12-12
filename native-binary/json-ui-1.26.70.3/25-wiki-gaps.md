# 25. 위키에 없던 JSON UI 동작 (Windows 1.26.70.3)

노트 01..24, `properties.json`, `messages.json` 에서 읽은 동작 가운데 `rules/*.json` 의 어느 규칙에도, `docs/` 의 한국어 위키 문서에도 적혀 있지 않던 것을 모았다. 각 행의 규칙 칸은 그 빈틈을 옮긴 규칙이다. "넓힘" 은 기존 규칙에 문장을 더한 것이다.

## 찾은 방법

- 1차: 노트 01..24 의 NB 항목 433개 가운데 규칙과 위키 문서(찾기 색인과 자동 생성 규칙 표 제외)가 번호로 한 번도 인용하지 않은 항목은 112개다. 이 112개의 본문을 모두 읽고, 각 주제를 속성 이름, 메시지 글, 핵심 낱말로 규칙과 `docs/json-ui` 에서 다시 찾았다. 번호 없이 이미 적힌 주제는 뺐다.
- `messages.json` 65개 메시지와 `properties.json` 의 속성 이름도 같은 범위에서 글자 그대로 찾았다. 메시지는 `JSON UI parse failure` 머리말을 떼고 찾았다.
- 팩 작성자가 보거나 쓸 수 없는 엔진 내부(주소, 구조 오프셋, 함수 이름, 셰이더 상태, 묶음 키 구조, 렌더 백엔드 경로, 장면 스택 플래그)는 뺐다. 뺀 NB: 106 의 생성 순서 자체, 110 의 함수 대조, 113, 125, 126, 151, 215, 311, 501, 509 의 저장 위치, 543, 545, 663, 664, 901, 908, 968, 969, 970, 971, 973, 975, 978, 985, 987 등.
- 2차: 규칙이 번호로 인용한 NB 의 본문에서 백틱으로 적힌 속성 이름, 값, 메시지를 뽑아, 그 NB 를 인용한 규칙의 글에 없는 것이 있는 항목 169개를 골랐다. 이 항목을 읽고 남은 세부(추가 한계, 기본값, 실패 동작, 값 형식)를 모든 규칙과 위키 문서에서 다시 찾아, 이미 적힌 것은 뺐다. 결과는 아래 "2차" 절이다.

## 표의 칸

- 제안 규칙: 팩 작성자 관점의 한두 문장.
- 확신도: 노트의 확신도를 따른다.
- 실측: 이미 잰 결과가 `measurements.md` 에 있으면 그 이름.
- kit: golden-measure HUD kit 로 잴 수 있는지. HUD 는 입력을 받지 않으므로 눌림, hover, 스크롤은 화면 kit 가 필요하다.
- 규칙: 옮긴 규칙 id.

## 01 파일과 정의 (FILE)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G01 | 최상위 정의의 `@바탕` 이 없거나 자기 자신 또는 순환을 가리키면 병합만 빠지고 로그는 없다. `type` 이 있으면 그대로 그려진다. `controls` 배열 원소의 없는 바탕은 namespace 가 있을 때 `UI control reference not found` 오류를 남기고 자기 값만으로 만든다. | NB-217 | 높음 | golden kit 1차 missing-base, self-base | 예 | FILE-50 |
| G02 | 같은 `controls` 배열의 형제 이름 중복은 같은 경로 사본의 연산이 끝난 뒤 검사되어 팩 오류 1(`uiPackError.invalidChildNames`, 경고)로 기록된다. 이 경고는 사본을 버리지 않고 content log 에도 나오지 않으며 두 형제는 모두 만들어진다. FILE-39 의 "중복을 알리는 문구가 없다" 는 content log 기준으로만 맞다. | NB-888, NB-693 | 높음 (코드 표), 중간 (어디에 보이는지) | FILE-39 의 1.26.65.1 실측(둘 다 만들어지고 로그 없음)과 맞음 | 아니오 (팩 오류 기록은 kit 가 읽지 못함) | FILE-39 넓힘 |

## 02 바닐라 수정 (MOD)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G03 | `modifications` 항목에 `array_name` 과 `control_name` 이 모두 없거나(코드 5), `operation` 이 없거나(8) 표에 없는 이름이거나(9), insert 계열과 `replace` 에 `value` 가 없거나 null 이면(7) 그 팩 파일 사본 전체(다른 정의 덮기 포함)가 버려진다. content log 에는 아무것도 남지 않는다. 번역 문장은 `en_US.lang` 의 `uiPackError.*` 다. | NB-888, NB-881, NB-885, NB-887 | 높음 | jui70-kc-7 | 예 (같은 파일의 다른 덮기가 사라지는지로) | MOD-26 |
| G04 | 팩 오류가 기록되면 월드 입장 때 채팅에 `At least one of your resource or behavior packs failed to load.`(`%multiplayer.packErrors`)가 나온다. 이 판정은 팩 저장소가 팩을 읽을 때 만든 보고서를 보며 UI 사본 오류는 들어가지 않는다. 경고와 같은 uuid 의 팩 둘은 세지 않는다. | NB-673, NB-677, NB-902, NB-909 | 높음 | jui70-kc kc-packerror-join, jui70-kc4-6 (판정 못 함) | 예 | MOD-27 (proposed) |

## 03 컨트롤과 레이아웃 (LAY)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G05 | 레이아웃 값은 소수 그대로이고 반올림하지 않는다(가로 스택 121 의 fill 셋은 약 33.67 씩). 화면 픽셀 맞춤은 그릴 때만 한다: image 는 왼쪽 위를 물리 픽셀로 버리고 크기를 올리며(오른쪽 끝 = 버린 왼쪽 + 올린 폭, 9-slice 도 같음), `clips_children` 은 위치와 폭을 모두 버린다. 그래서 같은 사각형이라도 클립 오른쪽 끝이 image 보다 1 화면 px 안쪽일 수 있다. gradient_renderer 와 단색 채우기는 맞추지 않는다. `enable_scissor_test` 를 켜도 자르는 열은 같다. | NB-509, NB-660, NB-661, NB-662, NB-977, NB-979 | 높음 | jui70-pix, jui70-e (e1, e6, e7), r2 fill-three-odd | 예 | LAY-73 |
| G06 | 세로 스택의 `fill` 자식에 준 `max_size` 높이 상한은 `max_size` 의 X 원소가 숫자나 유효한 식일 때만 붙는다. `["default", 10]` 은 높이를 제한하지 못하고 `[100, 10]` 은 10 으로 제한한다. fill 자식은 쌓는 축에서 자기 `min_size` 를 쓰지 않고 최소 0 이다. | NB-503 | 높음 (최소 0), 중간 (축 검사) | r2 vfill-max-default, vfill-max-number | 예 | LAY-74 |
| G07 | `use_child_anchors: true` 스택에서 자식은 교차 축에서는 보통 앵커 식(부모 크기 기준)으로 놓이고, 쌓는 축에서는 (anchor_from 계수 - anchor_to 계수) x 자기 크기만큼 밀리며 그 이동이 뒤 형제 위치에도 이어진다. | NB-332, NB-505 | 높음 | r2 child-anchors | 예 | LAY-75 |
| G08 | grid 에 `grid_item_template` 이 있어도 `controls` 로 적은 자식은 남아서 앞쪽 칸 자리를 차지하고, 그만큼 템플릿 칸이 줄어든다. 템플릿 grid 의 `%c` 는 G60 을 본다. | NB-324 | 높음 | jui70-ka6-1 lay80-own-child | 예 | LAY-80 |
| G09 | 눌림과 hover 판정은 위로 올라가며 `clips_children` 이 켜진 가장 가까운 조상 하나의 사각형(경계 포함)만 본다. 더 위의 잘라내는 조상과 `clip_offset` 은 판정에 쓰지 않으므로, 바깥 클립에 잘려 보이지 않는 부분도 눌릴 수 있다. | NB-614 | 높음 | jui70-ka3-2 ka3-lay76-nested (누름. `clip_offset` 은 없음) | 아니오 (HUD 는 입력 없음, 화면 kit 필요) | LAY-76 |
| G10 | 컨트롤 사각형이 클립 사각형과 겹치지 않으면(변이 맞닿기만 해도 겹친 것으로 봄) 그 컨트롤은 그리지 않지만 자식은 계속 본다. 부모를 클립 밖으로 밀어도 자식이 안에 있으면 자식은 그려진다. | NB-967 | 높음 | 없음 | 예 | LAY-77 |
| G11 | `alpha` 0 인 컨트롤도 레이아웃과 클립 계산을 하고, 자기 alpha 가 0 이 아닌 자식은 그대로 그려진다. `propagate_alpha: false` 는 자기 alpha 만 넘기지 않고 조상에서 내려온 alpha 는 자식에 잇는다(바깥 0.5 true, 안 0.5 false, 자식 1 이면 자식 0.5). LAY-33 의 "자식에는 전파되지 않는다" 를 이 뜻으로 고친다. | NB-964 | 높음 | jui70-anim propagate-alpha | 예 | LAY-33 넓힘 |
| G12 | GUI 배율은 창 크기를 기준 크기(데스크톱 376 x 250, 그 밖 320 x 210)로 나눈 작은 쪽을 1..8 로 묶은 최대값과 그 절반 올림 사이에서 `gfx_guiscale_offset` 을 더해 정한다. GUI 크기는 창을 배율의 배수로 올린 뒤 배율로 나눈 값이다. 1920 x 1009 창은 배율 4, GUI 480 x 253 이고, 1280 x 720 은 플랫폼 종류에 따라 640 x 360 또는 427 x 240 이다. | NB-930 | 높음 (식), 중간 (Windows 의 플랫폼 종류) | 480 x 253 (모든 jui70 kit) | 아니오 (창 크기나 옵션을 바꿔야 함) | LAY-78 (LAY-47 이 가리킴) |
| G13 | `scroll_view` 는 `jump_to_bottom_on_update`, `touch_mode`, `scrollbar_always_visible`, `always_handle_scrolling`, `gesture_control_enabled`(모두 기본 false), `allow_scroll_even_when_content_fits`(기본 true) 를 읽는다. 엔진은 bag 에 `#scrolled_to_end` 와 `#scrollbar_hit_bottom` 을 쓰고, bag 의 `#force_scroll_to_end` 가 참이면 끝으로 옮긴 뒤 거짓으로 되돌린다. | NB-779, properties.json scroll_view | 높음 (읽기), 중간 (효과) | jui70-ka5r-1, ka5r-2, ka6-2 (`#scrolled_to_end`, `#scrollbar_hit_bottom`), ka6-1 (`#force_scroll_to_end`) | 일부 (bag 값은 view 바인딩으로 읽을 수 있음, 휠은 화면 kit) | LAY-79 |

## 04 바인딩 (BND)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G14 | `collection_details` 바인딩에 `binding_collection_prefix: "p"` 를 주면 엔진이 컨트롤 자기 bag 에 쓰는 키가 `#p_collection_name`, `#p_collection_index`(컬렉션 이름이 없으면 `#p_collections`)가 된다. prefix 를 저장하는 바인딩 종류는 이것뿐이다. | NB-146, NB-768 | 높음 (쓰는 키, NB-768), NB-146 의 "평가 때 쓰임 모름" 은 NB-768 이 채움 | 없음 | 예 | BND-43 |

## 05 식 (EXP)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G15 | 식에서 따옴표 없이 `#` 을 잘못 쓰면 `JSON UI parse failure: The # sign cannot be used without quotes around it`, 식 안의 문자열이 닫히지 않으면 `JSON UI parse failure: Unterminated string in expression: '%s'` 오류(UI error)가 난다. | NB-236, NB-237, messages.json | 중간 (조건은 메시지 표의 요약) | 없음 | 예 (로그) | EXP-58 |

## 06 컬렉션과 팩토리 (COL)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G16 | `control_ids` 에 없는 `control_id` 요청은 아무것도 만들지 않는다. COL-27 이 적은 `FactoryComponent::create - {} was not found in the control_id list!` 는 content log 가 아닌 다른 로그 함수(소스 경로와 줄 번호를 받는 fmt 방식)로 나가고, 1.26.70.3 content log 파일과 jui70-col 에서는 보이지 않았다. 규칙은 "조용히 만들지 않는다" 로 적는 편이 맞다. | NB-445, NB-123 | 높음 (만들지 않음), 낮음 (로그 행선) | jui70-col col27 AX (셀 2, 로그 없음) | 예 | COL-27 넓힘 |

## 07 입력, 버튼, 토글 (INP)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G17 | 컨트롤에 그 버튼의 `double_pressed` 매핑이 있을 때만 더블 클릭을 판정한다. 같은 버튼의 두 번째 누름이 500 ms 안이고 위치 차이가 10 미만이면 `double_pressed` 매핑만 보고, 그 누름에서는 같은 버튼의 `pressed` 매핑이 발동하지 않는다. | NB-807 | 높음 | jui70-kb3 kb3-4 toggles (500 ms. 거리 10 은 없음) | 아니오 (화면 kit) | INP-48 |
| G18 | button 은 `enabled` 가 거짓이면 이벤트를 무시한다. 누름은 그 매핑의 `handle_select` 가 참일 때만, 뗌은 `handle_deselect` 가 참일 때만 눌림 상태를 바꾼다. hover 가 꺼지면 눌림이 지워진다. | NB-812 | 높음 | jui70-kb3 kb3-4 nosel-held, nodesel-released, away, leave-back-held, jui70-kb kb4-held-locked | 아니오 (화면 kit) | INP-49 |
| G19 | `focus_mapping` 은 객체 배열이고 원소마다 `focus_identifier` 가 있어야 한다. 배열이 아니면 `Expected an array for property 'focus_mapping'.`, 원소가 객체가 아니면 `Expected an object inside array for property 'focus_mapping'.`, 식별자가 없으면 `Expected a focus identifier.`, 방향 값이 빈 문자열이면 `Up (Down, Left, Right) Override set to blank string. ...` 오류(UI error)가 난다. 기본값은 `focus_wrap_enabled` true, `reset_on_focus_lost` true, `default_focus_precedence` 0 이다. | NB-416 | 높음 | jui70-kb3 kb31-parse-logs (오류 문구. 기본값은 없음) | 예 (로그) | INP-50 |
| G20 | `text_edit_box` 는 `max_length`(기본 0), `can_be_deselected`(기본 true), `enabled_newline`, `constrain_to_rect`, `always_listening`(기본 false), `place_holder_control`, `virtual_keyboard_buffer_control` 을 읽는다. 한 줄 입력은 label 과 같은 측정으로 잰 폭이 컨트롤 폭 이하일 때만 글자를 받는다. | NB-539, properties.json edit_box | 높음 (읽기), 중간 (폭 검사) | jui70-kb3 kb3-4 edit-typed (`max_length` 3 에서 글 입력. 한계 초과와 폭 검사는 없음) | 아니오 (화면 kit, 입력) | INP-51 |
| G21 | slider 는 `slider_steps`(기본 1), `slider_direction`(`horizontal` 기본, `vertical`), `slider_inverted`, `slider_speed`(1.0), `slider_timeout`(숫자가 아니면 steps 2 이상일 때 0.25, 아니면 0), `slider_select_on_hover`, `slider_collection_name` 을 읽는다. | properties.json slider | 높음 (읽기) | jui70-kb3 kb31-known-props (아는 속성인 것만. 기본값과 효과는 없음) | 일부 (모양만) | INP-52 |
| G22 | 소리는 `sound_name`, `sound_volume`(1.0), `sound_pitch`(1.0) 하나 또는 `sounds` 배열로 준다. 배열 원소는 `min_seconds_between_plays`, `event_type`, `button_name` 도 가진다. 재생 조건은 G66. | NB-416 | 높음 (읽기), 중간 (효과) | 없음 | 아니오 (소리) | INP-53 |
| G23 | 효과는 읽지 않고 이름과 형식만 확인한 속성: `tooltip_trigger` 의 `tooltip_name`, `tooltip_tts_value`, `tooltip_top_content_control`, `tooltip_bottom_content_control`, `tooltip_area`. dropdown 의 `dropdown_name`, `dropdown_content_control`, `dropdown_area`. `label_cycler` 의 `text_labels`. `image_cycler` 의 `next_sub_page_button_name`, `prev_sub_page_button_name`, `target_cycler_to_compare`. `grid_page_indicator` 의 `cycler_manager_size_control_target`, `grid_item_when_current`, `grid_item_when_not_current`. | NB-415, properties.json | 높음 (형식) | jui70-kb3 kb31-known-props (`tooltip_name`, `tooltip_tts_value` 가 아는 속성인 것만) | 일부 | INP-54 (`text_labels` 는 TXT-39) |
| G24 | 접근성 속성 기본값: `tts_index_priority` 150, `tts_control_type_order_priority` -100, `tts_message_interruptible` true, `tts_inherit_siblings`, `tts_skip_message`, `tts_skip_children` 등은 false, `tts_value_order_priority` 는 컨트롤 종류마다 다르다. | NB-416 | 높음 | jui70-kb3 kb31-known-props (아는 속성인 것만. 기본값은 없음) | 아니오 (TTS) | INP-55 |

## 08 글과 현지화 (TXT)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G25 | 한 label 글에 ASCII 글꼴 표에 없는 글자(한글, 한자, 가나 등. 0xA0 과 사용자 영역 E000..F8FF 는 제외)가 하나라도 있으면 그 글 전체를 유니코드 페이지(`glyph_XX`)로 그리고 잰다. 그래서 같은 글의 영문 `A` 폭이 6 에서 4 로 바뀐다(`AA` 뒤에 U+4E00 한 글자를 붙인 글은 16). | NB-527, NB-541 | 높음 | jui70-txtuni u-aa-cjk | 예 | TXT-30 |
| G26 | 유니코드 페이지 글자 폭: 한글 음절 7, 한자 최소 8, 가나와 호환 자모 6.5, 초성 자모(U+1100..)와 CJK 기호 범위 9, 그 밖은 잉크 폭 + 1. label 측정 폭은 합을 올림한다(`가나` 14, `ㄱㄱ` 13). | NB-541, NB-542 | 높음 | jui70-txtuni, r2 텍스트 | 예 | TXT-31 |
| G27 | 기본 글꼴의 글자 진행 폭: `! ' , . : ; i \|` 2, `` ` `` 와 `l` 3, 공백과 `" ( ) * I [ ] t { }` 4, `< > f k` 5, `@ ~` 7, 나머지 출력 가능한 ASCII 6. 측정 폭은 진행 폭의 합 그대로이고, 굵게 코드(U+00A7 뒤 `l`)는 유니코드 글자를 포함해 글자마다 +1 이다(굵게 `AAAA` 는 28). | NB-525, NB-529 | 높음 | r2 텍스트 (`AAAA` 24, `iiii` 8, 굵게 `AAAA` 28), jui70-txtuni u-bold-cjk | 예 | TXT-32 |
| G28 | 게임 언어가 ko_KR, ja_JP, zh_CN, zh_TW 이면 어떤 label 도 단어 끊기 하이픈을 붙이지 않는다(`hide_hyphen` 과 상관없음). 다른 언어에서만 하이픈이 붙을 수 있다. | NB-544 | 높음 | 간접: r2 텍스트(`hide_hyphen` false 도 하이픈 없음). r2 절에는 게임 언어 기록이 없고, 같은 클라이언트의 다른 텍스트 kit 둘은 ko_KR 로 기록되어 있다. 다른 언어와 대조하지 않았다 | 예 (언어를 바꿔 대조) | TXT-33 |
| G29 | 기본 글꼴에서 폭이 4(공백 한 글자) 미만이거나 높이가 8 미만인 label 은 아무것도 그리지 않는다. 높이 한계는 글꼴 배율과 `line_padding` 에 따라 커진다. | NB-931 | 높음 | jui70-t3c nb931-width3, height7, height8 | 예 | TXT-34 |
| G30 | `text_alignment` right 는 상자 오른쪽 끝에서 측정 폭을 뺀 자리, center 는 상자 가운데에서 측정 폭 절반을 뺀 자리에서 시작하고, 시작점은 배율 격자로 버린다. 마지막 글자 진행 폭에 1 px 사이 칸이 들어 있어 right 정렬 글은 오른쪽 끝 1 GUI 가 비어 보인다. | NB-980, NB-981, NB-982 | 높음 | jui70-e e4, e5 | 예 | TXT-35 |
| G31 | label `color` 의 네 번째 값은 쓰지 않는다(`[1, 1, 1, 0]` 도 불투명). 투명도는 `alpha` 로 준다. `enabled: false` 인 label 은 부모와 상관없이 자기만으로도 `locked_color` 와 `locked_alpha` 를 쓴다(TXT-16 의 "부모가" 를 넓힌다). | NB-983 | 높음 | jui70-e e3, e9 | 예 | TXT-16 넓힘 |
| G32 | `.lang` 파일에서 `=` 앞에 줄바꿈이 오면 `Line: N - Invalid lang file format. New line character was found while parsing key: '...'`, NUL 이나 파일 끝이 오면 `... Null character was found ...` 를 남기고 그 줄은 저장하지 않는다. 이 메시지는 content log 에 `[Localization][warning]` 으로 나온다. | NB-548 | 높음 | jui70-kb3 kb3-6 `kb36.broken`, `kb36.tail` (줄바꿈과 파일 끝. NUL 은 없음) | 예 (로그) | TXT-36 |
| G33 | 비트맵 ASCII 글꼴 옆 `.json` 은 `ascii_extended`(bool), `ascii_character_height`(8..16), `ascii_character_y_offset`(-128..128) 를 읽는다. `ascii_extended` 가 bool 이 아니면 나머지도 읽지 않아 높이 8, y 0 이다. 페이지당 글자 수는 (128 / 높이) x 16 이고 글자 진행 폭은 칸의 가장 오른쪽 잉크 열로 계산한다. | NB-524, NB-525, NB-526 | 높음 | jui70-kb3 kb3-7 (월드에 붙인 팩의 글꼴 json 은 쓰이지 않음. 속성 읽기 자체는 없음) | 아니오 (글꼴은 전역 팩, 재시작 필요) | TXT-37 |
| G34 | `font/font_metadata.json` 은 `fonts`, `font_format`, `font_name`, `font_aliases`(`alias`, `font_reference`), `font_ranges`(`first`, `last`), `font_scale`, `font_scale_factor_override` 등을 읽고, 별칭 이름도 `font_type` 에 쓸 수 있다. 바닐라 `SmoothWithEmoticons` 는 57600..57855 를 UnicodeFont 로 넘긴다. | NB-522, NB-523 | 중간 | 별칭 동작만 jui70-t3c (MinecraftTen) | 아니오 | TXT-38 |

## 09 이미지와 애니메이션 (ANI)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G35 | image `color` 의 네 번째 값은 그리기에 쓰지 않는다. 투명도는 누적 `alpha` 가 정한다(`[1, 0.2, 0.2, 0]` 은 불투명 빨강). | NB-984 | 높음 | jui70-e e2 | 예 | ANI-53 |
| G36 | 부모 image 나 panel 의 `color` 는 자식 image, label 색에 곱해지지 않는다. 조상에서 내려오는 것은 alpha 뿐이다(G11). | NB-972 | 중간 | jui70-kb3 kb31-parent-color (부모 image) | 예 | ANI-54 |
| G37 | `fill: true` image 는 uv 영역을 컨트롤 비율에 맞춰 가운데 기준으로 잘라 사각형 전체를 덮는다(cover). | NB-569 | 높음 | jui70-kb3 kb31-fill-cover | 예 | ANI-55 |
| G38 | 같은 경로에 `.tga` 와 `.png` 가 함께 있으면 UI 쪽 존재 확인은 `.tga`, `.png`, `.jpg`, `.jpeg`, `.hdr`, `.ktx` 순서로 찾아 `.tga` 를 먼저 맞춘다. 화면에도 `.tga` 가 그려진다. | NB-562 | 중간 | jui70-kb3 kb3-8 (`.tga`, `.png` 만) | 예 | ANI-56 |
| G39 | 팩이 정한 `end_event` 이름으로 같은 화면의 다른 애니메이션 `play_event` 를 시작할 수 없다. `end_event` 는 화면 컨트롤러로만 가므로 그 이름을 등록한 컨트롤러(HUD 의 `hud_title_text_complete` 등)가 있을 때만 의미가 있다. 이어 붙이려면 `next` 를 쓴다. | NB-974 | 중간 | jui70-anim ani-next-event | 예 | ANI-57 |
| G40 | `easing` 공식은 Penner 계열이지만 `in_elastic`, `out_elastic`, `in_out_elastic` 의 주기는 0.3 이고, `in_expo` 는 t = 0 에서 약 0.001, `out_expo` 는 t = 1 에서 약 0.999 다(끝 프레임은 `to` 로 쓴다). `spring` 은 iTween 꼴이다. back 과 elastic 은 from..to 밖으로 나간다. | NB-603 | 높음 | jui70-kb3 kb31-easing (`out_back`, `out_elastic`, `in_out_elastic`), jui70-kb kb3-easing-formula (`in_expo`, `spring`) | 예 (여러 시점 스크린숏) | ANI-58 |
| G41 | 애니메이션 `duration` 이 0 이하면 0.01 초로 본다. `play_event` 가 있으면 그 이벤트를 받을 때까지, 없고 `wait_until_rendered_to_play` 가 true 면 처음 그려질 때까지 기다린다. | NB-605 | 높음 | jui70-kb3 kb31-dur-zero (`duration` 만) | 예 | ANI-59 |
| G42 | 컨트롤 `property_bag` 의 `wait_duration_scaler`(기본 1.0)는 팩토리가 만든 컨트롤에서만 `anim_type: wait` 의 `duration` 에 곱해진다. 다른 종류에는 쓰이지 않는다. | NB-609, NB-650, properties.json property_bag | 높음 (읽기, 부르는 자리) | jui70-kb3 kb31-wait-scaler (정의 컨트롤에서 곱해지지 않음), jui70-kb4r kb4r-3 (팩토리 컨트롤에서 곱해짐) | 예 | ANI-60 |
| G43 | `inventory_item_renderer` 는 bag 의 `#charged_item` 이 0 보다 크면 위 8비트를 숫자 ID, 아래 8비트를 데이터로 보고 장전된 아이템을 따로 그린다. `#disabled_filter_visible`, `#item_pickup_time` 도 읽는다. | NB-896 | 높음 | jui70-kb4r kb4r-5, kb4r-6 (`#item_pickup_time` 은 없음) | 예 | ANI-61 |
| G44 | `grayscale: true` 는 `color` 틴트를 먼저 곱한 뒤 0.3 R + 0.59 G + 0.11 B 로 흑백을 만든다(빨강 `[1, 0.2, 0.2]` 은 회색 112). ANI-31 의 "확인하지 않은 것" 을 채운다. | NB-986 | 높음 | jui70-e e8 | 예 | ANI-31 넓힘 |
| G45 | 텍스처 옆 `.json`(nineslice, base_size)을 해석하지 못하면 `Failed to resolve companion texture info for '%s'. ...`, nine-slice 값이 없으면 `Companion texture info for '%s' does not contain nine-slice insets. ...` 오류(UI error)가 난다. JSON UI image 의 길이 아니라 facet `vanilla.resourcePackOverrides` 의 길에서만 난다. | NB-651, messages.json | 높음 | jui70-kb3 kb3-5 (image 에서는 나지 않음) | 예 (로그) | ANI-62 |

## 10 화면 호스트와 데이터 (HOST)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G46 | HOST-36 에 없는 screen 속성 기본값: `is_modal`, `use_custom_pocket_toast`, `gamepad_cursor_deflection_mode`, `should_be_skipped_during_automation`, `screen_not_flushable` 은 모두 false 다. 효과는 화면 컨트롤러 쪽이라 읽지 않았다. | NB-408 | 높음 (기본값), 낮음 (효과) | 없음 | 아니오 | HOST-54 |

## 11 레시피 (PAT), 12 대안 (ALT)

빈틈을 찾지 못했다. 채팅 레시피의 1.26.70.3 차이(NB-453)는 이미 PAT-09 에 들어갔다.

## 13 디버깅과 버전 (DBG)

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G47 | content log 줄은 `시각[영역][수준]-본문` 이다. JSON UI 메시지는 `[UI][warning]` 과 `[UI][error]` 둘뿐이고, 크기 식의 `Dangling number (no % or px in Size)` 만 `[Json][error]` 다. 형식 문자열의 `%%` 는 `%` 하나로 찍힌다. | NB-441, NB-446 | 높음 | 1.26.70.3 로그 파일 | 예 | DBG-37 |
| G48 | 본문 앞의 `UI Control: a \| UI Control: b \| ... \| On Control Path: /screen/.../name \|` 는 오류가 난 컨트롤의 조상 사슬이다. `On Control Path` 는 컨트롤을 만드는 중에 난 메시지에만 붙고, 이름 해석처럼 트리를 다 만든 뒤 도는 검사에는 `UI Control:` 사슬만 있다. 팩토리 쪽 메시지는 사슬이 화면 루트가 아닌 곳에서 시작할 수 있다. | NB-442, NB-112 | 높음 | 로그 파일, jui70 kit 로그 | 예 | DBG-38 |
| G49 | 같은 원인의 경고와 오류는 거르지 않고 화면을 열 때마다, 컨트롤이 만들어질 때마다, UI 리로드 때마다 다시 찍힌다. | NB-443 | 중간 | golden kit 1차 (입장과 리로드 때 같은 줄) | 예 | DBG-39 |
| G50 | `Unknown properties found in def[...] from namespace[...]` 는 줄 여럿이 한 항목이다(앞뒤 `-` 52개 구분선, 속성마다 `- Unknown property [이름]`). 첫 줄만 모으는 도구는 속성 이름을 놓친다. 이 본문은 형식 문자열로 쓰이므로 이름에 `%` 가 있으면 줄이 깨질 수 있다. | NB-444 | 중간 | jui70-k2 c-colidx-image, jui70-anim ani19-ignored | 예 | DBG-40 |
| G51 | `JSON UI control name could not be resolved: '<찾는 이름>' (referenced by control '<이름>')` 는 1.26.70 에서 새로 나오는 오류다(1.26.65 는 같은 실패를 조용히 넘겼다). 둘째 이름은 바인딩을 가진 컨트롤인데, 팩토리와 grid 템플릿 셀은 이름을 바꾸기 전에 해석되므로 템플릿 정의 이름이 나온다. 팩토리 템플릿은 만들어질 때 뒤쪽 형제가 아직 없어 화면을 열 때마다 한 번 나온다. | NB-106, NB-110, NB-111, NB-127 | 높음 | golden kit 1차 factory-template | 예 | DBG-41 |

## 2차: 인용된 NB 의 빠진 세부

| 번호 | 제안 규칙 | NB | 확신도 | 실측 | kit | 규칙 |
| --- | --- | --- | --- | --- | --- | --- |
| G52 | `requires` 는 풀린 값의 형식으로 판정한다. 문자열 `"false"` 도 적용되고, 빈 배열과 빈 객체는 적용되지 않는다. 괄호 식 결과가 null 이면 적힌 문자열이 남아 `"($없는변수)"` 항목은 적용되지만 끝나지 않는 풀기에는 들어가지 않는다. | NB-233, NB-696, NB-720 | 높음 | jui70-kc3-1 | 예 | FILE-51 |
| G53 | UI JSON 파서 세부: 따옴표 없는 키는 `Missing '}' or object member name`, 배열 끝 쉼표는 `Syntax error: value, object or array expected.`, 객체 끝 쉼표는 앞 키가 `""` 일 때만 받는다. 문자열은 큰따옴표만, `\u` 는 16진 네 자리만 읽는다. | NB-690 | 높음 | 없음 | 예 (로그) | FILE-30 넓힘 |
| G54 | `control_name` 은 원소의 첫 멤버 키를 첫 `@` 앞까지 자른 이름과 대소문자를 구분해 바이트 비교하고, 처음 맞은 원소 하나만 쓴다. `array_name` 이 `bindings` 여도 같다. | NB-883 | 높음 | jui70-kc3-1 | 예 | MOD-28 |
| G55 | 스칼라 `"size": 100` 은 두 축 모두 `default` 다. 크기 문자열은 소문자로 바꿔 읽으므로 `"100PX"`, `"50%C"` 는 받지만 `"Fill"`, `"DEFAULT"` 는 키워드가 아닌 빈 식이 된다. `N%s` 는 `N%` 와 같다. | NB-301, NB-302 | 높음 (형식), 중간 (빈 식이 0 으로 풀림, 코드 흐름) | 없음 | 예 | LAY-81 |
| G56 | 단위로 쓰이지 못하고 식 끝에 남은 숫자는 버려지고 `Dangling number (no % or px in Size)` 가 남는다(`"10px 20"` 은 10px). | NB-303 | 높음 | 없음 | 예 (로그) | LAY-82 |
| G57 | `unsolvable layout rule set` 메시지는 풀리지 못한 컨트롤을 앞 5개까지 적고 `, ...` 를 붙인다. 의존 컨트롤도 모두 들어가므로 첫 이름이 원인이라는 보장이 없다. | NB-312 | 높음 | jui70-ka3-2, ka3-3 | 예 (로그) | LAY-83 |
| G58 | 레이아웃 불리언(`contained`, `follows_cursor`, `follows_cursor_inside_parent`, `inherit_max_sibling_*`)은 JSON 불리언만 읽고 문자열 `"true"` 는 거짓이다. | NB-313 | 높음 (불리언 읽기) | 없음 | 예 | LAY-84 |
| G59 | `follows_cursor` 는 가운데를 커서에, `follows_cursor_inside_parent` 는 왼쪽 위를 커서 + 10 에 두고 부모를 넘으면 뒤집는다. 크기 0 이면 (30000, 30000) 밀어 화면 밖으로 보낸다. `follows_cursor` 가 켜지면 다른 쪽은 보지 않는다. | NB-512 | 중간 | 없음 | 아니오 (커서, 화면 kit) | LAY-85 |
| G60 | 템플릿 grid 에서 `default` 나 `%c` 축은 (계수 x 차원 x 템플릿 크기) 항 하나가 되어 `"100%c + 10px"` 의 px 가 사라진다. | NB-667 | 높음 | jui70-grid p5-grid-default | 예 | LAY-86 |
| G61 | `use_priority` 스택이 자식을 숨기면 bag 에 `<자식 이름>_invisible` 을 true 로 쓰고 되돌리지 않는다. 자식 이름이 `#` 로 시작할 때만 바인딩으로 읽을 수 있다. | NB-669 | 높음 | jui70-ka3-1, ka3-4 | 예 (이름이 `#` 로 시작하는 자식) | LAY-87 |
| G62 | 크기 바인딩은 바인딩하지 않은 축의 첫 항만 옮긴다(`["100% - 10px", 20]` 은 X 가 `100%`). 바인딩 값은 수와 불리언만 읽는다. | NB-771 | 높음 | 없음 | 예 (LAY-10 의 1.26.65.1 구성) | LAY-10 넓힘 |
| G63 | `toggle_manager_behavior`(`default`, `select`, `gather`, `clear`), `toggle_manage_groups`, `slider_manage_groups`, `slider_manager_behavior` 를 모든 컨트롤이 읽고, `use_last_focus`(기본 false)는 `focus_container` 가 참일 때만 읽는다. 효과는 읽지 않았다. | NB-404 | 높음 (목록), 중간 (의미) | jui70-kb3 kb31-known-props (`use_last_focus` 는 `focus_container` 없이는 모르는 속성), kb31-parse-logs | 아니오 (효과 모름) | INP-56 |
| G64 | `selection_wheel` 기본값: `consume_event` true, `slice_count` 1, `inner_radius` 0, `outer_radius` 1.0. `state_controls` 가 배열이 아니면 `Must define state_controls as an array!` 오류, `initial_button_slice` 가 `slice_count` 이상이면 없음. | NB-410 | 높음 | jui70-kb kb4-wheel-props (아는 속성인 것만. 기본값과 오류 문구는 없음) | 아니오 (화면 kit) | INP-27 넓힘 |
| G65 | 컨트롤 단위 입력 속성 기본값: `hover_enabled`, `consume_hover_events` true, `always_handle_pointer`, `always_handle_controller_direction`, `modal`, `inline_modal`, `gamepad_deflection_mode` 등 false. 매핑 `scope` 는 `view`, `global` 밖이면 기본 범위다. | NB-416, NB-800 | 높음 | 없음 | 아니오 (입력) | INP-57 |
| G66 | 맨 위 `sound_name` 이 빈 글이면 소리 항목이 없다. 소리는 버튼 이벤트이고 컨트롤이 enabled 일 때 `min_seconds_between_plays`(기본 0)와 `button_name` 조건으로 요청되고 입력을 소비하지 않는다. `event_type` 은 읽지만 쓰이지 않는다. | NB-927 | 높음 | 없음 | 아니오 (소리) | INP-53 넓힘 |
| G67 | label 의 `font_type`, `backup_font_type` 이 문자열이 아니면 경고가 아니라 UI 오류 `Expected a string for 'font_type'.` 가 난다. 그 밖의 label 기본값(`shadow`, `enable_profanity_filter`, `notify_ellipses_sibling` false, `localize` true, `text_alignment` left). | NB-413 | 높음 | jui70-kb3 kb31-parse-logs (오류 문구. 기본값은 없음) | 예 (로그) | TXT-39 |
| G68 | 보통 label 에서 형식 코드 글자 `m`, `n` 은 취소선, 밑줄이 아니라 색 표의 색이다. | NB-528 | 높음 | jui70-kb3 kb31-format-mn | 예 | TXT-40 |
| G69 | `.lang` 의 `\r` 은 무시되고, `=` 앞 공백은 키에 들어가며(`key = v` 의 키는 `key `), 다른 글자 앞의 `\` 와 `~` 는 글자로 남는다. | NB-548 | 높음 | 없음 | 예 | TXT-10 넓힘 |
| G70 | 텍스처 옆 `.json` 의 aseprite 형식은 `meta.image`, `meta.size.w`, `meta.size.h`, `frames` 가 모두 있어야 하고, 프레임 하나라도 틀리거나 `duration` 1 미만, 음수 x, y 이면 프레임과 크기를 모두 비운다. 이 형식에서는 `nineslice_size` 를 읽지 않는다. | NB-563 | 높음 | jui70-kb3 kb3-5 ase (`nineslice_size` 를 읽지 않음), jui70-kb kb2-aseprite (맞는 형식). 틀린 프레임은 없음 | 예 | ANI-63 |
| G71 | `color`, `clip`, `uv`, `flip_book` 애니메이션은 image 컴포넌트가 없는 컨트롤에서 아무것도 쓰지 않고 바로 끝난다. | NB-609 | 높음 | jui70-draw label-color-anim (`color` 만) | 예 | ANI-64 |

## 요약

장별 빈틈 수 (1차 51건, 2차 20건, 모두 71건):

| 장 | 1차 | 2차 |
| --- | --- | --- |
| 01 파일과 정의 | 2 | 2 |
| 02 바닐라 수정 | 2 | 1 |
| 03 컨트롤과 레이아웃 | 9 | 8 |
| 04 바인딩 | 1 | 0 |
| 05 식 | 1 | 0 |
| 06 컬렉션과 팩토리 | 1 | 0 |
| 07 입력, 버튼, 토글 | 8 | 4 |
| 08 글과 현지화 | 10 | 3 |
| 09 이미지와 애니메이션 | 11 | 2 |
| 10 화면 호스트와 데이터 | 1 | 0 |
| 11 레시피 | 0 | 0 |
| 12 대안 | 0 | 0 |
| 13 디버깅과 버전 | 5 | 0 |

1차 51건은 새 규칙 46개와 기존 규칙 넓힘 5개(FILE-39, LAY-33, COL-27, TXT-16, ANI-31)가 되었다. LAY-47 의 "확인하지 않은 것: 배율 계산식" 은 LAY-78 을 가리키게 고쳤다. 2차 20건은 새 규칙 15개와 넓힘 5개(FILE-30, LAY-10, INP-27, INP-53, TXT-10)가 되었다.

실측 칸이 "없음" 이 아닌 것은 1차 46건, 2차 11건이다. 제안 규칙의 일부만 잰 행은 실측 칸에 잰 범위나 재지 않은 부분을 적었다. G02 (1.26.65.1 실측), G04 (판정 못 함), G28 (간접, 언어 기록 없음)은 1.26.70.3 의 직접 근거가 아니다.

팩 작성자에게 쓸모가 큰 15건:

1. G25 유니코드 글자 하나가 줄 전체 폭 규칙을 바꾼다
2. G26 한글, 한자, 가나 글자 폭
3. G27 ASCII 글자 폭 표와 굵게 +1
4. G05 픽셀 맞춤: 레이아웃은 소수, image 는 버림과 올림, 클립은 버림
5. G35 image `color` 네 번째 값은 무시, `alpha` 를 쓴다
6. G31 label `color` 네 번째 값 무시, `enabled: false` 의 잠긴 색
7. G39 `end_event` 로 다른 애니메이션을 시작할 수 없다
8. G11 alpha 0 과 `propagate_alpha` 의 정확한 전파
9. G29 폭 4 미만, 높이 8 미만 label 은 그리지 않는다
10. G09 입력 판정은 가장 가까운 `clips_children` 조상만 본다
11. G03 `modifications` 형식 오류는 팩 파일 사본 전체를 버린다
12. G06 세로 fill 의 `max_size` 는 X 원소가 숫자여야 붙는다
13. G08 `grid_item_template` grid 의 선언 자식은 템플릿 칸 하나를 대신 차지한다
14. G51 `control name could not be resolved` 읽는 법
15. G17 `double_pressed` 가 있으면 두 번째 누름의 `pressed` 가 발동하지 않는다
