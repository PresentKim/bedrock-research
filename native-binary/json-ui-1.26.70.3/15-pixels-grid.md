# 15. 화면 픽셀 변환, 그리드 배치, 스택 우선순위, 숨은 자식과 %c

Windows 1.26.70.3 클라이언트(Minecraft.Windows.exe) 정적 분석. 레이아웃 용어(규칙, 항, 슬롯)는 08, 11 문서를 따른다. 항 종류 번호: 0 Parent size relative, 1 Self, 2 Child, 3 Largest Child, 4 Grid child size relative, 5 Absolute, 6 Anchor from, 7 Anchor to, 8 Grid item offset, 9 Rescaling grid item offset, 10 Grid item size, 11 Stack panel item offset, 12 Stack panel item parent size, 13 Stack panel item peer size, 14 Center grid item, 15 Dynamic grid position, 16 Dynamic grid dimension, 17 Fill grid dimension, 18 Offset delta, 19 Inherit max sibling size, 20 Stack Panel Visibility. 슬롯: 0 X, 1 Y, 2 Width, 3 Height, 4/5 오프셋 변화량, 6/7 XGridPosition/YGridPosition, 8/9 XGridDimension/YGridDimension, 10 StackPanelVisibility.

CRT 가져오기 확인: 0x1500cc3b0 은 `floorf`, 0x1500cc220 은 `ceilf` 로 가는 썽크다.

## NB-660 절대 위치는 부모 절대 위치 + 자기 상대 위치, 반올림 없음
- 함수: 0x145e408f0
- 확신도: 높음, 함수 전체를 읽었다.

- 컨트롤 +0x10, +0x14 는 절대 위치(GUI 좌표) 캐시다. 컨트롤 +0x18 의 비트 0x01 이 켜져 있으면 다시 계산한다.
- 계산: 부모(+0x88)가 있으면 부모의 절대 위치를 먼저 갱신해 읽고, 자기 상대 위치(+0x40, +0x44, 해결기가 쓴 값, 11 문서 NB-509)를 더한다. 부모가 없으면 상대 위치가 그대로 절대 위치다. 계산 뒤 비트 0x01 을 끈다.
- float 덧셈만 있고 반올림, 정수 변환은 없다. 그래서 GUI 좌표의 소수는 그리기 직전까지 그대로 남는다.

## NB-661 이미지 그리기: 왼쪽 위는 물리 픽셀로 버림, 크기는 물리 픽셀로 올림
- 함수: 0x1461f5a70 (UI 렌더 컨텍스트의 이미지 그리기, vtable 0x150508d60), 0x1461fa660 (위치 맞춤, vtable 0x150508e58), 0x1461fa540 (크기 맞춤, vtable 0x150508e50), 0x141c18b70 (배율 읽기), 0x145e7ea00 (이 그리기를 부르는 UI 렌더러 예)
- 확신도: 높음 (식), 중간 (일반 image 컨트롤이 이 경로를 쓴다는 것은 실측 한 건과 맞춘 결론)

UI 렌더 컨텍스트의 이미지 그리기는 GUI 좌표의 위치와 크기를 받아 그리기 목록에 넣기 전에 다음처럼 바꾼다. s 는 GUI 1 px 당 화면 픽셀 수(GuiData +0x5c), 1/s 는 GuiData +0x60 이다.

| 값 | 변환 |
|---|---|
| 왼쪽 X, 위 Y | (정수로 자름)(값 x s) / s |
| 너비, 높이 | 올림(값 x s) / s |

- 정수로 자르기는 0 쪽으로 버리는 변환(cvttss2si)이다. 양수 좌표에서는 내림과 같고, 음수 좌표(화면 왼쪽, 위 밖)에서는 0 쪽으로 올라간다.
- 올림은 `(int)v + ((float)(int)v < v)` 꼴이다.
- 위치와 크기를 따로 맞추므로 오른쪽 끝은 "버린 왼쪽 + 올린 너비"다. 왼쪽 끝을 버리고 오른쪽 끝을 올리는 것과 다르다. 예: 왼쪽 969.2, 너비 133.2 이면 969 부터 134 픽셀, 즉 969 부터 1102 까지 칠해진다(오른쪽 끝 1102.4 를 올려도 같은 결과). 왼쪽 969.9, 너비 133.2 이면 969 부터 134 픽셀(1102 까지)이고, 오른쪽 끝 1103.1 을 올린 1104 와 다르다.
- 같은 맞춤 함수 둘(위치는 버림, 크기는 올림)이 렌더 컨텍스트 가상 함수로도 노출되어 있다. 다른 그리기(채우기, 글자 등)가 이것을 쓰는지는 확인하지 않았다.
- 실측 대조: GUI 배율 4, 이미지 GUI x 10.3, 너비 33.3, 부모 화면 위치 928 에서 정확한 가장자리는 969.2 와 1102.4 였고 화면 픽셀 969 부터 1102 까지 칠해졌다. 위 식(969 + 올림 133.2 = 134 픽셀)과 맞는다. 일반 GPU 래스터화(픽셀 중심 포함)라면 969 부터 1101 이므로 이 맞춤 단계가 차이를 설명한다.

배율 읽기 0x141c18b70: 렌더 컨텍스트 +0xb60 이 1 이고 현재 화면에 따로 정한 배율 객체가 있으면 그 객체 +0x18 값을, 아니면 GuiData +0x5c 를 돌려준다. 앞 경우가 어떤 화면인지는 확인하지 않았다.

## NB-662 클립 사각형은 위치와 크기 모두 물리 픽셀로 버림
- 함수: 0x1461fa150 (vtable 0x150508dc8)
- 확신도: 높음 (식), 중간 (이 함수가 clips_children 클립 설정이라는 것은 인자 모양과 저장 위치에서 추론)

사각형(왼, 오른, 위, 아래, GUI 좌표)을 받아 x = 자름(왼 x s), y = 자름(위 x s), 너비 = 자름((오른 - 왼) x s), 높이 = 자름((아래 - 위) x s) 정수 넷으로 바꾸고, 저장된 값과 다를 때만 갱신한다. 크기도 올리지 않고 버린다. 그래서 클립 영역의 오른쪽 끝은 이미지(NB-661)보다 최대 1 픽셀 더 안쪽일 수 있다. 예: 왼 10.3, 오른 43.6, s 4 이면 x 41, 너비 133(133.2 를 버림) 이므로 41 부터 173 까지 남는다. 같은 사각형의 이미지는 41 부터 174 까지 칠해지므로 마지막 한 열이 잘린다.

## NB-663 GUI 배율 값의 위치
- 함수: 0x141c18b70, 0x141c18ee0, 0x141c19110, 0x141c19330 (GuiData 를 읽는 함수들)
- 확신도: 중간 (필드 의미), 배율 선택 식은 찾지 못했다

- GuiData +0x48, +0x4c 는 GUI 좌표계 화면 크기, +0x5c 는 GUI 1 px 당 화면 픽셀, +0x60 은 그 역수로 쓰인다. +0x40, +0x44 는 물리 화면 크기, +0x50, +0x54 는 물리 좌표를 GUI 좌표로 바꾸는 비율로 보인다(마우스 좌표 변환 식에서 추론).
- 옵션 번호 0xfe, 0x101 값(세이프 존으로 보임)이 GuiData 함수들에서 화면 가장자리 여백 계산에 쓰인다.
- 창 크기와 `gfx_guiscale_offset` 에서 +0x5c 를 고르는 함수는 찾지 못했다. 1920x1009 창이 480x253 이 되는 식(높이 1009/4 = 252.25 가 253 이 되는 올림 여부)도 확인하지 못했다(남은 것).

## NB-664 grid 컴포넌트와 grid item 필드
- 함수: 0x140e79600 (그리드 분기), 0x140e70fe0 (평가)
- 확신도: 높음

| 위치 | 내용 |
|---|---|
| grid +0x10, +0x14 | `grid_dimensions` x, y (정수) |
| grid +0x18 | `grid_item_template` 컨트롤 (없으면 0) |
| grid +0x78 | `grid_rescaling_type` (0 horizontal, 1 vertical, 2 none) |
| grid +0x79 | `grid_fill_direction` (같은 값표) |
| grid +0x7c | `maximum_grid_items` |
| grid item +0x10 | 셀 인덱스 (템플릿 셀 생성 때 들어감, 07 문서 NB-322) |
| grid item +0x14, +0x18 | `grid_position` x, y |

## NB-665 그리드 셀의 그리드 위치(XGridPosition, YGridPosition)
- 함수: 0x140e79600 (부모가 grid 인 컨트롤의 슬롯 6, 7), 0x140e70fe0 (항 15)
- 확신도: 높음 (분기와 식), 중간 (항 15 세로 분기에서 셀 수를 읽는 대상이 그리드라는 것은 의존 순서에서 추론)

부모 그리드에 `grid_item_template` 이 없으면(직접 선언한 자식) 그리드 위치는 자기 `grid_position` 값으로 바로 고정된다.

템플릿이 있으면 Dynamic grid position 항(15)을 쓴다. 의존: 그리드의 크기, 셀 자신의 크기(그리드 `grid_rescaling_type` 이 vertical 이면 Height, 아니면 Width). 인덱스 i 는 셀 인덱스(grid item +0x10)다.

1. 열 수 n 을 정한다.
   - rescaling 이 vertical: 행 수 r = 최대(1, 내림(그리드 높이 / 셀 높이)), n = 올림(그리드의 지금 자식 수 / r).
   - 그 밖(horizontal, none): n = 최대(1, 정수로 자름(그리드 너비 / 셀 너비)).
2. X 그리드 위치 = i mod n, Y 그리드 위치 = i / n (정수 나눗셈).

즉 템플릿 셀은 항상 행 먼저(왼쪽에서 오른쪽, 그다음 아래 줄) 채운다. `grid_fill_direction` 은 이 순서에 쓰이지 않는다(NB-668 의 차원 계산에만 쓰임). 템플릿 셀에 `grid_position` 을 적어도 쓰이지 않는다. none 일 때도 열 수는 `grid_dimensions` x 가 아니라 그리드 너비 / 셀 너비다. 그리드 너비가 기본값(NB-667)이면 둘이 같다.

## NB-666 그리드 셀의 X, Y 와 크기
- 함수: 0x140e79600, 0x140e70fe0 (항 8, 9, 10, 14)
- 확신도: 높음

셀의 X, Y 규칙은 기존 항을 모두 지우고 아래 항만 넣는다. 그래서 셀의 `anchor_from`, `anchor_to`, `offset` 은 위치에 반영되지 않는다.

X 축(Y 도 같은 구조, Height 와 Y 차원 사용):
- 그리드 `grid_rescaling_type` 이 horizontal 이 아니면(X 축 기준): Grid item offset 항(8). X = X 그리드 위치 x (그리드 너비 / X 그리드 차원). 차원 절댓값이 2^-23 보다 작으면 0.
- horizontal 이면: Rescaling grid item offset 항(9) + Center grid item 항(14). X = 셀 너비 x X 그리드 위치 + 0.5 x fmod(그리드 너비, 셀 너비). 남는 폭의 절반만큼 셀 묶음이 가운데로 밀린다.
- Y 축은 rescaling 이 vertical 일 때 둘째 식, 아니면 첫째 식이다.

셀 크기(Width, Height):
- 셀의 그 축 `size` 식에 항이 하나라도 있으면(숫자, % 등) 일반 규칙을 쓴다.
- 항이 없으면(`size` 없음, `default`, `fill`, 빈 식) Grid item size 항(10): 너비 = 그리드 너비 / X 그리드 차원(차원이 거의 0 이면 0).

결과: 고정 차원 그리드에서 셀 간격은 템플릿 크기가 아니라 그리드 크기 / 차원이다. 그리드 크기가 차원 x 셀 크기보다 크면 셀 사이에 틈이 생기고, 작으면 셀이 겹친다. 셀에 크기가 없으면 셀이 칸을 꽉 채운다.

## NB-667 템플릿 그리드 자기 크기
- 함수: 0x140e79600 (그리드 자기 슬롯 2, 3), 0x140e76de0 (항 4 생성)
- 확신도: 높음 (조건과 항), 중간 (덮어쓰기 전 일반 규칙과의 관계)

`grid_item_template` 이 있는 그리드의 Width 는 계수 k 를 이렇게 정한다: size X 모드가 default 이면 1, 아니면 0, 여기에 size X 식의 `%c` 항 계수(부호 포함)를 더한다. k 가 0 보다 크면 Width 규칙의 항을 모두 지우고 Grid child size relative 항(4) 하나만 넣는다: 너비 = k x X 그리드 차원 x 템플릿 너비. Height 도 같다.

- `size` 없음 또는 `default`: 차원 x 템플릿 크기.
- `"100%c"`: 같은 값. `"100%c + 10px"` 은 px 항이 지워져 같은 값이다.
- `%c` 가 없는 고정 크기(예: 100): k 가 0 이라 덮어쓰지 않고 그 크기를 쓴다.
- 템플릿이 없는 그리드의 `%c` 는 일반 자식 합(08 문서 NB-304)이다.

## NB-668 그리드 차원(XGridDimension, YGridDimension)
- 함수: 0x140e79600 (그리드 자기 슬롯 8, 9), 0x140e77b00 (항 17 생성), 0x140e77560 (항 16 생성), 0x140e70fe0
- 확신도: 높음 (분기, 식은 어셈블리로 확인)

| rescaling | fill_direction | 차원 |
|---|---|---|
| none | none | `grid_dimensions` 값으로 고정 |
| none | horizontal 또는 vertical | Fill grid dimension 항(17) |
| horizontal 또는 vertical | 상관없음 | Dynamic grid dimension 항(16) |

두 항 모두 의존은 그리드 크기와 템플릿 크기다(축은 방향 값이 vertical 이면 Height, 아니면 Width).

Fill grid dimension(17): 방향 축 차원 = 최대(1, 내림(그리드 크기 / 템플릿 크기)), 다른 축 차원 = 1.

Dynamic grid dimension(16): 항목 수 N = rescaling 이 horizontal, vertical 이면 `maximum_grid_items`, none 이면 x 곱하기 y(grid 컴포넌트가 없으면 자식 수).
- horizontal: 열 = 최대(1, 정수로 자름(그리드 너비 / 템플릿 너비)), 행 = 올림(N / 열).
- vertical: 행 = 최대(1, 내림(그리드 높이 / 템플릿 높이)), 열 = 올림(N / 행).

템플릿이 없는 상태에서도 항은 만들어지지만 의존 규칙이 없으므로 평가가 0 이 된다(추론, 템플릿 없는 rescaling 그리드는 확인하지 않음).

## NB-669 stack_panel 의 use_priority 와 우선순위 숨김
- 함수: 0x145e45510 (`use_priority` 파싱, 0x145e4daee 부근), 0x140e79600 (항 20 생성), 0x140e70fe0 (항 20 평가), 0x140ed8580 (정렬)
- 확신도: 높음 (생성 조건, 정렬 기준, 두 경로), 중간 (속성 이름 출력의 쓰임)

11 문서 NB-513 을 대신한다.

슬롯이 생기는 조건: 스택 패널 컴포넌트 +0x19(`use_priority`, bool, 기본 false)가 true 일 때만 StackPanelVisibility 규칙이 생긴다. 의존은 패널 자신, 그리고 쌓는 축 크기 모드가 `fill` 이 아닌 모든 자식이다.

평가(쌓는 축 크기 P 가 0 보다 클 때만):
1. 자식 목록 순서대로 `priority_rule` 이 `default` 인 자식의 쌓는 축 크기를 더한다. 보임 검사는 없지만 `visible` 이 false 인 자식은 저장된 크기가 0 이다(NB-671).
2. 합이 P 를 넘지 않으면: 모든 자식(fill 자식 포함)에 대해 default 는 보이게, `show_when_controls_are_hidden` 은 숨긴다(보임 비트 0x08).
3. 넘치면: 의존 자식(fill 아님)을 `priority` 오름차순으로 정렬한다(작은 수가 먼저, 정렬은 std::sort 라 같은 priority 의 순서는 32 개 이하일 때 원래 순서를 지킨다). 남은 공간 R = P 로 시작해 차례로:
   - 크기가 R 보다 크고 `priority` 가 0 보다 크면 숨기고 그 자식 이름 + `_invisible` 속성 값을 true 로 쓴다. R 은 그대로.
   - 그 밖이면 보이게 하고 R 에서 크기를 뺀다. 그래서 `priority` 가 0 이하인 자식은 넘쳐도 항상 보이고 R 을 음수로 만들 수 있다.
   - `priority_rule` 은 이 단계에서 보지 않는다. `show_when_controls_are_hidden` 자식도 같은 기준으로 자리가 있으면 보인다.
   - fill 자식은 이 단계에서 보임 상태가 바뀌지 않는다.
4. 넘친 경우 패널 이름 + `_first_hidden_child_index` 속성에 1 단계에서 합이 처음 P 를 넘은 자식의 목록 인덱스(0 부터)를 정수로 쓴다.

정렬 함수는 `priority` 를 정수(+0x174)로 읽는다. `_invisible` 값을 false 로 되돌리는 코드는 이 평가에 없다.

## NB-670 stack_panel 속성 파싱: orientation 기본값 vertical
- 함수: 0x145e45510 (0x145e4da46 부터), 0x140db4c20 (열거 파서), 0x140e79600 (스택 패널 자기 Width, Height 분기, 0x140e74f60 호출 두 곳)
- 확신도: 높음

| 속성 | 저장 | 기본값 |
|---|---|---|
| `orientation` | 스택 컴포넌트 +0x10, 열거 파서(`horizontal` 0, `vertical` 1, `none` 2) | 1 (vertical) |
| `use_child_anchors` | +0x18, bool | false |
| `use_priority` | +0x19, bool | false |

- 알 수 없는 문자열은 기본값 vertical. 대소문자 구분.
- 레이아웃 생성(0x140e79600)은 0 만 가로로, 그 밖(1, 2)은 세로로 다룬다. 우선순위 평가(NB-669)는 1 만 세로, 그 밖은 가로 크기를 쓴다. 그래서 `"orientation": "none"` 은 세로로 쌓이지만 `use_priority` 계산은 너비로 한다.

스택 패널 자기 크기의 기본값은 쌓는 축만 `100%c` 다. 일반 생성기(08 문서 NB-305)가 규칙을 만든 뒤, 스택 패널 자기 규칙에서:
- orientation 이 vertical(1)이고 size Y 모드가 default(0)이면 Height 규칙의 항을 지우고 `100%c` 하나(크기 항 종류 6, 계수 1)로 다시 만든다.
- orientation 이 horizontal(0)이고 size X 모드가 default 이면 Width 규칙을 같은 방식으로 `100%c` 로 만든다.
- 교차 축의 default 는 그대로 부모의 100% 다. `none`(2)은 어느 축에도 `%c` 기본값을 받지 않아 두 축 모두 부모의 100% 다.

그래서 size 를 빼거나 `"default"` 로 둔 세로 스택은 너비가 부모 100%, 높이가 보이는 자식 높이 합이다. 숨은 자식은 0 으로 들어간다(NB-671).

## NB-671 숨은 자식과 %c, %cm
- 함수: 0x140e74f60 (크기 항 변환), 0x140e7f860 (끝 부분, 숨은 컨트롤 크기 고정), 0x145e40a40 (보임 상태 변경), 0x140e6fdf0 (규칙을 값으로 해결됨 처리), 0x145e9fd70 (`#visible` 바인딩 적용)
- 확신도: 높음 (항 구성, 바인딩으로 숨길 때 크기 0), 중간 (처음부터 숨은 컨트롤의 값이 0 이라는 것은 실측과 맞춘 결론)

- `%c` 는 모든 자식마다 Child size relative 항을, `%cm` 은 모든 자식을 의존으로 한 Largest Child 항을 만든다. 보임 여부를 보지 않는다. 부모가 panel 이든 stack_panel 이든 같은 변환을 쓴다.
- 대신 숨은 컨트롤의 Width, Height 규칙은 항을 계산하지 않고 지금 저장된 값으로 고정된다(11 문서 NB-507). 처음부터 숨은 컨트롤은 한 번도 풀리지 않아 그 값이 0 이다.
- 보임 상태 변경 함수는 마지막 인자가 참이고 컨트롤이 완전히 보이지 않게 되면 Width, Height 규칙을 값 0 으로 해결됨 처리하고 컨트롤 크기에도 0 을 쓴다. `#visible` 바인딩 적용은 이 인자를 1 로 넘긴다. 그래서 바인딩으로 숨긴 자식도 크기가 0 이 된다.
- 결과: 숨은 자식은 `%c` 합과 `%cm` 최댓값에 0 으로 들어간다. 실측 "폭 100%c 가로 stack 안 20, 숨은 30, 20 이면 40" 과 맞는다. panel 부모도 같다. `inherit_max_sibling_*`(08 문서 NB-310)도 숨은 형제를 0 으로 본다.

## 실측 제안

모든 경우는 GUI 배율 4(창 1920x1009)에서 ui_tree 사각형(화면 픽셀)과 스크린샷 픽셀 열로 판정한다. 부모는 `top_left` 에 고정한 panel.

P1. 위치 소수와 크기 소수 분리 (NB-661)
단색 image 둘, 같은 부모 안: A offset [10.3, 0] size [33.3, 4], D offset [10.9, 20] size [33.2, 4]. 부모 화면 x 를 X0 라 하면 정확한 가장자리는 A 41.2 부터 174.4, D 43.6 부터 176.4 (X0 기준).
NB-661 예상(왼쪽 버림, 크기 올림): A 는 41 부터 174 열(134 픽셀), D 는 43 부터 175 열(132.8 을 올린 133 픽셀). 가장자리마다 왼쪽 내림, 오른쪽 올림이라면 D 는 43 부터 176 열이다. A 로는 두 읽기를 가를 수 없고 D 가 한 열 차이로 가른다.

P2. 음수 위치 (NB-661 자르기 방향)
image offset [-0.3, 0] size [10, 4] 를 화면 왼쪽 끝(부모 X0 = 0)에 둔다. 0 쪽 자르기면 0 부터 39 까지 칠해지고, 내림이면 -2 부터라 화면에는 0 부터 37 까지다.

P3. 클립 오른쪽 끝 (NB-662)
`clips_children: true` panel offset [10.3, 0] size [33.3, 8] 안에 그보다 큰 단색 image (size [60, 8]). NB-662 예상: 칠해진 마지막 열이 X0 + 173 (41 + 133 - 1). 클립을 올림으로 한다면 174.

P4. 그리드 셀 간격은 그리드 크기 / 차원 (NB-666)
`grid_dimensions [4, 1]`, size [100, 10], `grid_item_template` 20x10 image. NB-666 예상: 셀 X 0, 25, 50, 75 (템플릿 너비 20 이 아니라 100/4). 템플릿에서 size 를 빼면 셀 너비 25.

P5. 템플릿 그리드 기본 크기 (NB-667)
같은 그리드에서 size 를 빼고 부모 200x50 에 둔다. 예상 그리드 80x10(4 x 20, 1 x 10). `"size": ["100%c + 10px", 10]` 판도 80.

P6. rescaling horizontal 가운데 정렬 (NB-666, NB-668)
`grid_rescaling_type: horizontal`, size [110, 40], `maximum_grid_items: 7`, 템플릿 20x10. 예상: 열 5, 행 2, 셀 X 5, 25, 45, 65, 85 (fmod(110,20)=10 의 절반 5 만큼 밀림), Y 0, 10. 그리드 높이를 기본으로 두면 같은 결과인지도 본다.

P7. fill_direction 은 채우는 순서를 바꾸지 않는다 (NB-665, NB-668)
rescaling none, `grid_fill_direction: vertical`, size [40, 30], 템플릿 10x10, `maximum_grid_items` 없음. 예상: Y 차원 3, X 차원 1 이므로 셀 너비 공식(그리드 너비 / X 차원)은 40, 셀 셋. 셀 위치는 열 수 = 40/10 = 4 로 행 먼저라 셋 모두 Y 0 에 X 0, 40, 80 (X 그리드 위치 x 40)으로 놓여 그리드 밖으로 나간다. 세로로 쌓이면 이 읽기가 틀린 것이다.

P8. 템플릿 셀의 grid_position 무시
P4 템플릿에 `"grid_position": [3, 0]` 을 준다. 예상: 위치 변화 없음(0, 25, 50, 75).

P9. use_priority 순서와 0 이하 (NB-669)
가로 stack_panel 100x10, `use_priority: true`, 자식 a 40 (priority 2), b 40 (priority 1), c 40 (priority 3), d 30 (priority 0). default 합 150 > 100 이므로 넘침. 예상: 정렬 d(0), b(1), a(2), c(3). R=100: d 보임 R=70, b 보임 R=30, a 숨김, c 숨김. 화면: d 와 b 만 보이고 스택 배치는 목록 순서라 b 가 X 0, d 가 X 40. priority 를 큰 수 먼저로 처리한다면 c 와 a 가 남는다.

P10. show_when_controls_are_hidden 이 넘칠 때 자리 경쟁 (NB-669)
P9 에 e 20 (`priority_rule: show_when_controls_are_hidden`, priority 5) 추가. 예상: e 는 정렬 마지막, R=30 에 20 이 들어가므로 보임. priority 를 0 으로 바꾸면 정렬 첫째로 보인다. 넘치지 않게(패널 200) 하면 e 는 숨는다.

P11. 보이다가 숨은 자식과 100%c (NB-671)
가로 stack `"size": ["100%c", 10]` 안 20, 30(`#visible` 바인딩으로 처음 true, 뒤에 false), 20. 예상: 처음 70, 숨긴 뒤 40, 셋째 자식 X 20. 숨긴 자식의 ui_tree 크기도 0. 일반 panel 부모도 70 에서 40.

P12. orientation none 과 use_priority (NB-670)
`"orientation": "none"`, `use_priority: true`, size [30, 100], 자식 셋 각 20x40. 예상: 세로로 쌓이고(Y 0, 40, 80), 우선순위 계산은 너비 합 60 > 30 이라 넘침으로 처리되어 priority 가 1 이상인 자식부터 숨는다.

## 남은 것
- GUI 배율 선택: 창 크기, `gfx_guiscale_offset`, 세이프 존에서 GuiData +0x5c 와 GUI 화면 크기(+0x48, +0x4c)를 정하는 함수를 찾지 못했다. 1009/4 가 253 이 되는 규칙도 모른다.
- 채우기(fill rectangle), 글자, 나인슬라이스 조각이 NB-661 맞춤을 거치는지. 0x145e81260 같은 다른 렌더러는 절대 위치를 GUI 좌표에서 정수로 잘라 넘긴다(배율 곱 전). 어떤 컨트롤이 그 경로인지 확인하지 않았다.
- 일반 image 컨트롤 렌더러가 vtable 슬롯(+0x40, 0x1461f5a70)을 부르는 위치. 직접 호출 세 곳 중 하나(0x145e7ea00)만 읽었다.
- 배율 읽기의 대체 배율 객체(렌더 컨텍스트 +0xb60)가 쓰이는 화면.
- 템플릿 없는 rescaling 그리드, `grid_dimension_binding` 이 있는 그리드의 셀 위치.
- NB-669 의 `_invisible`, `_first_hidden_child_index` 값을 읽는 쪽(바인딩 이름).
- 규칙 LAY-10, LAY-11: 08 문서 NB-314 는 `#size_binding_x` 를 px 크기로 읽었지만 1.26.65.1 실측은 부모 크기의 배수였다. 0x145e9fd70 의 크기 바인딩 분기(모드 인자)를 다시 읽어야 한다. 규칙은 바꾸지 않았다.
- 규칙 LAY-29 의 "엔진이 만든 그리드의 특정 칸을 덮어쓴다": 템플릿 그리드는 선언된 자식을 지우고(07 문서 NB-324) 템플릿 셀은 `grid_position` 을 무시하므로(NB-665) 코드로 설명하지 못했다.
- 규칙 LAY-58: 같은 절대 layer 는 안정 정렬(14 문서 NB-613)이라 뒤에 오는 글자가 위에 그려질 것인데 실측은 채우기가 글자를 덮었다. 그리기 목록을 채우는 순서를 찾지 못했다.
- 규칙 LAY-22, LAY-42, LAY-49, LAY-71: clips_children 그리기, scroll_view 역할 탐색과 박스 길이, `#anchored_offset_value_*` 효과, 휠 한 칸 거리를 1.26.70.3 에서 읽지 않았다.
