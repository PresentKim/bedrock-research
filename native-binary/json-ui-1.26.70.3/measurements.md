# 클라이언트 실측 기록 (Windows 1.26.70.3)

코드 읽기로 세운 규칙을 실제 클라이언트에서 확인한 결과다. 코드 읽기와 실측이 다르면 둘 다 적고, 실측을 설명할 때까지 코드를 다시 읽는다.

## 측정 방법

- 게임: Windows Minecraft 1.26.70.3, 창 1920x1009, GUI 좌표계 480x253 (GUI 1 px = 화면 4 px).
- 측정 팩을 개발 리소스 팩으로 설치하고 빈 시험 월드에만 적용한 뒤 HUD에서 본다.
- 컨트롤 크기와 위치는 게임 안 컨트롤 트리(`ui_tree`)의 사각형으로 읽는다. 아래 px 값은 GUI px다.
- 콘텐츠 로그 파일은 약 4 KB 단위로 버퍼에 모였다가 기록된다. 게임을 강제 종료하면 기록되지 않은 줄이 사라지므로, 창을 정상 종료한 뒤 파일을 읽는다.

## 식과 % 토큰 jui70-exp (2026-12-11)

코드에서 계산한 예상과 비교했다. 게임 언어는 ko_KR 이다. 13건 중 12건이 맞았다.

| 사례 | 식 또는 text | 코드 예상 | 결과 | 판정 |
| --- | --- | --- | --- | --- |
| paren-drop 0 | `('x' + (('a' + ('b')) + 'c'))` | `abc` | `abc` | 맞음. `'x' +` 가 버려진다 (NB-722) |
| paren-drop 1 | `('x' + ('a' + ('b') + 'c'))` | `xabc` | `xabc` | 맞음 |
| paren-drop 2 | `('x' + (('a' + ('b'))) + 'c')` | `xabc` | `xabc` | 맞음. `)))` 는 둘을 닫는다 |
| range 0 | `('R' + (((6 - 0) > 5) and ((6 - 0) < 17)))` | `Rtrue` | `Rtrue` | 맞음 |
| range 1 | `('R' + ((5 < (6 - 0)) and ((6 - 0) < 7)))` | 빈 글, `expected a string.` 경고 | 같음 | 맞음 (NB-722, NB-405) |
| range 2 | `('n' + ('' + ((-1 + ((1 > 0) * 2)) * 5)))` | `9` | 빈 글, `expected a string.` 경고 | 다름. `'' +` 도 버려져 정수가 남은 것으로 보인다. 어느 묶음이 남는지 NB-722 를 다시 읽어야 한다 |
| file48 0 | `__rawtext` 가 있는 `$raw` | `(1 + 2)` | `(1 + 2)` | 맞음 |
| file48 1 | `__rawtext` 없는 `$noraw` | 빈 글, 경고 | 같음 | 맞음 (FILE-48) |
| file48 2 | `(1 + 2)` | 빈 글, 경고 | 같음 | 맞음 (NB-405) |
| file48 3 | `('%.3s' * 'abcdef')` | `abc` | `abc` | 맞음 |
| txt17 | `50%`, `%%`, `a%b c`, localize false 인 `50%` | `50`, `%`, `ab c`, `50%` | 같음 | 맞음 (NB-547) |
| txt17 | `%gui.done!`, `gui.done` | 번역 + `!`, 번역 | `완료!`, `완료` | 맞음 |

경고는 월드에 들어갈 때와 `ui_reload` 때 4줄씩 나왔다 (range 1, 2와 file48 1, 2).

## 레이아웃 해결기 r2 (2026-12-11)

`11-layout-solver.md` 의 실측 제안으로 만든 팩. 모두 가로 또는 세로 stack_panel, panel 안의 단색 image 다. 값은 GUI px.

| 사례 | 구성 | 결과 | 판정 |
| --- | --- | --- | --- |
| fill-three-odd | 가로 stack 121 안에 20, fill, fill, fill | fill 셋 모두 약 33.7 (화면 135 px씩, 위치 88, 223, 357) | 남은 101을 셋이 소수로 나눈다 (NB-331, NB-502) |
| hidden-child | 120 안에 숨은 20, 30, fill | 30짜리가 0에서 시작, fill 90 | 숨은 자식은 자리와 fill 몫 계산에서 0 (NB-504, NB-507) |
| stack-offset | 20, offset [10,3] 인 30, 20 | offset 자식이 20, 0 에 놓이고 다음 자식은 50 | 스택 자식의 offset 은 무시된다 (NB-504) |
| cross-fill | 가로 stack 높이 12 안의 높이 fill, min_size [30,5] 인 높이 fill | 높이 0, 그리고 5 | 교차 축 fill 은 0, min_size 까지만 커진다 (NB-506) |
| panel-fill | 일반 panel 안의 폭 fill, min_size [40,6] 인 폭 fill | 폭 0, 그리고 40 | 일반 부모 아래 fill 은 0 (NB-506) |
| vfill-max-default | 세로 stack 40 안에 5, max_size ["default",10] 인 fill, 5 | fill 높이 30 | max_size X 가 default 면 세로 fill 높이 상한이 붙지 않는다 (NB-503) |
| vfill-max-number | 같은 구성, max_size [100,10] | fill 높이 10 | X 가 숫자면 Y 상한 10 이 붙는다 (NB-503) |
| child-anchors | use_child_anchors 가로 stack 120x16 안 20x6 셋: center/center, right_middle/left_middle, bottom_left | (0,5), (40,5), (60,10) | 쌓는 축은 (from - to) x 자기 크기만큼 밀리고 교차 축은 앵커 식 (NB-505) |
| anchor-offset-expr | panel 120x20 안 20x6, bottom_right, offset ["-10px","50% - 12px"] | (90, 12) | 위치 = 앵커 + offset, % 는 부모 기준 (NB-508) |
| hidden-in-c | 폭 "100%c" 가로 stack 안 20, 숨은 30, 20 | stack 폭 40 | %c 합에 숨은 자식은 들어가지 않는다 |
| fraction-pos | offset 10.3, 폭 33.3 (화면 41.2 부터 133.2 px) | 화면 픽셀 969 부터 1102 까지 칠해진다 | 왼쪽 969.2 는 969, 오른쪽 1102.4 는 1103 으로 바깥쪽으로 넓혀 그린 것으로 보인다. 화면 배율 4에서 한 경우라 규칙으로 확정하지 않는다 |

## 텍스트 r2 (2026-12-11)

`12-text.md` 의 실측 제안. 모두 기본 글꼴(default8), 흰색 label, size 를 주지 않으면 측정 크기다. 값은 GUI px (폭 x 높이).

| 사례 | 결과 | 판정 |
| --- | --- | --- |
| `AAAA` normal | 24 x 10 | 글자 진행 폭 합 그대로. NB-529 의 줄 끝 -1.0 은 측정 크기에 들어가지 않는다 |
| `iiii`, `WWWW` | 8, 24 | i 진행 폭 2, W 6 |
| `AAAA` small, large, extra_large | 12 x 5, 48 x 20, 96 x 40 | 배율 0.5, 2, 4 (NB-531) |
| `AAAA` font_scale_factor 1.5 | 36 x 15 | 반올림 없이 곱한다 |
| `Aé` | 12 x 10 | é 는 ASCII 표 글자로 6 |
| `A一` | 12 x 10 | 유니코드 페이지로 그린 줄. 이번 결과만으로 글자별 폭은 나누지 못했다 |
| `가나` | 14 x 10 | 한글 글자당 7 로 보인다 |
| `§lAAAA` | 28 x 10 | 굵게는 글자당 +1 (NB-529) |
| `A` 한 줄, `A\nA` | 6 x 10, 6 x 20 | 줄 높이 10 |
| `A\nA` line_padding 4 | 6 x 28 | 줄마다 4 가 더해진다 (10 + 4) x 2 |
| `AAAA AAAA` 폭 30 | 30 x 20 | 단어 단위로 두 줄 |
| `AAAA` 폭 23 | 23 x 20 | 두 줄로 나뉜다. 글 폭 24 가 23 보다 크므로 "이하" 규칙과 맞다 |
| `AAAAAAAA` 폭 20, hide_hyphen false 와 true | 둘 다 20 x 30, 화면은 `AAA` `AAA` `AA` | 긴 단어는 글자 단위로 끊긴다. 두 경우 모두 하이픈이 보이지 않았다 |
| size 없는 label 을 `100%c` panel 안에 둠 | panel 24 x 10 | size 없는 label 은 측정 크기를 쓴다 (NB-533) |
| shadow true | 24 x 10 | 그림자는 측정 크기를 바꾸지 않는다 (NB-530) |

text_alignment right, center 사례는 화면 밖에 놓여 이번에 보지 못했다.

## golden kit 1차 (2026-12-11)

mcbe-json-ui-tester `feat/phase2` 커밋 26920c9의 `test/golden` 12개 사례.

| 사례 | 화면 결과 | 판정 |
| --- | --- | --- |
| stack-fill-two | 가로 stack 120 px 안에 빨강 20, 초록 fill 50, 파랑 fill 50. 파랑이 자 끝에서 멈춘다 | fill 자식이 둘이면 남은 폭을 똑같이 나눈다. NB-331의 "fill마다 남은 폭 전부" 읽기는 틀렸다 |
| stack-percent | 빨강 20 뒤 초록 "100%"가 120 px. 자 끝을 20 px 넘는다 | stack 축의 100%는 부모 전체 크기다 (NB-331 해당 부분 맞음) |
| default-size | size 없는 image가 부모 폭 120 px 전체 | 크기를 주지 않으면 부모의 100% (NB-305 맞음) |
| zero-cm | "0%cm" 폭 image가 0 px, 보이지 않음 | 0인 항은 0으로 계산된다 (NB-304 맞음) |
| same-name | 같은 네임스페이스의 두 파일(`_ui_defs`에서 a가 b보다 앞)이 같은 이름을 정의한다. 게임을 새로 켜서 5번 잰 결과 4번은 a의 "first file wins", 팩 설치 직후 처음 켠 1번은 b의 "second file wins" | 이기는 정의가 실행마다 고정되지 않는다. 대개 먼저 나온 파일이 이기므로 NB-205와 맞지만, 순서가 바뀌는 조건은 아직 모른다 |
| creation-order | 다섯 읽기 컨트롤이 모두 값을 찾았다 (A, A, B, C, D) | 기본 범위 view 바인딩은 앞뒤 형제, 사촌, 자손을 모두 찾는다. 로그 없음 (NB-107 맞음) |
| factory-template | 아무것도 그려지지 않음. 로그 1줄 (아래) | 팩토리 템플릿은 부분 트리로 해석되어 뒤쪽 컨트롤을 못 찾는다 (NB-108 맞음) |
| unset-binding-type | 빈 라벨. 경고 1줄 (아래) | 설정되지 않은 변수는 경고를 남긴다 |
| unset-variable-base | 자식 `child`가 만들어지지 않음. 오류 2줄 (아래) | 변수 base를 못 찾으면 그 자식은 건너뛴다 |
| extra-paren-variable | "extra paren..." 표시, 로그 없음 | 닫는 괄호가 하나 남는 변수식은 오류 없이 처리된다 |
| missing-base | "missing base drawn", 로그 없음 | 없는 @base라도 type이 있으면 그려진다 |
| self-base | "self base drawn", 로그 없음 | 자기 자신을 base로 가리켜도 오류 없이 그려진다 |

월드에 들어갈 때 한 번, `ui_reload` 때 한 번 같은 줄이 다시 나왔다 (중복 억제 없음, NB-446과 일치). 앞쪽 "UI Control: ... |" 사슬은 줄여 적는다.

```
[UI][error]-... UI Control: factory_template | UI Control: ft_owner | JSON UI control name could not be resolved: 'ft_source' (referenced by control 'ft_cell')
[UI][warning]-... UI Control: right | On Control Path: /hud_screen/.../golden_kit/right/unset_binding_type | Expected variable not found in ancestor tree: '$golden_unset_type'
[UI][error]-... UI Control: unset_variable_base | UI Control Key: child@$golden_unset_base | UI control reference not found: '$golden_unset_base'
[UI][error]-... UI Control: unset_variable_base | On Control Path: /hud_screen/.../unset_variable_base/child | Type not specified (or @-base not found) for control: child
```
