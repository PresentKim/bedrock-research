# 그리기 순서, 잘라내기, 애니메이션

대상은 Windows 1.26.70.3이다. 애니메이션 정의 파싱, 매 프레임 진행, 끝 처리, 이벤트, easing 공식, 컨트롤 트리의 절대 layer와 보이기 전파, 그리기 목록 정렬, 화면 플래그 저장 위치를 코드에서 정했다. 실제로 그리기 호출을 내는 함수(잘라내기 사각형 교차, alpha 곱)는 찾지 못했다. `## 남은 것`에 적었다.

컨트롤 객체의 필드 이름은 이 문서에서 쓰려고 붙인 것이다. 오프셋은 이 빌드에서만 맞다.

## NB-600 컨트롤 공통 필드 배치

- 함수: 0x145e5d9c0
- 확신도: 높음, 파서가 속성 이름을 읽어 바로 이 필드에 쓴다.

| 필드 | 내용 |
| --- | --- |
| +0x10, +0x14 | 화면 기준 절대 위치 x, y (NB-614 판정에서 읽음) |
| +0x18 bit2 | `visible` (없으면 true) |
| +0x18 bit3 | 보이기 판정에 함께 쓰는 두 번째 비트. JSON 속성은 쓰지 않는다(23 문서 NB-969) |
| +0x18 bit4 | 조상까지 따진 실제 보이기 (NB-612) |
| +0x18 bit5 | `enabled` (`0x145e40e20`이 씀) |
| +0x19 bit0 | `clips_children` |
| +0x19 bit1 | `allow_clipping` (없으면 부모의 값, 부모가 없으면 true) |
| +0x19 bit3 | `enable_scissor_test` |
| +0x19 bit5 | `propagate_alpha` |
| +0x48, +0x4c | 크기 w, h |
| +0x60 | `alpha` (float, 기본 1.0). alpha 애니메이션이 매 프레임 덮어쓴다 |
| +0x64 | 절대 layer (NB-611) |
| +0x68 | `layer` (int, 기본 0) |
| +0x6c | `clip_offset` (float 2개) |
| +0x88 | 부모 |
| +0x98..+0xa0 | 자식 배열 (JSON `controls` 순서) |
| +0xb0, +0xb8 | 컴포넌트 비트마스크와 컴포넌트 배열 |

## NB-601 anim_type 번호와 정의 객체

- 함수: 0x145e3b190, 0x145e35870
- 확신도: 높음, 분기마다 읽는 속성과 기본값이 다르다.

`anim_type` 번호는 alpha 0, clip 1, color 2, flip_book 3, aseprite_flip_book 4, offset 5, size 6, uv 7, wait 8이다. 이 아홉 개가 아니면 애니메이션 객체를 만들지 않는다(빈 결과).

공통 속성(모든 타입):

| 속성 | 형식 | 기본 | 저장 |
| --- | --- | --- | --- |
| `duration` | 수 | 1.0 | 초 |
| `next` | 문자열 | "" | 다음 애니메이션 이름 |
| `destroy_at_end` | 문자열 | "" | 지울 컨트롤 이름 (NB-606) |
| `wait_until_rendered_to_play` | bool | false | |
| `end_event`, `play_event`, `reset_event` | 문자열 | 없음 | 빈 문자열이 아니면 FNV-1a 32비트 해시로만 저장한다. 없으면 -1 |
| `easing` | 문자열 | linear | NB-602 |
| `resettable` | bool | true | |

타입별 속성: alpha는 `from`, `to`(수, 기본 1.0), `scale_from_starting_alpha`(bool, 기본 false). clip은 `from`, `to`(수, 기본 1.0). color는 `from`, `to`(색 4성분, 기본 흰색). flip_book은 `fps`(기본 0), `frame_count`(정수, 기본 1), `frame_step`(기본 1.0), `reversible`(false), `orientation`, `looping`(true). offset, size는 `from`, `to`를 레이아웃 size 식 파서로 읽는다(NB-604). uv는 `from`, `to`(수 2개). aseprite_flip_book과 wait는 공통 속성만 읽는다.

`reset_on_end`, `start_event`라는 문자열은 바이너리에 없다. `activated`는 UI 코드에서 참조하지 않는다. 따라서 이 셋은 엔진이 모르는 속성이다.

## NB-602 easing 이름과 번호

- 함수: 0x140b9c150, 0x145e35870, 0x140d152b0 (ASCII 소문자 변환)
- 확신도: 높음, 이름표와 함수 포인터 표를 모두 읽었다. 대소문자 처리는 jui70-kb-3 실측(`In_Expo` 가 `in_expo` 와 같은 위치)과 맞는다.

`easing` 문자열의 사본을 0x140d152b0 으로 ASCII 소문자로 바꾼 뒤(A..Z 만 바꿈) 64비트 FNV-1a 해시 맵에서 길이와 글자가 같은 이름을 찾는다. 그래서 `In_Expo`, `IN_EXPO` 도 `in_expo` 다. 앞뒤 공백이나 다른 철자는 바꾸지 않으므로 찾지 못한다. 찾지 못하거나 비어 있으면 번호 0(linear)이다. 경고는 없다. 번호 1~31은 표 `0x150367160`의 함수를, 그 밖은 linear 함수 `0x140b9b340`을 쓴다.

0 linear, 1 spring, 2 in_quad, 3 out_quad, 4 in_out_quad, 5 in_cubic, 6 out_cubic, 7 in_out_cubic, 8 in_quart, 9 out_quart, 10 in_out_quart, 11 in_quint, 12 out_quint, 13 in_out_quint, 14 in_sine, 15 out_sine, 16 in_out_sine, 17 in_expo, 18 out_expo, 19 in_out_expo, 20 in_circ, 21 out_circ, 22 in_out_circ, 23 in_bounce, 24 out_bounce, 25 in_out_bounce, 26 in_back, 27 out_back, 28 in_out_back, 29 in_elastic, 30 out_elastic, 31 in_out_elastic.

`step`은 easing 이름이 아니다(linear가 된다).

## NB-603 easing 공식

- 함수: 0x140b9b340, 0x140b9b350 ~ 0x140b9c050 (표 순서)
- 확신도: 높음, 함수마다 상수를 읽어 대조했다.

모든 함수는 `(from, to, t)`를 받아 `from + (to - from) * f(t)`를 돌려준다. 아래는 f(t)다. Penner 공식과 같은 가족이고 다른 점은 표에 "차이"로 적었다.

| 이름 | f(t) |
| --- | --- |
| linear | t |
| spring | t를 [0,1]로 자른 뒤 (sin(pi * t * (2.5 t^3 + 0.2)) * (1 - t)^2.2 + t) * (1 + 1.2 (1 - t)). iTween의 spring과 같은 꼴 |
| in_quad, out_quad, in_out_quad | t^2, -t(t - 2), u = 2t가 1 미만이면 0.5 u^2, 아니면 -0.5((u - 1)(u - 3) - 1) |
| cubic, quart, quint | in은 t^n, out은 1 + (t - 1)^n (짝수 n은 1 - (t - 1)^n), in_out은 u = 2t가 1 미만이면 0.5 u^n, 아니면 0.5((u - 2)^n + 2) (quart는 -0.5((u - 2)^4 - 2)) |
| in_sine, out_sine, in_out_sine | 1 - cos(t pi/2), sin(t pi/2), -0.5(cos(pi t) - 1) |
| in_expo, out_expo | 2^(10(t - 1)), 1 - 2^(-10 t). 차이: t = 0, t = 1 특별 처리가 없어서 in_expo(0)은 약 0.000977, out_expo(1)은 약 0.999 |
| in_out_expo | u = 2t가 1 미만이면 0.5 * 2^(10(u - 1)), 아니면 0.5(2 - 2^(-10(u - 1))). 끝점 특별 처리 없음 |
| in_circ, out_circ, in_out_circ | 1 - sqrt(1 - t^2), sqrt(1 - (t - 1)^2), Penner와 같은 반쪽 나눔 |
| out_bounce | 상수 7.5625, 경계 1/2.75, 2/2.75, 2.5/2.75. Penner와 같다 |
| in_bounce | 1 - out_bounce(1 - t) |
| in_out_bounce | t < 0.5이면 0.5(1 - out_bounce(1 - 2t)), 아니면 0.5 + 0.5 out_bounce(2t - 1) |
| in_back, out_back | s = 1.70158. t^2((s + 1)t - s), (t - 1)^2((s + 1)(t - 1) + s) + 1 |
| in_out_back | s = 2.5949095. Penner와 같다 |
| in_elastic | t = 0이면 0, t = 1이면 1, 아니면 -2^(10(t - 1)) sin(((t - 1) - 0.075) * 2pi / 0.3) |
| out_elastic | t = 0이면 0, t = 1이면 1, 아니면 2^(-10 t) sin((t - 0.075) * 2pi / 0.3) + 1 |
| in_out_elastic | u = 2t. t = 0이면 0, u = 2이면 1. u < 1이면 -0.5 * 2^(10(u - 1)) sin(((u - 1) - 0.075) * 2pi / 0.3), 아니면 0.5 * 2^(-10(u - 1)) sin(...) + 1. 차이: Penner는 주기 0.45를 쓰는데 여기는 0.3 |

sin, cos은 65536칸 표(`0x153962e0c`, 인덱스 = int(각도 * 10430.378) & 0xffff, cos은 +16384)에서 읽는다. 표 사이 보간이 없어서 정확한 sin과 미세하게 다르다. 2의 거듭제곱은 `exp2f`, 그 밖의 거듭제곱은 `powf`다.

t는 NB-605에서 [0,1]로 잘린 값이 들어온다. 따라서 back, elastic이 범위를 넘는 값은 from/to 밖으로 나갈 수 있지만 t 자체는 넘지 않는다.

## NB-604 offset, size 애니메이션은 크기 식의 항별 보간

- 함수: 0x145e37f70, 0x145e39000, 0x145e39340
- 확신도: 중간, 항 정렬 함수 `0x145e38c80` 안은 자세히 읽지 않았다.

`from`, `to`를 레이아웃 size 식 파서로 x, y 항 목록(단위별 계수)으로 읽는다. 두 목록에 같은 단위 항이 모두 있도록 서로 없는 항을 0으로 채운다. 매 프레임 각 항의 계수를 easing으로 보간해 새 식을 만들고, 레이아웃 컴포넌트의 offset(타입 5) 또는 size(타입 6) 식을 통째로 바꾼 뒤 다시 계산 표시를 한다. 그래서

- 애니메이션 값은 정적 `offset`/`size`를 더하거나 곱하지 않고 대체한다.
- `"from": "0%", "to": "50px"`처럼 단위가 달라도 퍼센트 항과 px 항이 각각 움직인다.
- 레이아웃은 다음 해결 때 이 식으로 다시 풀린다. 형제와 stack_panel 배치도 따라 바뀐다.

## NB-605 진행 시간과 상태

- 함수: 0x145e36600, 0x145e368f0, 0x145e36720, 0x145e36700, 0x145e366e0
- 확신도: 높음

매 갱신마다 경과 시간에 dt를 더하고 t = 경과 / max(duration, 0.01)을 [0,1]로 자른다. 갱신 함수는 t < 1이면 "계속", t가 1에 닿은 프레임에 값을 to로 쓰고 "끝"을 돌려준다. duration이 0이나 음수면 0.01초로 본다.

상태 값: 0 재생 중, 1 `play_event`를 기다림, 2 첫 렌더를 기다림. 시작(초기화, reset) 때 `play_event`가 있으면 1, 없고 `wait_until_rendered_to_play`가 true이며 아직 그려지지 않았으면 2, 아니면 0이고 경과는 0이 된다. play_event를 받으면 상태는 0 또는 2다. 렌더 알림(가상 함수 slot 5)이 오면 "그려짐" 표시를 하고 상태 2를 0으로 바꾼다. 재생은 상태 0일 때만 진행한다.

## NB-606 끝났을 때: destroy_at_end, next, end_event

- 함수: 0x145e3d100
- 확신도: 높음

갱신이 "끝"을 돌려주면 이 순서로 처리한다.

1. `destroy_at_end`가 비어 있지 않으면 애니메이션이 붙은 컨트롤 자신부터 부모 쪽으로 올라가며 이름이 정확히 같은 컨트롤을 찾는다. 찾으면 그 컨트롤을 부모의 자식 배열에서 뺀다(지운다). 그리고 `end_event`가 있으면 내고 끝낸다. 찾지 못하면 2로 넘어간다. 형제나 자손 이름은 찾지 않는다.
2. `next`가 연결되어 있으면 다음 애니메이션의 경과를 0으로 하고, 현재 애니메이션의 넘친 시간(경과 - duration)을 같은 프레임에 다음 애니메이션에 바로 준다(다음 애니메이션이 상태 0일 때만). 이때 현재 애니메이션의 `end_event`는 내지 않는다.
3. `next`가 없으면 `end_event`가 있을 때 낸다.

끝난 애니메이션이 쓴 마지막 값(to)은 컨트롤에 남는다. `looping`은 flip_book 전용이고 다른 타입의 반복은 `next`를 자기 자신으로 거는 방법뿐이다.

## NB-607 이벤트로 재생, 되감기

- 함수: 0x145e3a5f0, 0x145e3a710, 0x14643a500
- 확신도: 중간, 이벤트 구조체의 종류 번호 1이 버튼류 이벤트라는 점은 추정이다.

이벤트(종류 1)를 받으면:

- 이벤트 해시가 컨트롤의 `animation_reset_name` 해시와 같으면 진행 중 목록을 비우고 `resettable`이 true인 애니메이션만 다시 넣어 모두 처음부터 시작한다. `resettable: false`인 애니메이션은 이 뒤로 멈춘다.
- 아니면 진행 중인 애니메이션마다 해시가 `play_event`와 같으면 재생을 시작하고, `reset_event`와 같으면 처음으로 되돌린다(상태는 NB-605 규칙).
- 그 뒤 상태 0인 애니메이션이 하나라도 있으면 프레임 갱신 콜백을 등록한다.

`end_event`는 컨트롤의 이벤트 목록에 쌓였다가 화면 처리에서 꺼내지지만, 종류 번호가 1이 아니라서 애니메이션의 `play_event`, `reset_event`에 닿지 않는다(NB-974).

## NB-974 end_event는 화면 컨트롤러로만 간다

- 함수: 0x145e3d100, 0x14642d9a0 (화면 이벤트 처리), 0x14643a500 (애니메이션에 이벤트 돌리기), 0x145e3a5f0, 0x14646f090, 0x14643bf00, 0x1466ca540, 0x14640e5f0, 0x146410290
- 확신도: 중간. 화면 쪽 경로는 모두 읽었다. 화면 컨트롤러 기본 이벤트 처리 안에서 종류 0x10 기록을 애니메이션 이벤트로 바꾸는 곳이 없다는 것은 바닐라 컨트롤러 두 곳의 등록 방식과 2026-12-11 실측으로 판단했고, 기본 처리 함수 자체는 읽지 않았다.

- 끝 처리 0x145e3d100은 `end_event`(애니메이션 +0x1c, FNV-1a 32 해시)를 종류 0x10 이벤트 기록(0x48바이트, +0x30 바이트 0)으로 애니메이션 컴포넌트의 내보낼 목록(+0x40)에 넣는다. `next`로 넘어간 애니메이션도 같은 함수로 끝나고, `end_event` 해시는 모든 애니메이션 타입이 공통 파서 0x145e35870에서 읽으므로 둘째 애니메이션이라고 빠지지 않는다.
- 화면 이벤트 처리 0x14642d9a0은 기록마다 종류가 1이면 0x14643a500으로 화면의 애니메이션 컨트롤 모두에 돌리고, 그 밖의 기록은 모아서 화면 컨트롤러의 이벤트 처리(뷰 +0x40 객체의 가상 함수)에 넘긴다. 종류 0x10은 애니메이션에 돌리지 않는다.
- 애니메이션 쪽 0x145e3a5f0은 종류가 1인 이벤트만 `animation_reset_name`, `play_event`, `reset_event` 해시와 비교한다.
- 0x14643a500을 부르는 곳은 셋이다. 화면 이벤트 처리(종류 1 입력 이벤트), 화면을 넣고 뺄 때의 고정 해시 이벤트(0x146447640, 0x146447b20), 그리고 이름 문자열을 해시해 종류 1로 돌리는 콜백 0x14646f090이다. 이 콜백은 화면 뷰가 만들 때(0x14643bf00) 다른 콜백과 함께 화면 컨트롤러에 넘겨 주는 것(컨트롤러 가상 함수 +0xc8)이라, 컨트롤러 C++ 코드가 부를 때만 쓰인다.
- 바닐라 컨트롤러는 `end_event` 이름을 해시로 등록해 받는다. credits 컨트롤러(0x1466ca540)는 `scroll_end`, `credits_end` 해시에 처리 함수를 등록한다(0x146410290, 0x14640e5f0). HUD(0x146756990)의 `hud_title_text_complete`, `hud_actionbar_text_complete`, play 화면(0x146802ca0)의 `friend_icon_bounce_start`도 코드에 해시 상수로 있다. 바닐라 JSON에서 `end_event` 이름을 다른 애니메이션의 `play_event`로 쓴 곳은 없다.

그래서 팩이 정한 `end_event` 이름은 같은 화면의 다른 애니메이션 `play_event`를 시작하지 못한다. 그 이름을 등록한 화면 컨트롤러가 있을 때만 의미가 있다. 애니메이션을 이어 붙이려면 `next`를 쓴다.

2026-12-11 jui70-anim 실측 `ani-next-event`와 맞는다. `ev_a`(next `ev_b`, end_event `jui70_e1`)와 `ev_b`(end_event `jui70_e2`)를 단 상자 옆에서 `play_event`가 `jui70_e1`인 빨강과 `jui70_e2`인 초록 상자 둘 다 사라지지 않았다. 빨강은 NB-606(next가 있으면 end_event를 내지 않음)으로도, 초록은 이 규칙으로 설명된다. 다만 이 실측에는 next 없이 `end_event`만 내는 대조군이 없어서, 초록 하나만으로는 "둘째 애니메이션이 내지 않음"과 "닿지 않음"을 가르지 못한다. 코드는 후자다.

## NB-608 프레임 dt와 첫 프레임 따라잡기

- 함수: 0x145e3c780, 0x145e39bf0, 0x145e39f50
- 확신도: 중간, 입력 구조체의 필드 뜻은 쓰임새로 추정했다.

애니메이션 컴포넌트는 만들어지거나 reset될 때 시각(나노초)을 적고 "첫 프레임" 표시를 켠다. 첫 갱신에서 dt에 (기록 시각과 프레임 시각의 차)를 더해 기록 이후 흐른 시간만큼 앞으로 당긴다. `disable_anim_fast_forward`가 true면 그 프레임의 dt를 0으로 둔다. 일시정지로 보이는 필드가 켜지면 dt는 0이다. 컴포넌트를 복제하면 정의된 애니메이션이 모두 진행 중 목록에 들어간다.

## NB-352 복제한 컨트롤은 next 로 이은 애니메이션 객체를 함께 쓴다
- 함수: 0x145e3bfa0 (next 잇기), 0x145e39bf0 (애니메이션 컴포넌트 복제, vtable 슬롯 1 을 부름), 0x145e36800 (alpha 애니메이션 복제, 다른 타입도 같은 꼴), 0x145e93f10 (애니메이션 공통 부분 복사), 0x145e3d100 (끝 처리, NB-606)
- 확신도: 높음 (복사가 next 포인터를 공유하는 것과 끝 처리가 그 객체의 경과를 0 으로 두고 진행 목록에 넣는 것), 중간 (이름 표가 컨트롤마다 따로인지는 호출자를 읽지 않았다. 그리드 셀에서 실제로 몇 배 빨라지는지는 실측으로 정한다)

- 애니메이션 객체의 `next` 는 +0x50 의 이름과 +0x98, +0xa0 의 공유 포인터다. 정의를 읽을 때 0x145e3bfa0 이 호출자가 넘긴 이름 표에서 같은 이름을 찾고, 있으면 그 객체를 잇고, 없으면 정의에서 새로 만들어 표에 넣은 뒤 이어진 쪽도 같은 방식으로 잇는다. 그래서 `a` 에서 `b` 로, `b` 에서 다시 `a` 로 가는 고리도 객체 두 개로 닫힌다. `next` 값이 `@` 로 시작하지 않으면 `Invalid anim reference` 오류를 남긴다.
- 컨트롤을 복제하면(그리드 셀, 팩토리 원형, 18 NB-778) 애니메이션 컴포넌트 복제 0x145e39bf0 이 정의된 애니메이션마다 가상 함수 슬롯 1 로 새 객체를 만들어 정의 목록과 진행 목록에 넣는다(NB-608). 이 복제는 공통 부분 복사 0x145e93f10 을 쓰는데, 여기서 `next` 공유 포인터는 참조 수만 올려 그대로 옮긴다. 이어진 애니메이션은 복제되지 않는다.
- 끝 처리(NB-606)는 다음 애니메이션 객체의 경과(+0xc)를 0 으로 두고 그 객체를 자기 컨트롤의 진행 목록에 넣는다.

그래서 같은 원형에서 복제한 셀 N 개는 첫 애니메이션은 각자 가지지만, 첫 애니메이션이 끝난 뒤의 애니메이션은 하나의 객체를 함께 진행 목록에 둔다. 셀마다 매 프레임 그 객체에 dt 를 더하므로 경과는 프레임마다 약 N 배로 쌓이고, 지속 시간이 셀 수만큼 나뉜 것처럼 빨리 끝난다. 정의에서 따로 만든 컨트롤끼리 이어진 객체를 나누는지는 이름 표의 범위에 달렸다(위 확신도). flip_book 이 첫 애니메이션이면 스스로 반복하므로(NB-610) `next` 로 넘어가지 않아 이 가속이 보이지 않는다.

## NB-609 타입별로 값을 쓰는 곳

- 함수: 0x145e368f0, 0x145e36ab0, 0x145e36ee0, 0x145e39860, 0x145e375a0, 0x145e37c50
- 확신도: 높음

| 타입 | 쓰는 곳 | 결합 |
| --- | --- | --- |
| alpha | 컨트롤 `alpha` (+0x60) | 대체. 값 = ease(from, to, t) * 시작 배율. 시작 배율은 `scale_from_starting_alpha`가 true면 파싱 시점의 컨트롤 alpha, 아니면 1.0. reset하면 alpha = from(배율 없음) |
| color | 이미지 컴포넌트 `color` 4성분 | 대체. 성분별 같은 easing |
| clip | 이미지 컴포넌트 `clip_ratio` | 대체 |
| uv | 이미지 컴포넌트 `uv` (uv_size는 그대로) | 대체 |
| flip_book | 이미지 `uv`와 `uv_size` 한 축 | NB-610 |
| aseprite_flip_book | 이미지 `uv` | NB-610 |
| offset, size | 레이아웃 식 | NB-604 |
| wait | 없음 | 시간만 흐른다. 가상 함수 `0x145e36650`이 컨트롤 property_bag의 `wait_duration_scaler`(수, 없으면 1.0)를 duration에 곱한다. 이 함수는 여러 애니메이션 vtable의 슬롯 4(예: 0x1504f8790, 0x1504f87d0)에 있고, 타입 바이트(+0x8)가 wait일 때만 곱하므로 다른 타입은 이 키를 보지 않는다. 슬롯 4를 부르는 곳은 찾지 못했다. 실측(jui70-kb3 kb31-wait-scaler)에서 정의의 property_bag에 1000이나 0.001을 준 wait는 원래 길이대로 끝났다 |

color, clip, uv, flip_book은 이미지 컴포넌트가 없는 컨트롤(label 등)에 붙으면 아무것도 쓰지 않고 바로 "끝"이 된다. 이미지 속성(`color`, `uv`, `clip_ratio` 등)에 `@anim` 참조를 쓰면 초기값을 그 애니메이션의 `from`에서 읽는다(flip_book은 `fps` 키를 묻는다).

## NB-610 flip_book과 aseprite_flip_book

- 함수: 0x145e375a0, 0x145e373c0, 0x145e37860, 0x145e37c50
- 확신도: 높음(flip_book), 중간(aseprite)

flip_book: 한 프레임 길이는 1 / max(fps, 0.1)초다. 누적 시간이 한 프레임 길이를 넘으면 한 프레임만 넘긴다(dt가 커도 프레임당 한 칸). 마지막 프레임 다음은 0으로 돌아가고 `reversible`이면 방향을 뒤집는다. 다음 프레임이 없고(현재 + 1 >= frame_count) `looping`이 false이면 멈춘다. 이때 `resettable`이 true면 상태를 1(play_event 대기)로 두고 계속 붙어 있고, 아니면 "끝"이다. 한 칸 크기는 텍스처 크기(`orientation`이 vertical이면 높이, 아니면 너비) / frame_count다. uv는 (프레임 번호 * 칸 크기 + 1/256), uv_size의 그 축은 칸 크기 - 1/128이고 다른 축 uv는 0, uv_size 다른 축은 유지한다. `frame_step`은 저장만 하고 이 갱신에서 읽지 않는다. reset하면 uv를 (0,0)으로 둔다.

aseprite_flip_book: 이미지의 aseprite 데이터에서 프레임별 길이(ms) 목록을 쓴다. 경과 시간 * 1000을 정수로 하고 전체 길이로 나눈 나머지가 들어가는 프레임의 x, y를 uv로 쓴다. 항상 "계속"을 돌려주므로 스스로 끝나지 않는다.

## NB-611 layer는 부모 기준 누적

- 함수: 0x146433db0, 0x145e792d0
- 확신도: 높음

컨트롤의 절대 layer(+0x64)는 부모의 절대 layer + 자기 `layer`다. 루트는 자기 `layer`. 트리 순회 `0x145e792d0`도 같은 누적값(부모 누적 + 자기 layer)을 콜백에 넘긴다. 따라서 자식 `layer: 1`은 부모보다 1 위이고, 형제 사이 비교는 각 조상 layer 합으로 한다.

## NB-612 실제 보이기 전파

- 함수: 0x146433db0, 0x14642eeb0
- 확신도: 높음(전파), 낮음(bit3의 뜻)

실제 보이기(+0x18 bit4) = 부모의 실제 보이기 AND `visible` AND bit3. 루트는 부모 대신 true. 갱신은 바뀐 컨트롤부터 깊이 우선 전위 순서로 자식 배열 순서대로 내려간다. 보이던 컨트롤이 안 보이게 되면 모든 컴포넌트에 보이기 바뀜 이벤트(종류 2)를 보낸다. alpha 값은 이 판정에 들어가지 않는다(NB-613의 그리기 거르기는 따로).

## NB-613 그리기 목록 정렬

- 함수: 0x146427070, 0x1464609c0, 0x146460c50
- 확신도: 중간, 목록을 채우는 함수는 정하지 못했다.

화면 렌더(`UIScene - render` 표식이 있는 `0x1464436d0`가 부르는 `0x146427070`)는 그리기 항목 배열(항목당 0x30바이트, 첫 필드가 컨트롤)을 절대 layer 오름차순으로 정렬한다. 32개 이하면 삽입 정렬, 그보다 많으면 임시 버퍼를 쓰는 병합 정렬로, 둘 다 안정 정렬이다. 따라서 layer가 같으면 목록에 들어간 순서를 지킨다. 정렬 뒤 항목마다 layer별 묶음에 넣고, 항목의 float 하나(+0x24)가 FLT_EPSILON(1.19e-7) 미만이면 건너뛴다. 이 값은 그리기 alpha다(23 문서 NB-964).

## NB-614 입력 판정의 잘라내기

- 함수: 0x145eb2d00
- 확신도: 높음

점이 컨트롤 안에 있는지 판정할 때 조상을 위로 올라가며 `clips_children`이 켜진 가장 가까운 조상 하나만 본다. 레이아웃이 더러우면 다시 계산한 뒤 그 조상의 [x, x + w] x [y, y + h] 안(경계 포함)이면 참이다. 더 위의 clips_children 조상과 `clip_offset`은 이 판정에 쓰지 않는다. 그런 조상이 없으면 참이다.

## NB-615 화면 플래그 저장과 읽는 곳

- 함수: 0x145e45510, 0x146433680, 0x146442060, 0x1464466e0, 0x146446770, 0x1464467b0, 0x146446810, 0x146446830, 0x146446850, 0x1464473a0
- 확신도: 높음(저장, 게터), 낮음(쌓기 규칙)

screen 컴포넌트(+0x18, +0x19, +0x1a 비트)에 저장하고 화면 뷰의 가상 게터가 루트의 screen 컴포넌트에서 읽는다.

| 비트 | 속성 | 게터 vtable 오프셋 |
| --- | --- | --- |
| +0x18 bit0 | screen_not_flushable | 0x148 |
| +0x18 bit1 | always_accepts_input | 0x150 |
| +0x18 bit2 | render_game_behind | 0x108 |
| +0x18 bit3 | absorbs_input | 0x110 |
| +0x18 bit4 | is_showing_menu | 0x138 |
| +0x18 bit5 | is_modal | 0x128 |
| +0x18 bit6 | should_steal_mouse | 0x140 |
| +0x18 bit7 | screen_draws_last | 0x158 |
| +0x19 bit0 | force_render_below | 0x178 |
| +0x19 bit1 | send_telemetry | 0x208 |
| +0x19 bit2 | low_frequency_rendering | 0x170 |
| +0x19 bit3 | close_on_player_hurt | 0x118 |
| +0x19 bit4 | use_custom_pocket_toast | 0x120 |
| +0x19 bit5 | cache_screen | 화면을 뺄 때 `0x1464473a0`이 읽음 |
| +0x19 bit6 | gamepad_cursor | |
| +0x19 bit7 | gamepad_cursor_deflection_mode | |
| +0x1a bit0 | load_screen_immediately | |
| +0x1a bit1 | render_only_when_topmost | 0x168 |
| +0x1a bit2 | should_be_skipped_during_automation (이름 길이로 대응) | 0x180 |
| +0x1c | vertical_scroll_delta (기본 20.0) | |

`absorbs_input` 게터는 화면 뷰의 한 상태 필드(+0x480)가 켜져 있으면 속성과 상관없이 false를 돌려준다. `cache_screen`이 켜진 화면은 뺄 때 화면 객체를 캐시로 넘기고, 꺼져 있으면 컨트롤 트리를 넘겨 버린다. 장면 스택이 이 게터들로 어떤 화면을 그릴지 정하는 루프는 찾지 못했다.

## NB-616 custom 렌더러 이름

- 함수: 0x145e45510
- 확신도: 높음, 문자열 참조가 모두 이 함수다.

NB-411의 34개 이름(hotbar_renderer ... bundle_tooltip_renderer, `locator_bar`는 `_renderer`가 붙지 않음)이 전부이고 다른 함수에서 렌더러 이름을 비교하지 않는다. 재구현은 이 34개를 모두 알아야 하고, 그 밖의 이름은 `Unrecognized renderer: '%s'` 뒤 렌더러 없는 컨트롤이다.

## NB-617 바인딩 값 적용의 bool 읽기와 공통 대상

- 함수: 0x145e9fd70, 0x145ea4530, 0x140003610, 0x145ea5110, 0x145e40a40, 0x145e40e20
- 확신도: 높음, 판정 함수의 비교 상수(타입 번호 5)를 디스어셈블로 확인했다.

바인딩 값 적용 `0x145e9fd70`은 대상 이름의 FNV-1a 32 해시로 갈라진다. 불리언 대상은 `0x145ea4530(값, 기본)`으로 읽는다. 이 함수는 값이 null이면 기본값을 돌려주고, null이 아니면 `0x140003610`(JSON 종류가 bool(5)인지만 본다)이 참일 때만 그 bool을 쓴다. 정수, 실수, 문자열, 배열, 객체는 모두 기본값이 된다. 파싱 때의 bool 속성(NB-405, int도 받음)과 규칙이 다르다.

| 대상 | 해시 | 처리 |
| --- | --- | --- |
| `#visible` | 0x5a338454 | 기본 true로 읽어 `visible` 비트를 쓴다(`0x145e40a40`). 그래서 null이나 bool이 아닌 값은 "보임"이 된다 |
| `#enabled` | 0xa79a3c9f | 기본 true로 읽어 `enabled`(+0x18 bit5)를 쓴다(`0x145e40e20`) |
| `#propagateAlpha` | 0x1821c87 | 기본 true로 읽어 `propagate_alpha`(+0x19 bit5)를 쓴다 |
| `#alpha` | 0x46c12dca | 수 읽기(int, uint, real, bool 허용)로 컨트롤 alpha(+0x60)를 쓴다 |

`0x145ea5110`(수 읽기)은 int를 64비트 그대로 float로 바꾼다. 이 단계에서는 32비트로 자르지 않는다.

## NB-618 식 평가는 정수를 32비트로 읽는다

- 함수: 0x140da3550, 0x140001fa0, 0x1400014b0
- 확신도: 중간, 변환 함수 두 개는 디스어셈블로 확인했다. 분기 바이트(값 기록 +1)의 정확한 뜻은 쓰임새로 정했다.

식 평가 `0x140da3550`은 `#` 토큰 값을 꺼낼 때 기록의 종류 바이트로 갈라진다. 1은 bool, 3은 실수(32비트 float로 변환), 4는 문자열이고 그 밖은 정수다. 정수는 `0x140001fa0`이 값의 아래 32비트만 읽고 `0x1400014b0`이 부호 확장해 JSON int로 다시 만든다. 그래서 `-8589934591`(0xFFFFFFFE00000001)은 1, `2147483648`은 -2147483648이 된다. view 바인딩의 `source_property_name`은 `#이름` 하나만 적어도 같은 식 토큰 목록으로 파싱되므로(NB-143) 이 경로를 지난다.

## NB-619 property_bag 과 property_bag_for_children 병합

- 함수: 0x145e5d9c0, 0x140db5700, 0x140db12c0, 0x145e3fcd0, 0x145e40390
- 확신도: 높음

`property_bag`과 `property_bag_for_children`은 객체 읽기 `0x140db5700`으로 읽고, 멤버 값마다 값 풀기 `0x140db12c0`(세 번째 인자 0)을 거친다. 이 인자가 0이면 `(`로 시작하는 값은 토큰 나누기가 "바인딩 참조 없음"으로 표시한 경우에만 계산된다. 그래서 `"(1 + 2)"`는 3이 되고 `#`가 든 식은 문자열로 남는다. `$이름`, `__string` 객체도 이 함수가 푼다(NB-230, NB-235).

결과는 컨트롤 +0x78(자기 주머니)과 +0x80(자식용)에 들어간다. 부모가 있으면 부모의 +0x80을 두 곳 모두에 `0x145e40390`으로 합친다. 합치기는 키마다 자식 쪽 값이 없거나 null일 때만 부모 값을 쓰고, 쓴 키는 리스너에 알린다. 자식이 가진 값은 덮지 않는다. 자식의 +0x80에도 합쳐지므로 부모의 `property_bag_for_children`은 손자 이하로도 내려간다.

## 실측 제안

각 경우는 ui_tree 사각형이나 스크린샷으로 판정한다. 픽셀 위치는 GUI 배율 4 기준으로 적었다.

1. 누적 layer. 패널 A(`layer: 10`) 안에 빨간 이미지(`layer: 0`), 그 형제 패널 B(`layer: 5`) 안에 초록 이미지(`layer: 6`)를 같은 자리에 겹친다. NB-611이면 빨강 10, 초록 11이라 초록이 위다. layer가 부모와 무관(절대값)이면 빨강 0 대 초록 6으로 역시 초록이 위라 구분이 안 되므로 초록 안쪽 layer를 4로 바꾼 두 번째 판도 낸다: NB-611이면 9 대 10으로 빨강이 위, 절대값이면 0 대 4로 초록이 위.
2. 같은 layer 순서. 같은 부모에 같은 자리 같은 layer 이미지 40개(33개 초과)를 색을 바꿔 둔다. 안정 정렬이면 JSON에서 마지막 이미지 색이 맨 위다. 3개로 줄인 판과 결과가 같아야 한다.
3. clips_children 중첩. 100x100 패널(clips_children) 안에 50x50 패널(clips_children, offset [40,40]) 안에 200x200 이미지. 보이는 영역이 두 사각형의 교집합(40~90)인지, 안쪽 사각형 전체(40~90 그대로)인지, 바깥 100 넘어(90 초과 없음)인지 본다. 안쪽을 offset [80,80]으로 옮긴 판(교집합 80~100)도 낸다.
4. clip_offset. 위 1단 패널에 `clip_offset: [10, 0]`을 준다. 잘린 경계가 오른쪽으로 10 옮겨지는지, 크기가 줄어드는지 본다.
5. propagate_alpha 사슬. 패널 alpha 0.5(propagate_alpha true) 안에 패널 alpha 0.5(propagate_alpha false) 안에 흰 이미지 alpha 1. 스크린샷 밝기로 0.25, 0.5, 1 중 무엇인지 본다. 바깥만 false로 바꾼 판도 낸다.
6. alpha 0 거르기. alpha 0 이미지 위에 버튼을 두지 않고, alpha 0인 버튼을 눌러 반응하는지 본다(NB-612는 alpha를 보이기에 넣지 않으므로 반응해야 한다).
7. easing 표본. offset 애니메이션 `from [0,0]`, `to [100,0]`, duration 10초, easing out_bounce, in_expo, in_out_elastic 세 이미지를 두고 시작 후 1, 2.5, 5초에 x를 잰다. NB-603 예측: out_bounce(0.1)=7.56, (0.25)=47.27, (0.5)=76.56. in_expo(0)=0.098(px, 끝점 처리 없음), (0.5)=3.125. in_out_elastic(0.25) 은 주기 0.3 기준 계산값과 0.45 기준 값을 함께 비교한다.
8. 모르는 easing. `"easing": "step"`과 `"easing": "Linear"`가 linear와 같은 궤적인지 본다.
9. next와 end_event. A(next: B, end_event: e1), B(end_event: e2)를 걸고 e1을 play_event로 받는 C를 둔다. NB-606이면 C는 재생되지 않고 e2를 받는 D는 재생된다.
10. destroy_at_end. 자식 이미지의 애니메이션에 `destroy_at_end`로 형제 이름을 준 판과 부모 이름을 준 판. 형제는 남고 부모는 사라져야 한다.
11. flip_book 큰 dt. fps 60, frame_count 4 이미지를 30fps 이하로 떨어뜨린 상태에서 한 바퀴 시간이 4/60초보다 길어지는지 본다(프레임당 한 칸).
12. 색 애니메이션을 label에 건다. 색이 변하지 않고 end_event가 바로 나와야 한다.

## 남은 것

- 그리기 순회, 클립, alpha, 색 상속, 장면 스택 루프, +0x18 bit3, 애니메이션 틱 반환 분기는 23 문서 NB-960 부터 NB-973에 있다.
- scroll_view 내용 잘라내기.
- in_out_elastic의 주기 0.3은 코드에서 읽었지만 실측으로 확인하지 않았다.
- 바인딩 규칙 중 코드로 묶지 못한 것: label `text`가 `##`로 시작할 때 리터럴로 그리는 코드와 바인딩 안 된 `#이름`이 빈 글자가 되는 코드(파서의 `#` 분기 `0x145e6f7f0`은 기존 text 필드가 `#`일 때만 속성 묶음에 쓰고, 생성자는 그 필드를 비워 둔다. 그리는 쪽은 찾지 못함, BND-29). `modifications`로 넣은 트리에서 `source_property_name`의 `$변수`만 실패하는 이유(BND-13). `source_control_name` 없는 view 바인딩이 자기 주머니에 없는 속성을 전역에서 읽는 경로(BND-24). `(not ((A - B) = 'z'))`가 뒤집힌 실측(BND-34)은 17 문서 NB-722의 닫는 괄호 규칙으로 설명된다.
- NB-974: 화면 컨트롤러 기본 이벤트 처리(뷰 +0x40 객체의 가상 함수)가 종류 0x10 기록을 어떻게 고르는지 읽지 않았다. 커뮤니티 보고의 `"end_event": "button.something"`으로 버튼 처리를 부를 수 있는지도 이 함수에 달려 있다. 실측 제안: next 없이 `end_event` `jui70_e3`만 내는 애니메이션과 `play_event` `jui70_e3`인 형제를 두어, 형제가 재생되지 않는지 본다.
- NB-618의 종류 바이트가 정수일 때 uint(종류 2)도 같은 32비트 읽기를 지나는지는 분기 표만 보고 정했다.
