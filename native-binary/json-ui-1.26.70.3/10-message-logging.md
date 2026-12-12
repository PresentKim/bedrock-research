# JSON UI 메시지가 content log에 이르는 경로 (1.26.70.3)

전체 메시지 목록은 `_parts/messages-d.json`에 있다. 이 문서는 로그 함수, 영역과 수준, 앞에 붙는 문맥 체인, 중복 처리를 다룬다. 근거는 코드와 함께, 1.26.70.3로 실제로 남은 content log 파일(`%APPDATA%\Minecraft Bedrock\logs\ContentLog*.txt`)의 줄 형식이다.

## NB-440 JSON UI가 쓰는 로그 함수

- 함수: 0x1425c1c80, 0x1425c1d30, 0x1425c8d70
- 확신도: 높음. 세 UI 범위(0x140d98000-0x140dd0000, 0x140e80000-0x140e83000, 0x145e30000-0x145f00000)의 모든 함수를 역어셈블해 호출을 셌다.

UI def와 컨트롤 코드의 메시지는 거의 모두 `0x1425c1c80(플래그, 수준, 영역, printf 형식, 인자...)` 하나로 나간다. 위 범위에서 이 함수를 부르는 곳은 56곳이고 인자는 세 가지뿐이다.

| 플래그 | 수준 | 영역 | 곳 수 |
|---|---|---|---|
| 1 | 3 | 0x21 | 40 |
| 1 | 2 | 0x21 | 15 |
| 1 | 3 | 0x11 | 1 (`Dangling number (no %% or px in Size)`) |

`0x1425c1c80`는 인자를 묶어 `0x1425c1d30`에 넘긴다. `0x1425c1d30`는 content log 서비스가 등록되어 있고 활성 플래그가 1일 때만 콜백 `0x1425c8d70`을 부른다. 콜백은 서비스 내부의 활성 바이트(+0x18)가 1이 아니면 바로 돌아간다. 즉 content log가 꺼져 있으면 메시지는 만들어지지도 않는다. 형식 문자열은 printf 방식이라 `%s`, `%%`를 쓴다.

첫 인자(항상 1)의 의미는 확인하지 못했다.

## NB-441 영역과 수준의 실제 표기

- 함수: 0x1425c1c80
- 확신도: 높음. 코드의 인자값과 실제 로그 파일의 태그가 메시지마다 일치한다.

실제 content log 줄은 `시각[영역][수준]-본문` 형식이다. 같은 메시지를 코드 인자와 맞춰 보면 다음과 같다.

| 코드 인자 | 로그 태그 | 예 |
|---|---|---|
| 영역 0x21, 수준 3 | `[UI][error]` | `Type not specified (or @-base not found) for control: ...` |
| 영역 0x21, 수준 2 | `[UI][warning]` | `Expected variable not found in ancestor tree: '...'`, `JSON UI parse failure - expected a string.` |
| 영역 0x11, 수준 3 | `[Json][error]` | `Dangling number (no % or px in Size)` |

정리하면 JSON UI 메시지는 영역 UI이고, 수준은 warning과 error 두 가지다. 예외로 size 파싱의 `Dangling number` 하나만 영역 Json으로 나간다. 형식 문자열의 `%%`는 로그에서 `%` 하나로 찍힌다. 같은 로그 파일에서 다른 기능은 `[Sound][verbose]`, `[Animation][inform]`도 쓰므로 수준 번호는 verbose, inform, warning(2), error(3) 순으로 보인다. 0과 1이 각각 verbose와 inform인지는 코드로 확인하지 않았다.

## NB-442 메시지 앞의 문맥 체인

- 함수: 0x1425c32d0, 0x1425c3650, 0x1425c3070, 0x145e57650, 0x145e45510
- 확신도: 높음. 체인을 쌓는 코드, 합치는 코드, 실제 로그의 모양이 맞는다.

content log 서비스는 스레드별 문맥 스택을 가진다. `0x1425c32d0`가 문자열 하나를 스택에 넣고(서비스가 활성일 때만), 범위를 벗어날 때 `0x1425c3650`가 뺀다. 메시지를 쓸 때 콜백이 `0x1425c3070`로 스택의 항목을 차례로 이어 붙이는데, 각 항목 뒤에 ` | `를 붙인다. 그 뒤에 메시지 본문이 온다. 스택 서비스가 없으면 체인 자리에 `Unknown_Scope`가 들어간다.

JSON UI가 넣는 항목은 두 종류다.

- `UI Control: <이름>`: `0x145e57650`이 컨트롤을 만든 뒤 그 컨트롤의 `controls` 자식을 처리하는 동안 넣는다. 문자열 `UI Control: `은 문자열 풀에 없고 즉시값으로 만들어진다. 그래서 체인에는 오류가 난 컨트롤의 조상들이 바깥부터 안쪽 순으로 나온다.
- `On Control Path: <경로>`: `0x145e45510`이 컨트롤 하나를 만드는 동안 넣는다. 경로는 `/screen_name/.../자기이름` 형식의 전체 경로다.

실제 예(1.26.70.3 로그에서 옮김, 중간 생략):

`[UI][warning]-UI Control: centerer | UI Control: main | ... | UI Control: border | On Control Path: /hud_screen/.../border/list | JSON UI parse failure - expected a string.`

`[UI][error]-UI Control: small_chest_screen | UI Control: variables_button_mappings_and_controls | ... | UI Control: inventory | JSON UI control name could not be resolved: 'sg_quick_ids' (referenced by control 'match_move')`

`On Control Path`는 컨트롤 생성 중에 난 메시지에만 붙는다. 이름 해석 오류처럼 트리를 다 만든 뒤 도는 검사(`0x145e43080`)에는 `UI Control:` 체인만 있다. 체인이 최상위 화면부터 시작하지 않는 줄도 있는데(앞 예의 `centerer`), 팩토리나 별도 생성 경로에서 스택이 새로 시작되는 경우로 보인다. 정확한 조건은 확인하지 않았다.

문맥 체인은 영역이 다른 메시지에도 붙는다. 실제 로그에서 `[Json][error]-UI Control: ... | On Control Path: ... | Dangling number (no % or px in Size)` 모양이 보인다.

## NB-443 중복 억제 없음

- 함수: 0x1425c1d30, 0x1425c8d70
- 확신도: 중간. 콜백 전체를 줄 단위로 읽지는 않았지만 메시지 문자열 기준의 집합은 보이지 않고, 실제 로그에 같은 줄이 대량으로 반복된다.

JSON UI 쪽 호출부에는 "한 번만" 플래그가 없다. 콜백은 수준과 영역별 카운터와 "이 수준이 나왔음" 플래그를 갱신할 뿐 같은 본문을 거르지 않는다. 실제 로그 파일 묶음에서 `Expected variable not found in ancestor tree` 경고는 258만 줄 넘게 반복되어 있다. 그러므로 같은 원인이 화면을 열 때마다, 컨트롤이 만들어질 때마다 다시 기록된다고 보는 것이 맞다.

## NB-444 Unknown properties 블록은 본문이 곧 형식 문자열

- 함수: 0x140dac480
- 확신도: 중간. 호출 직전 레지스터 설정을 역어셈블로 확인했다.

`0x140dac480`는 `Unknown properties found in def[<def>] from namespace[<ns>]`, 줄바꿈, 속성마다 `- Unknown property [<이름>]` 줄을 이어 붙이고 앞뒤에 52개의 `-`로 된 줄을 둔 뒤, 이 버퍼를 `0x1425c1c80(1, 3, 0x21, 버퍼)`의 형식 문자열 자리에 그대로 넘긴다. 그래서 로그에서는 여러 줄이 한 항목으로 나오고 첫 줄 끝에 구분선이 온다. 실제 예:

```
[UI][error]-UI Control: long_form | UI Control: split | UI Control: window | ----------------------------------------------------
Unknown properties found in def[tabs_top] from namespace[df_form]
- Unknown property [orientation]
----------------------------------------------------
```

본문이 형식 문자열로 해석되므로 def 이름, 네임스페이스, 속성 이름에 `%`가 있으면 printf 지시자로 처리된다. 예를 들어 `%s`가 든 키 이름은 엉뚱한 값을 찍거나 잘못된 메모리를 읽을 수 있다. 테스터는 이 경우 `%`를 그대로 찍지 말고 "형식이 깨질 수 있음"으로 다루는 편이 안전하다. 실제로 확인하지는 않았다.

## NB-445 fmt 방식의 다른 로그 함수

- 함수: 0x145ec0d80, 0x140ede230
- 확신도: 낮음. 이 로그가 content log로 가는지 확인하지 못했다.

`FactoryComponent::create - {} was not found in the control_id list!`는 `0x1425c1c80`이 아니라 `0x140ede230`로 나간다. 이 함수는 `{}` 형식 문자열, 소스 파일 경로(`.../gui/controls/FactoryComponent.cpp`), 줄 번호 112를 받고, 영역 자리 값은 `0x14259ce40`가 런타임에 돌려준다. 1.26.70.3 실제 content log 파일들에서는 이 메시지를 찾지 못했다. 디버그 로그일 가능성이 있지만 단정하지 않는다. 같은 형태의 `Created new screen while trying to navigate in place for link {}.`도 이 범위 밖(0x140ede190)에 있다.

## NB-446 실제 로그로 확인한 UI 메시지

- 함수: 여러 곳(messages-d.json)
- 확신도: 높음

1.26.70.3 content log 파일 묶음에서 `[UI]` 영역으로 실제 나온 메시지 종류와 수준은 다음과 같다. 모두 코드 인자와 일치한다.

| 메시지 | 태그 |
|---|---|
| Expected variable not found in ancestor tree: '%s' | UI warning |
| JSON UI parse failure - expected a string. | UI warning |
| Type not specified (or @-base not found) for control: %s | UI error |
| Type '%s' not recognized for control: %s | UI error |
| UI control reference not found: '%s' | UI error |
| JSON UI parse failure: Invalid expression. | UI error |
| JSON UI parse failure: Must define a source property name in the binding! | UI error |
| JSON UI parse failure: Must define a binding name! | UI error |
| Data bindings must have at least one property to bind! | UI error |
| JSON UI control name could not be resolved: '%s' (referenced by control '%s') | UI error |
| Unrecognized renderer: '%s' | UI error |
| Unknown properties found in def[...] (여러 줄 블록) | UI error |
| Dangling number (no % or px in Size) | Json error |

## 남은 것

- `0x1425c1c80` 첫 인자의 의미.
- 수준 0과 1의 이름.
- `0x140ede230` 계열이 content log에 쓰이는 조건.
- `UI Control:` 체인이 화면 최상위가 아닌 곳에서 시작하는 조건.
