# 08. 레이아웃 (크기, 위치, 앵커, 해결기)

Windows 1.26.70.3 클라이언트(Minecraft.Windows.exe)에서 JSON UI 레이아웃이 어떻게 해석되고 풀리는지 정리한다. 모든 내용은 바이너리 정적 분석 결과이며, 게임 안 실측은 하지 않았다. 바닐라 UI 샘플은 1.26.50.4 기준이다.

용어:
- 크기 식: `size`, `offset`, `min_size`, `max_size` 한 축의 값. 파서가 이것을 항(term) 목록과 모드 하나로 바꾼다.
- 레이아웃 규칙(rule): 컨트롤 하나의 X, Y, Width, Height 같은 값 하나를 계산하는 노드. 규칙은 다른 규칙 값에 의존하는 항들의 합이다.

## NB-301 크기 식이 받을 수 있는 JSON 값
- 함수: 0x145e6e0d0 (offset/size/min_size/max_size 공통 진입), 0x145e95e70 (배열 여부 확인), 0x140db31e0 (두 축 파서), 0x140dce350 (한 축 파서)
- 확신도: 높음, 네 속성이 같은 경로로 들어가는 것과 분기 조건을 직접 확인했다.

속성 값 하나에 대해 다음 순서로 판단한다.

| 값 | 처리 |
|---|---|
| `"@"`로 시작하는 문자열 | 애니메이션 참조로 보고 0x145e5d010 으로 넘긴다. 크기 식으로 파싱하지 않는다. |
| `anim_type` 키를 가진 객체 | 인라인 애니메이션으로 처리한다. |
| 배열 | 0번 원소를 X축, 1번 원소를 Y축으로 각각 한 축 파서에 넘긴다. |
| 그 밖(숫자 하나, 문자열 하나 등) | 두 축 모두 `default` 모드가 된다. 즉 `"size": 100` 같은 스칼라는 크기로 쓰이지 않는다. |

배열 원소 하나(한 축)의 처리:

| 원소 | 결과 모드 | 항 |
|---|---|---|
| 없음, null, bool, 객체 | default (0) | 없음 |
| 숫자 | 일반 (1) | px 항 하나 |
| 문자열 `"default"` (대소문자 구분, 정확히 일치) | default (0) | 없음 |
| 문자열 `"fill"` (대소문자 구분, 정확히 일치) | fill (2) | 없음 |
| 그 밖의 문자열 | 항이 하나라도 나오면 일반 (1), 하나도 안 나오면 모드 3 | 아래 NB-302 |

모드 3은 "빈 식"이다. default(0)와 다른 값이라서 NB-305 의 기본 크기 처리를 받지 않는다. 결과적으로 항이 없는 규칙이 되어 0으로 풀린다(최소값 클램프는 적용됨). 이것은 코드 흐름에서 나온 결론이고 실측하지 않았다.

`"default"`와 `"fill"` 비교는 소문자 변환 전에 하므로 `"Fill"`, `"DEFAULT"`는 일반 문자열 식으로 넘어가고, 숫자도 단위도 없으므로 모드 3이 된다.

## NB-302 문자열 크기 식의 문법
- 함수: 0x140dce350, 0x140d152b0 (소문자 변환), 0x140d168f0 (토큰 분리), 0x140debfc0 (구분자 목록 초기화)
- 확신도: 높음, 구분자 목록과 분기를 모두 확인했다. 공백 처리 세부는 중간.

1. 문자열 전체를 소문자로 바꾼다. 그래서 `"100PX"`, `"50%C"`도 받아들여진다.
2. 구분자 목록 `%`, `m`, `px`, `x`, `y`, `c`, `s`, `+`, `-` 로 토큰을 나눈다. 구분자도 토큰으로 남고, 겹칠 때는 더 긴 구분자가 이긴다. 공백은 구분자가 아니다.
3. 토큰을 왼쪽부터 읽는다.

| 토큰 | 동작 |
|---|---|
| 구분자가 아닌 토큰 | float 로 읽어 "현재 숫자"로 둔다. 앞에 아직 쓰이지 않은 숫자가 있으면 덮어쓴다. 숫자로 읽을 수 없으면 0. |
| `px` | 현재 숫자로 px 항을 만든다. |
| `%` | 현재 숫자를 100으로 나눈 계수로 퍼센트 항을 만든다. 종류는 바로 다음 토큰으로 정한다(아래 표). |
| `+` | 이후 항의 부호를 양으로 바꾼다. |
| `-` | 이후 항의 부호를 음으로 바꾼다. |
| `%` 밖의 `m`, `s`, `x`, `y`, `c` | 무시한다. |

부호는 바뀔 때까지 유지된다. `"100% - 10px + 5px"`는 100%, -10px, +5px 가 되지만 `"100% - 10px 5px"` 처럼 `+`를 빼면 5px 도 음수로 남는다(뒤 숫자 앞에 단위가 없으면 NB-303 경고 대상이기도 함).

`%` 바로 뒤 토큰에 따른 종류:

| 표기 | 의미 | 축별 처리 |
|---|---|---|
| `N%` | 부모 크기 비율 | X축 식이면 부모 Width, Y축 식이면 부모 Height |
| `N%x` | 자기 Width 비율 | 어느 축 식이든 자기 Width |
| `N%y` | 자기 Height 비율 | 어느 축 식이든 자기 Height |
| `N%c` | 자식 크기 합 비율 | 같은 축의 자식 크기 |
| `N%cm` | 가장 큰 자식 크기 | 같은 축 |
| `N%sm` | 형제 중 가장 큰 크기 | 같은 축 |
| `N%s` (뒤에 m 없음) | 일반 `N%` 와 같다 | `s`는 무시 |

`%c` 뒤의 `m` 판단은 `c` 다음 토큰을 본다. 판단에 쓴 `c`, `m`, `s`, `x`, `y` 토큰은 소비된다.

## NB-303 Dangling number 경고
- 함수: 0x140dce350 (크기 식 파싱), 0x140d168f0 (토큰 나누기)
- 확신도: 높음, 조건 플래그와 로그 호출을 직접 확인했고 jui70-ka3-1 실측과 맞는다.

토큰 나누기는 구분자(`%`, `m`, `px`, `x`, `y`, `c`, `s`, `+`, `-`) 사이의 글을 공백까지 그대로 토큰으로 낸다. 공백만 있는 조각도 토큰이 된다. 파서는 구분자가 아닌 토큰을 모두 숫자로 읽고 "숫자 대기" 플래그를 켠다. 이 플래그는 `px`나 `%` 항만 끄고 `+`, `-`는 끄지 않는다. 식이 끝날 때 플래그가 켜져 있으면 `Dangling number (no %% or px in Size)`를 로그로 남긴다(로그 함수 0x1425c1c80, 영역 값 0x11, 수준 값 3). 그 숫자는 버려진다.

예: `"10 px"`, `"50%+10px"`는 경고가 없다. `"10px 20"`(20), `"50% + 10"`(+ 뒤의 ` 10`), `"10px "`(꼬리 공백 토큰)는 경고가 나고 그 토큰이 버려진다. 실측(jui70-ka3-1, 부모 폭 40)에서 각각 10, 30, 10, 20, 10 이었고 경고는 뒤의 세 식에서만 나왔다. 단위 없는 숫자 하나(`"100"`)도 같은 경고가 나고 폭이 0 이다(jui70-ka3-4).

로그 형식 문자열의 `%%`는 printf 이스케이프이므로 실제 출력은 `Dangling number (no % or px in Size)`로 보인다.

## NB-304 항 종류별 레이아웃 의미
- 함수: 0x140e74f60 (크기 항을 레이아웃 항으로 변환), 0x140e70fe0 (항 평가), 0x140e72f60 (디버그 출력용 이름)
- 확신도: 높음, 변환 분기와 평가식을 확인했다. `%cm`, `%sm` 계수 무시는 중간(계수 저장 필드가 없음을 보고 내린 결론).

변환 공통 규칙: 부호를 적용한 값이 0인 항은 버린다. 음 부호는 계수를 음수로 만든다.

| 크기 항 | 레이아웃 항 종류 (내부 이름) | 값 |
|---|---|---|
| px | Absolute | 계수 그대로 |
| `N%` | Parent size relative | 부모 Width 또는 Height 곱하기 N/100 |
| `N%x`, `N%y` | Self size relative | 자기 Width 또는 Height 곱하기 N/100 |
| `N%c` | 자식마다 Child size relative 항 하나 | 모든 자식의 같은 축 크기 합 곱하기 N/100 |
| `N%cm` | Largest Child size relative | 자식 크기 최댓값 (N 무시) |
| `N%sm` | Inherit max sibling size | 부모의 자식들 크기 최댓값 (N 무시) |

세부:
- `%c`는 grid_item_template 을 가진 그리드 컨트롤에서는 통째로 빠진다. 템플릿 그리드의 셀은 실행 중에 만들어지므로 선언 시점 자식 기준 합을 쓰지 않는 것으로 보인다(추론).
- `%cm`, `%sm` 은 숫자를 계수로 저장하지 않는다. `"50%cm"` 과 `"100%cm"` 은 같은 결과가 된다.
- `%sm` 이 고려하는 형제: 그 축 크기 모드가 default 나 fill 인 형제, 그리고 항이 있는 형제 중 첫 항 종류가 자기와 같은 `%sm` 이 아닌 형제. 자기처럼 `%sm` 을 쓰는 형제끼리는 서로 참조하지 않으므로 순환을 피한다.
- 평가: 비율 계열(부모, 자기, 자식, 그리드 자식, 앵커, 오프셋 델타 등)은 의존 규칙 값 곱하기 계수, 최댓값 계열(Largest Child, Inherit max sibling)은 의존 값의 최댓값과 0 중 큰 값. 의존 규칙이 하나도 없으면 0. 결과가 NaN 이나 무한이면 0으로 바꾼다.

전체 레이아웃 항 종류 이름표(0x150312708): Parent size relative, Self size relative, Child size relative, Largest Child size relative, Grid child size relative, Absolute, Anchor from, Anchor to, Grid item offset, Rescaling grid item offset, Grid item size, Stack panel item offset, Stack panel item parent size, Stack panel item peer size, Center grid item, Dynamic grid position, Dynamic grid dimension, Fill grid dimension, Offset delta, Inherit max sibling size, Stack Panel Visibility. 이 이름들은 디버그 출력 함수에서만 쓰이며 콘텐츠 로그로 나가는 것은 확인하지 못했다.

## NB-305 size 기본값: 부모의 100%
- 함수: 0x140e7f860 (일반 규칙 생성기)
- 확신도: 높음, Width/Height 규칙 생성에서 모드 0을 별도로 처리하는 분기를 확인했다.

`size`가 없거나 `"default"`이면(모드 0) Width 규칙은 "부모 Width 의 100%", Height 규칙은 "부모 Height 의 100%" 항 하나로 만들어진다. 즉 일반 부모 아래에서 기본 크기는 `"100%"`와 같다. 이것은 컨트롤 종류와 상관없이 이 생성기를 지나는 모든 컨트롤에 적용된다. 컨트롤 종류별로 다른 기본 크기를 넣는 코드는 이 생성기에서 보이지 않았다. 다만 label 처럼 내용으로 크기를 정하는 종류가 다른 경로로 크기를 덮어쓰는지는 확인하지 않았다(남은 것 참고).

축마다 따로 판단하므로 `["default", 20]` 은 Width 100%, Height 20px 이다.

## NB-306 fill 의 의미
- 함수: 0x140e79600 (규칙 생성 분기), 0x140e7f860, 0x140e74f60
- 확신도: 중간, stack panel 분기는 높음. 일반 부모에서 0이 된다는 것은 변환 함수에 모드 확인이 없다는 정적 관찰에서 나온 결론이며 실측하지 않았다.

- stack panel 의 쌓는 축에서 `fill`: NB-331 (07 문서), NB-502 (11 문서) 참고. 부모 크기에서 보이는 fill 아닌 형제 크기를 뺀 값을 보이는 fill 자식 수로 나눈 값이다.
- 그 밖의 위치(일반 부모, stack panel 의 교차 축)에서 `fill`: 크기 식에 항이 없고, 일반 생성기는 fill 모드를 따로 다루지 않는다. 그래서 Width 또는 Height 규칙이 항 없는 합(0)이 되고, min_size 가 있으면 그 값으로 올라간다.
- `offset`에 `fill`을 쓰면 오프셋 항이 붙지 않는다(오프셋은 모드 1일 때만 붙음, NB-308).

## NB-307 앵커 문자열과 기본값
- 함수: 0x140db18e0 (문자열 파서), 0x145e6c800 (layout 파싱), 0x140e76800 (앵커 항 생성)
- 확신도: 높음, 문자열 표, 기본값, 계수 표를 모두 확인했다.

`anchor_from`, `anchor_to` 는 같은 파서를 쓰고 기본값은 둘 다 `center` 다. 비교는 대소문자를 구분하는 정확한 일치다.

| 문자열 | 내부 값 | X 계수 | Y 계수 |
|---|---|---|---|
| `top_left` | 0 | 0 | 0 |
| `top_middle` | 1 | 0.5 | 0 |
| `top_right` | 2 | 1 | 0 |
| `left_middle` | 3 | 0 | 0.5 |
| `center` | 4 | 0.5 | 0.5 |
| `right_middle` | 5 | 1 | 0.5 |
| `bottom_left` | 6 | 0 | 1 |
| `bottom_middle` | 7 | 0.5 | 1 |
| `bottom_right` | 8 | 1 | 1 |

오류 처리:
- null 이 아닌 비문자열(숫자, 배열 등): `JSON UI parse failure - expected a string.` 로그 후 기본값 center.
- 표에 없는 문자열(`"middle"`, `"Center"`, `"top_center"` 등): `JSON UI unrecognized anchor or alignment value: '%s'` 로그 후 기본값 center.

`alignment` 라는 단어가 메시지에 있으므로 같은 파서를 다른 정렬 속성(텍스트 정렬 등)도 쓰는 것으로 보이나, 그 호출처는 이 문서 범위에서 확인하지 않았다.

## NB-308 위치(X, Y) 계산식
- 함수: 0x140e7f860, 0x140e76800, 0x140e79600
- 확신도: 높음 (식의 구성). 부모 위치가 어떤 경로로 더해지는지는 중간.

일반 부모 아래에서 X 규칙(축 Y도 같음)은 다음 항의 합이다.

1. `anchor_from` 계수 곱하기 부모 Width (Anchor to 종류, 계수 +)
2. `anchor_to` 계수 곱하기 자기 Width, 음수 (Anchor from 종류, 계수 -)
3. `offset` 의 X 식 항들. `offset` 모드가 1(숫자나 유효한 문자열 식)일 때만 붙는다.
4. 자기 XOffsetDelta 규칙 값(Offset delta 항, 계수 +1). 드래그, 커서 추적이 바꾸는 값이다(11 문서 NB-508, NB-510~512).

위치는 부모 기준 상대값이고 해결기는 반올림하지 않는다(11 문서 NB-509). stack_panel 자식에는 3, 4 가 붙지 않는다(11 문서 NB-504).

계수가 0인 항은 만들지 않는다(예: `top_left` 는 앵커 항이 없음). 즉 자식의 기준점(`anchor_to`)을 부모의 기준점(`anchor_from`)에 맞추고 offset 만큼 옮긴다. offset 도 크기 식이므로 `"50%"`, `"10px"`, `"100%x"` 같은 표기를 모두 쓸 수 있고, `N%` 는 offset 의 축에 맞는 부모 크기 비율이다.

루트(부모 없음) 컨트롤은 X, Y 를 컨트롤 자체에 저장된 값으로 바로 정한다(0x140e78520).

## NB-309 min_size 와 max_size 클램프
- 함수: 0x140e7f860, 0x140e80870 (규칙 값 계산)
- 확신도: 높음, 클램프 순서와 기본 경계 상수를 확인했다.

- `min_size`, `max_size` 의 각 축은 모드가 1일 때만 경계 항 목록으로 붙는다. default, fill, 빈 식이면 그 경계는 없다.
- 규칙 값 = 항 합계. 하한 = min 항 합계 또는 -32768, 상한 = max 항 합계 또는 32767.
- 합계가 상한보다 크면 상한, 아니면 합계와 하한 중 큰 값이다. 상한 검사가 먼저라서 min 이 max 보다 큰 경우 결과가 합계에 따라 달라진다. 합계가 max 를 넘으면 max, 넘지 않으면 min 이 되어 max 보다 커진다.
- min/max 식도 `%c`, `%`, `%sm` 같은 모든 표기를 쓸 수 있고, 그 의존 규칙도 해결 순서에 들어간다.
- 클램프는 Width/Height 규칙에만 붙는다. X/Y 에는 붙지 않는다.

## NB-310 inherit_max_sibling_width, inherit_max_sibling_height
- 함수: 0x145e6c800 (파싱, 비트 0x20 과 0x40), 0x140e6fe70 (해결 구동), 0x140e81740 (적용)
- 확신도: 중간, 두 단계 해결과 대상 규칙 수집은 확인했다. 최댓값을 구하는 범위(형제 전체인지)는 함수 내부를 일부만 읽었다.

두 bool 은 해결기가 두 번 돈다는 점에서 `%sm` 과 다르다.
1. 1차 해결을 끝까지 돈다.
2. `inherit_max_sibling_width` 가 켜진 컨트롤의 Width 규칙, `inherit_max_sibling_height` 가 켜진 컨트롤의 Height 규칙을 모아 1차 결과에서 구한 최댓값으로 바꾼다.
3. 2차 해결을 돈다.

`%sm` 은 한 번의 해결 안에서 형제 규칙에 직접 의존하는 항이다. 두 방식의 결과 차이는 실측하지 않았다.

## NB-311 레이아웃 규칙 모델
- 함수: 0x145eb5440 (규칙 슬롯 생성), 0x145ea6ab0 (규칙 노드), 0x140e79600 (규칙 생성 분기)
- 확신도: 높음, 슬롯 이름표(0x1503126b0)와 조건을 확인했다.

컨트롤마다 다음 슬롯의 규칙을 가진다: X, Y, Width, Height, XOffsetDelta, YOffsetDelta, XGridPosition, YGridPosition, XGridDimension, YGridDimension, StackPanelVisibility. 그리드 위치 슬롯은 grid item 컴포넌트가 있을 때만, 그리드 크기 슬롯은 grid 컴포넌트가 있을 때만 생긴다.

생성 분기:
- 부모가 없거나 OffsetDelta 슬롯: 저장된 값을 그대로 쓴다. OffsetDelta 는 layout 컴포넌트의 값(애니메이션이나 바인딩이 바꾸는 오프셋 변화량으로 보임, 추론)이다.
- 부모가 grid: 그리드 셀 전용 분기(내용은 남은 것 참고).
- 부모가 stack_panel: 07 문서 NB-331, NB-332.
- 그 밖: 일반 생성기 0x140e7f860 (NB-305, NB-308, NB-309).

추가 관찰(중간): 일반 생성기는 Width/Height 규칙을 만든 뒤, 컨트롤 플래그(컨트롤 +0x18 의 비트 0x04 와 0x08)가 둘 다 켜져 있지 않으면 그 규칙을 현재 저장 값으로 즉시 "해결됨" 처리한다. 두 비트는 보임 상태다. 0x04 는 `visible`, 0x08 은 stack panel 우선순위 숨김이 끄는 비트이고, 둘 다 켜져야 보인다(11 문서 NB-507, NB-513). 즉 숨은 컨트롤의 크기는 숨기 전 값으로 고정된다.

## NB-312 해결기와 unsolvable 메시지
- 함수: 0x140e81830 (해결 루프), 0x140e805d0 (해결 가능 판정), 0x140e6fe70 (구동)
- 확신도: 높음, 발생 조건과 메시지 조립 방식을 직접 확인했다.

해결 방식:
- 모든 규칙을 반복해서 훑는다. 의존하는 규칙(항이 참조하는 규칙과 min/max 항이 참조하는 규칙 모두)이 전부 해결된 규칙만 값을 계산하고 해결됨으로 표시한다.
- 한 바퀴를 돌았는데 새로 해결된 규칙이 하나도 없고 아직 남은 규칙이 있으면 멈추고 오류를 남긴다.

메시지: `JSON UI unsolvable layout rule set for controls: %s`
- `%s` 자리: 해결되지 못한 규칙들의 소유 컨트롤 이름을 규칙 목록 순서대로 중복 없이 모은다. 앞의 5개까지 각각 작은따옴표로 감싸 `, ` 로 잇는다. 6개 이상이면 끝에 `, ...` 를 붙인다. 예: `'panel_a', 'label_b', ...`
- 로그 함수 0x1425c1c80, 영역 값 0x21, 수준 값 3.

이 오류가 나는 대표적인 경우:
- 순환: 부모가 `"100%c"` 로 자식 크기를 따르는데 자식이 `"100%"` 로 부모 크기를 따르는 경우. 같은 축에서만 순환이 된다.
- 자기 참조: Width 가 `"100%y"` 이고 Height 가 `"100%x"` 인 경우.
- 메시지에 나오는 컨트롤은 순환에 직접 걸린 것뿐 아니라 그 값에 의존하는 모든 컨트롤이다(해결되지 못한 규칙을 전부 모으므로). 그래서 첫 이름이 원인이라는 보장은 없다.

해결되지 못한 규칙의 값이 어떻게 남는지(0인지, 이전 값인지)는 확인하지 않았다.

## NB-313 layout 블록의 파싱 순서와 기타 속성
- 함수: 0x145e6c800, 0x140db45f0 (draggable 열거), 0x140db4820 (priority_rule 열거)
- 확신도: 중간, 파싱 순서와 저장 위치는 높음, 각 속성의 동작은 이 범위에서 확인하지 않았다.

파싱 순서: anchor_from, anchor_to, contained, draggable, follows_cursor, follows_cursor_inside_parent, offset, size, min_size, max_size, inherit_max_sibling_width, inherit_max_sibling_height, priority, priority_rule.

- bool 속성(contained, follows_cursor, follows_cursor_inside_parent, inherit_max_sibling_*)은 JSON bool 이 아니면 false 다. 문자열 `"true"` 는 false 로 읽힌다.
- `priority` 는 정수.
- `contained` 는 레이아웃 규칙을 바꾸지 않고 드래그 때 오프셋 변화량을 [0, 부모 크기 - 자기 크기] 로 자른다(11 문서 NB-510).
- `draggable` 값: not_draggable 0, horizontal 1, vertical 2, both 3, 기본 not_draggable(11 문서 NB-511).
- `follows_cursor`, `follows_cursor_inside_parent` 의 위치 식: 11 문서 NB-512.
- `priority_rule` 값: default 0, show_when_controls_are_hidden 1. stack panel 넘침 숨김에 쓰인다(11 문서 NB-513).

## NB-314 크기, 오프셋 바인딩 대상
- 함수: 0x145e9fd70 (바인딩 값 적용, 대상 이름 FNV-1a 해시 분기)
- 확신도: 높음 (분기 존재와 비교 후 갱신), 중간 (각 대상의 정확한 축 의미).

바인딩 대상 속성 이름 중 레이아웃 관련 분기:

| 대상 이름 | 동작 |
|---|---|
| `#size_binding_x` | 숫자를 X 축 px 크기로 바꾼다. Y 는 기존 값 유지. |
| `#size_binding_y` | 숫자를 Y 축 px 크기로 바꾼다. |
| `#size_binding_x_absolute`, `#size_binding_y_absolute` | 같은 방식으로 size 를 바꾼다. |
| `#anchored_offset_value_x`, `#anchored_offset_value_y` | use_anchored_offset 컴포넌트 값 갱신 (NB-315). |
| `#offset` | 오프셋 갱신. |

크기 바인딩은 새 값을 기존 size 와 비교해서 다를 때만 size 를 바꾸고 관련 규칙(X, Y, Width, Height)을 다시 계산하도록 표시한다. 같은 값이 매 프레임 들어와도 레이아웃을 다시 만들지 않는다.

`_x` 와 `_x_absolute` 의 차이는 넘기는 축/모드 인자가 다르다는 것까지만 확인했다(남은 것 참고).

## NB-315 use_anchored_offset
- 함수: 0x145e57650 (공통 속성 파싱), 0x140dd0710 (`#anchored_offset_value_x/y` 처리)
- 확신도: 중간, 컴포넌트 생성 조건은 확인했고 레이아웃에 미치는 효과는 확인하지 않았다.

`use_anchored_offset` 이 JSON true 일 때만 별도 컴포넌트를 만들고 초기값(0, 0 로 보이는 상수)을 넣는다. false 나 비bool 이면 만들지 않는다. 이 컴포넌트의 값은 `#anchored_offset_value_x`, `#anchored_offset_value_y` 바인딩으로 바뀐다. 이 값이 offset 대신 쓰이는지, offset 에 더해지는지는 확인하지 않았다.

## 남은 것
- 컨트롤 종류별 기본 크기: 일반 생성기에는 종류별 분기가 없지만, label(텍스트 크기), image 등의 내용 기반 크기가 다른 경로에서 규칙을 덮어쓰는지 확인하지 않았다.
- 그리드 셀 위치와 크기 규칙(Grid item offset, Rescaling grid item offset, Center grid item, Dynamic grid position/dimension, Fill grid dimension 항): 0x140e79600 의 그리드 분기를 해석하지 않았다.
- 컨트롤 플래그 +0x18 의 비트 0x04, 0x08 의미(NB-311).
- `contained`, `draggable`, `follows_cursor`, `priority`, `priority_rule` 의 런타임 효과와 열거 문자열 목록.
- `#size_binding_x` 와 `#size_binding_x_absolute` 의 정확한 차이.
- use_anchored_offset 의 실제 위치 계산 반영 방식.
- 해결 실패 규칙의 최종 값.
- 로그 수준 값 2, 3 이 각각 경고, 오류인지와 콘텐츠 로그로 나가는지: 로그 함수 자체를 분석하지 않았다.
- NB-302 의 공백 토큰 처리 세부.
