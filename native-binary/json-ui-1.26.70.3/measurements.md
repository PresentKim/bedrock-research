# 클라이언트 실측 기록 (Windows 1.26.70.3)

코드 읽기로 세운 규칙을 실제 클라이언트에서 확인한 결과다. 코드 읽기와 실측이 다르면 실측을 따른다.

## 측정 방법

- 게임: Windows Minecraft 1.26.70.3, 창 1920x1009, GUI 좌표계 480x253 (GUI 1 px = 화면 4 px).
- 측정 팩을 개발 리소스 팩으로 설치하고 빈 시험 월드에만 적용한 뒤 HUD에서 본다.
- 컨트롤 크기와 위치는 게임 안 컨트롤 트리(`ui_tree`)의 사각형으로 읽는다. 아래 px 값은 GUI px다.
- 콘텐츠 로그 파일은 약 4 KB 단위로 버퍼에 모였다가 기록된다. 게임을 강제 종료하면 기록되지 않은 줄이 사라지므로, 창을 정상 종료한 뒤 파일을 읽는다.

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
