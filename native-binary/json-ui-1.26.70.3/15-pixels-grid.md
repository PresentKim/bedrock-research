# 15. 화면 픽셀 변환, 그리드 배치, 스택 우선순위, 숨은 자식과 %c

Windows 1.26.70.3 클라이언트(Minecraft.Windows.exe) 정적 분석. 레이아웃 용어(규칙, 항, 슬롯)는 08, 11 문서를 따른다. 항 종류 번호: 0 Parent size relative, 1 Self, 2 Child, 3 Largest Child, 4 Grid child size relative, 5 Absolute, 6 Anchor from, 7 Anchor to, 8 Grid item offset, 9 Rescaling grid item offset, 10 Grid item size, 11 Stack panel item offset, 12 Stack panel item parent size, 13 Stack panel item peer size, 14 Center grid item, 15 Dynamic grid position, 16 Dynamic grid dimension, 17 Fill grid dimension, 18 Offset delta, 19 Inherit max sibling size, 20 Stack Panel Visibility. 슬롯: 0 X, 1 Y, 2 Width, 3 Height, 4/5 오프셋 변화량, 6/7 XGridPosition/YGridPosition, 8/9 XGridDimension/YGridDimension, 10 StackPanelVisibility.

CRT 가져오기 확인: 0x1500cc3b0 은 `floorf`, 0x1500cc220 은 `ceilf` 로 가는 썽크다.

## NB-660 절대 위치는 부모 절대 위치 + 자기 상대 위치, 반올림 없음
- 함수: 0x145e408f0
- 확신도: 높음, 함수 전체를 읽었다.

- 컨트롤 +0x10, +0x14 는 절대 위치(GUI 좌표) 캐시다. 컨트롤 +0x18 의 비트 0x01 이 켜져 있으면 다시 계산한다.
- 계산: 부모(+0x88)가 있으면 부모의 절대 위치를 먼저 갱신해 읽고, 자기 상대 위치(+0x40, +0x44, 해결기가 쓴 값, 11 문서 NB-509)를 더한다. 부모가 없으면 상대 위치가 그대로 절대 위치다. 계산 뒤 비트 0x01 을 끈다.
- float 덧셈만 있고 반올림, 정수 변환은 없다. 그래서 GUI 좌표의 소수는 그리기 직전까지 그대로 남는다.
- 이 캐시는 위치를 물을 때 채워진다. 0x145e408f0 을 직접 부르는 곳은 173 곳이고, 이 함수 안에서도 부모는 비트 0x01 이 켜져 있을 때만 다시 계산한다. 새 컨트롤은 플래그 0x6d 로 시작하므로(18 문서 NB-905) 비트 0x01 이 켜진 채 만들어진다. 그리기, 입력 판정처럼 자기 위치를 묻는 일이 없고 그런 자손도 없는 컨트롤(그리는 자식이 없는 panel)은 레이아웃이 끝나 상대 위치와 크기(+0x48)가 정해져도 이 비트가 켜진 채 남는다고 본다(중간, 173 곳을 모두 읽지는 않았다).
- bedrock MCP 의 ui_tree 는 이 비트가 켜져 있거나 위치, 크기가 유한하지 않으면 `unpositioned` 로 적는다(Conduit `readControlNode`, `positionDirty = 1`). 그래서 `unpositioned` 는 해결기가 풀지 못했다는 뜻이 아니고, 그 컨트롤의 크기는 이 표시로 읽을 수 없다. 실측 jui70-k2 의 `lay54_empty`, 그 안의 `list`, `ci_pan` 이 모두 그리는 자손이 없는 panel 이다. 레이아웃을 다시 할 때 비트를 다시 켜는 함수는 찾지 않았다.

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
- 함수: 0x1461fa150 (렌더 컨텍스트 vtable 0x150508d20 +0xa8, 가위)
- 확신도: 높음 (가위 식과 부르는 조건, 보통 클립도 같은 열이라는 실측 e1, p3-clip-right; 23 문서 NB-977, NB-978)

사각형(왼, 오른, 위, 아래, GUI 좌표)을 받아 x = 자름(왼 x s), y = 자름(위 x s), 너비 = 자름((오른 - 왼) x s), 높이 = 자름((아래 - 위) x s) 정수 넷으로 바꾸고, 저장된 값과 다를 때만 갱신한다. 크기도 올리지 않고 버린다.

이 함수는 가위 사각형 설정이고, 묶음 그리기는 묶음의 가위 표시(`enable_scissor_test`, 기본 false)가 켜졌을 때만 부른다. 보통의 `clips_children`은 측정한 Windows 클라이언트에서 23 문서 NB-978 길(0..1 클립 사각형 상태)을 타고, 결과는 이 함수와 같은 식인 x = 버림(왼), 너비 = 버림(오른 - 왼)이다(NB-977). 그래서 `enable_scissor_test` 를 켜도 열은 바뀌지 않는다. 예: 화면 왼 40.8, 오른 174.0 이면 x 40, 너비 133(133.2 를 버림), 즉 40 부터 172 까지다(실측 e1 의 a 와 b 모두). 이미지(NB-661)는 크기를 올리므로 같은 사각형의 이미지보다 클립 오른쪽 끝이 최대 1 픽셀 더 안쪽일 수 있다.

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

vertical 의 n 에는 하한이 없다. 그리드 자식 수는 셀이 가진 그리드 공유 포인터로 읽은 자식 배열 길이(16 바이트 항목 수)이고, 포인터가 비면 n 은 바로 0 이다. n 이 0 이면 2 단계의 정수 나눗셈(0x140e72a4a `idiv`)에서 0 나누기 예외가 나 프로세스가 끝난다. horizontal, none 경로는 n = 최대(1, ...) 라 0 이 되지 않는다. 실측 jui70-ka-5 (`lay32-vertical`, kit `ka-5d.mjs`): HUD 에 20 x 16, `maximum_grid_items: 5`, 템플릿 10 x 8 세로 그리드를 둔 팩은 월드에 들어갈 때마다 Minecraft.Windows.exe 가 예외 0xc0000094, 오프셋 0xe72a4a 로 끝났고(Windows 응용 프로그램 이벤트 로그 7 회), 콘텐츠 로그는 남지 않았다. 셀 위치를 처음 계산하는 때에 왜 자식 수가 0 인지(셀을 그리드 자식 배열에 넣기 전에 평가하는지)는 읽지 않았다.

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

키를 쓰는 곳(0x140e70fe0 안, 쓰기 함수 0x140e70e50 은 bool, 0x140e70f10 은 int): `<자식 이름>_invisible` 은 숨긴 자식 자기의 property bag 에, `<패널 이름>_first_hidden_child_index` 는 스택 패널 자기의 bag 에 쓴다. 키는 컨트롤 이름 그대로에서 만들므로 이름이 `#` 로 시작하면 키도 `#` 로 시작하고, view 바인딩의 `source_control_name` 으로 그 컨트롤을 가리켜 읽을 수 있다. 두 쓰기 함수는 값이 바뀔 때만 리스너에 알린다. 실측(jui70-ka3-1): `#ka3sp` 스택이 넘쳐 `#ka3c2` 를 숨기자 `#ka3c2_invisible`, `#ka3sp_first_hidden_child_index` 를 읽는 라벨이 bag 기본값 `-` 에서 빈 글로 바뀌었다. 숨긴 적 없는 `#ka3c1_invisible` 는 `-` 로 남았다. 라벨 텍스트로 bool 과 int 는 빈 글로 보였다. jui70-ka3-4 에서 `#visible` 로 받으니 `#ka4c2_invisible` 은 true, `(#ka4sp_first_hidden_child_index = 1)` 은 true 였고, 스택이 80 폭으로 넓어져 `#ka4c2` 가 다시 보인 뒤에도 둘 다 그대로였다. 숨긴 적 없는 `#ka4c1_invisible` 은 쓰이지 않아 상자가 숨은 채였다.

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

## NB-771 #size_binding_x/y 는 부모 크기 배수, _absolute 는 px
- 함수: 0x145e9fd70 (해시 0x3c7cd832, 0x3d7cd9c5, 0xf8a28f2a, 0x8feb27ef 분기), 0x140dcf0c0 (두 축 크기 식 만들기), 0x140dcf1a0 (비교), 0x145ea5d80 (size 바꾸기), 0x145ea5110 (값을 float 로), 0x140e74f60 (크기 항을 레이아웃 항으로)
- 확신도: 높음, 네 분기와 항 변환을 모두 읽었다. 08 문서 NB-314 의 "px 크기" 설명은 `_absolute` 에만 맞는다.

크기 식의 항(08 문서 NB-302)은 (종류, 계수, 부호)다. 종류 0 은 px(Absolute), 1 은 부모 Width 비율, 2 는 부모 Height 비율, 3, 4 는 자기 Width, Height 비율이다. 문자열 `"50%"` 는 파서가 100 으로 나눈 0.5 를 계수로 넣는다.

| 바인딩 | 바뀌는 축의 새 항 |
|---|---|
| `#size_binding_x` | 종류 1, 계수 = 값 |
| `#size_binding_y` | 종류 2, 계수 = 값 |
| `#size_binding_x_absolute` | 종류 0, 계수 = 값 |
| `#size_binding_y_absolute` | 종류 0, 계수 = 값 |

- 값 변환: 정수, 부호 없는 정수, 실수는 float 로, bool 은 true 1, false 0. 문자열과 null 은 숫자로 읽지 않는다.
- 비율 항에 값이 100 으로 나뉘지 않고 그대로 들어가므로 `#size_binding_x` 0.5 는 부모 너비의 50%, 2 는 200% 다. 1.26.65.1 실측(100 너비 부모에서 .5 는 50, 2 는 200, `_absolute` 20 은 20)과 맞는다.
- 새 크기 식은 두 축 모두 일반 모드(1)이고 축마다 항이 하나다. 바인딩하지 않은 축은 지금 size 식의 첫 항(종류와 계수)만 옮긴다. `["100% - 10px", 20]` 같은 식이면 첫 항 100% 만 남는다. 그 축의 식에 항이 없으면(default, fill) 무엇을 옮기는지는 확인하지 않았다.
- 새 식이 지금 식과 다를 때만 바꾸고 X, Y, Width, Height 규칙을 다시 만든다.
- 이 분기는 레이아웃 컴포넌트만 찾고 `use_anchored_offset` 을 보지 않는다.

## NB-772 #anchored_offset_value_x/y
- 함수: 0x145e57650 (0x145e5a5bb 부근, `use_anchored_offset` 파싱), 0x145e9fd70 (해시 0xd79dd4c9, 0xd69dd336 분기), 0x140dd0710 (적용)
- 확신도: 높음 (항 구성), 중간 (컨트롤 화면 위치 결과는 08 문서 NB-308 식으로 계산한 것)

- `use_anchored_offset` 이 true 일 때만 0x18바이트 컴포넌트(+0x8 소유 컨트롤, +0x10, +0x14 마지막 x, y 값)를 만든다. 없으면 두 바인딩 분기는 아무것도 하지 않는다.
- 두 바인딩 중 하나가 들어오면 0x140dd0710 이 컨트롤 property bag 의 `#anchored_offset_value_x`, `#anchored_offset_value_y` 를 둘 다 다시 읽는다(숫자가 아니면 0). `_absolute` 이름은 읽지 않는다. 두 값이 모두 마지막 값과 같으면 끝.
- `anchor_to` 를 `anchor_from` 과 같게 바꾼다.
- X 항: `anchor_from` 이 왼쪽 열(top_left, left_middle, bottom_left)이나 오른쪽 열(top_right, right_middle, bottom_right)이면 offset X 식을 지우고 종류 1(부모 Width 비율), 계수 x 인 항 하나로 바꾼다. 왼쪽 열은 양, 오른쪽 열은 음 부호다. 가운데 열이면 X 식을 건드리지 않는다.
- Y 항: 위 줄(top_*)이나 아래 줄(bottom_*)이면 offset Y 식을 종류 2(부모 Height 비율), 계수 y 인 항 하나로 바꾼다. 위 줄은 양, 아래 줄은 음 부호다. 가운데 줄이면 건드리지 않는다.
- 그래서 값 v 는 앵커 쪽 가장자리에서 안쪽으로 부모 크기 x v 만큼 민다. center 는 어느 축도 바뀌지 않는다. left_middle 같은 가장자리 앵커는 X 만 바뀐다.

## NB-773 그리기 묶음은 뒤에서부터 같은 키를 찾아 합친다
- 함수: 0x146427070 (묶음 만들기), 0x14641d360 (묶음 찾기 또는 추가), 0x146419a50 (키 비교), 0x1464196d0, 0x14641d060 (키 만들기)
- 확신도: 중간 (찾기와 비교), 낮음 (규칙 LAY-58, LAY-55 와의 연결)

- 14 문서 NB-613 의 정렬 뒤, 항목마다 키를 만든다. 키 첫 필드는 묶음 종류, 둘째는 컨트롤의 절대 layer(+0x64)이고 그 뒤에 색 네 값(255 를 곱해 바이트로 비교), 재질 번호, 렌더 상태, 문자열 두 개(가상 함수로 얻음) 등이 들어간다.
- 0x14641d360 은 이미 만든 묶음을 끝에서부터 처음까지 모두 훑어 키가 같은 첫 묶음을 돌려준다. 다른 키의 묶음을 만나도 멈추지 않는다. 없을 때만 끝에 새 묶음을 만든다. 항목은 찾은 묶음의 목록에 붙는다.
- 그래서 같은 layer 에서 "글자 A, 채우기 B, 글자 C" 순서로 들어오고 A 와 C 의 키가 같으면 C 는 A 의 묶음에 들어가 B 보다 먼저 만들어진 묶음과 함께 그려질 수 있다. 묶음이 만들어진 순서대로 그려진다면 안정 정렬 순서와 달리 뒤에 온 글자가 채우기 아래에 놓인다.
- 묶음을 그리는 순서와 글자 묶음의 키는 NB-774.

## NB-774 묶음은 만든 순서로 그리고, 글자 키에는 layer, 알파, 클립만 있다
- 함수: 0x146427070 (묶음 만들기와 그리기), 0x1464196d0 (label, image 키), 0x14641d060 (custom renderer 키), 0x14641d360, 0x146419a50, 0x145e24970 (label 그리기, vtable 0x1504f8340 슬롯 +0x88), 0x1461f36d0 (글자 대기열에 넣기), 0x1461f3c70 (대기열 비우기)
- 확신도: 높음 (키 필드, 그리는 순서), 중간 (LAY-55, LAY-58 의 화면에 어떤 항목이 먼저 들어왔는지는 실측 구성에서 추론)

- 항목마다 컴포넌트를 label(번호 전역 0x153a7fbf8), image(0x1539a8af8), custom renderer(0x153a7fbb0) 순서로 확인하고, 있는 것마다 키를 만들어 NB-773 의 찾기로 묶음에 넣는다. 묶음 하나는 label, image, custom renderer 목록을 따로 가진다.
- label 키: 종류 0, 절대 layer(+0x64), 렌더 알파, 클립 사각형. 색, 재질, 글꼴, 문자열은 비워 둔다. 그래서 layer, 알파, 클립이 같은 글자는 글꼴이나 색이 달라도 모두 같은 키다.
- image 키: layer, 알파, image 컴포넌트의 색, 재질 번호(플래그에 따라 2, 3, 4 또는 기본), 클립, 텍스처 문자열. 텍스처나 색이 다르면 다른 키다.
- 그리기: 묶음 배열을 만든 순서(앞에서부터)로 돈다. 묶음 안에서는 image 를 먼저, 그다음 custom renderer, 마지막에 label 을 그린다. label 은 렌더 컨텍스트 슬롯 0x18 로 알파를 정한 뒤 각 label 의 그리기(0x145e24970)가 글자를 컨텍스트 대기열(+0x80)에 넣고, 슬롯 0x38(0x1461f3c70)이 대기열을 모두 그리고 비운다. 글자는 그 묶음 자리에서 그려지고 프레임 끝으로 미뤄지지 않는다.
- 결론: 같은 layer 에서 글자의 위치는 같은 키의 첫 글자가 묶음을 만든 자리다. 그 뒤에 새 키로 만들어진 image 묶음(다른 텍스처나 색의 바탕)은 그 글자 묶음보다 늦게 그려지므로, 트리 순서로 바탕보다 뒤에 오는 글자도 덮는다. 바탕보다 높은 layer 의 글자는 다른 키라 따로 정렬되어 항상 위에 그려진다.
- 규칙 LAY-55, LAY-58 의 "같은 layer 의 바탕이 글자를 덮는다"는 이 순서로 설명된다. 각 화면에서 어느 항목이 먼저 묶음을 만들었는지는 실측 구성을 보고 추론했다. "건드리면 나타난다"는 호버 등으로 바탕 image 의 텍스처나 색이 바뀌어 키가 달라지고 묶음 순서가 바뀌는 경우로 보지만 확인하지 않았다.

## NB-779 scroll_view 갱신: 한 축, 박스 길이, 감속과 되돌림
- 함수: 0x145ebbef0 (프레임 갱신), 0x145eb92f0 (박스 길이와 바 보이기), 0x145e45510 (속성 파싱, `scroll_speed`, `scrollbar_box`, `scrollbar_track`, `scroll_view_port`, `scroll_content`, `scroll_box_and_track_panel`, `vertical_scroll_delta`, `jump_to_bottom_on_update`, `touch_mode`)
- 확신도: 높음 (축, 범위, 박스 길이, 상수), 중간 (물리 필드의 의미)

- 축: 스크롤 상자의 `draggable` 바이트(+0x170)가 1(`horizontal`)이면 가로, 그 밖은 세로다. 범위는 [0, 최대(0, 내용 크기 - 뷰포트 크기)]이고 그 축 하나만 쓴다.
- 박스 길이(0x145eb92f0): 트랙 길이 x 비율. 비율 = 뷰포트 / 내용을 [0.1, 1.0] 으로 자른 값이고, 박스 크기 규칙에는 올림한 정수를 넣는다. 비율이 정확히 1.0(내용이 들어맞음)이면 `#scrollbar_hit_bottom` 을 참으로 쓰고, 스크롤 뷰의 바이트 +0x84 가 꺼져 있으면 바 패널을 숨기고 `#scroll_bar_visible` 을 거짓으로 쓴다. 그 밖에는 바 패널을 보이고 참으로 쓴다.
- `jump_to_bottom_on_update` 가 켜져 있으면 범위의 최대가 바뀔 때 위치와 목표를 끝으로 옮기고 속도를 0 으로 둔다. bag 의 `#force_scroll_to_end` 가 참이면 거짓으로 되돌리고 위치를 끝으로 옮긴다.
- 프레임 시간은 0.25 초로 자르고 0.01 초 단위로 나눠 적분한다. 범위 안에서는 속도 반대 방향으로 초당 200 단위의 감속이 붙는다. 범위를 벗어나면 가장자리로 용수철 힘(거리 x 300, 감쇠 계수 34.64 = 2 x 루트 300)이 붙는다. 목표 위치가 있는 상태(+0xb8)에서는 목표로 용수철 힘(거리 x 1000, 감쇠 63.25 = 2 x 루트 1000)이 붙는다. 속도는 [-2000, 2000] 으로 자르고, 위치는 범위 밖으로 +0xa8 만큼까지만 나간다.
- 내용 오프셋은 위치에 8 을 곱해 정수로 자른 값 x 0.125 의 음수다. 그래서 내용은 GUI 1/8 단위로 움직이고, 그 정수가 바뀐 프레임에만 오프셋을 다시 쓴다.
- 결과 바인딩: 위치가 (내용 높이 - 뷰포트 높이, 축과 상관없이 세로 차이) 이상이면 `#scrollbar_hit_bottom` 을 참으로 쓰고, `#scrolled_to_end` 에는 (범위 최대 <= 위치)를 쓴다. 이 두 쓰기는 (위치 x 8)의 정수가 지난 프레임 위치(+0x8c)와 다른 프레임에만 한다. 그래서 움직이지 않은 뷰는 처음 쓴 값을 그대로 갖는다. jui70-ka3-4 에서 맨 위에 그대로 있는 뷰(내용 50, 뷰 20)도 `#scrolled_to_end` 가 참이었다. +0x8c 의 처음 값과 첫 쓰기 때의 범위 최대는 읽지 않았다(추론: 내용 크기가 풀리기 전 범위 최대 0 에서 한 번 쓴 값).
- 휠 한 칸이 위치나 목표에 더하는 값을 만드는 곳은 NB-945 에 있다.

## NB-945 scroll_view 휠 이벤트는 위치를 바로 옮긴다
- 함수: 0x145eba220 (scroll_view 컴포넌트 이벤트 처리, vtable 0x1504fabd8 의 +0x20 슬롯, 종류 9 분기), 0x145eb9bb0 (위치 정하기), 0x145ebbef0 (NB-779 갱신)
- 확신도: 높음 (분기와 식), 낮음 (이벤트의 y 값이 화면 `vertical_scroll_delta` 라는 것, 1.26.65.1 읽기를 옮긴 것)

- 이벤트 종류 9 에서 함수 정적 변수(0x153a80044)에 `-scroll_speed`(컴포넌트 +0x7c)를 처음 한 번만 저장한다. 그 뒤로는 어느 scroll_view 가 이벤트를 받든 처음 저장한 값을 쓴다.
- 증가량 = 정적 값 x 이벤트의 y(이벤트 +0x14 정수를 실수로 바꾼 값)이고, 세로 후보 위치는 지금 위치(+0x88) + 증가량이다. 가로 후보 위치는 지금 위치 + 이벤트 +0x10 정수이고 `scroll_speed` 를 곱하지 않는다.
- 0x145eb9bb0 은 축(스크롤 상자 `draggable` 이 horizontal 이면 x, 아니면 y)의 값을 [0, 최대(0, 내용 크기 - 뷰포트 크기)] 로 자르고, 위치와 +0xac 에 같은 값을 쓰고 속도(+0x90, +0xb0)를 0 으로 둔 뒤 경과 시간 0 으로 NB-779 갱신을 한 번 돈다. 목표 용수철이나 감속 없이 그 자리로 바로 간다.
- 이 경로 어디에도 뷰나 내용 크기를 곱하는 항이 없다. 한 칸 거리는 `scroll_speed` x 이벤트 y 이고 자르기만 크기를 본다. 1.26.65.1 의 같은 읽기(정적 변수, 바로 이동)가 1.26.70.3 에서도 그대로다.
- 이벤트 y 를 만드는 곳(1.26.65.1 에서 화면 `vertical_scroll_delta` getter 로 읽은 값)은 1.26.70.3 에서 다시 찾지 못했다.

## NB-946 scroll_view 의 누름 처리는 내용 크기를 보지 않는다
- 함수: 0x145eba220 (종류 1 분기)
- 확신도: 높음 (분기), 낮음 (반환값의 뜻)

- 종류 1(버튼 이벤트)에서 버튼 id 가 컴포넌트 +0x64 와 같으면: 눌림(상태 1)은 끌기 상태(+0xb8)를 켜고 속도와 끈 거리(+0xd0)를 0 으로 두고 1 을 돌려준다. 뗌(상태 0, 2)은 끌기 상태를 끄고, 끈 거리가 문턱(+0x78)보다 크면 0, 아니면 1 을 돌려준다.
- 이 분기는 내용 크기, 뷰포트 크기, 스크롤 범위를 읽지 않는다. 내용이 비어 범위가 0 이어도 같은 처리를 한다.
- 반환값 1 이 "이 컴포넌트가 이벤트를 가졌다" 는 뜻인지는 컴포넌트 이벤트를 나눠 주는 쪽을 읽지 않아 정하지 못했다. 규칙 LAY-57 의 "빈 스크롤 영역이 아래 버튼의 터치를 가져갔다" 는 1 이 가져감이라면 이 분기로 설명된다.

## NB-947 `_first_hidden_child_index` 를 읽는 곳
- 함수: 0x148d35360 (읽기), 0x148d7f5c0, 0x148d7fdc0 (부르는 곳), 0x140e70fe0 (쓰기, NB-669)
- 확신도: 높음 (쓰기와 읽기의 키 모양), 중간 (읽는 쪽이 상점 설명 컴포넌트라는 것은 같은 영역의 소스 경로 문자열 `store/servicecomponent/DescriptionComponent.cpp` 와 부르는 곳의 문자열로 정함)

- 쓰는 쪽은 일반 stack_panel 의 `use_priority` 평가다. 넘칠 때 패널 이름 + `_first_hidden_child_index` 에 정수를 쓴다(NB-669). 상점 전용 분기가 아니다.
- 이 이름을 읽는 코드는 0x148d35360 하나다. 받은 접두어 + `_first_hidden_child_index` 키를 bag 에서 정수(종류 1, 2)로 읽어, 그 번호 앞의 항목은 건너뛰고 뒤 항목으로 다른 목록을 만든다. 부르는 두 곳은 `#row_collection_name`, `#row_collection_index`, `#collapsed_collection_name` 을 쓰고 한 곳은 `languages_factory_first_hidden_child_index` 문자열을 쓴다.
- 그래서 `tags_factory_first_hidden_child_index`, `languages_factory_first_hidden_child_index` 를 소비하는 것은 상점 설명 컴포넌트뿐이고, 값 자체는 `use_priority` 를 켠 어느 stack_panel 이든 자기 이름으로 만든다. 키에 `#` 가 붙지 않으므로 view 바인딩의 `source_property_name`(`#` 필요, 06 문서 NB-143)으로는 읽을 수 없다(패널 이름이 `#` 로 시작하지 않는 한).

## NB-948 크기 규칙의 기본 상한 32767 과 큰 템플릿 grid
- 함수: 0x140e7f860, 0x140e80870 (NB-309 클램프), 0x140e79600 (NB-667 템플릿 grid 크기, NB-666 셀 위치)
- 확신도: 낮음. 각 조각은 기존 NB 로 확인한 것이고, 규칙 COL-49 와의 대응은 추론이다.

- 템플릿 grid 의 높이는 Y 차원 x 템플릿 높이로 다시 만들어진다(NB-667). 같은 규칙의 상한은 `max_size` 가 없으면 32767 이다(NB-309). 클램프는 grid 덮어쓰기 뒤에도 규칙에 남는 경계로 보인다(덮어쓰기는 항만 지운다).
- 셀 Y = Y 그리드 위치 x (grid 높이 / Y 차원) 이다(NB-666). grid 높이가 32767 로 잘리면 셀 간격은 템플릿 높이보다 작아져 셀이 겹친다.
- 2열, 셀 높이 30 에서 2000 개는 1000 행 30000 으로 상한 아래, 3000 개는 1500 행 45000 으로 상한 위다. 규칙 COL-49 의 경계(2000 은 정상, 3000 부터 깨짐)와 맞는다. 다만 이 식이면 셀은 32767 높이 안에 약 21.8 간격으로 겹쳐 놓여야 하고, "맨 위 약 200 px 안" 모양은 설명하지 못한다.

## NB-949 가로 stack_panel 안의 기본 크기 세로 stack_panel 은 너비 순환을 만든다
- 함수: 0x140e79600 (스택 패널 자기 크기, NB-670), 0x140e7f860 (기본 크기, 08 문서 NB-305), 0x140e81830 (해결 루프, 08 문서 NB-312)
- 확신도: 중간 (순환 자체), 낮음 (규칙 LAY-51 측정 구성이 이 경우였는지)

- size 를 주지 않은 가로 stack_panel 의 너비는 `100%c` 다(NB-670). 자식 세로 stack_panel 은 너비(자기 교차 축)가 기본값 부모의 100% 다. 부모 너비는 자식 너비 합에, 자식 너비는 부모 너비에 기대므로 같은 축의 순환이다.
- 해결기는 이 규칙들을 풀지 못하고 `JSON UI unsolvable layout rule set for controls: %s` 를 남긴다. 그 너비에 기대는 규칙(너비로 측정하는 label 의 높이, 그 합인 세로 스택 높이)도 풀리지 않는다. 풀리지 않은 규칙의 값은 정하지 못했지만(NB-312), 처음 값 0 이 남는다면 높이 0 이 된다.
- `panel` 은 `%c` 기본값이 없으므로 같은 자리에 panel(너비 기본 100%, 높이 `100%cm`)을 두고 두 세로 스택을 왼쪽 위, 오른쪽 위에 붙이면 순환이 없다. 세로 스택에 고정 너비를 주는 것도 순환을 끊는다.

## 실측 제안

모든 경우는 GUI 배율 4(창 1920x1009)에서 ui_tree 사각형(화면 픽셀)과 스크린샷 픽셀 열로 판정한다. 부모는 `top_left` 에 고정한 panel.

P1. 위치 소수와 크기 소수 분리 (NB-661)
단색 image 둘, 같은 부모 안: A offset [10.3, 0] size [33.3, 4], D offset [10.9, 20] size [33.2, 4]. 부모 화면 x 를 X0 라 하면 정확한 가장자리는 A 41.2 부터 174.4, D 43.6 부터 176.4 (X0 기준).
NB-661 예상(왼쪽 버림, 크기 올림): A 는 41 부터 174 열(134 픽셀), D 는 43 부터 175 열(132.8 을 올린 133 픽셀). 가장자리마다 왼쪽 내림, 오른쪽 올림이라면 D 는 43 부터 176 열이다. A 로는 두 읽기를 가를 수 없고 D 가 한 열 차이로 가른다.

P2. 음수 위치 (NB-661 자르기 방향)
image offset [-0.3, 0] size [10, 4] 를 화면 왼쪽 끝(부모 X0 = 0)에 둔다. 0 쪽 자르기면 0 부터 39 까지 칠해지고, 내림이면 -2 부터라 화면에는 0 부터 37 까지다.

P3. 클립 오른쪽 끝 (NB-662, NB-977)
`clips_children: true` panel offset [10.3, 0] size [33.3, 8] 안에 그보다 큰 단색 image (size [60, 8]). 예상: 칠해진 마지막 열이 X0 + 173 (41 + 133 - 1). 클립을 올림으로 한다면 174.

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
- 채우기, 글자, 나인슬라이스 조각, gradient 의 맞춤은 23 문서 NB-979 에 있다. 0x145e81260 같은 다른 렌더러는 절대 위치를 GUI 좌표에서 정수로 잘라 넘긴다(배율 곱 전). 어떤 컨트롤이 그 경로인지 확인하지 않았다.
- 일반 image 컨트롤 렌더러가 vtable 슬롯(+0x40, 0x1461f5a70)을 부르는 위치. 직접 호출 세 곳 중 하나(0x145e7ea00)만 읽었다.
- 배율 읽기의 대체 배율 객체(렌더 컨텍스트 +0xb60)가 쓰이는 화면.
- 템플릿 없는 rescaling 그리드, `grid_dimension_binding` 이 있는 그리드의 셀 위치.
- NB-669 의 `_invisible` 값을 읽는 쪽. `_first_hidden_child_index` 는 NB-947.
- 규칙 LAY-29 의 "엔진이 만든 그리드의 특정 칸을 덮어쓴다": 템플릿 그리드는 선언된 자식을 지우고(07 문서 NB-324) 템플릿 셀은 `grid_position` 을 무시하므로(NB-665) 코드로 설명하지 못했다.
- GUI 배율 후보로 +0x5c 와 +0x60 에 같은 값을 쓰고 나눗셈과 정수 변환이 있는 함수 12 개를 훑었다. 0x14106c0e0 은 렌더 패스였고 나머지도 GuiData 쓰기로 확인된 것이 없다. `gfx_guiscale_offset`(옵션 번호 0xfb)을 읽는 곳은 설정 화면 0x1421c7220, 0x144d4a030 과 로그 함수들뿐이었다.
- NB-774 에서 "건드리면 글자가 나타난다"(LAY-55)가 키 변화 때문인지.
- 규칙 LAY-22 의 그리기 쪽 클립은 23 문서 NB-965, NB-966 에 있다. 0x1463e8280, 0x1463f0250 은 가장 가까운 `clips_children` 조상을 읽는 포커스 코드이고, 0x145eb2d00 은 입력 쪽(14 문서 NB-614)이다.
- 규칙 LAY-42: 역할 컨트롤 넷 중 박스 아닌 것이 없을 때의 동작. 역할 함수 객체 vtable 0x1504f9280, 0x1504f92b0, 0x1504f92e0, 0x1504f9310, 0x1504f9340 은 찾았지만 읽지 않았다.
- 규칙 LAY-71: 휠은 목표 용수철을 쓰지 않고 바로 옮긴다(NB-945). 남은 것은 이벤트 y 를 만드는 곳과, 실측 한 칸(GUI 약 14)이 `scroll_speed` 15 와 맞지 않는 이유.
- 규칙 LAY-14(크기 바인딩 + use_anchored_offset + 컬렉션 칸에서 클라이언트 종료): 두 바인딩 분기(NB-771, NB-772)는 읽었지만 종료로 이어지는 경로는 찾지 못했다. 측정 기록에 크기 바인딩 값과 칸 구성이 없다.
- 규칙 LAY-51: NB-949 의 순환이 후보다. DF 측정 구성이 남아 있지 않아 같은 경우였는지는 모른다.
- 규칙 LAY-57: NB-946 의 반환값 뜻. 컴포넌트 이벤트를 나눠 주는 함수와 반환값을 쓰는 곳을 찾지 못했다(0x146407180 은 화면 컨트롤러 처리기 분배라 다른 함수다).
- 규칙 COL-49: NB-948 은 경계만 설명하고 셀이 위에 모이는 모양은 설명하지 못한다.
- NB-771 에서 바인딩하지 않은 축의 식에 항이 없을 때(default, fill) 옮기는 값.

## 실측 제안 (NB-771 ~ NB-779)
- P13. 크기 바인딩과 나머지 축 식: 부모 100x100 안 panel `"size": ["100%", "100% - 20px"]`, `#size_binding_x` 를 0.5 로. NB-771 대로면 50x100(Y 의 -20px 이 사라짐). 그대로 80 이면 읽기가 틀린 것이다.
- P14. 가장자리 앵커: 100x100 부모 안 10x10 panel, `use_anchored_offset: true`, `anchor_from: "right_middle"`, `#anchored_offset_value_x` 0.1, `#anchored_offset_value_y` 0.3. NB-772 대로면 오른쪽에서 10 안쪽(X 80), Y 는 선언 offset 그대로(가운데 45).
- P15. 묶음 합치기: 한 panel 안 같은 layer 에 label A, 그 아래 전체를 덮는 단색 image B, label C 를 이 순서로 두고 A, C 의 글꼴과 색을 같게. C 만 가려지면 NB-774 와 맞는다. label 키에는 색과 글꼴이 없으므로 C 의 색을 바꿔도 가려진 채여야 하고, C 의 layer 를 1 올리면 보여야 한다.
- P16. 스크롤 박스 하한: 내용 1000, 뷰포트 50, 트랙 100 인 scroll_view. NB-779 대로면 박스 길이 10(비율 0.05 가 0.1 로 올라감).
- P17. 스크롤 오프셋 단위: 스크롤을 끌다가 놓은 뒤 내용의 ui_tree 위치가 GUI 0.125 의 배수인지 본다.

## 실측 제안 (NB-945 ~ NB-949)
- P18. 크기 상한과 템플릿 grid (NB-948): `grid_dimensions [1, 120]`, 템플릿 10x300 image, grid size 없음. 클램프가 있으면 grid 높이 32767, 10 번 셀 Y = 10 x 32767 / 120 = 2730.6. 없으면 36000, Y 3000. `[1, 100]`(30000)은 두 경우 모두 Y 3000 이다.
- P19. 휠 한 칸 (NB-945): `scroll_speed` 를 15 와 30 으로 둔 scroll_view 두 개를 한 화면에 두고, 30 쪽을 먼저 휠로 한 칸 내린 뒤 15 쪽을 한 칸 내린다. 코드대로면 정적 값 때문에 두 번째도 첫 번째와 같은 거리를 움직인다. 화면을 다시 열어도(프로세스를 끄기 전까지) 그 값이 남는다.
- P20. 빈 스크롤 영역과 아래 버튼 (NB-946): 화면 전체를 덮는 빈 `common.scrolling_panel` 아래에 버튼을 두고 누른다. 눌리지 않으면 반환값 1 이 가져감이라는 읽기와 맞다.
- 아래 kit 의 `lay51-cycle` 은 NB-949 대로면 콘텐츠 로그에 unsolvable 줄이 생기고 `c1`, `c2` 가 풀리지 않는다(값 0 이 남는지 본다). `lay51-panel` 은 두 열 높이가 10 이고 panel 높이도 10 이다. `lay54-empty` 는 높이 8, `lay54-two` 는 28 이다(08 문서 NB-304, NB-671). 실측 jui70-k2 에서 `lay54-two` 는 28 이었고, `lay54-empty` 는 그리는 자손이 없어 `unpositioned` 로 나와 높이를 읽지 못했다(NB-660). 다시 잴 때는 아래 `lay54-empty-img` 처럼 `list` 를 image 로 바꾼다. image 는 자기를 그리므로 위치가 계산되고, `%c` 변환은 종류와 상관없으므로 높이 8 이 나와야 한다.

```js
const C = { r: [1, 0.2, 0.2], g: [0.2, 1, 0.2], b: [0.3, 0.5, 1] };
const TL = { anchor_from: 'top_left', anchor_to: 'top_left' };
const box = (color, size, extra = {}) => ({ type: 'image', texture: 'textures/ui/White', color: C[color], size, ...TL, ...extra });
const stack = (orientation, controls, extra = {}) => ({ type: 'stack_panel', orientation, controls, ...TL, ...extra });
const panel = (w, h, controls, extra = {}) => ({ type: 'panel', size: [w, h], controls, ...extra });

export const cases = [
  { id: 'lay51-cycle', root: panel(200, 40, [{ row: stack('horizontal', [{ c1: stack('vertical', [{ a: box('r', [20, 10]) }]) }, { c2: stack('vertical', [{ b: box('g', [20, 10]) }]) }], { size: ['default', 20] }) }]) },
  { id: 'lay51-panel', root: panel(200, 40, [{ row: panel('100%', '100%cm', [{ c1: stack('vertical', [{ a: box('r', [40, 10]) }], { size: [40, '100%c'] }) }, { c2: stack('vertical', [{ b: box('g', [40, 10]) }], { size: [40, '100%c'], anchor_from: 'top_right', anchor_to: 'top_right' }) }], TL) }]) },
  { id: 'lay54-empty', root: panel(200, 40, [{ list: panel(100, '100%c + 8px', [], TL) }]) },
  { id: 'lay54-empty-img', root: panel(200, 40, [{ list: box('b', [100, '100%c + 8px'], { controls: [] }) }]) },
  { id: 'lay54-two', root: panel(200, 40, [{ list: panel(100, '100%c + 8px', [{ a: box('r', [100, 10]) }, { b: box('g', [100, 10], { offset: [0, 10] }) }], TL) }]) },
];
```
