# 20. 화면 호스트와 데이터 채널

대상: Minecraft Bedrock Windows 1.26.70.3. 서버 폼, 상자 화면, HUD, 스코어보드 사이드바, NPC 대화 화면이 데이터를 어떤 바인딩 이름과 팩토리 요청으로 넘기는지 코드에서 읽었다. 바인딩 이름은 FNV-1a 32 해시 상수를 바닐라 UI 파일의 이름과 맞춰 풀었다. 풀지 못한 해시는 해시값으로 적었다.

바인딩 등록 함수 이름(이 문서에서 쓰는 말):

| 함수 | 등록하는 것 |
| --- | --- |
| 0x146410590 | 전역 문자열 바인딩 |
| 0x146410bc0 | 전역 bool 바인딩 |
| 0x1464111f0 | 전역 정수 바인딩 |
| 0x146413d40 | 컬렉션 문자열 바인딩(컬렉션 이름 해시, 바인딩 이름 해시) |
| 0x146414370 | 컬렉션 bool 바인딩 |
| 0x146414fd0 | 컬렉션 정수 바인딩 |
| 0x146409b70 | 버튼 처리기(`button.*` 해시) |

종류는 각 함수가 넘기는 변환 객체가 다르다는 것과, 같은 함수로 등록된 바인딩의 실측 종류(문자열 수량, 정수 `#item_id_aux` 등)가 맞는다는 것으로 판단했다.

## NB-840 서버 폼 종류별 팩토리 요청
- 함수: 0x1465c05f0
- 확신도: 높음, 키 문자열과 분기를 모두 읽었다.

서버가 보낸 폼 JSON을 검사(0x14698baf0, 0x14698c540)한 뒤 `type` 문자열로 나눈다. 이미 폼을 띄운 상태(+0xd90)면 아무것도 하지 않는다.

| `type` | 요청 |
| --- | --- |
| `form` | 팩토리 `server_form_factory` 에 `{name: "popup_dialog", exclusive: true, control_id: "long_form", "#title_text": title, "#form_text": content}` |
| `custom_form` | 팩토리 `server_form_factory` 에 `{name: "popup_dialog", exclusive: true, control_id: "custom_form", "#title_text": title}`. `submit` 이 null 이 아니면 `"#submit_text": submit` 도 넣는다 |
| `modal` | `server_form_factory` 를 쓰지 않는다. 팩토리 `popup_dialog_factory` 에 `{name: "popup_dialog", control_id: "modal_dialog_popup", "#modal_title_text", "#modal_label_text", "#modal_left_button_text", "#modal_middle_button_text", "#modal_rightcancel_button_text", "#modal_title_tts", "#modal_label_tts", $ 변수들}` 을 요청한다(0x1439d9d50). 버튼 글은 폼의 `button1`, `button2` 다 |
| 그 밖 | 빈 문자열로 화면 닫기 가상 함수를 부른다 |

- `title`, `content`, `button1` 등은 글 변환 함수 0x1465bd820 을 거쳐 넣는다. 이 함수의 번역 처리는 읽지 않았다.
- 바닐라에서 `popup_dialog_factory` 는 `common.base_screen`(ui_common.json 6750행)에 있고 `modal_dialog_popup` 은 `popup_dialog.modal_dialog_popup` 이다. 그래서 메시지 폼은 `server_form.json` 의 `long_form`, `custom_form` 이 아니라 공통 팝업으로 그려지고, 제목은 `#title_text` 가 아니라 `#modal_title_text` 로 온다.
- 세 종류 모두 같은 컨트롤러 객체(NB-842)의 같은 함수가 받는다.

## NB-841 팩토리 요청의 모든 멤버는 만든 컨트롤 트리의 property bag 에 쓰인다
- 함수: 0x145ea76e0 (FactoryComponent::create), 0x145e41760 (멤버 복사), 0x145e192d0
- 확신도: 높음 (복사), 중간 (0x145e192d0 이 property bag 을 돌려준다는 것은 쓰임으로 판단)

- 18 NB-761 의 생성이 끝난 뒤, 새 컨트롤과 그 모든 자손을 차례로 돌며 0x145e41760(대상 bag, 요청 JSON)을 부른다.
- 0x145e41760 은 요청의 멤버를 이름 그대로 대상 bag 에 쓴다. `$` 키, `#` 키, `name`, `exclusive`, `control_id` 를 가리지 않는다. 값이 바뀐 멤버마다 속성 변경 알림(0x145e77060)을 보낸다.
- `$` 키는 이와 별도로 변수 객체에도 들어간다(18 NB-761).
- 그래서 서버 폼의 `#form_text`, `#title_text`, `#submit_text` 는 `long_form`, `custom_form` 과 그 아래 모든 컨트롤의 bag 에 있다. 바닐라 `long_form` 의 라벨 `"text": "#form_text"` 는 바인딩 없이 자기 bag 의 값을 읽는다. `#form_text` 는 컨트롤러 바인딩(NB-842)에 없으므로 이 bag 값이 유일한 출처다.
- 같은 이름 팩토리가 여럿이면 모두 만든다(18 NB-762). 두 번째 `server_form_factory` 가 만든 컨트롤 트리도 같은 bag 값을 받는다.

## NB-842 서버 폼 컨트롤러 바인딩
- 함수: 0x1465bf520 (컨트롤러 생성, vtable 0x150532d20), 0x1466222b0, 0x146621f80, 0x140ef7fd0 (장면 생성)
- 확신도: 높음 (해시와 등록 함수), 중간 (화면 이름 `third_party_server_screen` 과의 연결)

| 종류 | 이름 |
| --- | --- |
| 버튼 처리기 | `button.form_button_click`, `button.submit_custom_form` |
| 전역 bool | `#submit_button_visible`, `#server_settings_visible` |
| 전역 정수 | `#form_button_length` |
| 전역 문자열 | `#title_text`, `#submit_text`, `#server_icon`, `#server_icon_file_system`, `#server_outline_icon` |
| 컬렉션 `form_buttons` 문자열 | `#form_button_text`, `#form_button_texture`, `#form_button_texture_file_system` |
| 그 밖 | `#form_button_contents` (+0x160 표에 등록, 길이 목록으로 보임) |

- 전역 `#title_text` 는 저장한 폼 JSON 의 `title` 멤버를 문자열로 읽는다. 문자열이 아니면 빈 문자열이다. 글 변환을 거치지 않는다.
- `#form_button_text` 는 `buttons[i].text` 를 문자열로 읽는다. i 는 컬렉션 인덱스다(18 NB-767).
- 같은 생성 함수에서 커스텀 폼 행 바인딩(NB-844)을 가진 하위 객체도 만든다.
- 화면 이름 `third_party_server_screen` 은 가상 함수 0x1479661b0 이 돌려주는 문자열이다. 이 함수와 장면 생성 0x140ef7fd0 이 같은 화면 항목에 속한다는 것은 직접 잇지 못했다.

## NB-843 액션 폼 버튼 누름과 커스텀 폼 제출
- 함수: 0x1466217a0 (`button.form_button_click`), 0x1466219e0 (`button.submit_custom_form`), 0x14698c760
- 확신도: 높음

- `button.form_button_click`: 눌린 컨트롤의 bag 에서 `#collection_index` 를 읽는다. 정수나 부호 없는 정수이고 -1 이 아니면 폼 JSON `buttons[#collection_index].option_index` 를 응답으로 보내고 응답함 표시(+0xd91)를 켠다. 이어서 값이 없든 있든 폼을 닫는다.
- `#collection_index` 를 bag 에 쓰는 곳은 `collection_details` 바인딩뿐이다(18 NB-768). 그래서 이 매핑을 받는 버튼에 `collection_details` 가 없으면 선택 번호 없이 폼만 닫힌다.
- 처리기는 `button.form_button_click` 매핑으로만 불린다. `collection_details` 만 있고 매핑이 없으면 이 함수가 불리지 않는다.
- `button.submit_custom_form`: 아직 응답하지 않았으면 contentItems 로 응답 값을 만들어(0x14698c760) 보내고 폼을 닫는다.

## NB-844 커스텀 폼 contentItems 와 행 바인딩
- 함수: 0x1469884d0 (변환), 0x14698ad30 (등록), 0x1469cb930 (`#custom_form_length`), 0x1469ce7f0, 0x1469ce740, 0x1469cbd10
- 확신도: 높음 (등록과 읽는 값), 중간 (풀지 못한 해시 다섯 개)

- 폼의 `content` 를 내부 배열 `contentItems` 로 바꾼다. 항목마다 `type`, `text`, `tooltip`, `enabled`, `value` 를 두고, 종류에 따라 `options`, `min`, `max`, `step`, `timeout`, `lastChangeType` 를 둔다.
- `#custom_form_length` 는 정수가 아니라 contentItems 의 `type` 문자열 배열이다. 18 NB-763 대로 배열 길이는 원소 문자열을 그 위치의 `control_id` 로 쓰므로, `custom_form` 컬렉션 팩토리는 행마다 `control_ids` 의 행 종류 이름(`label`, `toggle`, `slider`, `step_slider`, `dropdown`, `input`, `header`, `divider`, `multiselect`)으로 컨트롤을 고른다. 표에 없는 종류는 18 NB-761 의 "was not found in the control_id list" 경로로 만들어지지 않는다.
- 컬렉션 `custom_form` 에 등록된 행 바인딩:

| 종류 | 이름 |
| --- | --- |
| 문자열 | `#custom_text`, `#custom_slider_text`, `#custom_slider_step_text`, `#custom_input_text`, `#custom_placeholder_text`, `#custom_tooltip_text`, `#dropdown_option_text`, `#multiselect_option_text` |
| bool | `#custom_toggle_state`, `#custom_toggle_enabled`, `#custom_slider_enabled`, `#custom_input_enabled`, `#custom_dropdown`, `#custom_multiselect` |
| 정수 | `#custom_slider_steps`, `#custom_dropdown_length`, `#custom_multiselect_length` |
| 그 밖(실수로 보임) | `#custom_slider_value`, `#custom_slider_step_value`, `#custom_slider_timeout` |
| 풀지 못함 | 0x3b2f5530, 0x6b06f11f, 0x81d00a83, 0xc2718db0, 0xf020a936 |

- 이름으로 등록한 처리기(토글, 슬라이더): `custom_toggle`, `custom_slider`, `custom_slider_step`, `custom_dropdown`, `custom_dropdown_radio_toggle`, `custom_multiselect`, `custom_multiselect_checkbox`, 버튼 `button.dropdown_exit`.
- `#dropdown_option_text`: 그 행 `options` 에서 `value` 가 참인 첫 항목의 `text`. 없으면 빈 문자열. 즉 현재 고른 항목의 글이다.
- `#custom_dropdown`: 그 행 항목의 `enabled` 를 bool 로 읽는다. 변환은 `dropdown` 과 `multiselect` 항목의 `enabled` 를 거짓으로 시작하므로, 이 값은 목록이 펼쳐졌는지를 나타내는 토글 상태로 보인다(처리기 `custom_dropdown` 이 바꾸는 것은 읽지 않았다). 현재 선택이 아니다.
- 이 바인딩들은 모두 `custom_form` 컬렉션 바인딩이라 전역 바인딩으로는 등록되어 있지 않다.

## NB-845 multiselect 의 기본 선택은 `default`
- 함수: 0x1469884d0
- 확신도: 높음

- `type` 이 `multiselect` 이면 `default` 멤버가 배열일 때 원소 가운데 정수(부호 있는 것과 없는 것)만 모아 집합을 만들고, `options` 의 각 항목 `value` 를 그 번호가 집합에 있는지로 정한다.
- 이 변환은 `defaults` 를 읽지 않는다. `defaults` 문자열을 쓰는 함수는 셋이다. 0x141a83c10, 0x141a8d0b0 은 소리 정의(`block_sounds`, `entity_sounds`)를 읽는다. 0x14a8f3c40 은 `MultiSelectSetting`, `DropdownSetting`, `SliderSetting`, `ToggleSetting` 같은 설정 종류 이름과 `default`, `defaults` 를 함께 가진 스키마다. 이 스키마가 어디에 쓰이는지, 서버 폼 검사와 이어지는지는 읽지 않았다.
- `dropdown` 은 `default` 가 부호 있는 정수일 때만 읽고(아니면 0), `options` 의 그 번호 항목만 `value` 를 참으로 둔다.

## NB-846 폼 스키마의 행 종류
- 함수: 0x1428cc820
- 확신도: 높음 (종류 이름), 중간 (이것이 서버 폼 검사에 쓰이는 스키마라는 것)

종류 이름 표에 `label`, `toggle`, `slider`, `step_slider`, `dropdown`, `input`, `header`, `divider`, `multiselect` 아홉 개가 있고 설명 "Type of control used", "Text to be displayed above the control" 이 붙는다. Android 1.26.52.3 노트의 NB-16(행 종류 9개, multiselect 포함)과 같다.

## NB-847 컨테이너 열기의 화면 선택
- 함수: 0x1412d25a0
- 확신도: 높음

컨테이너 열기 패킷의 종류(+0x18)와 엔티티 고유 id(+0x28)로 화면 이름을 정한다.

| 종류 | 조건 | 화면 |
| --- | --- | --- |
| 0 (container) | 엔티티 id 가 -1 이 아님(엔티티 컨테이너) | `chest.small_chest_screen`, 크기와 상관없음 |
| 0 | 블록 위치의 블록 엔티티 종류 2(상자) | 짝이 있으면 `chest.large_chest_screen`, 없으면 `chest.small_chest_screen` |
| 0 | 블록 엔티티 종류 0x17, 0x19, 0x2a | `chest.ender_chest_screen`, `chest.shulker_box_screen`, `chest.barrel_screen` |
| 1 | 터치 여부 값 | `workbench_screen`, `workbench_screen_pocket` |
| 0x25 | | `data_driven_container.screen` |
| 그 밖 | | 종류 번호로 이름 표를 찾는다 |

- 엔티티 인벤토리 크기는 이 선택에 쓰이지 않는다. 54칸 엔티티도 `small_chest_screen` 이다.
- `private` 같은 컴포넌트 값도 이 함수에 없다. 열지 말지는 패킷을 보내는 쪽(서버)이 정한다.

## NB-848 컨테이너 칸 바인딩
- 함수: 0x14166c9f0
- 확신도: 높음 (이름), 중간 (종류)

- 컨테이너 화면 컨트롤러 20곳(상자, 인벤토리, 제작대 등)이 이 함수를 불러 칸 컬렉션 바인딩을 등록한다. 컬렉션 이름은 부르는 쪽이 넘긴다.
- 칸 컬렉션 바인딩으로 확인한 것: `#hover_text`, `#inventory_stack_count`(같은 등록 함수 0x146415c30, 문자열 쪽), `#item_id_aux`, `#collection_total_items`(0x146416890, 정수 쪽), `#item_durability_current_amount`, `#item_durability_total_amount`(0x146416ec0, 실수 쪽으로 보임). 같은 함수는 `#item_lock_in_slot`, `#item_custom_color`, `#item_storage_current_amount` 등도 등록하지만 각각의 등록 종류는 보지 않았다.
- 칸 바인딩이므로 `#hover_text` 는 칸마다 그 칸의 값으로 읽힌다(18 NB-767).
- `#item_durability_max` 는 등록되어 있지 않다(해시 0x409e960c 가 실행 파일 어디에도 없다).

## NB-849 사이드바와 HUD 바인딩은 HUD 와 일시 정지 화면에만 있다
- 함수: 0x146875890 (사이드바 등록), 0x146756990 (HUD 컨트롤러, vtable 0x15053f4c0), 0x143a21380 (일시 정지 컨트롤러), 0x14676f340, 0x14691cc70
- 확신도: 높음 (부르는 곳), 중간 (전역 바인딩이 자기 화면 컨트롤러에서만 찾아진다는 것은 등록 구조로 판단)

- 사이드바 등록 함수는 전역 정수 `#scoreboard_sidebar_size`, 전역 문자열 `#objective_sidebar_name`, 컬렉션 `scoreboard_players` 의 `#player_name_sidebar`, 컬렉션 `scoreboard_scores` 의 `#player_score_sidebar` 등을 등록한다. 이 함수를 부르는 곳은 HUD 컨트롤러와 일시 정지 컨트롤러 둘뿐이다.
- `#scoreboard_sidebar_size` 는 컨트롤러 안 사이드바 줄 목록(항목 0x50 바이트)의 개수다.
- `#hud_title_text_string`, `#hud_subtitle_text_string`, `#hud_visible`, `#hud_alpha`, `#hud_propagate_alpha` 는 HUD 컨트롤러의 바인딩 함수(0x14676f340, vtable +0x90)만 등록한다.
- 컨테이너 화면 컨트롤러(NB-848 을 부르는 곳)는 이 함수들을 부르지 않는다. 그래서 상자 화면에서 이 이름을 전역으로 읽으면 값을 주는 쪽이 없다.

## NB-850 HUD 팩토리 요청의 팩토리 이름
- 함수: 0x146774e50, 0x146765480
- 확신도: 높음

- 액션바: 팩토리 `hud_actionbar_text_factory`, `control_id: "hud_actionbar_text"`, `exclusive`, `$actionbar_text`(`__string` 객체, 16 NB-697), `$actionbar_text_background_alpha`.
- 타이틀: 팩토리 `hud_title_text_factory`, `control_id: "hud_title_text"`, `exclusive`, `$title_text`, `$subtitle_text`(평범한 문자열), `$title_fade_in_time`, `$title_stay_time`, `$title_fade_out_time` 등. 같은 함수가 `item_text_factory`, `hud_tip_text_factory` 에도 요청한다.
- `exclusive` 가 참이므로 새 요청마다 그 팩토리가 전에 만든 같은 이름 컨트롤을 없앤다(18 NB-761). 채팅 요청(`chat_item_factory`)에는 `exclusive` 가 없다(18 NB-762).

## NB-851 NPC 대화 화면 바인딩
- 함수: 0x143a13750 (컨트롤러 생성, 장면 생성 0x140ef1bc0)
- 확신도: 높음

- 전역 문자열 `#dialogtext`, `#title_text`.
- 컬렉션 `student_buttons_collection` 의 문자열 `#student_button_text` 와 bool 바인딩 셋(해시 0x79408221, 0xd634a7ad, 0x9a67f2cb, 풀지 못함).
- 버튼 처리기 `button.student_button`.

## NB-852 대화 장면 버튼은 6개까지
- 함수: 0x140b11940
- 확신도: 높음

대화 파일(`minecraft:npc_dialogue` 의 `scenes`)을 읽을 때 장면의 버튼 수가 6보다 크면 `JSON: %s.json has an error: \n %s%i%s` 를 `Only a maximum number of `, 6, ` buttons are currently supported. Skipping scene...` 로 채워 남기고 그 장면만 건너뛴다. 같은 함수가 `scene_tag`, `text`, `name` 이 없는 장면과 버튼 오류도 각각의 메시지로 건너뛴다.

## 남은 것
- `force_render_below`, `screen_draws_last`, `render_game_behind`, `close_on_player_hurt` 등 화면 플래그(14 NB-615)를 장면 스택이 어떻게 쓰는지 찾지 못했다. 가상 함수 오프셋으로 찾으면 후보가 200개가 넘어 좁히지 못했다. 규칙 HOST-25, HOST-36, HOST-44 는 그대로 두었다.
- 규칙 HOST-12 의 `_setCurrentStep`, `_setPercentage` assert 문자열은 1.26.70.3 실행 파일에 없다. 릴리스 빌드에서 그 검사가 어떻게 드러나는지 읽지 않았다.
- 규칙 HOST-52 의 엔티티 컨테이너 열기 판정(`restrict_to_owner` 등)은 1.26.70.3 에서 다시 찾지 못했다. 이 문자열을 쓰는 곳은 컴포넌트 문서 등록 함수 둘뿐이었다.
- 규칙 HOST-45 의 "같은 글자 줄은 합쳐지고 15줄까지" 는 사이드바 줄 목록을 채우는 쪽을 읽지 않아 확인하지 못했다.
- 커스텀 폼 응답 값(0x14698c760)에서 고르지 않은 multiselect 가 `null` 이 되는 것은 읽지 않았다.
- 0x1465bd820 의 글 변환(번역, rawtext)과, 전역 `#title_text` 가 rawtext 제목을 어떻게 읽는지(문자열이 아니면 빈 값)는 실측하지 않았다.
- 풀지 못한 해시: 커스텀 폼 다섯 개, NPC 버튼 셋.
