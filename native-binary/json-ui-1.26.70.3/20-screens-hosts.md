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
- 함수: 0x146875890 (사이드바 등록), 0x146756990 (HUD 컨트롤러, vtable 0x15053f4c0), 0x143a21380 (일시 정지 컨트롤러), 0x14676f340, 0x1467734d0, 0x14691cc70
- 확신도: 높음 (부르는 곳), 중간 (전역 바인딩이 자기 화면 컨트롤러에서만 찾아진다는 것은 등록 구조로 판단)

- 사이드바 등록 함수는 전역 정수 `#scoreboard_sidebar_size`, 전역 문자열 `#objective_sidebar_name`, 컬렉션 `scoreboard_players` 의 `#player_name_sidebar`, 컬렉션 `scoreboard_scores` 의 `#player_score_sidebar` 등을 등록한다. 이 함수를 부르는 곳은 HUD 컨트롤러와 일시 정지 컨트롤러 둘뿐이다.
- `#scoreboard_sidebar_size` 는 컨트롤러 안 사이드바 줄 목록(항목 0x50 바이트)의 개수다.
- `#hud_title_text_string`, `#hud_subtitle_text_string`, `#hud_visible`, `#hud_alpha`, `#hud_propagate_alpha` 는 HUD 컨트롤러의 바인딩 함수(0x14676f340, vtable +0x90)만 등록한다.
- `#hud_visible` 은 옵션 객체(vtable 0x15043b800)의 +0x2e8 함수(0x142a676f0, 옵션 번호 0x1a5)가 돌려준 값의 부정이다. 이 값이 F1 을 따르는 것은 실측 jui70-kc-5 다.
- `#hud_alpha` 는 컨트롤러 +0xec4 가 켜져 있으면 +0xec0 의 값이고, 아니면 0x1467734d0 이 같은 옵션 객체에서 읽는 수다. 읽는 함수는 bool 하나에 따라 +0x340(0x142a67e60, 옵션 번호 0x1a9) 또는 +0x350(0x142a67fc0, 옵션 번호 0x1aa)이다. 옵션 등록 함수 0x1437b39a0 에서 0x1a9 는 `gfx_interface_opacity`, 0x1aa 는 `gfx_splitscreen_interface_opacity` 다. 이 bool 을 주는 함수와 +0xec4 를 켜는 곳은 읽지 않았다. 설정을 바꿔 재지는 않았다.
- `#hud_propagate_alpha` 는 늘 true 다.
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

## NB-914 HUD 타이틀을 지우는 것은 destroy_at_end 사슬과 `/title clear` 다
- 함수: 0x146756990 (HUD 컨트롤러, end_event 처리 등록), 0x1467c23a0 (`hud_title_text_complete` 처리), 0x1467c23b0 (`hud_actionbar_text_complete` 처리), 0x145e3d100 (14 NB-606), 0x146765480 (타이틀 팩토리 요청), 0x1479f0ad0 (타이틀 패킷 처리), 0x146774b50 (HUD 컨트롤러 알림 처리)
- 확신도: 높음 (처리 함수 본문, 해시 검색, 1.26.70.3 바닐라 파일), 중간 (0x146774b50 의 +0x80 호출을 팩토리 컨트롤 지우기로 본 것)

- HUD 컨트롤러는 end_event 해시 0xbb292513(`hud_title_text_complete`)과 0xad539866(`hud_actionbar_text_complete`)에 처리 함수를 등록한다(14 NB-974 의 표). 두 처리 함수는 컨트롤러의 바이트 하나(+0xec7, +0xec8)를 0 으로 두고 끝난다. 컨트롤을 지우지 않는다. `hud_subtitle_text_complete`(0xc55ded27)는 실행 파일 어디에도 즉시값으로 없다.
- 타이틀 패킷 처리(0x1479f0ad0)는 종류 0(clear)일 때만 저장된 타이틀 글을 비우고 HUD 컨트롤러에 알림 0xd 를 보낸다. 0x146774b50 은 알림 0xd 에서 대기 글을 비우고 `hud_title_text_factory` 와 `hud_title_text` 를 넘겨 팩토리 컨트롤을 지운다. 종류 1(reset)은 글만 비우고 알림을 보내지 않으며, 종류 5(times)는 세 시간 값만 바꾼다. `hud_title_text_factory` 문자열을 쓰는 곳은 이 함수와 요청 함수 0x146765480 둘뿐이다.
- 0x146765480 은 새 타이틀이 대기 중일 때만 팩토리 요청을 만들고 +0xec7 을 1 로 둔다. 시간이 지나면 타이틀을 지우는 타이머는 없다. 세 시간 값은 틱을 20 으로 나눈 초로 `$title_fade_in_time`, `$title_stay_time`, `$title_fade_out_time` 에 들어가고, `$subtitle_initially_visible` 은 요청할 때 부제 글이 있는지다.
- 그래서 `/title clear` 가 아니면 타이틀 컨트롤을 없애는 것은 애니메이션의 `destroy_at_end` 뿐이다. 14 NB-606 대로 `destroy_at_end` 는 애니메이션이 붙은 컨트롤에서 조상 쪽으로 같은 이름을 찾는다.
- 1.26.70.3 바닐라 `hud_screen.json`(설치 폴더 `data/resource_packs/vanilla/__brarchive/ui.brarchive` 안)은 1.26.50.4 와 같다. `destroy_at_end: "hud_title_text"` 로 끝나는 사슬은 둘이다: `anim_title_text_alpha_in` 사슬(`hud_title_text` 의 `alpha`)과 `anim_title_background_alpha_in` 사슬(`hud_title_text/title_frame/title_background` 의 `alpha`). `subtitle_background` 는 `$subtitle_initially_visible` 이 참이면(타이틀과 부제를 함께 보냄) `anim_title_background_alpha_in` 을, 아니면 끝에 `destroy_at_end` 가 없는 `anim_subtitle_background_alpha_in` 을 쓴다. 다른 컨트롤은 두 사슬을 쓰지 않는다.
- 결과: `hud_title_text` 의 `alpha` 만 상수로 덮으면 `title_background` 사슬이 조상 `hud_title_text` 를 지운다. 세 컨트롤(`hud_title_text`, `title_background`, `subtitle_background`)의 `alpha` 를 모두 상수로 덮으면 지울 사슬이 없어 다음 타이틀 요청(18 NB-761 의 `exclusive`)이나 `/title clear` 가 올 때까지 남는다. 부제 없이 보낸 타이틀이면 앞의 둘만 덮어도 남는다.
- 첫 실측(measurements.md 의 jui70-hudtitle)에서 타이틀이 사라진 것은 이 규칙과 어긋나지 않는다. 키트 도구 `kit.mjs` 가 `extraFiles` 의 `ui/hud_screen.json` 을 쓴 다음 키트를 끼우는 `ui/hud_screen.json` 으로 같은 파일을 덮어써서, 게임에 들어간 팩에는 alpha 덮기가 없었다(배포된 팩 파일로 확인). 바닐라와 같은 조건이었다.
- +0xec7 에 쓰는 HUD 코드는 둘이다: 타이틀 요청(0x14676715e, 1)과 `hud_title_text_complete` 처리(0x1467c23a4, 0). clear(알림 0xd)는 컨트롤만 지우고 +0xec7 을 그대로 둔다. +0xec8 은 `hud_actionbar_text_complete` 때 0 이 되는 것만 읽었다.
- 부제의 길: 컨트롤러는 대기 글(+0xed0, 타이틀 +0xed0, 부제 +0xf18)과 현재 글(+0xfb8, 타이틀 +0xfb8, 부제 +0x1000)을 둔다. `#hud_title_text_string` 은 +0xfb8 을, `#hud_subtitle_text_string`(0x8c0610a2)은 +0x1000 을 읽는다(0x14676f340).
  1. 부제 패킷(종류 3)은 알림 0xe 로 부제를 대기 글에 넣는다(0x146670dd0).
  2. 타이틀 패킷(종류 2)은 알림 0xc 로 타이틀을 대기 글에 넣는다(0x146671220). 패킷에 부제가 없으면 대기 중인 부제를 그대로 둔다.
  3. HUD 틱(0x146765480)에서 대기 타이틀이 있으면 대기 글 전체를 현재 글로 옮기고(0x146670970, 빈 부제도 옮긴다) 요청을 만든다. 이때 현재 부제가 비어 있지 않아야 `$subtitle_initially_visible` 이 참이다.
  4. 대기 타이틀이 없고 대기 부제만 있으며 +0xec7 이 1 이면, 부제를 현재 글로 옮기고 대기 글을 비운 뒤, 앞서 현재 부제가 비어 있었으면 `anim_subtitle_text_alpha_in_play_event` 를 보낸다. 부제는 떠 있는(또는 떠 있다고 기록된) 타이틀에 붙고 다음 타이틀로 넘어가지 않는다.
- 그래서 `subtitle_background` 의 `destroy_at_end` 사슬은 요청 때 현재 부제가 있을 때만, 즉 부제가 처음부터 함께 그려질 때만 돈다. 4번 길로 붙은 부제는 `anim_subtitle_background_alpha_in`(play_event, destroy 없음)을 쓴다.
- jui70-hudtitle 재실측의 둘째 경우는 4번 길이다. 덮기로 AAAA 가 끝 알림을 보내지 않아 +0xec7 이 1 로 남았고, BBBB 는 AAAA 에 붙은 뒤 대기 글에서 지워졌다. CCCC 요청은 빈 부제를 현재 글로 옮겨 부제 label 폭이 0 이 되었고, `$subtitle_initially_visible` 이 거짓이라 지울 사슬이 없어 CCCC 가 남았다. 부제 명령과 타이틀 명령 사이에 HUD 틱이 지나지 않으면 3번 길로 함께 간다(추론, 알림이 바로 처리되는지는 읽지 않음).
- 컨트롤러가 처음 만들어질 때 +0xec7 의 값은 읽지 않았다.

## NB-916 슬라이더 assert 문구는 1.26.70.3 에 없다
- 함수: 0x145e45510 (`slider_steps` 를 참조하는 컨트롤 생성, 0x145e4be05)
- 확신도: 높음 (문자열 전수 검색), 낮음 (정적 슬라이더의 동작)

- 실행 파일 문자열에 `_setCurrentStep`, `_setPercentage`, `setCurrentStep`, `setPercentage` 가 없다. 슬라이더 관련 문구는 `slider_steps`, `step_slider` 같은 이름과 폼 검사 문구 `slider {} step {} must be <= to max - min` 뿐이다.
- assert 기반 문자열은 `Assertion failed: {}` 와 `ASSERTIONS_SHOW_DIALOG` 가 있지만, 슬라이더 함수 이름이나 조건을 담은 문구가 없으므로 이 판의 릴리스 클라이언트는 규칙 HOST-12 의 assert 를 내지 않는다.
- 숨은 채 정적으로 만든 슬라이더가 1.26.70.3 에서 다른 문제를 일으키는지는 슬라이더 컴포넌트 갱신을 읽지 않아 모른다.

## NB-917 엔티티 컨테이너를 열 수 있는지의 클라이언트 판정
- 함수: 0x141bea780 (엔티티 상호작용 판정, `action.interact.opencontainer`), 0x1442ff3a0 (열기 판정), 0x14faa8580 (인벤토리 컴포넌트 스키마), 0x14afc0870 (같은 키를 쓰는 문서 함수)
- 확신도: 높음 (판정 분기, +0x1d2 를 `restrict_to_owner` 로 본 것은 실측 jui70-kc4-4 와 맞음), 중간 (능력 번호 3 을 컨테이너 열기로 본 것, 종류 0x80064 를 명령 블록 수레로 본 것)

- 0x141bea780 은 엔티티에 컨테이너 컴포넌트(종류 해시 0x1779e2c7)가 있고 0x1442ff3a0 이 참이며 다른 컴포넌트(0xc67426f3)의 플래그 0x40 이 꺼져 있을 때 상호작용 글 `action.interact.opencontainer` 를 고른다.
- 0x1442ff3a0 이 차례로 보는 것:
  1. 플레이어 능력 번호 3(컨테이너 열기) 검사(0x14337ea20). 거짓이면 열 수 없다.
  2. 플레이어와 엔티티의 가상 함수 검사 둘(뜻은 읽지 않음).
  3. 컨테이너 컴포넌트 +0x1d2 바이트가 1 이면 엔티티의 소유자 id 로 소유자 엔티티를 찾고, 소유자가 없거나 그 id 가 누른 플레이어의 id 와 다르면 열 수 없다.
  4. 엔티티 종류가 0x80064(수레 비트 0x80000 과 종류 100)이면 플레이어의 추가 권한 검사(0x14337fe50)가 참이어야 한다.
- 이 함수는 `private` 를 보지 않는다. 그래서 `private` 는 클라이언트 판정이 아니라 서버 쪽 열기 처리에서 쓰인다(추론, 서버 코드는 읽지 않음).
- 인벤토리 컴포넌트 스키마(0x14faa8580)가 참조하는 키는 `container_type`, `inventory_size`, `can_be_siphoned_from`, `private`, `restrict_to_owner`, `additional_slots_per_strength` 여섯이다. `inventory_size` 기본값은 이 판에서 다시 읽지 않았다.
- Android 1.26.52.3 과 Windows 1.26.63 에서 읽은 판정과 같다.
- 실측 jui70-kc4-4: `restrict_to_owner` 가 false 이면 열림, true 이고 소유자가 없으면 안 열림, true 이고 스크립트 `tame(player)` 로 정한 소유자가 누르면 열림. 소유자가 아닌 다른 플레이어는 재지 않았다.

## NB-918 `#hover_text` 는 컨트롤러 상태가 맞을 때만 글을 낸다
- 함수: 0x14166c9f0 (칸 바인딩 등록, NB-848), 0x1416a3bb0 (`#hover_text` 값 함수, vtable 0x15034f698), 0x14167b220 (툴팁 글 만들기)
- 확신도: 높음 (조건 분기와 +0xe00 의 뜻), 낮음 (+0xc04 의 뜻)

- `#hover_text` 칸 바인딩의 값 함수는 0x14167b220 이 글을 만들었다고 알릴 때만 그 글을 쓰고, 아니면 빈 문자열을 돌려준다.
- 0x14167b220 은 컨테이너 컨트롤러의 +0xe00 이 1 이거나 +0xc04 가 2 일 때만 글을 만든다. 그 밖에 칸 항목이 비어 있지 않아야 하고 다른 검사 둘(0x14164fd80, 0x14164ff40 또는 가상 함수)이 맞아야 한다.
- 그래서 `#hover_text` 는 칸의 아이템 이름이 아니라 "지금 툴팁을 보일 상태인지" 에 따라 비거나 찬다. +0xe00 은 컨테이너 화면 입력 상태 기계의 현재 상태이고, 칸 버튼을 누르면 1 이 아닌 상태로 간다(22 NB-652). 칸을 누르는 동안 모든 칸의 `#hover_text` 가 빈 문자열이 되는 HOST-50 실측과 맞는다. +0xc04 를 쓰는 곳은 찾지 못했다.
- `#item_id_aux` 는 다른 값 함수(0x146416890 로 등록, vtable 0x15034f668)라 이 조건을 거치지 않는다.

## NB-418 인벤토리 화면 탭은 컨트롤러의 고정 표 4개다
- 함수: 0x1467183b0 (정적 초기화, 표 0x153a8b588), 0x1466c60b0 (탭 순환), 0x1466b4ce0 (컨트롤러 생성, 현재 탭 +0x14e4), 0x1466ea700 (표 해제), 0x1465caea0 과 0x1466651f0 (설정 화면의 탭 번호)
- 확신도: 중간 (표 내용과 표를 읽는 곳은 높음, 탭 토글 컨트롤을 찾는 코드는 읽지 않음)

- 정적 초기화가 0x28 바이트 항목 4개짜리 표를 만든다: 번호 1 `construction_tab`, 2 `equipment_tab`, 3 `items_tab`, 4 `nature_tab`. 항목마다 번호 말고 작은 정수 둘이 더 있다(뜻은 읽지 않았다).
- 표를 읽는 곳은 탭 순환, 컨트롤러 생성, 표 해제 세 함수뿐이다(표 주소를 RIP 상대로 읽는 곳을 모두 찾았다).
- 탭 순환은 현재 탭 번호(+0x14e4)에 방향을 더해 1..5 (어떤 모드에서는 1..6) 사이를 돌고, 표 번호마다 다른 검사 함수로 그 탭에 갈 수 있는지 본다. JSON UI 컨트롤 이름을 찾지 않는다.
- 컨트롤러 생성은 저장된 탭이 없거나 표의 조건에 맞지 않으면 현재 탭을 5 로 둔다.
- 실행 파일에 "토글이 없다" 는 뜻의 assert 나 로그 문구가 없다. assert 관련 문자열은 일반 형식(`Assertion failed: {}` 등)뿐이다(NB-916 과 같은 사정).
- 그래서 1.26.70.3 릴리스 클라이언트에서 탭 상태는 컨트롤러가 들고 있고, 팩이 탭 토글을 빼도 이 코드는 메시지를 내지 않는다. 토글이 없을 때 화면이 어떻게 보이는지는 읽지 않았고, 개발판 assert 는 개발 빌드가 없어 확인할 수 없다.
- 설정 화면: 0x1465caea0 이 탭 번호를 고정 값으로 화면 변수에 넘긴다(`$accessibility_forced_index` 2, `$dev_options_forced_index` 12, `$keyboard_and_mouse_forced_index` 13 등). 0x1466651f0 은 탭 번호와 글(` - accessibility_tab` 등)의 고정 표를 만들고, 0x146667030 과 0x146666ff0 이 이 표를 읽는다(화면 이름 뒤에 붙는 글로 보인다, 확신도 중간). 이 함수들은 JSON UI 컨트롤을 이름으로 찾지 않고 없다는 메시지도 없다.
- 바닐라 `settings_screen.json` 자신도 `$include_controls_and_settings_sections` 나 `$include_migrated_json_ui_settings_tabs` (기본값 false)가 false 면 접근성 탭 버튼을 만들지 않는다.

## NB-419 HUD 소리 자막은 subtitle_container_factory 와 subtitle_item_factory 로 요청된다
- 함수: 0x146769e90 (컨테이너 요청), 0x14677cab0 (자막 줄 요청), 0x146769810
- 확신도: 높음 (팩토리 이름과 요청 키), 중간 (위치를 고르는 설정 값의 정체)

- 0x146769e90 은 `subtitle_item_factory` 와 `subtitle_container` 이름을 컨트롤러의 함수 객체 둘(+0xc0, +0x80)에 넘긴 뒤(무엇을 하는지는 읽지 않았다), `subtitle_container_factory` 에 요청을 보낸다. 요청 멤버는 `name: "subtitle_container"`, `control_id: "subtitle_container"`, `$subtitle_anchor`, `$subtitle_offset`, `$subtitle_panel_anchor` 다.
- 설정 값 하나가 1 이면 앵커가 `bottom_right`, offset 이 -50 이고, 아니면 `top_right`, 50 이다.
- 자막 한 줄은 0x14677cab0 이 `subtitle_item_factory` 에 `{name: "subtitle_grid_item", control_id: "subtitle_item", $subtitle_direction_left, $subtitle_direction_right, $chat_item_lifetime}` 로 요청한다.
- 바닐라 1.26.50.4 `hud_screen.json` 의 `subtitle_container_host` (`max_children_size: 1`, control_ids 키 `subtitle_container`)와 맞는다. 자막의 위치는 이 요청이 넘기는 변수로 정해진다.

## NB-641 장면 스택 비우기는 screen_not_flushable 화면에서 멈춘다
- 함수: 0x140ecedb0 (비우기 예약, 장면 스택 vtable 0x150310d90 의 +0x40 칸), 0x140ecf5f0 (대기열 처리, +0x70 칸), 0x140ed4a50 (맨 위부터 개수만큼 닫기), 0x146446710 (게터, 화면 뷰 vtable 0x150522330 의 +0x148 칸), 0x140ecddc0 (비운 뒤 새 화면 넣기)
- 확신도: 높음 (세는 방법과 모드 분기), 낮음 (어떤 게임 사건이 비우기를 부르는지)

- 비우기 예약은 모드 1..5 를 받아 대기열에 사건(종류 3)을 넣는다. 사건에는 "닫지 않는 화면까지 포함" 표시가 있고 모드 2 와 5 에서만 켜진다.
- 표시가 꺼져 있으면 처리 함수가 스택 맨 위부터 내려가며 게터가 거짓인 화면을 세고, 게터가 참인 첫 화면에서 멈춘다. 센 개수만 닫으므로 `screen_not_flushable` 화면과 그 아래 화면이 모두 남는다.
- 표시가 켜져 있으면 게터를 보지 않고 모든 화면을 닫는다.
- 모드 1 과 4 는 아직 쌓이지 않고 대기열에 있는 화면도 빼는데, 게터가 참인 화면은 빼지 않는다. 모드 5 는 대기열을 모두 비운다.
- 설치본 1.26.70.3 바닐라 UI 에서 `screen_not_flushable: true` 인 화면은 `debug_screen.json` 과 `toast_screen.json` 의 화면 둘뿐이다. 둘 다 다른 화면 위에 겹쳐 놓이는 화면이다.
- 예약 함수를 가상 호출로 부르는 게임 쪽 코드(차원 이동, 접속 끊김 등)는 찾지 못했다.

## NB-674 폼 요청은 맨 위 화면이 `is_showing_menu` true 이면 UserBusy 로 거절된다
- 함수: 0x1479ef9e0 (폼 요청 패킷 처리), 0x1479d9040 (맨 위 화면 검사), 0x1479fc270 (화면마다 부르는 검사), 0x146446750 (`is_showing_menu` 게터, 화면 뷰 vtable 0x150522330 +0x138), 0x140eae620 (폼 화면 만들기), 0x145244650 (취소 이유 이름 표 `UserClosed`, `UserBusy`)
- 확신도: 높음 (검사와 거절 응답), 중간 (취소 이유 번호 1 을 UserBusy 로 본 것), 낮음 (첫 조건인 클라이언트 가상 함수 +0x430 의 뜻)

- 폼 요청이 오면 클라이언트 가상 함수 하나가 참이고 0x1479d9040 이 거짓일 때만 폼 화면을 만들어 쌓는다. 그 밖에는 화면을 만들지 않고 취소 이유 1 을 담은 응답을 바로 보낸다. 대기열에 넣어 두었다가 나중에 여는 길은 없다.
- 0x1479d9040 은 장면 스택을 위에서부터 본다. 나가기 애니메이션 중(+0x480, 23 NB-976)이거나 +0x485 가 켜진 화면은 가상 함수 +0x260(23 NB-962, 뜻은 모름)이 참일 때 건너뛰고, 처음 만난 화면의 `is_showing_menu` 를 돌려준다. 기본값이 true(09 NB-408)라서 채팅, 인벤토리, 일시 정지, 이미 떠 있는 서버 폼이 모두 거절 이유가 된다. 설치본 1.26.70.3 바닐라에서 false 인 화면은 `hud_screen`, `debug_screen`, `hud_crosshair_screen`, `toast_screen` 이다.
- 그래서 리소스팩이 어떤 화면에 `is_showing_menu: false` 를 주면 그 화면 위에도 폼이 열린다. 실측 jui70-kc4-5 에서 `inventory_screen` 에 이 값을 주자 인벤토리 위에 폼이 열렸고, 폼이 떠 있을 때 보낸 둘째 폼은 바로 `UserBusy` 였다.
- 서버가 폼을 닫는 패킷(`ClientboundCloseFormPacket`)을 클라이언트가 처리하는 함수는 찾지 못했다. 실측 jui70-kc4-7 에서 스크립트가 같은 틱에 `closeAllForms` 와 다음 폼의 `show` 를 부르자 다음 폼이 거절되지 않고 열렸고, 닫힌 폼의 이유는 `UserClosed` 였다(로컬 월드).
- 장면 스택의 대기열 처리(0x140ecf5f0)는 한 번 불리면 사건을 앞에서부터 이어서 처리한다. 닫기 사건은 이어진 닫기 사건과 개수를 합쳐 0x140ed4a50 으로 닫고, 다 닫으면 같은 호출에서 다음 사건(새 화면 넣기)으로 넘어간다. 닫을 화면의 가상 함수 검사가 거짓이면(나가기 애니메이션이 끝나지 않은 경우로 보인다, 확신도 중간) 사건을 대기열 맨 앞에 되돌려 놓고 끝내므로 뒤의 넣기도 기다린다.
- 새 사건들을 대기열로 옮길 때 한 묶음에 닫기만 있으면 아래에서 새로 맨 위가 될 화면을 골라 들어오기(`screen.entrance_pop`, 23 NB-976)를 부르고, 같은 묶음에 넣기가 있으면 고르지 않는다. 그래서 닫기와 다음 폼이 한 묶음이면 HUD 는 맨 위 화면으로 돌아온 것으로 처리되지 않는다. 폼 닫기 패킷과 다음 폼 패킷이 한 묶음으로 쌓이는지는 패킷 처리 함수를 찾지 못해 코드로는 모른다.
- 실측 jui70-kc5-2 (로컬 월드): `screen.entrance_pop` 을 받을 때마다 한 칸 가는 HUD 상자는 같은 틱에 닫고 연 세 폼 사이에서 움직이지 않았고, 마지막 폼을 닫은 뒤에만 한 칸 갔다. 20틱 간격으로 열면 폼 사이마다 한 칸 갔다. 같은 틱의 닫기와 넣기가 한 묶음이라는 읽기와 맞는다.

## NB-675 아이템 잠금은 두 가지이고, 쌓이는 아이템에는 동적 속성을 쓸 수 없다
- 함수: 0x143298420 (`minecraft:item_lock` 컴포넌트의 `mode` 읽기), 0x14324c420, 0x148c83c90, 0x148d08bb0, 0x14b6d8640 (동적 속성 쓰기의 오류), 0x14a5856e0 (컴포넌트 이름 등록), 0x14a5ebea0 (`PlayerCursorInventoryComponent` 등록)
- 확신도: 높음 (이름 표와 번호, 오류 문구), 중간 (거절 조건의 값을 최대 쌓기 수로 본 것)

- `mode` 이름 표에는 `lock_in_slot`(1)과 `lock_in_inventory`(2) 둘만 있다. 잠금은 아이템에 붙는 컴포넌트이고 칸에 붙는 잠금 이름은 이 표에 없다.
- 동적 속성 쓰기는 아이템이 쌓이는 것으로 정해져 있거나 최대 쌓기 수로 보이는 값이 2 이상이면 `Cannot set dynamic properties on stackable items.` 오류를 낸다. 지금 몇 개가 쌓여 있는지는 이 조건에 없다.
- 스크립트 컴포넌트 `minecraft:cursor_inventory` 와 클래스 이름 `PlayerCursorInventoryComponent` 가 등록돼 있다. 터치 조작에서 커서 칸이 비는 이유는 읽지 않았다.

## NB-676 대화 장면의 열림, 닫힘 명령은 버튼과 같은 동작 목록에 종류만 달리 들어간다
- 함수: 0x140b11940 (대화 파일 읽기), 0x140b015d0 (명령 목록 넣기), 0x143a99af0 (NPC 요청 패킷의 요청 종류 이름 표)
- 확신도: 높음 (읽는 곳과 종류 번호). 클라이언트가 두 요청을 보내는 시점은 NB-678 이다

- 장면마다 `on_open_commands` 는 종류 2, `on_close_commands` 는 종류 1 로 같은 동작 목록에 들어간다. 두 멤버가 없거나 배열이 아니면 건너뛰고 오류를 남기지 않는다.
- NPC 요청 패킷에는 `ExecuteOpeningCommands` 와 `ExecuteClosingCommands` 종류가 따로 있다. 장면 파일에는 닫힌 이유별로 나눈 명령 이름이 없다. 탭 전환과 사용자가 닫은 것을 가르려면 버튼 명령이 남긴 태그 같은 상태를 명령이 직접 봐야 한다. 요청 패킷의 나머지 필드는 읽지 않았다.
- 실측 jui70-kc4-8 (학생 보기): 장면 A 에서 버튼 명령이 `tag @initiator add` 다음에 `dialogue open @s @initiator` 로 장면 B 를 열었다. 장면 B 는 열렸으므로 `@initiator` 는 버튼 명령에서 플레이어를 가리킨다. 그런데 닫힘 명령 `execute unless entity @initiator[tag=..] run ..` 은 A 가 닫힐 때도, 2초 넘게 지나 B 를 Esc 로 닫을 때도 실행됐다.
- 실측 jui70-kc5-1 (학생 보기): 버튼 명령 직후와 닫힘 명령 때 스크립트가 읽은 태그 목록에 `kc5tab` 이 있었다. 그런데도 `execute unless entity @initiator[tag=kc5tab] run ..` 은 실행됐다. `execute as @initiator unless entity @s[tag=kc5tab] run ..`, `execute unless entity @a[tag=kc5tab] run ..`, `execute as @initiator[tag=!kc5tab] run ..`, `tag @initiator[tag=!kc5tab] add ..` 은 사용자가 닫을 때만 실행되고 태그가 있을 때는 실행되지 않았다. 그래서 `execute` 의 조건 자리(`unless entity`)에 쓴 `@initiator` 만 태그가 붙은 플레이어에 맞지 않는다. 서버가 명령을 실행하는 코드는 읽지 않아 이유는 모른다.

## NB-678 교사 보기에서는 대화의 열림, 닫힘 요청을 보내지 않는다
- 함수: 0x141be9240 (교사 판정), 0x143a13750 (컨트롤러 생성), 0x143a5a360 과 0x143a5a370 (`#teacher_view_visible`, `#student_view_visible` 값 함수), 0x143a124a0 (열릴 때), 0x143a12bb0 (닫힐 때), 0x143a126f0 (열린 채 장면이 바뀔 때), 0x143a50690 (닫기 버튼 처리로 보이는 함수), 0x143a506d0 (`button.student_button`), 0x14420ca70 과 0x14420cc80 (열림, 닫힘 요청 보내기), 0x143a99af0 (요청 종류 이름 표)
- 확신도: 높음 (판정 분기, 보내는 순서, 요청 번호), 중간 (능력 번호 6 을 명령 권한으로, 게임 모드 번호 1 과 5 를 크리에이티브와 기본값으로 본 것), 낮음 (버튼을 누른 뒤 서버가 화면을 닫는 순서, 서버 코드는 읽지 않았다)

- 교사 판정은 플레이어의 능력 번호 6 이 있고, 게임 모드가 1 이거나, 게임 모드가 5 이면서 월드의 기본 모드가 1 일 때 참이다. 컨트롤러를 만들 때 이 판정으로 보기를 정하고 두 바인딩이 그 값을 돌려준다.
- 화면 이름은 두 보기 모두 `npc_screen` 이다(실측 jui70-kc3-4, jui70-kc4-7).
- 요청 종류 이름 표는 일곱 개이고 0 부터 세어 1 이 `ExecuteAction`, 2 가 `ExecuteClosingCommands`, 6 이 `ExecuteOpeningCommands` 다.
- 화면이 열리면 교사가 아닐 때만 종류 6 을 보낸다.
- 화면이 열린 채 새 장면을 받으면 교사가 아닐 때만 이전 장면으로 종류 2, 새 장면으로 종류 6 을 차례로 보낸다.
- 닫기 처리 0x143a50690 은 교사가 아닐 때만 종류 2 를 보내게 한다. 이미 보낸 상태면 다시 보내지 않는다.
- 버튼 처리는 버튼 동작을 보내고 상태만 바꾼다. 이 함수 안에서는 종류 2 를 보내지 않는다. 버튼을 누른 뒤의 닫힘 요청은 서버가 화면을 닫거나 새 장면을 보낼 때의 일이다.
- 실측 jui70-kc4-7: 크리에이티브 운영자가 교사 보기로 연 장면은 열림 명령도 Esc 로 닫을 때의 닫힘 명령도 실행 기록이 없었다.
- 실측 jui70-kc4-8: 서바이벌로 바꾼 같은 플레이어에게는 학생 보기가 열렸다. Esc 로 닫으면 `open A`, `close A`, 버튼으로 장면을 바꾸면 `open A`, `close A`, `open B`, 그 뒤 Esc 로 `close B` 순서로 실행됐다. 이전 장면의 닫힘이 새 장면의 열림보다 먼저이고 한 번씩만 나왔다.

## NB-679 화면 속성 should_steal_mouse, absorbs_input, cache_screen 을 읽는 곳
- 함수: 0x141252380 과 0x141253590 (맨 위 화면이 바뀔 때, vtable 0x1503210c0 +0xd0, +0x160), 0x141223aa0 과 0x141223ca0 (포인터 처리, vtable 0x15031ed90 +0x438, +0x440), 0x14796d520 (`absorbs_input` 을 클라이언트에 저장, 클라이언트 vtable 0x1505b31b0 +0x720), 0x140ed5c90, 0x147959330, 0x1464473a0 (화면을 뺄 때), 0x140ed60e0 과 0x140ed5e30 (보관 표), 0x140ec5a40 과 0x140edebf0 (화면 미리 만들기), 0x146449140 (`load_screen_immediately` 게터)
- 확신도: 높음 (읽는 곳과 분기), 중간 (포인터를 잡고 놓는 동작이라는 뜻), 낮음 (`absorbs_input` 바이트를 읽는 0x147959330 의 정체)

- `should_steal_mouse`: 맨 위 화면이 바뀌면 이 게터를 읽어 참이면 0x141223aa0, 거짓이면 0x141223ca0 을 부른다. 앞의 것은 게임 객체 +0x200 을 1 로 두고 플랫폼 객체의 가상 함수 +0x1c0 을, 뒤의 것은 0 으로 두고 +0x1c8 을 부른다. 플랫폼 함수는 읽지 않았다. 바닐라에서 `hud_screen` 이 true 이므로 "포인터를 잡음" 과 "놓음" 으로 읽었다.
- `absorbs_input`: 클라이언트 갱신마다 맨 위 화면의 값을 클라이언트 +0x6d8 에 저장한다. 장면 스택이 둘이면 둘의 값을 OR 한다. 화면이 나가는 중(+0x480)이면 게터가 false 다(NB-962). 이 바이트가 켜져 있으면 0x147959330 은 아무 일도 하지 않고 돌아간다.
- `cache_screen`: 화면을 뺄 때 참이면 컨트롤 트리를 화면 이름을 키로 하는 보관 표(문자열 `CachedScenes UI destroy group` 을 가진 객체)에 넣고, 거짓이면 없애는 쪽(0x145e7a020)으로 넘긴다. 보관 객체의 첫 바이트가 0 이 아니면 넣지 않는다. 화면을 미리 만드는 0x140ec5a40 은 같은 이름이 표에 있으면 만들지 않고 돌아간다. 다시 열 때 표에서 꺼내는 함수는 찾지 못했다.
- `load_screen_immediately` 와 `send_telemetry`, `close_on_player_hurt` 를 읽는 곳은 장면 스택, UI, 클라이언트, 게임 객체 범위에서 찾지 못했다. 설치본 바닐라에서 `load_screen_immediately: true` 는 `death_screen` 하나다.
- 실측 jui70-kc5-3: `third_party_server_screen` 에 `should_steal_mouse: true`, `absorbs_input: false` 를 주고 폼이 떠 있는 동안 이동 키 1.5초, 핫바 키 `4`, 시선 이동을 보냈지만 플레이어의 위치, 시선, 칸이 그대로였다. 기본값 폼(kc5-2)도 같다. 같은 입력을 폼 없이 보내는 대조는 이 실행에 없다. 커서는 화면 캡처에 나오지 않아 보이는지 알 수 없다.

## 남은 것
- NB-674 의 클라이언트 가상 함수 +0x430 의 뜻과, 폼 닫기 패킷을 처리하는 함수.
- `execute unless entity @initiator[tag=..]` 이 태그가 붙은 플레이어에 맞지 않는 이유(NB-676).
- `should_steal_mouse` 가 부르는 플랫폼 함수와 `absorbs_input` 바이트를 읽는 0x147959330 의 정체(NB-679). `absorbs_input: false` 인 서버 폼에서 이동 입력이 막히는 다른 조건도 읽지 않았다.
- NB-641 의 비우기를 부르는 게임 사건과 모드. 네더로 옮길 때는 `screen_not_flushable` 을 준 인벤토리도 닫혔다(ka5r-5, ka5r-6). 이 길이 비우기가 아닌지, 표시가 켜진 모드(2, 5)인지는 가르지 못했다.
- 장면 스택이 `force_render_below`, `screen_draws_last`, `render_game_behind`, `render_only_when_topmost`를 쓰는 루프는 23 문서 NB-960 부터 NB-963에 있다. `close_on_player_hurt`를 쓰는 곳은 찾지 못했다. 실측 jui70-kc4-1 에서 `third_party_server_screen` 에 true 를 주고 서바이벌에서 피해 1 을 주어도 서버 폼은 닫히지 않았다.
- 숨은 채 정적으로 만든 슬라이더의 1.26.70.3 동작(NB-916). assert 문구는 없다.
- 컨테이너 컨트롤러 +0xc04 의 뜻과 쓰는 곳(NB-918). `visible: false` 로 숨긴 칸 격자가 한 프레임 회색으로 그려지는 원인(HOST-50)도 읽지 못했다.
- NB-917 의 가상 함수 검사 둘과 0xc67426f3 플래그의 뜻.
- 규칙 HOST-45 의 "같은 글자 줄은 합쳐지고 15줄까지" 는 사이드바 줄 목록을 채우는 쪽을 읽지 않아 확인하지 못했다.
- 커스텀 폼 응답 값(0x14698c760)에서 고르지 않은 multiselect 가 `null` 이 되는 것은 읽지 않았다.
- 0x1465bd820 의 글 변환(번역, rawtext)과, 전역 `#title_text` 가 rawtext 제목을 어떻게 읽는지(문자열이 아니면 빈 값)는 실측하지 않았다.
- 풀지 못한 해시: 커스텀 폼 다섯 개, NPC 버튼 셋.

## 실측 제안

`golden-measure/cases` 키트 형식이다. 정적 슬라이더(NB-916):

```js
import { box, root } from './lib/jui70.mjs';

export const cases = [
  { id: 'c-static-slider', root: root(20, { s: { type: 'slider', size: [100, 10], visible: false, slider_steps: 5 }, a: box('g', [20, 8], { offset: [0, 12] }) }) },
];
```

- c-static-slider, 코드(NB-916): 화면이 열리고 초록이 보이며 content log 에 `Assertion failed` 줄이 없다.

HUD 타이틀 사슬(NB-914). HUD 를 바꾸므로 이 키트만 따로 돌리고, 월드 안에서 명령으로 타이틀을 보낸다. 배포된 팩의 `ui/hud_screen.json` 에 `hud_title_text` 키가 있는지 먼저 본다.

```js
import { box, root } from './lib/jui70.mjs';

export const extraFiles = {
  'ui/hud_screen.json': {
    namespace: 'hud',
    hud_title_text: { alpha: 1.0 },
    'hud_title_text/title_frame/title_background': { alpha: 1.0 },
  },
};

export const cases = [
  { id: 'c-hud-title-two', root: root(10, { a: box('g', [20, 8]) }) },
];
```

- c-hud-title-two, 코드(NB-914, 14 NB-606). 부제 사슬은 +0xec7 이 0 일 때만 잴 수 있으므로 부제 경우를 먼저 둔다. 앞선 실행에서 남은 타이틀이 +0xec7 을 1 로 두었을 수 있고 clear 는 이것을 되돌리지 않으므로, 월드를 다시 열어 HUD 컨트롤러를 새로 만든 뒤 시작한다(새 컨트롤러의 +0xec7 이 0 인 것은 읽지 않았다).
  1. `/title @s clear`, `/title @s times 5 20 5`, `/title @s subtitle BBBB`, `/title @s title CCCC`. 0.5 초: CCCC 와 BBBB 가 배경과 함께 보인다. 5.5 초: `hud_title_text_area` 에 자식이 없다(`subtitle_background` 의 `anim_title_background_alpha_in` 사슬이 1.5 초에 지우고, 끝 알림으로 +0xec7 이 0 이 된다). 0.5 초에 BBBB 폭이 0 이면 시작 때 +0xec7 이 이미 1 이었던 것이다.
  2. `/title @s clear`, `/title @s title AAAA`. 0.5 초와 5.5 초 모두 AAAA 가 보인다.
  3. `/title @s clear`. 0.5 초: `hud_title_text_area` 에 자식이 없다.
  4. `/title @s subtitle DDDD`, `/title @s title EEEE`. 0.5 초: EEEE 만 보이고 부제 label 폭이 0 이다. 5.5 초: EEEE 가 남는다(2번의 AAAA 가 끝 알림을 보내지 않아 +0xec7 이 1 이고, DDDD 는 지워진 타이틀에 붙어 버려진다).
