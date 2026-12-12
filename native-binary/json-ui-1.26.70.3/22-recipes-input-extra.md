# 22 레시피가 기대는 동작, 입력 보충

대상: Minecraft Bedrock Windows 1.26.70.3 (`Minecraft.Windows.exe`). 19 문서에서 남겨 둔 입력 항목(화면 이벤트 큐, 컨트롤러 처리기, 입력창 글, `#property_field`, `text_type`, `modal`, `prevent_touch_input`, 소리)과, 레시피와 대안 규칙이 기대는 동작 가운데 다른 노트에 없던 것을 적는다. 레시피 규칙이 쓰는 나머지 동작은 이미 있는 NB 를 그대로 인용한다.

이벤트 레코드(0x48 바이트) 필드는 19 NB-808 의 버튼 이벤트를 따른다: +0x0 종류(1 버튼), +0x8 대상 ID 해시(`to_button_id`), +0xc 원천 ID 해시, +0x18 이벤트를 낸 컨트롤의 property bag, +0x28 활성화 바이트, +0x30 매핑의 `scope`.

## NB-920 화면 이벤트 큐와 scope

- 함수: 0x14642d9a0 (큐 처리), 0x1464300e0 (버튼 입력, 끝에서 큐 처리를 부른다), 0x145eb1660 (이벤트를 큐에 넣는다)
- 확신도: 높음 (scope 분기), 중간 (view scope 가 비교하는 화면 ID 여섯 개의 이름)

버튼 입력 하나를 모든 컨트롤이 처리한 뒤, 화면은 쌓인 이벤트를 차례로 본다. 화면이 입력을 막는 상태(+0x480, +0x485)면 큐를 버린다.

| 매핑 `scope` (NB-802) | 처리 |
| --- | --- |
| 0 (기본) | 화면 컨트롤러로 넘긴다(NB-921) |
| `view` (1) | 컨트롤러로 넘기지 않는다. 버튼 이벤트이고 활성화 바이트가 켜졌을 때 대상 ID 를 화면이 가진 ID 여섯 개(화면 +0x20..+0x34)와 비교해, 맞으면 화면 자체 처리(0x146433800 에 1..4, 0x146432ee0 에 0, 1)를 하고, 맞지 않으면 아무것도 하지 않는다 |
| `global` (2) | 컨트롤러로 넘긴다. 그리고 포커스된 컨트롤이 없을 때 대상 ID 를 화면의 새 버튼 입력으로 다시 넣는다(0x1464300e0) |

그래서 `scope: "view"` 를 준 매핑의 `to_button_id` 는 화면 컨트롤러의 처리기(`button.form_button_click` 등)에 닿지 않는다. 컨트롤러가 돌려준 값의 비트 0x10, 0x08, 0x02, 0x04 는 화면 상태(포커스 정리, 다시 그리기 등)를 바꾸는 데 쓰이고, 비트 0x01 은 화면 +0x50 객체에 전해진다.

## NB-921 컨트롤러의 버튼 처리기 찾기와 모르는 ID

- 함수: 0x146407180 (기본 이벤트 처리), 0x146407100, 0x143a113e0 (파생 처리, 기본을 부른다), 0x146409b70 (처리기 등록), 0x1465bf520 (서버 폼 등록 예)
- 확신도: 높음

- 화면 컨트롤러는 버튼 처리기를 버튼 ID 의 32비트 FNV-1a 해시로 찾는 해시 표(컨트롤러 +0x820)에 둔다. 처리기는 컨트롤러마다 생성 때 등록한다(0x146409b70). 서버 폼 컨트롤러는 `button.form_button_click`(0xed4d38eb) 와 0x94ab6e60 을 등록한다. 그래서 엔진이 알아듣는 버튼 ID 는 화면마다 다르다.
- 이벤트 처리는 먼저 하위 컨트롤러 목록(+0x9a8)에 차례로 넘기고, 결과에 0x30 비트가 있으면 멈춘다. 그다음 자기 표를 본다.
- 버튼 이벤트(종류 1)는 활성화 바이트(+0x28)가 켜졌을 때만 +0x820 표에서 대상 ID 를 찾아, 등록된 처리기를 모두 부르고 결과를 OR 한다. 처리기에는 이벤트의 property bag(+0x18), 곧 매핑을 발동한 컨트롤 자신의 bag 이 넘어간다. 두 번째 표(+0x7e0)는 (ID, 누름 여부) 쌍으로 찾는다.
- 표에 없는 ID 는 처리기가 하나도 불리지 않고 결과가 0 이다. 로그도 없다. 이벤트는 이미 같은 컨트롤의 다른 컴포넌트(button 표시, 애니메이션, 소리)에 전해진 뒤이므로(NB-808, NB-927) 그쪽 동작은 그대로 일어난다.

## NB-922 입력창 글은 text_control 라벨의 property bag 에 들어간다

- 함수: 0x145e2bb00 (글 바꾸기), 0x145e2c3e0 (글자 입력), 0x146469e50 (포커스된 입력창에 글 전체 넣기), 0x146427070 (화면 갱신에서 부름), 0x145e28750 (라벨 글 읽기)
- 확신도: 높음

- edit 컴포넌트는 `text_control` 로 지정한 자식을 +0xa8, `place_holder_control` 자식을 +0xb8 에 둔다.
- 글이 바뀌면(글자 입력, 지우기, 엔진이 글 전체를 넣을 때 모두 0x145e2bb00) `text_control` 라벨의 `text` 값을 본다. 그 값이 `#` 으로 시작하면 입력한 글을 라벨 컨트롤 property bag 의 그 키(바닐라는 `#item_name`)에 쓴다. `#` 으로 시작하지 않으면 라벨의 `text` 자체를 입력한 글로 바꾼다.
- 라벨은 `text` 가 `#` 으로 시작하면 자기 bag 의 그 키를 그린다(0x145e28750). 그래서 바닐라 `common.text_edit_box` 의 입력 글은 이름이 `$text_edit_text_control`(기본 `display_text`)인 라벨 자식의 `#item_name` 에 있다. edit_box 컨트롤 자신의 bag 이나 `text_box_name` 에는 쓰지 않는다. 다른 컨트롤이 view 바인딩으로 읽으려면 `source_control_name` 은 그 라벨 이름이어야 한다(바닐라 placeholder 바인딩도 `source_control_name: "$text_edit_text_control"`, `source_property_name: "(#item_name = '')"`).
- 글을 바꾼 뒤 글이 비었고 입력창이 선택 상태(+0xed)가 아니면 placeholder 를 보이고, 아니면 숨긴다.

## NB-923 #property_field 는 placeholder 표시를 위한 구독이다

- 함수: 0x145e2c690, 0x145e2c930 (bag 키 구독), 0x145e93aa0 (구독 콜백), 0x145e2b7f0, 0x145e2b430
- 확신도: 높음

화면 등록 때 0x145e2c690 이 `text_control` 라벨의 bag 에서 `#property_field` 문자열(없으면 빈 글)을 읽고, 라벨 bag 에 그 이름의 키가 바뀔 때 불릴 콜백을 등록한다. 키가 이미 있으면 바로 한 번 부른다. 콜백은 라벨 글을 다시 읽어 비었고 선택 상태가 아니면 placeholder 를 보이고 아니면 숨긴다. 입력 글이 어느 키에 쓰이는지는 `#property_field` 가 아니라 라벨의 `text` 가 정한다(NB-922). 바닐라는 두 값을 모두 `#item_name` 으로 둔다.

## NB-924 text_type 은 키보드 요청의 숫자 표시로만 쓰인다

- 함수: 0x1464256b0 (입력창 선택 때 키보드 요청), 0x145e2c3e0 (글자 입력), 0x145e2c030 (길이와 폭 검사)
- 확신도: 높음 (글자 입력 경로에 거르는 코드가 없음), 중간 (키보드 요청 인자의 뜻)

- edit 컴포넌트 +0x18(`text_type`, 19 NB-824)을 읽는 곳은 0x1464256b0 하나다. 입력창이 선택되어 키보드를 요청할 때 화면 +0x390 객체의 가상 함수에 글, 최대 길이와 함께 "값이 2(`NumberChars`)인가" 참거짓을 넘긴다. `ExtendedASCII` 와 `IdentifierChars` 는 이 경로에서 구별되지 않는다.
- 글자 입력(0x145e2c3e0)은 Enter(여러 줄이 아니면 멈춤), Backspace(마지막 UTF-8 글자 지움), 그 밖의 글자 붙이기만 하고, 붙인 뒤 0x145e2c030 이 글자 수 한도와 폭(12 NB-539)만 검사한다. `text_type` 을 보지 않으므로 키보드로 넣은 글자는 거르지 않는다.

## NB-925 modal 조상 기록과 inline_modal

- 함수: 0x14642eeb0 (컨트롤 다시 등록, 현재 modal 과 그 `inline_modal` 읽기), 0x1464340c0 (컨트롤 하나의 등록, 조상 기록과 거르기), 0x146435c60 (입력 목록에 넣고 빼기), 0x146470410 (가장 위 modal 고르기), 0x146432250 (hover), 0x1464300e0 (버튼 매핑), 0x14642e5f0, 0x146444730 (scroll view 입력에서 거르기), 0x146435e60 (등록 알림)
- 확신도: 높음 (기록, 거르기 분기, 입력 목록에서 빼기. 버튼, hover, Esc, 스크롤 트랙은 실측과 맞음), 중간 (scroll view 자신이 받는 휠과 스틱 입력은 코드만 읽음)

- 화면에 컨트롤을 등록할 때 컨트롤 +0x138 에 "가장 가까운 modal 컨트롤"을 적는다. 입력 컴포넌트의 `modal` 이 참이면 자기 자신, 아니면 부모가 가진 값을 물려받는다.
- 0x146470410 은 트리를 돌며 `modal` 이 참인 컨트롤 가운데 절대 layer(+0x64, 14 NB-611)가 가장 큰 것을 고른다. 고른 컨트롤이 화면의 현재 modal 이다(화면 +0x210 객체의 +0x58).
- scroll view 컴포넌트(종류 비트 0x153a7fb80, `scrollbar_track_button` 옆에서 만들어진다)의 입력 처리 두 곳은, 현재 modal 의 `inline_modal` 이 거짓이면 "가장 가까운 modal 이 현재 modal 과 같은" 컨트롤만 처리한다. 현재 modal 이 없으면 modal 조상이 없는 컨트롤만 처리한다. `inline_modal` 이 참이면 모두 처리한다.
- 현재 modal 이 있으면 등록 함수 0x1464340c0 은 "가장 가까운 modal" 이 현재 modal 과 다른 컨트롤을 화면의 입력 목록(+0x70, `always_listen_to_input` 이면 +0x100)에서 뺀다. 버튼 매핑 처리와 hover 계산은 이 목록만 돌므로 modal 밖의 버튼은 hover 도 누름도 받지 못한다. 화면의 `button.menu_cancel` 매핑도 modal 밖 컨트롤의 것이면 빠지므로 Esc 로 화면이 닫히지 않는다.
- 이 거르기에서 `inline_modal` 이 풀어 주는 것은 scroll view 컴포넌트를 가진 컨트롤뿐이다. 버튼은 `inline_modal` 이 참이어도 빠진다.
- 실측 jui70-kb4r kb4r-8(`modal`), kb4r-9(`modal` 과 `inline_modal`), 인벤토리 화면: 둘 다 modal 밖 버튼은 hover 와 누름에 바뀌지 않았고, 안 버튼은 바뀌었으며, Esc 로 인벤토리가 닫히지 않았다. modal 이 없는 kb4r-7 에서는 두 버튼이 모두 바뀌고 Esc 로 닫혔다. 휠 입력은 kb4r-7 에서도 scroll view 를 움직이지 못해 휠은 판정하지 못했다.
- 실측 jui70-kb5r kb5r-4(modal 없음), kb5r-5(`modal`), kb5r-6(`modal` 과 `inline_modal`): 스크롤 트랙 아래쪽을 한 번 누르면 modal 이 없을 때는 안팎의 두 scroll view 가 모두 끝으로 갔고, modal 이 있으면 안쪽만 갔다. `inline_modal` 도 같았다. 트랙은 scroll view 컴포넌트가 없는 일반 입력 컨트롤이라 예외를 받지 못한다. 세 kit 모두 modal 로 쓰는 패널에 `button.menu_cancel` 을 `button.menu_exit` 로 보내는 `global` 매핑을 넣었고 Esc 로 인벤토리가 닫혔다.
- `modal` 이 참인 컨트롤은 등록할 때 화면 +0x50 객체의 가상 함수(슬롯 8)에 알린다. 이 객체는 JSON UI 화면 밖이다.

## NB-926 prevent_touch_input 사각형 목록을 내주는 곳

- 함수: 0x146449630, 화면 vtable 0x150522330 (설치 0x14643f118)
- 확신도: 높음 (슬롯), 낮음 (받는 쪽)

19 NB-810 의 사각형 목록 복사 함수 0x146449630 은 화면 객체 기본 vtable 0x150522330 의 슬롯 5 다. 화면을 가진 바깥 코드가 가상 호출로 부르는 자리라 직접 호출자가 없고, 받는 쪽은 찾지 못했다.

## NB-927 소리 컴포넌트의 기본값과 재생 조건

- 함수: 0x145e6e600 (파서), 0x145e1e0c0 (항목 추가), 0x145e1e7b0 (이벤트 처리, vtable 0x1504f81b0 슬롯 2)
- 확신도: 높음

- 맨 위 `sound_name` 이 비어 있지 않으면 `sound_volume`(기본 1.0), `sound_pitch`(기본 1.0)와 함께 항목 하나를 만든다. 최소 간격 0, 버튼 이름 조건 없음이다. `sound_name` 이 빈 글이면 항목을 만들지 않는다.
- `sounds` 배열 원소마다 `ignored` 와 알 수 없는 키 검사를 거쳐 `sound_name`, `sound_volume`(1.0), `sound_pitch`(1.0), `min_seconds_between_plays`(기본 0, 1000 을 곱해 ms), `event_type`, `button_name` 을 읽는다. `button_name` 이 있으면 그 FNV-1a 해시를 조건으로 둔다. 파서는 원소의 이벤트 종류를 언제나 1(버튼)로 넣는다. `event_type` 문자열을 읽지만 저장값에 쓰는 코드는 찾지 못했다.
- 재생: 버튼 이벤트(종류 1)이고 활성화 바이트가 켜졌으며 컨트롤이 enabled(플래그 0x20)일 때, 항목마다 마지막 재생에서 최소 간격이 지났고 `button_name` 조건이 없거나 이벤트 대상 ID 와 같으면 저장된 볼륨과 피치로 재생을 요청한다. 대상 ID 를 화면이 아는지는 보지 않는다. 돌려주는 값은 0 이라 입력을 소비하지 않는다.
- 그래서 바닐라 버튼 템플릿(`sound_name: "random.click"`, `sound_volume: 1.0`)의 클릭 소리는 `sound_volume: 0` 이면 볼륨 0 으로 요청되고, `sound_name: ""` 이면 아예 요청되지 않는다. 매핑의 `to_button_id` 를 엔진이 모르는 값으로 바꿔도 소리는 난다.

## NB-928 resourcePackOverrides 가 넘기는 정의

- 함수: 0x14eef8230 (정의 목록 만들기), 0x14eef7e40 (facet `vanilla.resourcePackOverrides`), 0x14eef7fc0 (`ResolvedDefinition` 직렬화)
- 확신도: 중간. 이름 목록은 직접 읽었고, 각 이름이 어느 하위 컨트롤의 값으로 쓰이는지는 따라가지 않았다.

1.26.70.3 에도 facet `vanilla.resourcePackOverrides`(필드 `definitions`, `lastUpdated`)가 있다. 0x14eef8230 이 만드는 요청 목록은 `common_buttons` 의 `light_text_button` 에서 `$new_ui_button_texture`, `$text_color`, `$border_color` 를, `common_buttons` 의 `focus_border` 에서 텍스처 값을 가져가는 두 정의다. 결과는 정의마다 `identifier`, `control`, `textureData`, `propertyData` 로 직렬화된다.

## NB-929 화면별 기술 스택 facet 과 DDUI 레이아웃 파서

- 함수: 0x14ef11340 (facet `vanilla.screenTechStack`), 0x1471f0c70 (같은 이름 참조), 0x14634ccd0 (`minecraft:ui-root`), 0x14634e980 (`minecraft:ui-composition`)
- 확신도: 높음 (이름과 등록 위치), 낮음 (그 밖의 동작은 읽지 않았다)

- 0x14ef11340 은 facet `vanilla.screenTechStack` 을 만들고 함수 `selectTechStackForScreen`, `getTechStackForScreen`, `getPreferredTechStackForScreen` 을 그 facet 에 붙인다. 1.26.70.3 에도 화면마다 기술 스택을 고르는 facet 이 있다.
- 0x14634ccd0 은 `DataDrivenUI Root .json file '{}'` 을 읽어 `minecraft:ui-root` 객체를 찾고, 없으면 `Failed to parse DataDrivenUI file. Missing object "%s"` 를 남긴다. 0x14634e980 은 `minecraft:ui-composition` 을 같은 방식으로 읽는다. 두 함수를 어떤 팩에 대해 부르는지는 NB-939 이다.

## NB-930 GUI 배율과 GUI 크기

- 함수: 창 크기 처리 0x147961630, 배율 고르기 0x141c1c1d0, 최대 단계 0x141c1b830, 최소 단계 0x141c1bab0, GUI 크기 저장 0x141c189a0, 배율 읽기 0x141c18b70, 배율 표 0x15036ca20 (1..8)
- 확신도: 높음(식과 상수), 중간(Windows 가 어느 플랫폼 종류로 가는지, 0x147961630 의 셋째 인자 배수의 뜻)

창 크기가 바뀌면 0x147961630 이 안전 영역 사각형을 받고 GUI 배율을 고른다. 배율 고르기에 넘기는 크기는 창 크기 x 셋째 인자 배수 x 안전 영역 배수다.

1. 최대 단계(0x141c1b830): 싱글턴 0x153958c80 이 돌려주는 플랫폼 종류로 기준 크기를 고른다. 종류 0 은 376 x 250, 종류 4 는 376 x 250 또는(표시가 켜지면) 430 x 240, 그 밖은 320 x 210 이다. n = min(int(폭 / 기준 폭), int(높이 / 기준 높이)) 를 1..8 로 묶는다.
2. 최소 단계(0x141c1bab0): 종류 5 는 380 x 220, 종류 0 과 4 는 위와 같다. 종류 1, 2 에서 DPI 가 0 보다 크면 round(DPI / 81) (화면 대각선이 7.5 인치 이상이면 66 으로 나눔), 그 밖은 320 x 210 이다. 같은 방식으로 1..8 로 묶는다.
3. 기준 단계 = ceil(최대 x 0.5) 를 최소 이상, 최대 이하로 맞춘 값이다.
4. 설정 옵션 `gfx_guiscale_offset`(옵션 번호 0xfb, 분할 화면이면 `gfx_splitscreen_guiscale_offset` 0xfc)의 값을 [ceil(최대 x 0.5) - 기준, 최대 - 기준] 으로 묶어 더한다. 결과를 1..8 로 묶은 값이 GUI 배율이다.

배율이 정해지면 축마다 화소 크기 = int(창 크기 x 안전 영역 배수) 를 배율의 배수로 올린다. GUI 크기 = roundf(올린 화소 / 배율) 이다. GuiData +0x5c 에 배율, +0x60 에 1/배율을 둔다. 배율 읽기(0x141c18b70)는 +0x5c 를 돌려준다. Ore UI facet `core.device.display`(0x1473eddb0)는 `guiScaleBase`, `guiScaleModifier`(= int(배율) - 기준) 를 내보낸다.

1920 x 1009 창, 안전 영역 1, 오프셋 0: 종류 0 이면 min(5, 4) = 4, 320 x 210 쪽이어도 min(6, 4) = 4 라 배율 4 이다. 1009 는 1012 로 올라가 GUI 크기는 480 x 253 이다. 실측 480 x 253 과 맞는다. 1280 x 720 창은 종류 0 이면 배율 2(640 x 360), 320 x 210 쪽이면 배율 3(427 x 240)으로 갈린다. 실측은 640 x 360 이라 Windows 는 376 x 250 쪽이다(jui70-ki1). 게임 중에 창을 바꾸면 1100 x 740 이 551 x 371, 1920 x 1009 가 480 x 252 로 나왔다. 화소를 올리는 배수로 바뀌기 전 배율을 쓰면 잰 값 8개가 모두 맞는다(추론, 코드에서 순서는 확인하지 않음).

## NB-938 Ore UI 파일 요청이 팩을 쓰는 조건

- 함수: 0x147998740 (호출자 0x1479944b0, 0x1479976c0, 0x1479a01c0), 파일 있음 검사 0x141b56080, `ui://` 정규화 0x147998f20
- 확신도: 높음(조건), 중간(+0x98 표시의 뜻)

`../` 와 `..\` 가 든 경로를 거부한 뒤 팩 스택 항목(0x120 바이트)을 차례로 본다. 항목마다 0x141b56080 이 하위 팩 접근 전략, 이어 팩 접근 전략에 파일이 있는지 묻는다(인자 path, 0, 0). 파일이 있고 팩 객체의 +0x98 바이트가 1 일 때만 그 팩에서 연다. 접근 전략의 종류는 파일이 있는지만 답하고 신뢰 여부를 정하지 않는다. 그래서 1.26.70.3 에서 암호화 전략으로 열린 팩(빈 `content.zipe` 를 둔 폴더 팩 포함)도 +0x98 이 꺼져 있으면 Ore UI 파일을 바꾸지 못한다. 26.64 이후 막혔다는 실측과 맞는다.

+0x98 은 DDUI 로더(NB-939)와 POI 로더(0x14707d5cf)가 내장 팩 표시로 보는 두 바이트(+0x98, +0x99) 중 첫째다. 이 바이트를 켜는 코드는 찾지 못했다.

## NB-939 DDUI 레이아웃을 읽는 팩

- 함수: 로더 0x14634b980 (vtable 0x150517700 슬롯 0 0x14634b880 이 부름), 관리자 생성자 0x146345990 (호출자 0x1411b4447 하나), 이름공간 검사 0x14634b240
- 확신도: 높음.

로더는 `ddui/root`(파서 0x14634ccd0), `ddui/composition`(0x14634e980), `ddui/styling` 폴더를 팩 스택에서 찾는다. 팩마다 내장 표시 = +0x98 또는 +0x99 를 구하고, 관리자 +0x778 의 방식에 따라 읽을지 정한다.

| 방식 | 읽는 팩 |
| --- | --- |
| 0 | 내장 표시가 있는 팩만 |
| 1 | 모든 팩 |
| 2 | 내장 팩은 모두, 다른 팩은 `ddui/styling` 만 |

+0x778 은 생성자의 여섯째 인자로 정해지고, 하나뿐인 생성 호출(0x1411b4447)이 상수 0 을 넘긴다. 그래서 1.26.70.3 은 내장 표시가 있는 팩의 DDUI 레이아웃만 읽는다. 이름공간 검사에는 `builtin packs must use the 'minecraft' namespace for DataDrivenUI documents` 와 `external packs must not use the 'minecraft' namespace for DataDrivenUI documents` 가 있어, 외부 팩을 읽는 방식이 코드에는 준비되어 있다.

## NB-950 컨테이너 화면의 버튼 처리기와 입력 상태 기계

- 함수: 0x14166c9f0 (컨테이너 화면 컨트롤러 공통 생성, vtable 0x15034c6d0, 호출자 20곳), 0x146409b70 (처리기 등록), 0x14640a5e0 (누름/뗌 처리기 등록), 0x1463d18b0 (상태 등록), 0x1463d1d20 (전이 등록), 0x14169fed0 (공통 버튼 처리기), 0x1463d3dc0 (상태 기계에 입력 넣기)
- 확신도: 높음 (등록 구조와 해시), 중간 (상태 번호마다의 이름)

- 상자, 인벤토리 등 컨테이너 화면 컨트롤러 20곳이 함께 부르는 0x14166c9f0 이 칸 버튼 ID 의 처리기를 등록한다. 버튼 ID 는 FNV-1a 해시로만 있다. 풀어 낸 해시: `button.container_take_all_place_all` 0xf58de832, `button.container_take_half_place_one` 0x5786b755, `button.container_auto_place` 0x7932d52a, `button.container_auto_place_one` 0xf528b51d, `button.drop_one` 0xc97404eb, `button.drop_all` 0xcc027878, `button.cursor_drop_one` 0x22641b66, `button.cursor_drop_all` 0x1fcb1a7d, `button.coalesce_stack` 0xa4d0f359, `button.shape_drawing` 0xcfe1af0f, `button.container_slot_hovered` 0xdf3a9a95, `button.container_reset_held` 0x598263ee.
- 이 버튼들의 처리기는 대부분 같은 공통 처리기(0x14169fed0)다. 처리기는 매핑을 발동한 컨트롤의 property bag(22 NB-921)에서 `#collection_index` 를 정수로 읽고(없거나 정수가 아니면 -1), 컨트롤러 가상 함수로 그 컨트롤의 컬렉션 이름을 얻어, (버튼 해시, 누름 종류, 컬렉션 이름, 인덱스)를 컨트롤러 +0xd80 의 상태 기계에 넣는다. 그래서 칸 버튼은 `collection_details` 로 `#collection_index` 를 받은 컨트롤이어야 어느 칸인지가 전해진다.
- 상태 기계는 상태(0x1463d18b0)와 전이(0x1463d1d20)로 이루어진다. 전이마다 조건 함수가 버튼 해시 몇 개를 들고 있고, 들어간 상태의 동작 함수가 실제 요청을 만든다. 시작 상태 1 에서의 전이 일부: `button.drop_one` 또는 `button.cursor_drop_one` 이면 상태 10(NB-951), `button.container_auto_place` 이면 11, `button.container_auto_place_one` 이면 12(NB-952), `button.shape_drawing` 이면 0x14(NB-954).
- 같은 함수가 전역 바인딩 `#inventory_selected_item`(커서에 든 아이템, 0xb985c7f8)과 `#inventory_selected_armor_trim_material`, 칸 컬렉션 바인딩(20 NB-848)도 등록한다. 바닐라는 커서 아이템을 `common.inventory_selected_icon_button`(`follows_cursor: true`) 안의 item renderer 로 이 전역 바인딩을 읽어 그린다. 커서 아이템은 JSON UI 컨트롤이 그리는 것이다.

## NB-951 버리기와 집기는 인벤토리 공간을 보지 않는다

- 함수: 조건 0x1416a9610, 상태 10 동작 0x1416a7200, 칸에서 버리기 0x141677920, 커서에서 버리기 0x141677690, 집기 상태 동작 0x1416a5df0, 0x141675fd0
- 확신도: 높음 (분기), 중간 (커서 아이템 검사 가상 함수 +0x28 을 "아이템 있음"으로 읽은 것)

- 상태 10 으로 가는 조건은 누름 입력이고, 버튼이 `button.drop_one` 이거나, 커서에 아이템이 있을 때의 `button.cursor_drop_one` 이다.
- 상태 10 의 동작은 커서에 아이템이 없으면 누른 칸(컬렉션 이름, `#collection_index`)에서, 있으면 커서에서 개수 1 을 버리는 요청을 컨테이너 관리자(컨트롤러 +0x12c0)에 넣는다. 한 번 누름에 요청 하나, 개수 1 이다.
- 칸에서 버리기(0x141677920)가 확인하는 것은 플레이어 능력 표의 한 값뿐이다. 인벤토리에 빈자리가 있는지는 보지 않는다.
- `button.container_take_all_place_all` 로 들어가는 집기 상태(상태 2, 0x1416a5df0)도 누른 칸을 0x141675fd0 에 넘기고 그 칸을 기록할 뿐, 인벤토리 공간을 보지 않는다.
- 서버가 요청을 받아들이는지, 버린 뒤 서버나 스크립트에서 어떤 이벤트가 어떤 순서로 오는지는 클라이언트 코드 밖이다.

## NB-652 칸 버튼을 누르고 있는 동안 모든 칸의 `#hover_text` 가 빈다

- 함수: 0x1463d3dc0, 0x1463d3f80 (상태 기계가 현재 상태를 읽고 쓰는 곳), 0x14169fac0 (현재 상태 돌려주기), 0x14167b220 (툴팁 글, 20 NB-918), 0x14166e21c (상태 10 에서 1 로 가는 전이 등록), 0x1414d8110 (그 조건), 0x1416a0370 (뗌 처리기), 0x1416a9610 (상태 10 으로 가는 조건)
- 확신도: 높음 (현재 상태의 자리, 누름과 뗌 전이, 실측과 맞음)

- 컨트롤러 +0xe00 은 +0xd80 에 있는 상태 기계(NB-950)의 현재 상태다. `#hover_text` 는 현재 상태가 시작 상태 1 일 때(또는 +0xc04 가 2 일 때)만 글을 낸다. 상태는 화면 전체에 하나이므로 어느 칸의 버튼을 누르든 모든 칸의 이름이 함께 빈다.
- `button.drop_one` 을 누르면 상태 1 에서 10 으로 간다. 10 에서 1 로 돌아오는 전이는 같은 버튼들의 뗌 입력이 들어올 때만 일어난다. 다른 누름 상태도 대부분 뗌 입력으로 1 에 돌아온다.
- `#item_id_aux` 같은 다른 칸 바인딩은 상태를 보지 않으므로 남는다(20 NB-918).
- 실측 jui70-kb4r kb4r-10, 플레이어 인벤토리: `button.drop_one` 버튼을 누르고 있는 동안 두 칸의 이름이 모두 비었고, 떼면 모두 돌아왔다. 자기 칸 `#hover_text` 로 `#visible` 을 정한 버튼은 누르는 동안 숨었지만, 떼면 이름과 버튼이 함께 돌아왔다. 그래서 버튼이 숨는 것만으로 뗌을 놓치지는 않는다.
- INP-46 의 1.26.65.1 실측(서버 메뉴 창)에서 이름이 돌아오지 않은 원인은 모른다.

## NB-952 빠른 이동은 놓을 자리 계획이 비면 요청을 보내지 않는다

- 함수: 조건 0x1416a96d0, 상태 11 동작 0x1416a7300, 상태 12 동작 0x1416a7380, 빠른 이동 0x141676c90
- 확신도: 높음 (분기), 중간 (컨테이너 관리자 가상 함수를 "놓을 자리 계획"으로 읽은 것)

- `button.container_auto_place` 는 상태 11 에서 개수 0x7fffffff(전부), `button.container_auto_place_one` 은 상태 12 에서 개수 1 로 0x141676c90 을 부른다. 컨트롤러 +0xc04 값이 3 일 때는 커서에 아이템이 없을 때만 상태 11 로 간다.
- 0x141676c90 은 누른 칸에 아이템이 있는지 확인한 뒤, 그 칸의 컬렉션 이름으로 컨트롤러 +0x1160 표에서 옮겨 갈 컨테이너 목록을 찾는다. 목록이 없으면 끝난다. 있으면 컨테이너 관리자 가상 함수에 (칸, 개수, 옮겨 갈 컨테이너 목록, 결과 목록)을 넘기고, 돌아온 결과 목록의 항목마다 옮기기 처리를 부른다.
- 그래서 옮겨 갈 컨테이너에 놓을 자리가 하나도 없으면 결과 목록이 비고, 옮기기 처리도 요청도 없다. 인벤토리가 가득 찬 플레이어에게 빠른 이동 버튼이 아무 일도 하지 않는 것은 이 길이다.

## NB-953 핫바 칸 버튼 `button.slot_1`..`button.slot_9` 와 hover 칸 기록

- 함수: 0x14166c9f0 (등록 반복), 클로저 0x1416a1580 (vtable 0x15034f338), 컨트롤러 vtable +0x200 0x141679830, hover 누름 0x1416a1070, hover 뗌 0x1416a1310
- 확신도: 높음 (등록, 기록과 지우기 조건), 중간 (0x141679830 의 앞쪽 조건 +0xc04, +0xfc8 의 뜻)

- 0x14166c9f0 은 i = 0..8 에 대해 `button.slot_{}` 에 i + 1 을 넣은 이름을 FNV-1a 로 해시해 처리기를 등록한다. 클로저는 i 를 들고 있다. 그래서 `button.slot_N` 은 이 컨테이너 화면에서 알아듣는 ID 이고, 처리기는 N 마다 다르다.
- 클로저는 컨테이너 이름 표(0x153a8b048)에서 컨테이너 번호 0x1c(28)의 이름과 칸 i 로 칸 참조를 만들고 컨트롤러 vtable +0x200(0x141679830)을 부른다. 목적지는 컨테이너 28 의 칸 N - 1 이다.
- 0x141679830 은 "hover 칸 기록"(컨트롤러 +0x1098 이름, +0x10b8 인덱스)이 있어야 동작한다. 기록이 비었으면 아무것도 하지 않는다. 기록이 있으면 그 칸과 핫바 칸 사이의 옮기기를 하나 만든다. 인벤토리 공간은 보지 않는다. 컨트롤러 +0xc04 가 2 또는 3 이거나 다른 기록 칸(+0xfb8)이 차 있으면 동작하지 않는다. 휴대폰 터치에서 `button.slot_N` 만 요청이 없던 실측(INP-45)이 +0xc04 의 터치 입력 모드 값이라면 이 조건으로 설명되지만, 값의 뜻은 정하지 않았다.
- 등록 반복은 1..9 뿐이므로 `button.slot_0` 은 처리기가 없다(INP-45 실측과 같다).
- hover 칸 기록은 `button.container_slot_hovered` 의 누름 처리기(0x1416a1070)가 쓴다. 이 처리기도 NB-950 처럼 발동한 컨트롤의 bag 에서 `#collection_index` 와 컬렉션 이름을 읽는다. 뗌 처리기(0x1416a1310)는 기록이 **같은 컬렉션 이름과 같은 인덱스**일 때만 기록을 지운다.
- 그래서 핫바 칸 버튼은 `collection_details` 바인딩과 `{"to_button_id": "button.container_slot_hovered", "mapping_type": "pressed"}` 매핑(원천 없는 매핑, 19 NB-803, NB-809)을 함께 가져야 한다. hover 가 시작되면 기록이 쓰이고, 그다음 `button.menu_select` 를 `button.slot_N` 으로 보내면 그 칸이 원천이 된다.
- 같은 칸(같은 `#collection_index`)에 버튼 여럿을 붙여 두면, 포인터가 버튼 A 에서 B 로 넘어가는 한 번의 hover 계산에서 B 의 hover 시작(기록 씀)과 A 의 hover 끝(같은 칸이므로 기록 지움)이 함께 일어난다. 화면이 A 를 B 보다 뒤에 처리하면 기록이 지워진 채 남아 다음 누름이 아무것도 하지 않는다. 버튼 사이에 틈이 있으면 A 의 hover 끝이 앞 프레임에 끝나므로 이 일이 없다.

## NB-954 shape_drawing 은 칸마다 한 번 더한다

- 함수: 누름 0x1416ab3b0, 뗌 0x1416ab250, 칸 더하기 0x141677bd0
- 확신도: 높음 (건너뛰는 조건), 중간 (컨트롤러 가상 함수를 "이미 더한 칸"으로 읽은 것)

- `button.shape_drawing` 누름은 상태 기계에 들어간 뒤, 상태가 0x14 또는 7 이면 0x141677bd0 에 그 칸을 넘긴다. 시작 상태 1 에서 `button.shape_drawing` 으로 0x14 에 가고, 5 와 6 에서 7 로 간다.
- 0x141677bd0 은 그 칸이 끌기를 시작한 원천 칸(+0x1048 기록)과 같으면 건너뛰고, 컨트롤러가 이미 그 모양에 있다고 답하는 칸도 건너뛴다. 아니면 원천 아이템을 그 칸에 나누는 요청을 만든다.
- 그래서 끌며 지난 칸은 처음 지날 때 한 번만 더해지고, 같은 칸을 다시 지나도 바뀌지 않는다. 원천 칸 기록 없이 시작한 끌기와 터치 입력 모드의 차이는 읽지 않았다.

## NB-955 화면 스택은 맨 위 화면과 always_accepts_input 화면에만 입력을 준다

- 함수: 장면 스택 vtable 0x150310d90 의 두 슬롯 0x140ecda40, 0x140ecdad0, 화면 게터 vtable +0x150 (14 NB-615)
- 확신도: 높음 (순회 조건), 중간 (콜백이 포인터와 hover 입력에 쓰인다는 것은 슬롯 위치로 판단)

- 0x140ecdad0 은 맨 위 화면을 콜백에 넘긴 뒤, 스택을 위에서 아래로 돌며 맨 위가 아닌 화면 가운데 `always_accepts_input` 게터(+0x150)가 참인 화면만 같은 콜백에 넘긴다. 0x140ecda40 은 지정한 화면 하나를 빼고 같은 조건으로 넘긴다.
- 그래서 다른 화면 아래에 깔린 HUD 는 `hud_screen` 에 `always_accepts_input: true` 가 있어야 입력을 받는다.
- 터치 입력이 이 순회를 쓰는지, 게임 화면의 터치 처리가 먼저 가져가는지는 읽지 않았다.

## NB-959 대안 규칙이 기대는 이름의 유무

- 함수: 0x14157d310, 0x14157d430 (`vanilla.gameplay.furnace`), 0x14ee56270, 0x1479b0a90 (`pack://` 주소 만들기), 0x14191bce0, 0x14191b850 (Molang 색 값)
- 확신도: 높음 (문자열 전체 검색과 참조), 중간 (Molang 색 함수가 스크립트 `setColorRGBA` 에서 불린다는 것은 따라가지 않았다)

- 실행 파일 전체에서 `netease` 는 대소문자를 가리지 않고 0번이다. `modelname`, `modelsize`, `animation_looped`, `skeleton_model_name`, `entity_identifier`, `screen_scale`, `init_rot_x`, `freedom_gesture`, `RenderEntity`, `RenderSkeletonModel` 도 0번이다. 속성 이름은 문자열로 읽으므로 이 이름을 읽는 코드는 없다. `paper_doll_renderer` 는 통째 문자열은 없지만 custom 렌더러 이름 비교(19 NB-823)에서 16바이트 단위로 비교되어 인식된다.
- `vanilla.gameplay.` 로 시작하는 이름은 `vanilla.gameplay.furnace` 하나뿐이고, facet 이 아니라 engine query 로 등록된다(NB-689). facet 메시지 접두사 `facet:updated:` 는 114곳에서 쓰인다.
- 실측(jui70-kd5-3, 게임 중 `gameplay.html` 문서에서 `facet:request`): `vanilla.screenTechStack` 은 `updated` 가 왔고, 문서가 이미 쓰는 `vanilla.resourcePackOverrides` 는 `error` `facet-is-already-active` 였다. OUC 의 게임 화면 이름 여섯은 모두 `error` `activate-facet-not-found` 였다. `vanilla.gameplay.furnace` 도 화로를 열지 않은 상태에서 같은 오류였다. 화로 화면을 연 채로 요청해도 같은 오류다(jui70-kd6-3). 이 이름은 facet 등록부에 없다.
- `pack://` 주소는 세계 만들기 화면 그림(0x14ee56270)과 resourcePackOverrides CSS 의 `url("pack://{}")`(0x1479b0a90, NB-928)에서 만든다. `pack://` 요청을 어느 팩에서 푸는지는 따라가지 않았다.
- 0x14191bce0 은 색 하나를 멤버 `.r`, `.g`, `.b`, `.a` 네 개를 가진 Molang 구조 값으로 만든다. 0x14191b850 은 `.r`, `.g`, `.b` 세 개다. 0x14191bce0 을 부르는 곳은 21곳이다.

## NB-452 `query.is_in_ui` 는 UI 렌더러가 그리는 동안만 켜지는 엔티티 상태 비트다
- 함수: 0x1419254d0 (Molang 쿼리 등록, 분기 0x5a), 0x141970100 (쿼리 본문), 0x145ec7560 (UI 렌더러의 쿼리 계산), 비트를 켜고 끄는 곳 0x14a51dae0, 0x14a527830, 0x14a528a60, 0x14a52d1d0, 0x14a53bdd0, 0x14e6357f0, 0x1479f70e0
- 확신도: 높음 (쿼리 본문과 켜고 끄는 짝, 렌더러 넷과의 대응은 NB-680), 중간 (0x14a53bdd0, 0x14e6357f0 은 함께 쓰는 문자열로만 판단)

- 등록 함수는 이름 `query.is_in_ui` 에 설명 `Returns 1.0 if the entity is rendered as part of the UI, else it returns 0.0.` 과 함수 객체(vtable 0x150360850)를 단다. 호출 칸 0x141970100 은 렌더 인자의 엔티티(+0x38)가 있고 그 엔티티의 상태 비트 0x5a 가 켜져 있으면 1.0, 아니면 0.0 상수를 돌려준다.
- 상태 비트 0x5a 를 쓰는 곳은 일곱 함수의 짝 13곳이다. 각 함수는 엔티티를 그리기 전에 엔티티 +0x38d 바이트를 1 로 두고 비트 0x5a 를 켜며, 그린 뒤 두 값을 0 으로 되돌린다. 그 가운데 여섯은 UI 렌더러 쪽 문자열을 함께 쓴다: 0x14a51dae0, 0x14a528a60, 0x14a52d1d0 은 `variable.is_first_person`, `variable.is_using_vr`, `variable.player_x_rotation`, 0x14a527830 은 `#entity_id`, 0x14a53bdd0 은 `#include_entities`, `#include_players`, `#block_position`, 0x14e6357f0 은 `#item_id_aux`, `#armor_trim_material`, `minecraft:armor_stand`. 0x1479f70e0 은 문자열이 없어 종류를 정하지 못했다.
- 0x145ec7560 은 UI 쪽 엔티티 렌더 함수로, 엔티티 종류 0x13f 일 때 이 쿼리를 직접 계산해 결과를 자기 +0xf8 바이트에 둔다.
- 그래서 렌더 컨트롤러 조건이나 지오메트리 선택에 `query.is_in_ui` 를 쓰면 월드에서는 0, UI 렌더러가 그 엔티티를 그리는 동안에는 1 이다. 비트는 그리기 한 번이 끝나면 꺼지므로 같은 엔티티의 월드 그리기에는 남지 않는다.
- `query.camera_rotation` 도 같은 등록 함수에 있다. 본문은 0x141053f40 이고, UI 렌더러 안의 값은 NB-688 이다.
- 실측(jui70-kc3-6): 플레이어 엔티티에 `query.is_in_ui` 조건 컨트롤러(자홍 상자)와 `!query.is_in_ui && !variable.is_first_person` 조건 컨트롤러(시안 상자)를 더하자 일시 정지 화면의 `paper_doll_renderer` 인형 위에 시안 상자가 그려졌다. 바닐라 인형은 `use_live_player` 가 없어 비트를 켜지 않는 길로 그려지기 때문이다. `use_live_player: true` 를 준 실측(jui70-kd5-1)은 자홍이었다(NB-680).

## NB-680 어느 custom 렌더러가 `query.is_in_ui` 를 1 로 두는가
- 함수: 0x145e45510 (컨트롤 생성, custom 분기의 렌더러 이름 비교), 0x14a528a60, 0x14a51dae0, 0x14a527830 (그리기), 0x14a52f0b0 (paper doll 생성자), 0x14a533d80, 0x14a52fd40 (paper doll 그리기), 0x14a52d1d0, 0x14a52d050 (paper doll 의 두 그리기 길)
- 확신도: 높음 (이름 비교, 만드는 객체의 vtable, 그리기 칸, 비트를 켜는 짝을 모두 읽음)

| `renderer` | 만드는 객체의 vtable | 그리기 | 비트 0x5a |
| --- | --- | --- | --- |
| `live_player_renderer` | 0x150681c30 | 0x14a528a60 | 켬 |
| `hud_player_renderer` | 0x150681910 | 0x14a51dae0 | 켬 |
| `live_horse_renderer` | 0x150681ba0 | 0x14a527830 | 켬 |
| `paper_doll_renderer`, `use_live_player: true` | 0x150681ff0 | 0x14a52d1d0 | 켬 |
| `paper_doll_renderer`, `use_live_player` 없음 또는 false | 0x150681ff0 | 0x14a52d050 | 켜지 않음 |

- paper doll 은 속성 `use_live_player`(NB-350, 기본 false)를 객체 +0x1a 에 두고 그리기 0x14a52fd40 에서 이 값으로 길을 고른다. 참이면 실제 플레이어 엔티티를 비트를 켠 채 그리고, 거짓이면 스킨 자료로 0x143075920, 0x143077730 을 불러 그리며 비트를 건드리지 않는다.
- 설치된 1.26.70.3 바닐라 UI 파일은 `use_live_player` 를 한 번도 쓰지 않는다. `live_player_renderer` 는 `inventory_screen.json` 과 `inventory_screen_pocket.json`, `hud_player_renderer` 는 `hud_screen.json`, `live_horse_renderer` 는 `horse_screen.json` 과 `horse_screen_pocket.json` 에 있다.
- 그래서 바닐라 인벤토리 인형, HUD 인형, 말 화면에서는 `query.is_in_ui` 가 1 이고, 일시 정지 화면 인형에서는 0 이다.
- `hud_player_renderer` 의 그리기는 객체 +0x10 의 남은 표시 시간이 0 이하이면 바로 돌아간다. 갱신 0x14a51d780 이 플레이어 상태 비트를 보고 이 값을 3.0 초나 0.35 초로 채우고, 조건이 없으면 지난 시간만큼 줄인다. 그래서 가만히 선 플레이어에서는 아무것도 그리지 않는다.
- 실측(jui70-kd5-1, 상자는 kc3-6 과 같음): `use_live_player: true` 를 준 `paper_doll_renderer` 는 HUD 에서도, 이 속성 하나만 더한 바닐라 일시 정지 인형에서도 자홍 상자를 그렸다. 같은 일시 정지 인형이 이 속성 없이는 시안이었다(kc3-6). 같은 때 월드 3인칭 플레이어는 시안이었다. 표의 paper doll 두 줄은 실측과 맞는다.
- 실측(jui70-kd5-4, 같은 상자): 서바이벌 인벤토리의 바닐라 인형(`live_player_renderer`)은 자홍 상자를 그렸다. `hud_player_renderer` 는 kit 것도 바닐라 HUD 것도 가만히 서 있을 때는 없고, 웅크리는 동안 나타나 자홍 상자를 그렸다. 시안 상자는 어디에도 없었다. 표의 이 두 줄과 표시 시간 조건은 실측과 맞는다.
- jui70-kd5-1 의 HUD 에서 `live_player_renderer` 와 `use_live_player` 없는 `paper_doll_renderer` 는 인형이 그려지지 않았다. 앞의 것은 실효 레이어 207 이 그리기 깊이 범위를 넘고(NB-687), 뒤의 것은 그릴 스킨이 없다(NB-688).
- `live_horse_renderer` 는 bag 의 `#entity_id` 를 문자열로 읽어 10진 고유 ID 로 바꾸고, 그 엔티티를 찾아 몹 표시(+0x240 비트 1)가 있을 때만 그린다.
- 실측(jui70-kd6-2): 바닐라 말 화면의 말 인형 위에는 `query.is_in_ui` 조건의 자홍 상자, 월드의 같은 말 위에는 `!query.is_in_ui` 조건의 시안 상자가 그려졌다. 실측(jui70-kd6-1): HUD 에 둔 `live_horse_renderer` 에 타이틀로 받은 플레이어의 `entity.id` 문자열을 `#entity_id` 로 주자 플레이어가 그려지고 `query.is_in_ui` 조건의 상자가 나왔다. 표의 `live_horse_renderer` 줄은 실측과 맞는다.

## NB-681 파티클 빌보드의 크기, uv, facing_camera_mode 읽기
- 함수: 0x14386cf00 (파티클 컴포넌트 등록), 0x14c444ee0 (`minecraft:particle_appearance_billboard` 읽기), 0x14386f2d0 (배열 항목 읽기), 0x14385ecf0 (모드 이름 표)
- 확신도: 높음 (키 이름, 항목 형식, 모드 표), 낮음 (실행 중 uv 를 어디서 다시 계산하는지는 찾지 못함)

- 읽는 키는 `size`(2개), `facing_camera_mode`(없으면 `lookat_xyz`), `direction`, `uv` 다. `uv` 안에서는 `texture_width`, `texture_height`(정수, 1 이상), `uv`(2개), `uv_size`(2개, 기본 1), `flipbook` 을 읽고 텍스처 크기의 역수를 저장한다.
- 배열 항목은 수이거나 Molang 문자열이다. 그 밖이면 `array field is not a number or a Molang expression` 이다. 그래서 `"uv": ["variable.glyph * 64", 0]` 은 형식에 맞고, 텍스처 크기를 픽셀 수로 적으면 uv 값도 픽셀 단위다.
- 모드 표: `rotate_xyz`, `rotate_y`, `lookat_xyz`, `lookat_y`, `lookat_direction`, `direction_x`, `direction_y`, `direction_z`, `emitter_transform_xy`, `emitter_transform_xz` 와 그 뒤 하나. 표에 없는 이름은 `Particle effect has invalid 'face_camera_mode' setting` 을 쓰고 `rotate_y` 로 처리한다.
- 실측(jui70-kd5-2): 256 x 64 아틀라스에 `"uv": ["variable.glyph * 64", 0]`, `uv_size` [64, 64] 를 준 파티클은 `variable.glyph` 0..3 마다 다른 칸을 그렸다. `lookat_xyz` 는 앞, 옆, 대각선 카메라에서 모두 카메라를 향했고, `emitter_transform_xy` 는 월드 XY 평면에 고정되어 옆에서는 보이지 않고 -z 쪽에서 보면 좌우가 뒤집혔다.
- `lookat_xyz` 는 화면 평면이 아니라 카메라 위치를 향한다. 그래서 가까이에서 보면 화면 가장자리의 칸이 원근으로 조금 기울어 보인다(같은 실측의 앞 사진).

## NB-682 파티클 재질 이름
- 함수: 0x143852ba0 (`basic_render_parameters` 읽기), 0x143824a70 (`particles_opaque`, `particles_alpha`, `particles_blend` 찾기)
- 확신도: 높음 (이름과 오류 글, 설치된 재질 파일)

- `description.basic_render_parameters` 의 `material` 과 `texture` 는 모두 있어야 한다. 없으면 `particle has no material!`, `particle has no texture!`, 재질 이름이 없으면 `Unable to find a material ...` 이다.
- 설치본 `vanilla/materials/particles.material` 에서 `particles_alpha` 는 `ALPHA_TEST` 와 `DisableAlphaWrite` 를 쓰므로 픽셀을 버리거나 그대로 그린다(컷아웃). `particles_blend` 는 `Blending`, `DisableCulling`, `DisableDepthWrite` 를 쓰므로 반투명으로 섞인다. `particles_add` 는 `particles_blend` 를 이어받아 더하기로 섞고, `particles_opaque` 는 둘 다 쓰지 않는다.
- 실측(jui70-kd5-2): 흰 칸의 알파 0.3 과 0.8 을 `particles_blend` 는 배경과 섞어 그렸고, `particles_alpha` 는 0.3 쪽을 그리지 않고 0.8 쪽을 불투명한 흰색으로 그렸다. 버리는 경계값은 재지 않았다.

## NB-683 spawnParticle 은 부를 때마다 패킷 하나를 보낸다
- 함수: 0x14cd65610 (`Player.spawnParticle`, 등록 0x14cd12ea0), 0x14ccc9e80 (`Dimension.spawnParticle`, 등록 0x14cc72d50), 0x146af3d10, 0x146aef960 (SpawnParticleEffectPacket 만들기)
- 확신도: 높음 (만드는 패킷, 대상 인자의 차이), 중간 (차원 쪽 받는 사람의 범위. 보내는 함수 안은 따라가지 않았다)

- 두 함수 모두 호출 한 번에 SpawnParticleEffectPacket 하나를 만든다. 개수나 묶음 인자는 없다.
- `Player` 쪽은 그 플레이어의 식별자를 대상으로 넘겨 그 클라이언트에만 보낸다. `Dimension` 쪽은 차원의 보내기 객체(차원의 가상 칸 +0xa40)로 보내고 플레이어를 넘기지 않는다.
- 실측(jui70-kd5-2): 두 함수로 뿌린 파티클이 모두 그 플레이어의 화면에 그려졌다. 다른 플레이어에게 보이는지와 패킷 수는 재지 않았다.

## NB-684 개발 팩 폴더 이름과 검사 함수
- 함수: 0x142ed8a80 (이름 초기화), 0x1415fb120, 0x1416041a0 (팩 폴더 검사), 0x1419ed080, 0x1419ed140 (이름 돌려주기)
- 확신도: 높음 (이름과 쓰는 함수), 낮음 (부르는 때. 두 검사 함수는 가상 함수 표로만 불려 부르는 쪽을 찾지 못함)

- `development_resource_packs` 와 `development_behavior_packs` 는 시작 때 전역 문자열 두 개(0x1539dfa18, 0x1539dfa38)가 된다. 검사 함수 둘은 같은 사용자 폴더 아래에서 `resource_packs`, `behavior_packs` 와 함께 이 두 폴더 경로를 만든다.
- 이 검사가 시작 때만 돌거나 나중에도 다시 도는지는 찾지 못했다.

## NB-685 마우스 버튼은 현재 상태를 읽어 앞 상태와 비교한다
- 함수: 0x1408bed40 (입력 장치 갱신, 가상 함수 표 칸 0x15026de40), 0x1408b3510 (GameInput 시작과 장치 등록)
- 확신도: 높음 (읽는 방식과 비교), 중간 (짧은 클릭이 사라진다는 결론은 여기서 나온 추론이며 DBG-35 실측과 맞음), 낮음 (갱신을 부르는 주기는 찾지 못함)

- 갱신 함수는 장치마다 GameInput 의 현재 읽기(`GetCurrentReading`, 가상 칸 +0x20)를 한 번 부른다. 종류 인자는 게임패드 0x40000, 키보드 0x10, 마우스 0x20 이다. 지난 읽기를 차례로 따라가는 호출은 GameInput 객체를 쓰는 이 구간(0x1408ac000..0x1408d0000)에 없다.
- 마우스는 이번 버튼 비트와 저장해 둔 앞 비트를 XOR 해서 달라진 비트마다 누름이나 뗌 이벤트 하나를 낸다. 같으면 버튼 이벤트가 없다.
- 그래서 두 갱신 사이에 누르고 뗀 클릭은 앞뒤 상태가 같아 이벤트가 생기지 않는다.

## NB-686 커뮤니티 자료에 나오는 이름과 설치본 대조
- 방법: 설치된 1.26.70.3 의 모든 `ui.brarchive` 에서 키와 값을 세고, 실행 파일 전체에서 문자열을 찾았다.
- 확신도: 높음 (문자열 있음과 없음), 중간 (문자열이 없으면 엔진이 읽지 않는다는 결론. 짧은 이름은 명령 안 즉시값으로 나뉘어 있을 수 있다)

| 이름 | 바닐라 UI 파일 | 실행 파일 |
| --- | --- | --- |
| `resolve_ancestor_scope` | 0회 | 있음. 바인딩 속성으로 읽음(NB-145) |
| `"type": "scroll_box"` | 0회 | 타입 표에 없음(NB-401). `scroll_box` 는 바닐라 컨트롤 이름이다 |
| `z_order` | 0회 | 없음 |
| `nine_slice_buttom`, `slider_range` | 0회 | 없음 |
| `place_holder_text` | 키로 0회 | `place_holder_text_hover_color` 안에서만 나옴 |

- 값 종류: `font_scale_factor` 135회 가운데 숫자 글자 그대로가 67회, `default_focus_precedence` 57회 가운데 32회이고 엔진은 각각 수와 정수로 읽는다(NB-413, NB-416). `grid_item_template` 112회는 모두 컨트롤 이름 문자열이고 엔진도 컨트롤 참조로 읽는다(NB-322). `factory` 90회는 모두 객체다.

## NB-687 실효 레이어가 100 이상이면 엔티티와 아이템 렌더러는 깊이 범위 밖에 그려진다
- 함수: 0x14a528a60 (`live_player_renderer` 그리기), 0x14641daf0 (UI 투영 행렬), 0x145ef0b00, 0x145ef1540 (아이템 아이콘 그리기), 0x14a522ef0 (`inventory_item_renderer` 가 아이콘 그리기를 부르는 칸), 0x14a51dae0 (`hud_player_renderer` 그리기), 0x14a527830 (`live_horse_renderer` 그리기)
- 확신도: 높음 (z 식과 투영 행렬, 97 과 102 의 실측), 중간 (정확히 99 와 100 사이가 경계라는 것은 두 값에서 계산한 것이고, 모델의 앞뒤 두께 때문에 경계 가까이에서는 일부만 잘릴 수 있다)

- `live_player_renderer` 는 인형을 z = (실효 레이어 + 1) x 10 - 1000 에 둔다. 아이템 아이콘도 같은 식을 쓴다. 실효 레이어는 조상의 `layer` 를 모두 더한 값이다(NB-611).
- UI 투영은 가까운 면 0, 먼 면 1000 인 직교 투영이고 카메라 변환은 없다. 그래서 z 가 -1000 에서 0 사이인 것만 보인다. 실효 레이어 99 의 z 가 0 이고, 100 부터는 0 보다 커서 잘린다. image 와 label 은 이 z 식을 쓰지 않아 높은 레이어에서도 보인다.
- `hud_player_renderer` 의 z 는 레이어와 상관없이 -50 이다. `paper_doll_renderer` 는 -500 부근에서 레이어 값만큼만 움직인다. `live_horse_renderer` 는 그리는 동안 자기 투영 행렬을 쓴다. 그래서 이 셋은 레이어 100 이상에서도 보인다.
- 실측(jui70-kd6-1, HUD, `ui_tree` 의 실효 레이어): `live_player_renderer` 와 `inventory_item_renderer` 는 97 에서 그려지고 102 에서 그려지지 않았다. `live_horse_renderer`, `hud_player_renderer`, `paper_doll_renderer` 는 207 에서도 그려졌다.
- 다른 실측과의 대조: jui70-kd5-1 의 `live_player_renderer` 는 실효 레이어 207 이라 z 가 1080 이고 그려지지 않았다. 같은 레이어의 `use_live_player: true` 인형(jui70-kd5-1)과 웅크리는 동안의 `hud_player_renderer`(jui70-kd5-4)는 그려졌다. jui70-kd5-4 의 바닐라 인벤토리 인형은 실효 레이어 18 이고 그려졌다. ANI-38 의 실측(94 까지 그려지고 99 부터 그려지지 않으며 `live_horse_renderer` 는 상관없음)도 이 식과 맞는다. 그 합에는 바닐라 쪽 조상이 빠져 있어 실효 값은 조금 더 크다.

## NB-688 UI 인형이 쓰는 스킨과 `query.camera_rotation` 값
- 함수: 0x14a52f0b0 (paper doll 생성자), 0x14a536ee0, 0x14a533eb0 (스킨 갱신), 0x14a52fd40 (paper doll 그리기), 0x141053f40 (`query.camera_rotation` 본문), 0x143630780 (회전 값 보간), 0x14362fef0 (UI 렌더러의 렌더 문맥), 0x145ed1f90 (`DataDrivenRenderer` 그리기), 0x142fbf730 (애니메이션과 모델 적용), 0x1411eb1e0 (프레임 번호 0x1539e0170 올리기)
- 확신도: 높음 (스킨 속성과 바로 돌아가는 조건, 쿼리의 인자와 읽는 컴포넌트, 프레임 번호 비교, 아래 실측), 중간 (쿼리가 고르는 엔티티가 카메라를 가진 플레이어라는 것, 같은 프레임의 첫 그리기가 값을 정한다는 것은 코드와 실측을 이은 결론)

- paper doll 의 `use_selected_skin` 은 기본 true, `use_skin_by_name` 과 `use_live_player` 는 기본 false 다. `use_live_player` 가 꺼져 있고 `use_selected_skin` 이 false 이면 bag 의 `#skin_idx`(기본 -1)로 스킨을 찾고, 찾지 못하면 스킨을 비운다. 그리기는 `use_live_player` 와 `use_skin_by_name` 이 꺼져 있고 스킨이 비어 있으면 바로 돌아간다. 로그는 없다.
- jui70-kd5-1 의 인형은 `use_selected_skin: false` 였고 HUD 에는 `#skin_idx` 를 주는 곳이 없어 이 길로 끝났다. 실측(jui70-kd6-1): 같은 인형에서 `use_selected_skin: false` 만 빼면 HUD 에서도 고른 스킨의 인형과 `!query.is_in_ui` 조건의 시안 상자가 그려졌고, `use_selected_skin: false` 를 주면 아무것도 그려지지 않았다.
- `query.camera_rotation` 은 인자 하나를 받아 0 이면 x, 1 이면 y 회전을 준다. 그 밖이면 content log 에 `query.camera_rotation requires a single argument for which camera rotation axis you would like (0 for x, 1 for y).` 를 쓰고 0 이다. 렌더 문맥이 없어도 0 이다.
- 값은 그리는 엔티티가 아니라 렌더 문맥의 클라이언트가 주는 엔티티의 회전 컴포넌트(+0x258)에서 온다. 이전 값과 지금 값을 렌더 시점으로 보간하고, 앞에서 보는 3인칭이면 뒤집고, 자는 중이면 침대 방향을 쓴다. UI 렌더러도 같은 모양의 문맥을 만든다.
- `live_player_renderer` 와 `use_live_player: true` 인 `paper_doll_renderer` 는 그리는 동안 플레이어의 이 회전 컴포넌트를 자기 값(커서를 보는 각도나 정한 각도)으로 바꾸고 끝나면 되돌린다. 그래서 이 두 인형이 애니메이션을 계산하면 `query.camera_rotation` 은 카메라 값이 아니다. `live_horse_renderer` 는 그리는 엔티티의 컴포넌트를 바꾸므로 플레이어 자신을 그릴 때도 같다.
- `hud_player_renderer` 는 플레이어의 몸과 머리 회전만 바꾸고 이 컴포넌트는 그대로 둔다. 그래서 카메라 값을 읽는다. `live_horse_renderer` 로 플레이어가 아닌 엔티티를 그릴 때도 같을 것으로 보지만 재지 않았다.
- 뼈 애니메이션은 엔티티마다 한 프레임에 한 번만 계산된다. 애니메이션 컴포넌트는 마지막으로 계산한 프레임 번호를 +0x378 에 두고, 전역 프레임 번호보다 작을 때만 다시 계산한다. 렌더 문맥의 표시 바이트 하나가 켜져 있으면 다시 계산하지만, UI 렌더러가 이 바이트를 켜는지는 읽지 않았다. 그래서 같은 프레임에 같은 엔티티를 여러 번 그리면 첫 그리기가 정한 뼈 값을 나머지가 함께 쓴다. render controller 조건은 여기에 들지 않고 그릴 때마다 계산된다(`query.is_in_ui` 가 인형마다 다르게 나온 실측과 맞음).
- 실측(jui70-kd6-1, 뼈 회전 `[query.camera_rotation(0), query.camera_rotation(1), 0]`, 1인칭): 가만히 서 있을 때 `live_player_renderer`, `use_live_player: true` 인형, 플레이어를 그린 `live_horse_renderer` 의 상자는 yaw 0, 90, 180, -90 과 pitch 60 에서 모두 같은 면을 보였다. 웅크려 바닐라 HUD 인형과 kit 의 `hud_player_renderer` 가 함께 그려지는 동안에는 yaw 0 과 90 에서 다른 면을 보였고, 앞의 세 인형도 함께 바뀌었다. 바닐라 HUD 인형이 먼저 그려져 카메라 값으로 계산한 뼈를 나머지가 쓴 것으로 읽힌다.
- `use_live_player` 없는 `paper_doll_renderer` 는 플레이어의 회전 컴포넌트를 건드리지 않는다. 같은 실측에서 이 인형의 상자는 pitch 60 에서 기울었고, 웅크리는 것과 상관없었다. 면마다 색이 다른 상자로 잰 jui70-kn-15 에서는 yaw 도 따라 돌았다.

## NB-689 게임 화면 자료는 facet 이 아니라 engine query 로 등록된다
- 함수: 0x1414fda10 (query 목록 등록), 0x14156c6a0 (query 하나 등록), 0x14157d310, 0x14157d430 (`vanilla.gameplay.furnace`), 0x14ef11340, 0x14eef7e40 (facet `vanilla.screenTechStack`, `vanilla.resourcePackOverrides`), 0x1471f0c70
- 확신도: 높음 (등록 함수와 이름, 설치된 번들의 구독 방식, 구독 실측), 낮음 (화로 query 의 값을 채우는 코드는 읽지 않았다)

- `vanilla.gameplay.furnace` 는 `vanillaGameplayContainerItemQuery` 같은 이름들과 같은 등록 함수를 쓴다. 조건 없이 등록되고 인자가 없으며, 값은 `litProgress` 와 `burnProgress` 둘이다. facet 이름 `vanilla.screenTechStack` 은 이 등록 함수를 거치지 않는다.
- query 는 `engine.trigger("query:subscribe/<이름>", <id>, ...인자)` 로 구독하고 `query:subscribed/<id>`, `query:updated/<id>` 로 값을 받으며 `engine.trigger("query:unsubscribe", <id>)` 로 끝낸다. 설치된 `gameplay` 번들이 쓰는 형식이고, 번들의 id 는 숫자다.
- 실측(jui70-kd6-3): 화로를 닫은 때와 `furnace_screen` 을 연 때(연료가 타는 중) 모두 `vanilla.gameplay.furnace` 와 `vanillaGameplayIsLocalPlayerAliveQuery` 를 facet 으로 요청하면 `activate-facet-not-found` 였다. 같은 이름을 문자열 id 로 query 구독하자 둘 다 답이 없었다.
- 실측(jui70-kd6-4, 숫자 id): 두 query 모두 `subscribed` 로 답했다. `vanillaGameplayIsLocalPlayerAliveQuery` 는 `isAlive` true, `vanilla.gameplay.furnace` 는 `litProgress` 0 과 `burnProgress` 0 이다. 연료가 타는 화로의 JSON UI 화면(`furnace_screen`)을 연 4초 동안에도 화로 값은 0, 0 이었고 `updated` 는 오지 않았다. 이 값을 채우는 코드는 읽지 않아 까닭은 모른다.
- 실행 파일에서 `vanillaGameplay` 로 시작하는 이름은 31개다. 컨테이너 `vanillaGameplayContainerItemQuery`, `vanillaGameplayContainerSizeQuery`, 사망 `vanillaGameplayPlayerDeathInfoQuery`, 리스폰 `vanillaGameplayImmediateRespawnQuery`, 침대 `vanillaGameplayBedtimeQuery` 가 있다. 좌표를 주는 이름은 없다.
- 설치된 `gameplay` 번들 셋은 `vanilla.gameplay.furnace` 를 쓰지 않는다.

## NB-453 채팅 줄 글은 요청 JSON 의 `#text` 로 가고, `#chat_text` 이름은 실행 파일에 없다
- 함수: 0x14677c550 (채팅 줄 요청), 0x1477077b0 (요청 JSON 채우기), 0x14646f2d0 (이름으로 팩토리 찾기, NB-762), 0x145ea76e0 (FactoryComponent::create, NB-761)
- 확신도: 높음 (요청 키와 이름 부재), 낮음 (`#text` 가 만든 컨트롤에 닿는 길)

- 0x14677c550 은 요청 JSON 에 `name: "chat_grid_item"`, `control_id: "chat_item"`, `$chat_item_lifetime` 을 넣고, 0x1477077b0 을 불러 `$chat_text_color`, `$chat_background_opacity` 같은 변수와 함께 메시지에서 만든 글을 키 `#text`(0x1507f82d9) 로 넣은 뒤 `chat_item_factory` 로 요청한다.
- `#chat_text` 와 `chat_text_grid` 는 실행 파일에 문자열(널 끝 문자열, 8바이트 즉시값 조각 `#chat_te`, `chat_tex` 포함)로도, FNV-1a 32 비트나 64 비트 해시 즉시값으로도 없다. 비교 대상인 `#title_text` 의 FNV-1a 32 해시는 함수 8곳 이상에 있다. 그래서 1.26.70.3 엔진에는 `chat_text_grid` 컬렉션에서 `#chat_text` 를 채우는 코드가 없는 것으로 읽힌다.
- NB-761 의 생성은 요청에서 `$` 로 시작하는 키만 정의 변수로 옮긴다. 요청의 `#text` 가 만든 컨트롤의 속성 묶음에 들어가는 길은 이번에 찾지 못했다.
- 실측(jui70-kd-2): `chat_item_factory` 를 가진 내 세로 스택(`max_children_size` 3)의 항목을 라벨 하나로 두고, 바닐라 1.26.50 `chat_label` 과 같은 collection 바인딩(`#chat_text` 를 `#text` 로, `chat_text_grid`, once)과 view 바인딩 `(('%.3s' * #text) = 'kd:')` 를 `#visible` 로 주었다. 결과는 자식 3개(개수 한도는 NB-761 대로)였지만 세 줄 모두 보이고 글이 비었다. 글이 빈 것은 위 부재로 설명된다. `#text` 가 비었다면 view 식은 거짓이어야 하는데 세 줄이 보였으므로, 속성 묶음에 없는 `#text` 로 view 식을 계산할 때 `#visible` 을 쓰지 않는 것으로 보이나 코드로 확인하지 않았다.

## NB-351 `button.menu_cancel` 을 받는 화면 처리기는 없다
- 함수: 입력 이름 표를 만드는 곳 0x14145a8c0, 0x14147deb0 (그 밖 `button.menu_cancel` 문자열 참조 0x1413bdc10, 0x1413c7da0, 0x1414705f0, 0x141481a30, 0x1414864f0), `button.menu_exit` 해시 0x06f20107 을 쓰는 함수 23곳(0x143a11890 등)
- 확신도: 높음 (해시와 문자열 참조 전체 검색), 중간 (0x14145a8c0 과 0x14147deb0 이 키보드와 게임패드 표라는 것은 함께 나오는 이름으로 판단)

- `button.menu_cancel` 의 FNV-1a 32 해시 0xf9fbc001 은 실행 파일 어디에도 즉시값으로 없다. 문자열 `button.menu_cancel` 을 쓰는 곳 11곳은 모두 0x1413bd000..0x141487000 의 입력 이름 표 함수이고, 같은 함수들이 `button.menu_ok`, `button.menu_up`, `button.controller_select`, `button.pause` 같은 이름을 함께 넣는다. 그래서 Esc 와 게임패드 B 같은 취소 입력은 `button.menu_cancel` 버튼 입력으로 화면에 들어오지만, 그 ID 로 처리기를 등록한 화면 컨트롤러는 없다(NB-921 의 표에 없음).
- `button.menu_exit` 의 해시 0x06f20107 은 화면 컨트롤러 함수 23곳에 즉시값으로 있다. 바닐라 화면은 `button.menu_cancel` 을 `button.menu_exit`(또는 `button.try_menu_exit`)로 보내는 `button_mappings` 로 닫힌다(`server_form.json` 의 `third_party_server_screen`, `inventory_screen.json` 의 `inventory_screen_base`).
- 그래서 화면의 `button_mappings` 를 이 매핑 없이 다시 선언하면 Esc 와 B 로는 그 화면이 닫히지 않는다. 다른 매핑(인벤토리의 `button.menu_inventory_cancel` 같은 것)이나 화면 안의 닫기 버튼, 엔진이 화면을 빼는 경로는 그대로다. Android 뒤로가기도 같은 이름으로 들어온다(NB-656).
- 실측 jui70-kc6-1, kc6-2 (로컬 월드 ActionForm): `third_party_server_screen` 의 `button_mappings` 를 `[]` 로 두자 Esc 뒤에도 폼이 남았고 X, 폼 버튼, `closeAllForms` 는 폼을 닫았다. 같은 화면에서 두 번째 팩토리에 둔 `input_panel` 의 `global` 매핑은 보일 때 Esc 로 폼을 닫았고, `#visible` 로 숨었을 때는 닫지 않았다.

## NB-656 Android 뒤로가기는 `button.menu_cancel` 로 들어온다
- 함수(Android 1.26.52.3 `libminecraftpe.so`, 주소는 파일 주소 + 0x100000): JNI `nativeBackPressed` 0x862e618, `nativeKeyHandler` 0x862fdd8, 그 안의 작업 0x863a970, 0x86381dc, 큐에 넣기 0x1160ad38, `DeviceButtonMapper` 의 매핑 싣기 0x1160a878 과 틱 0x1160aa28, `ClientInputMappingFactory` 슬롯 5 0xa11c504. Windows 1.26.70.3: 0x1413bdc10
- 확신도: 높음 (큐, 번호 0, 이름. Android 1.26.52.3), 중간 (Android 1.26.70.3 도 같다는 것. 그 버전의 Android 파일은 보지 않았다)

- `nativeBackPressed` 와 `nativeKeyHandler`(키 코드 4, 뗌, 마우스나 스타일러스로 보이는 입력 원천 0x2002, 0x20004 제외)는 게임 스레드에 작업을 넘기고, 그 작업은 장치 버튼 큐에 번호 0 의 누름과 뗌을 잇따라 넣는다.
- `DeviceButtonMapper` 는 현재 입력 매핑의 {버튼 이름, 장치 버튼 번호} 목록을 번호로 찾는 표에 싣고, 틱마다 큐의 번호를 찾아 그 이름의 해시로 버튼 이벤트를 낸다. 키보드와 게임패드 표를 거치지 않는다.
- `ClientInputMappingFactory` 의 장치 버튼 목록은 `{"button.menu_cancel", 0}` 하나다. 파생 클래스 `VanillaClientInputMappingFactory` 도 같은 함수를 쓴다. 목록을 입력 매핑에 옮겨 담는 가상 호출은 찾지 못했고, 항목 모양(이름 문자열과 +0x18 의 정수, 크기 0x20)과 번호가 같은 것으로 이었다.
- Windows 1.26.70.3 의 같은 종류 함수 0x1413bdc10 도 `{"button.menu_cancel", 0}` 하나를 돌려준다.
- 그래서 `button.menu_cancel` 매핑을 끊은 화면(NB-351)은 Android 뒤로가기로도 닫히지 않는다. Android 기기에서 재지는 않았다.

## 남은 것

- NB-930 Windows 클라이언트가 돌려주는 플랫폼 종류, 0x147961630 의 셋째 인자 배수, 0x141c1bf10 이 돌려주는 값의 뜻.
- NB-938 팩 객체 +0x98, +0x99 를 켜는 코드와 어떤 팩(설치 폴더 내장, 마켓플레이스, 세계 템플릿)에서 켜지는지.
- NB-920 view scope 가 비교하는 화면 ID 여섯 개의 이름과 0x146433800, 0x146432ee0 의 동작.
- NB-921 의 0x94ab6e60 이 어떤 버튼 ID 인지.
- NB-925 의 `inline_modal` 예외 실측. 이 예외는 휠과 게임패드 스틱 입력에만 걸리는데 측정 도구의 휠 메시지가 게임에 닿지 않아(kb4r-7) 자동으로는 재지 못한다.
- NB-926 사각형 목록을 받는 바깥 코드.
- NB-927 `event_type` 문자열의 쓰임, 볼륨 0 요청을 소리 엔진이 어떻게 처리하는지.
- NB-928 `focus_border` 에서 가져가는 정확한 속성 이름.
- NB-950 상태 기계의 상태 번호 전부의 뜻. 상태 9(`button.drop_all`, `button.cursor_drop_all` 쪽)의 조건과 동작은 읽지 않았다.
- NB-953 컨트롤러 +0xc04 값(2, 3)의 뜻과, 커서에 아이템이 들려 있을 때 `button.slot_N` 의 원천이 커서 아이템이 되는 길. 코드에서는 기록 칸 +0xfb8 이 차 있으면 동작하지 않는 것만 보았다.
- NB-955 터치 입력이 화면 스택 순회를 쓰는지. 모바일에서 `always_accepts_input` HUD 버튼이 터치되지 않은 실측(INP-16)은 설명하지 못했다.
- INP-46: 1.26.65.1 서버 메뉴 창에서 버린 뒤 이름이 돌아오지 않은 원인(1.26.70.3 플레이어 인벤토리에서는 재현되지 않음, NB-652)과, 버리기마다 창이 약 120 ms 그려지지 않는 원인. 버리기 동작(NB-951)에서 화면을 숨기는 코드는 찾지 못했다.
- NB-959 `pack://` 요청을 푸는 함수와, 그 길이 신뢰하지 않는 서버 팩을 쓰는지(ALT-12 실측).
- NB-688 `use_live_player` 없는 인형의 yaw 와, `live_horse_renderer` 로 다른 엔티티를 그릴 때의 `query.camera_rotation` 실측. 애니메이션을 다시 계산하게 하는 표시 바이트를 켜는 곳.
- NB-689 `vanilla.gameplay.furnace` query 의 값을 채우는 곳. JSON UI 화로 화면에서는 0 에서 바뀌지 않았다.
- NB-681 파티클 uv 식을 실행 중 다시 계산하는 곳. NB-683 차원 쪽 보내기의 받는 사람 범위. NB-684 개발 팩 폴더 검사를 부르는 때. NB-685 입력 갱신을 부르는 주기.
- NB-452 비트 0x5a 를 켜는 0x14a53bdd0, 0x14e6357f0, 0x1479f70e0 이 어느 렌더러인지.
- NB-453 요청의 `#text` 가 만든 채팅 항목에 닿는 길과, 1.26.70.3 바닐라 `chat_label` 이 무엇을 바인딩하는지. 바인딩 값이 속성 묶음에 없을 때 view 식이 `#visible` 을 쓰는지.
- PAT-01 의 서버 폼 부분과 PAT-13 의 hover 겹침은 HUD kit 로 잴 수 없다(서버 폼 요청이 없고, HUD 는 입력을 받지 않는다).
- PAT-14 의 내구도 막대를 두 바인딩으로 나눈 꼴은 HUD 에서만 쟀다(jui70-kc6-5). 서버 폼 칸에서는 재지 않았다.

## 실측 제안

- S1 view scope: 서버 액션 폼 버튼 템플릿의 `button.menu_select` 매핑에 `"scope": "view"` 를 준다. NB-920 대로면 눌러도 폼이 답하지 않고 닫히지 않는다. 같은 버튼에 scope 를 주지 않으면 답한다.
- S2 입력 글 위치: `common.text_edit_box` 를 쓰는 화면에 라벨 하나를 두고 view 바인딩 `source_control_name` 을 (a) 입력창 컨트롤 이름, (b) 라벨 자식 이름(`$text_edit_text_control` 를 고유 이름으로 바꾼 값)으로 두고 `#item_name` 을 `#text` 로 읽는다. NB-922 대로면 (b) 만 입력 글을 보인다.
- S3 클릭 소리: 버튼 셋에 `sound_volume: 0`, `sound_name: ""`, `$pressed_button_name: "button.df_noop"` 을 각각 준다. NB-927 대로면 앞 둘은 소리가 없고 셋째는 소리가 난다.
- 레시피 규칙의 kit 은 `golden-measure/cases/kd-1.mjs`(PAT-03, 05, 06, 11, 12, 13, 14) 와 `kd-2.mjs`(PAT-08, 09, steps 로 `/title`, `/tellraw`) 다. 사례별 코드 예상은 같은 이름의 `.expect.md` 에 있다. kd-pat05-cut 은 빼기 결과의 다시 분류(17 NB-737)를 가른다: 번호 칸이 숫자로 시작하면 나머지가 정수가 되어 제목 칸이 비어야 한다.
- S4 GUI 배율: 창 클라이언트 영역을 1280 x 720 으로 두고 GUI 배율 오프셋 0 에서 화면 루트 크기를 읽는다. NB-930 대로면 640 x 360(플랫폼 종류 0) 또는 427 x 240(320 x 210 기준)이다. 1920 x 1009 는 480 x 253 이어야 한다.
- S5 hover 기록 없이 핫바 교환: 상자 칸 버튼 둘에 `button.menu_select` 를 `button.slot_1` 로 보내는 매핑을 주고, 하나에만 `button.container_slot_hovered` pressed 매핑을 준다. NB-953 대로면 매핑이 있는 버튼만 요청을 보내고, 없는 버튼은 아무 요청도 없다.
- S6 같은 칸 버튼 사이의 틈: 같은 `#collection_index` 버튼 둘(`button.slot_1`, `button.slot_2`)을 붙여 두고, 화면 컨트롤 순서를 (a) 왼쪽 먼저, (b) 오른쪽 먼저로 바꿔 왼쪽에서 오른쪽으로 옮겨 누른다. NB-953 대로면 뒤에 처리되는 쪽이 옮겨 온 버튼일 때만 누름이 사라진다.
- S7 빠른 이동과 빈자리: 인벤토리 36칸 가운데 1칸만 비우고 `button.container_auto_place` 로 16개 묶음을 누른다. NB-952 대로면 요청이 가고 그 칸(또는 같은 아이템 묶음)으로 옮겨진다. 0칸이면 요청이 없다.
- S8 취소 매핑 없는 화면: 인벤토리의 `button_mappings` 에서 `button.menu_cancel` 매핑만 뺀다. NB-351 대로면 Esc 로 닫히지 않고 인벤토리 키로는 닫힌다. kit kb-5 에 있다.
