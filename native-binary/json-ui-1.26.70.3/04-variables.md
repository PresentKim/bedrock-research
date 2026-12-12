# 04. 변수와 식

대상: Minecraft Bedrock Windows 1.26.70.3. 바닐라 비교 파일은 bedrock-samples 1.26.50.4 판이다.

## NB-230 `$` 변수 찾는 순서

- 함수: 0x140da28a0
- 호출: 0x140dae750 (속성 읽기), 0x140db12c0 (값 풀기), 0x140da8b00 (식 토큰)
- 확신도: 높음

동작:

- 이름이 비었거나 `$` 로 시작하지 않으면 바로 null.
- 찾는 순서:
  1. 현재 정의의 지역 변수 객체에서 `$이름`.
  2. 변수 범위 스택을 맨 위(가장 안쪽)부터 맨 아래(가장 바깥)까지 `$이름`.
  3. 현재 정의의 지역 변수 객체에서 `$이름|default`.
  4. 변수 범위 스택을 맨 위부터 맨 아래까지 `$이름|default`.
- 처음 null 이 아닌 값을 돌려준다. `|default` 는 모든 범위에서 원래 이름을 못 찾았을 때만 쓰인다. 가까운 범위의 `|default` 보다 먼 범위의 진짜 값이 이긴다.
- 넷 다 실패하면 `Expected variable not found in ancestor tree: '%s'` 를 남기고 null. `%s` 는 `$` 가 붙은 이름이다. 로그 인자는 (1, 2, 0x21) 이다(다른 JSON UI 파싱 오류의 3 과 다름).
- 스택에는 조상 정의들의 지역 변수 객체가 쌓인다. 정의는 지역 변수가 비어 있지 않을 때만 자기 객체를 올리고(03 NB-208 4단계), 정의 객체가 사라질 때 내린다(0x140dac480).

## NB-231 `|default` 를 적는 법

- 함수: 0x140da28a0, 0x140db6a90
- 확신도: 높음

동작:

- `|default` 는 별도 문법이 아니라 변수 이름의 일부다. 정의에 `"$x|default": 값` 을 적으면 `$x` 가 어디에도 없을 때 그 값이 쓰인다.
- 정의 키 안의 `$토큰` 치환(0x140db6a90, NB-234)도 같은 순서로 `$토큰` 다음 `$토큰|default` 를 찾는다. 이쪽은 값이 문자열일 때만 받아들인다. 끝까지 못 찾으면 원래 토큰 글자를 그대로 둔다. 로그는 없다.

## NB-232 정의에 직접 적은 `$` 속성

- 함수: 0x140db0d90, 0x140deb0f0, 0x140dae750
- 확신도: 높음

동작:

- 정의를 만들 때 바탕 JSON 과 자기 JSON 의 멤버 중 `$` 로 시작하는 이름을 모두 지역 변수 객체에 넣는다.
- 값은 속성 읽기 규칙으로 얻는다. 자기 값이 바탕 값을 이긴다. 값이 `$다른변수` 이면 그 시점의 범위(부모 쪽)에서 한 번 푼다. 값이 `(` 로 시작하면 식 평가 대상이 될 수 있다(NB-236).
- 지역 변수 객체는 이 수집이 끝난 뒤에 범위 스택에 오르므로(NB-208 의 4 단계), 같은 정의에 함께 적은 다른 `$` 속성은 이 풀기와 식에서 보이지 않는다. 실측 jui70-kc-1: 한 정의에 `$n: "kc"` 와 `$f: "('x' + $n)"` 를 적으면 `$f` 는 `x` 이고 그 정의에서 `Expected variable not found in ancestor tree: '$n'` 이 남는다.
- 이 풀기가 식까지 계산하므로 지역 변수 객체에는 식의 결과가 들어가고, 그 변수를 다른 식에 쓰면 결과가 들어간다. 실측 jui70-km-1: `$e: "('a' + 'b')"` 일 때 `('x' + $e)` 는 `xab` 다. `$e` 가 같은 정의, 바깥 정의, 참조 지점, `|default` 어디에 있어도 같고, view 바인딩 식 `(#v + $e)` 와 `requires`, `ignored` 의 식에서도 같다.
- `variables` 처리(NB-233)는 이 뒤에 오므로, 같은 이름이면 조건을 통과한 `variables` 항목이 직접 적은 `$` 속성을 이긴다.
- `$` 로 시작하는 이름은 알 수 없는 속성 검사(03 NB-216)에 걸리지 않는다.

## NB-233 `variables` 와 `requires`

- 함수: 0x140dabe60 (배열 순회), 0x140db63f0 (항목 하나)
- 확신도: 높음 (조건 판정). 끝나지 않는 반복 항목은 중간

동작:

- `variables` 가 배열이면 객체 원소마다 처리한다. 객체 하나면 그 객체를 한 번 처리한다. 다른 타입은 무시한다.
- 항목의 `requires` 를 속성 값 풀기(0x140db12c0, 식 평가 켬)로 얻은 뒤 판정한다.

| 풀린 `requires` 값 | 결과 |
| --- | --- |
| 없음(null) | 적용 안 함 |
| bool true / false | true 만 적용 |
| 정수, 실수 | 0 이 아니면 적용 |
| 문자열 | 비어 있지 않으면 적용. 문자열 "false" 도 적용된다 |
| 빈 배열, 빈 객체 | 적용 안 함 |
| 비어 있지 않은 배열, 객체 | 적용 |

- `"requires": "$x"` 에서 `$x` 를 못 찾으면 NB-230 로그를 남기고, 풀기 함수가 원래 문자열 `$x` 를 돌려주므로 비어 있지 않은 문자열로 보아 적용된다.
- `"requires": "(not $x)"` 처럼 괄호로 감싼 식은 평가 결과(bool)로 판정한다.
- 적용 항목은 모든 멤버를 지역 변수 객체에 쓴다. `requires` 자신도 `requires` 라는 이름으로 들어간다.
- 멤버 값이 식이면 계산하지 않고 글자 그대로 쓴다. 실측 jui70-km-1: `variables` 항목의 `$e: "('a' + 'b')"` 는 `('x' + $e)` 에서 `x('a' + 'b')` 가 되고, `"text": "$e"` 처럼 혼자 쓰면 `ab` 가 된다.
- 배열의 모든 항목을 앞에서부터 본다. 첫 일치에서 멈추지 않는다. 조건을 통과한 항목이 여럿이면 뒤 항목이 같은 이름을 덮는다.
- 멤버 값이 `$` 로 시작하는 문자열이면 풀린 값이 다시 `$` 문자열이 아닐 때까지 반복해서 푼다. 못 찾은 변수는 풀기 함수가 원래 값을 그대로 돌려주므로, 코드대로라면 이 반복이 끝나지 않는다. 바닐라 1.26.50.4 의 `variables` 항목에는 `requires` 를 뺀 `$` 문자열 값이 하나도 없다. 실제로 멈추는지는 실측하지 않았다(중간).

## NB-234 정의 키 안의 `$` 치환

- 함수: 0x140dae840, 0x140db6a90
- 확신도: 높음

동작:

- controls 배열 원소의 키에서만 일어난다(03 NB-207). 최상위 정의 키는 치환하지 않는다.
- `$토큰` 을 범위 스택의 맨 위부터 찾아 문자열 값이면 바꾼다. 문자열이 아닌 값은 건너뛰고 다음 범위를 본다.
- 예: `"item@$template_ns.$template_name"` 형태가 동작하는 근거다.

## NB-235 값 풀기의 `__string`, `__rawtext`

- 함수: 0x140db12c0, 0x140dae750
- 확신도: 높음

동작:

- `$` 로 풀린 값이 객체이고 `"__string": true` 이면 그 객체의 `value` 멤버를 값으로 쓴다.
- 이때 `"__rawtext": true` 도 있으면 이후 식 평가를 하지 않는다. 문자열이 `(` 로 시작해도 식으로 보지 않는다.
- 이 객체를 누가 만드는지는 이 작업 범위에서 찾지 못했다.

## NB-236 식 토큰 나누기

- 함수: 0x140da8b00
- 함수: 0x140da1d10 (토큰 하나 분류)
- 확신도: 높음 (구분 글자 표). 중첩 괄호 처리 세부는 중간

동작:

- 속성 값이 `(` 로 시작하는 문자열일 때 식으로 다룬다. 끝 괄호 검사는 별도로 하지 않는다.
- 구분 글자: 공백, `(`, `)`, `*`, `+`, `-`, `/`, `<`, `=`, `>`.
- 따옴표: `"` 와 `'`. 같은 따옴표가 다시 나올 때까지 한 토큰이다. 문자열 끝까지 닫히지 않으면 `JSON UI parse failure: Unterminated string in expression: '%s'` 를 남기고 나누기를 멈춘다. `%s` 는 식 전체다.
- 토큰이 `$` 로 시작하면 바로 NB-230 으로 변수 값을 찾아 넣는다. 식 안에서 못 찾은 변수도 NB-230 로그를 남긴다.
- `(` 는 하위 식을 열고 `)` 는 닫는다. 하위 식은 평가 때 재귀로 계산한다.
- 연산자는 한 글자씩이다. `>=`, `<=`, `!=`, `==` 같은 두 글자 연산자는 없다.

## NB-237 토큰 종류와 리터럴

- 함수: 0x140da1d10
- 확신도: 높음

| 토큰 | 해석 |
| --- | --- |
| `and` | 이항 연산 1 |
| `or` | 이항 연산 2 |
| `not` | 단항 연산 10 |
| `>` `<` `=` | 비교 3, 4, 5 |
| `+` `-` | 6, 7 |
| `*` `/` | 8, 9 |
| `'...'` 또는 `"..."` | 문자열 리터럴(따옴표 제거) |
| 앞부분이 10진 정수로 읽히는 글자(`strtol`, 글자 전체가 아니어도 된다) | 정수 |
| 앞부분이 실수로 읽히는 글자 | 실수 |
| `true`, `false`, `yes`, `no`(대소문자 무관) | bool |
| `#` 로 시작하는 글자 | `#` 토큰(바인딩 이름 쪽으로 보이는 별도 종류). 정확히 `#` 한 글자면 `JSON UI parse failure: The # sign cannot be used without quotes around it` 로그 |
| 그 밖의 맨 글자 | 문자열 리터럴로 취급 |

- `and`, `or`, `not` 만 대소문자를 가린다. `AND` 는 문자열이 되지만 `True`, `YES` 는 bool 단어를 소문자로 바꿔 비교하므로 bool 이다. 분류 순서와 세부는 17 NB-724, 이 표와 다른 점은 17 NB-741.
- `%`, `!`, `&&`, `||` 는 연산자가 아니다.

## NB-238 우선순위와 평가

- 함수: 0x140da3550 (평가), 0x140da4e90 (연산 하나 적용)
- 확신도: 중간 (우선순위 수치는 높음, 줄이기 시점 세부는 중간)

우선순위(높을수록 먼저):

| 단계 | 연산 |
| --- | --- |
| 4 | `*` `/` |
| 3 | `+` `-` |
| 2 | `>` `<` `=` |
| 1 | `and` `or` |

- `and` 와 `or` 가 같은 단계다. 같은 단계는 왼쪽부터 묶는다. `a or b and c` 는 `(a or b) and c` 로 계산된다.
- `not`, 단항 `+`, 단항 `-` 는 식 맨 앞이나 다른 연산자 바로 뒤에서 단항으로 쓰이며 바로 뒤 값 하나에 먼저 붙는다. `not $a and $b` 는 `(not $a) and $b` 다.
- 끝까지 계산한 뒤 값이 정확히 하나 남지 않으면 `JSON UI parse failure: Invalid expression.` 을 남기고 결과는 null 이다. 이 경우 속성 읽기는 원래 적힌 문자열을 돌려준다(03 NB-209).
- 평가 결과는 그 식 글자를 키로 범위 스택 맨 위 객체에 써 넣지만, 읽는 쪽이 그 키를 먼저 찾지 않으므로 같은 식은 나올 때마다 다시 계산된다(17 NB-739, NB-741).

## NB-239 연산 의미

- 함수: 0x140da4e90
- 확신도: 중간

동작(코드에서 읽은 분기):

- `and`, `or`: 양쪽을 bool 로 바꿔 계산한다(0x140002190 규칙: 숫자 0 이 아니면 참, 문자열 비어 있지 않으면 참).
- `>` `<`: 양쪽이 문자열이면 문자열 비교, 숫자면 숫자 비교, bool 끼리면 bool 비교.
- `=`: 숫자끼리, bool 끼리, 문자열끼리 비교한다. 결과는 bool.
- `+`: 숫자끼리면 덧셈(둘 다 정수면 정수, 아니면 32비트 실수). 한쪽이 문자열이면 다른 쪽을 문자열로 바꿔 이어 붙인 뒤, 결과 문자열을 다시 토큰 분류(NB-237)에 넣는다. 그래서 이어 붙인 결과가 숫자 모양이면 숫자가 된다.
- `-`: 숫자끼리면 뺄셈. 문자열이면 왼쪽에서 오른쪽 문자열이 나오는 부분을 지운다.
- `*`: 숫자끼리면 곱셈. 왼쪽이 문자열인 경우의 처리는 끝까지 확인하지 못했다.
- `/`: 숫자끼리면 나눗셈(정수끼리는 정수 나눗셈). 양쪽이 문자열이면 왼쪽 안에 오른쪽이 겹치지 않게 몇 번 나오는지 센 정수.
- 실수 연산은 32비트 float 로 한다.

## NB-240 엔진이 넣는 변수

- 함수: 0x14150d100 (vtable 0x15033b6d0 에서 가리킴)
- 확신도: 높음 (이름 목록과 상수 값). 런타임 조회 값은 Windows 에서 실제 값을 정하지 못함

이 함수는 JSON 객체 하나를 null 로 비운 뒤 아래 이름을 bool(일부는 실수)로 채운다. 이 객체가 범위 스택의 어디에 놓이는지는 확인하지 못했다(남은 것).

이 실행 파일에서 상수로 박힌 값:

| 값 | 변수 |
| --- | --- |
| true | `$win10_edition`, `$supports_add_friend`, `$is_xboxlive_enabled`, `$is_publish`, `$test_infrastructure_disabled`, `$new_video_settings`, `$is_improve_input_response_platform_supported`, `$is_dynamic_textures_platform_supported` |
| false | `$build_platform_UWP`, `$is_holographic`, `$supports_hand_controllers`, `$gear_vr`, `$oculus_rift`, `$psvr`, `$is_living_room_mode`, `$is_reality_mode`, `$fire_tv`, `$is_windows_10_mobile`, `$pre_release`, `$beta_build`, `$is_settopbox`, `$is_win10_arm`, `$is_mobile_vr`, `$device_must_be_removed_for_xbl_signin`, `$built_with_ore_ui_docs_and_tests`, `$creator_build`, `$is_preview_app` |

계산되는 값(코드에 보이는 식):

| 변수 | 계산 |
| --- | --- |
| `$game_pad` `$mouse` `$touch` `$gamepad_and_mouse` | 현재 입력 방식 값이 각각 3, 1, 2, 5 인지 |
| `$desktop_screen` / `$pocket_screen` | 화면 종류 값이 0 인지 / 0 이 아닌지 |
| `$is_desktop` / `$is_console` | 장치 종류 값이 0 인지 / 2 인지 |
| `$is_ios` `$is_android` | OS 값이 2 / 1 인지 |
| `$apple_os` `$google_os` `$nx_os` `$is_ps4` | OS 값이 2 또는 3 / 1 또는 4 / 12 / 11 인지 |
| `$thirdpartyconsole` `$hide_xbox_live_icon` | OS 값이 11 또는 12 인지 |
| `$osx_edition` | 플랫폼 이름 문자열이 `osx` 인지 |
| `$pocket_edition` | 플랫폼 이름이 `ios`, `pocket`, `Android`, `ChromeOS` 중 하나인지 |
| `$education_edition` | 플랫폼 이름이 `edu` 인지 |
| `$is_chromebook` | 플랫폼 이름이 `ChromeOS` 인지 |
| `$is_ps5` | 플랫폼 이름이 `playstation_5` 로 보이는 값인지 |
| `$top_vertical_safezone_size` 외 세 방향 | 화면 안전 영역 크기(실수) |

런타임 조회(가상 호출 결과를 그대로 넣음, Windows 값은 정적으로 정하지 못함): `$store_disabled`, `$trial`, `$ms_platform`, `$microsoft_os`, `$disable_gamertag_controls`, `$console_edition`, `$world_archive_support`, `$file_picking_supported`, `$image_picking_not_supported`, `$can_quit`, `$can_splitscreen`, `$is_secondary_client`, `$multiplayer_requires_live_gold`, `$xbox_one`, `$is_pregame`, `$vibration_supported`, `$requires_xbl_signin_to_play`, `$supports_clipboard_set`, `$supports_share`, `$ignore_3rd_party_servers`, `$ignore_add_servers`, `$is_on_3p_server`, `$is_creative_enabled`, `$is_multiplayer_enabled`, `$is_packs_enabled`, `$is_seeds_enabled`, `$is_server_enabled`, `$is_store_enabled`, `$use_normalized_font_size`, `$is_low_memory_device`, `$is_realms_enabled`, `$is_editor_mode_enabled`, `$is_editor_playtest_roundtrip`, `$supports_xbl_achievements`, `$edu_save_to_cloud_on`, `$edu_save_to_cloud_general_toggle_on`, `$screen_transitions_enabled`.

- 문자열 표에 있는 `$is_big_screen` 은 이 함수에서 참조하지 않는다. 다른 곳에서 넣는지는 확인하지 않았다.

## NB-241 ui/_global_variables.json

- 함수: 0x140de6240 (불러오기, 람다 vtable 0x15030c160)
- 함수: 0x140d9d430 (색 표 채우기)
- 확신도: 높음 (불러오기와 색 키). 범위 연결은 중간

동작:

- 정의 펼치기(03 NB-204)가 끝난 뒤 `ui/_global_variables.json` 을 UI 파일과 같은 경로 읽기(0x140d9d0e0)로 불러온다. 여러 팩이 이 파일을 가지면 03 NB-210 의 팩 합치기 규칙이 그대로 적용된다. 최상위 키 단위로 덮어쓰며, 값이 객체끼리면 재귀 병합, 그 밖에는 교체다.
- 결과 객체를 저장소 안에 보관한다. 파싱 실패면 보관하지 않는다.
- 이어서 0x140d9d430 이 다음 키를 읽어 고정 색 표에 넣는다. 값이 원소 3개 이상인 배열이면 앞 세 원소를 R, G, B 로 쓰고, 아니면 각 채널 1.0 이다.
  - `$0_color_format` 부터 `$9_color_format`, `$a_color_format` 부터 `$f_color_format`
  - `$coin_color`
  - `$material_quartz_color`, `$material_iron_color`, `$material_netherite_color`, `$material_redstone_color`, `$material_copper_color`, `$material_gold_color`, `$material_emerald_color`, `$material_diamond_color`, `$material_lapis_color`, `$material_amethyst_color`, `$material_resin_color`, `$party_blue_color`
- 바닐라 UI 파일들이 이 파일의 다른 `$` 키를 변수로 쓰므로, 보관한 객체가 변수 범위의 가장 바깥 쪽으로 쓰인다고 보는 것이 자연스럽다. 그 연결 코드는 찾지 못했다(추론).

## 다른 영역에 넘길 내용

- A: 바인딩 문자열이나 `#` 이름이 식 안에서 `#` 토큰 종류로 따로 분류된다(NB-237). 그 값이 어디서 채워지는지는 A 쪽 확인 대상이다.
- D: 이 영역 메시지 넷(`Invalid expression.`, `Unterminated string in expression`, `# sign`, `Expected variable not found`)은 _parts/messages-b.json 에 있다.

## 남은 것

- NB-240 객체와 NB-241 객체가 범위 스택에 들어가는 위치와 순서(둘 중 무엇이 더 바깥인지).
- 0x1419d9ee0 의 팩 순서. 전역 변수 파일에서도 어느 팩이 이기는지를 정한다.
- `*` 에서 왼쪽이 문자열일 때의 처리, 비교 연산에서 타입이 서로 다를 때의 결과.
- NB-233 의 끝나지 않는 반복이 실제로 멈춤을 일으키는지(실측 필요).
- 플랫폼 이름 문자열, 입력 방식 값, 화면 종류 값의 Windows 실제 값.
- `__string` 객체를 만드는 쪽.
