# bindings 전체 규칙 (1.26.70.3)

대상: Windows Minecraft 1.26.70.3. 파서 0x145e63fe0. view 바인딩의 소스 컨트롤 해석은 `01-view-binding-resolution.md`에 있다.

## NB-140 bindings 배열 처리

- 함수: 0x145e63fe0, 0x145e653f0, 0x140dabe60, 0x140dac480
- 확신도: 높음

1. `bindings` 키가 없거나 null이면 아무것도 하지 않는다.
2. 값이 있으면 먼저 컨트롤에 DataBinding 컴포넌트를 붙인다 (0x145e653f0). 배열이 아니어도 컴포넌트는 붙는다.
3. 배열이 아니면 에러 "JSON UI parse failure: Must define bindings as an array."를 남기고 끝낸다.
4. 배열 원소 중 객체가 아닌 것은 메시지 없이 건너뛴다.
5. 객체 원소마다 0x140dabe60을 먼저 거친다. 원소 안의 `ignored`가 참이면 그 원소는 버린다. 원소 안의 `variables`(requires 포함)도 컨트롤 def와 같은 방식으로 적용된다.
6. 원소 처리가 끝나면 0x140dac480이 문맥을 닫는다. 이 함수는 def의 "Unknown properties found in def" 보고를 하는 함수이므로 바인딩 원소 안의 모르는 키도 같은 보고 대상일 가능성이 높다 (작업자 B 영역, 이 문서에서는 확인하지 않았다).

필드는 binding_type, binding_name, binding_name_override, binding_collection_name, binding_collection_prefix, binding_condition 순으로 항상 먼저 읽고, 그다음 타입별로 갈라진다.

## NB-141 binding_type 값

- 함수: 0x140db50c0 (점프 테이블 0x15030c7bc)
- 확신도: 높음, 점프 테이블 대상 코드를 디스어셈블로 확인했다.

| 값 | 번호 | 처리 |
|---|---|---|
| `none` | 0 | 아무것도 하지 않는다. 필수 필드가 없어도 에러가 없다 |
| `global` | 1 | 전역 바인딩 |
| `collection` | 2 | 컬렉션 바인딩 |
| `collection_details` | 3 | 컬렉션 정보 바인딩 |
| `view` | 4 | view 바인딩 |
| 키 없음 | 1 | global과 같다 |
| 문자열이 아닌 값 | 1 | 경고 "JSON UI parse failure - expected a string." 후 global |
| 그 밖의 문자열 | 1 | 메시지 없이 global |

비교는 길이와 바이트가 정확히 같아야 한다. 대소문자를 구분한다. 알 수 없는 문자열이 global이 되므로, 오타 난 타입에 binding_name이 없으면 NB-147의 두 에러가 함께 나온다.

## NB-142 binding_condition 값

- 함수: 0x140db4e20
- 확신도: 높음 (문자열과 번호), 중간 (갱신 시점은 NB-149)

| 값 | 번호 |
|---|---|
| `none` | 0 |
| `once` | 1 |
| `always` | 2 |
| `always_when_visible` | 3 |
| `visible` | 4 |
| `visibility_changed` | 5 |
| 키 없음, 모르는 문자열 | 0 (none) |
| 문자열이 아닌 값 | 경고 "JSON UI parse failure - expected a string." 후 0 |

모르는 문자열은 메시지 없이 none이 된다. view 바인딩은 이 값을 읽기는 하지만 쓰지 않는다 (NB-145). collection_details는 값을 레코드에 저장한다.

## NB-143 binding_name 과 source_property_name 의 해석

- 함수: 0x140db5a80, 0x140da28a0, 0x140da8b00, 0x140da3550, 0x140da1d10
- 확신도: 높음 (분기 구조), 중간 (괄호식 평가 결과 판정 플래그의 정확한 의미)

두 필드는 같은 함수 0x140db5a80으로 읽는다. 결과는 "바인딩 이름 토큰 목록"이다.

1. 값이 문자열이 아니면 빈 목록이다.
2. 문자열이 `$`로 시작하면 조상 트리 변수로 바꾸고 1번부터 다시 본다.
3. `(`로 시작하면 식으로 파싱한다. 식에 바인딩 참조가 없어 지금 계산되면 계산한 값으로 바꾸고 1번부터 다시 본다. 바인딩 참조가 있으면 파싱된 식 자체를 결과로 쓴다 (예: `(not (#a = #b))` 같은 source_property_name).
4. 그 밖의 문자열은 첫 글자가 `#`일 때만 0x140da1d10으로 파싱해 결과로 쓴다. `#`로 시작하지 않으면 빈 목록이다.

따라서 `visible`처럼 `#` 없는 binding_name이나 source_property_name은 빈 목록이 되고, NB-147의 "이름이 없다" 에러가 나온다.

target_property_name, binding_name_override, binding_collection_name, binding_collection_prefix, source_control_name은 0x140db37d0으로 읽는 일반 문자열이다. 문자열이 아니면 경고 "expected a string" 후 기본값(빈 문자열)을 쓴다. `#` 검사가 없으므로 target_property_name은 `#` 없이 써도 파서는 받아들인다.

## NB-144 global 과 collection 바인딩

- 함수: 0x145e9f4f0, 0x145e9eb90, 0x145e9ec80, 0x140da8980, 0x145ec1e00 (vtable 0x1504fad90 호출 슬롯)
- 확신도: 높음

global은 컬렉션 이름 없이, collection은 binding_collection_name과 함께 0x145e9ec80으로 간다. 이 함수는 binding_name 토큰 목록 안의 바인딩 이름(토큰 종류 5)을 하나씩 꺼내고, 묶음 토큰(종류 4)은 재귀로 펼친다. 이름마다 레코드를 하나 만든다. 이름이 하나도 없으면 에러 "Data bindings must have at least one property to bind!"를 남긴다.

레코드 내용:

- 소스 이름: 그 바인딩 이름 (`#...`).
- 대상 속성: binding_name_override가 비어 있지 않으면 override, 비어 있으면 소스 이름과 같다. binding_name에 이름이 여러 개 들어 있으면 override는 모든 레코드에 똑같이 들어간다.
- 컬렉션 이름과 그 FNV-1a 32 해시, condition.

레코드는 DataBinding 컴포넌트의 세 목록 중 하나에 들어간다.

| 조건 | 목록 |
|---|---|
| condition이 always 또는 always_when_visible | +0x40 (매 업데이트) |
| 대상이 `#maximum_grid_items`이고 컨트롤에 grid 쪽 컴포넌트가 있거나, 대상이 `#collection_length`이고 컬렉션 쪽 컴포넌트가 있음 | +0x28 (구조 갱신용, 먼저 평가) |
| 그 밖 | +0x10 (일반) |

두 특수 대상의 판정은 해시 0xc1e6da12(`#maximum_grid_items`), 0xd2db8f87(`#collection_length`) 비교와 컴포넌트 존재 검사로 이루어진다. 각 컴포넌트가 정확히 무엇인지는 확인하지 않았다 (확신도 중간).

collection 바인딩은 binding_collection_name이 비면 에러 "JSON UI parse failure: Must define a collection name for the binding!"를 남기지만 레코드는 그대로 만든다. 평가 때 컬렉션 이름이 없거나 컨트롤의 컬렉션 인덱스가 0보다 작으면 값을 가져오지 않는다 (NB-149).

## NB-145 view 바인딩

- 함수: 0x145e63fe0, 0x145e42a20, 0x145e95570 (vtable 0x1504f91f0 호출 슬롯), 0x145e9f630
- 확신도: 높음

view 타입은 binding_name, binding_name_override, binding_collection_name, binding_condition을 쓰지 않는다. 읽는 필드:

- `source_control_name` (문자열, 기본 빈 값)
- `source_property_name` (NB-143 규칙, 필수)
- `target_property_name` (문자열, 필수)
- `resolve_sibling_scope`, `resolve_ancestor_scope` (불리언, 기본 false)

검사와 에러 순서: source_property_name이 비면 "Must define a source property name in the binding!", target_property_name이 비면 "Must define a target property name in the binding!", 두 scope가 모두 참이면 "resolve_ancestor_scope and resolve_sibling_scope cannot both be set!". 에러가 나도 등록은 계속된다.

등록은 소스 컨트롤 해석 보류 목록에 넣는 것이다 (01 문서 NB-101). 소스 컨트롤을 찾으면 콜백 0x145e95570이 바인딩을 가진 컨트롤의 DataBinding 컴포넌트에 타입 4 레코드를 넣는다 (0x145e9f630). 레코드는 소스 컨트롤 포인터, source_property_name 식, target_property_name을 가지며 항상 일반 목록(+0x10)에 들어가고 condition은 0(none)이다. 소스를 못 찾으면 레코드가 없다.

## NB-146 collection_details 바인딩

- 함수: 0x145e9eee0
- 확신도: 높음 (저장 내용), 낮음 (평가 결과로 어떤 속성이 바뀌는지)

binding_collection_name(해시 포함), binding_collection_prefix, binding_condition을 타입 3 레코드로 일반 목록(+0x10)에 넣는다. binding_collection_name이 비어도 에러가 없다. binding_collection_prefix를 쓰는 타입은 이것뿐이다. 프리픽스가 평가 때 어떻게 쓰이는지는 확인하지 않았다.

## NB-147 "Must define a binding name!" 이 나오는 두 곳

- 함수: 0x145e63fe0 (호출 위치 0x145e644a0, 0x145e646ac)
- 확신도: 높음

- binding_type이 global(키 없음, 모르는 값 포함)일 때 binding_name 토큰 목록이 비어 있으면.
- binding_type이 collection일 때 binding_name 토큰 목록이 비어 있으면. 이 경우 binding_collection_name 검사가 바로 뒤따른다.

"비어 있음"은 키가 없을 때뿐 아니라 `#`로 시작하지 않을 때, 문자열이 아닐 때, `$변수`가 `#` 없는 값으로 풀릴 때도 해당한다 (NB-143). 에러 뒤에도 0x145e9ec80이 불리므로 "Data bindings must have at least one property to bind!"가 이어서 나온다.

## NB-148 필드 기본값 정리

- 함수: 0x145e63fe0, 0x140db50c0, 0x140db4e20, 0x140db37d0, 0x140db5a80
- 확신도: 높음

| 필드 | 기본값 | 쓰는 타입 |
|---|---|---|
| binding_type | global | 모두 |
| binding_name | 없음 (빈 목록, global과 collection에서 에러) | global, collection |
| binding_name_override | 빈 문자열 (대상은 binding_name과 같음) | global, collection |
| binding_collection_name | 빈 문자열 | collection(필수), collection_details |
| binding_collection_prefix | 빈 문자열 | collection_details |
| binding_condition | none | global, collection, collection_details |
| source_control_name | 빈 문자열 (자기 자신) | view |
| source_property_name | 없음 (필수) | view |
| target_property_name | 빈 문자열 (필수) | view |
| resolve_sibling_scope | false | view |
| resolve_ancestor_scope | false | view |

불리언 두 개는 JSON 값을 불리언으로 변환해 읽는다. 불리언이 아닌 값의 변환 규칙은 확인하지 않았다.

## NB-149 condition 별 평가 시점

- 함수: 0x145e9f900, 0x146421550, 0x14641f6a0, 0x146427070, 0x145e9eb00
- 확신도: 높음 (평가 함수의 condition 분기), 중간 (어느 목록이 언제 불리는지)

평가 함수 0x145e9f900(컴포넌트, 문맥, 보임 플래그, 목록)은 레코드마다 condition으로 거른다.

| condition | 평가 여부 |
|---|---|
| none(0), always(2) | 이 함수가 불릴 때마다 평가 |
| once(1) | 레코드의 완료 표시가 없을 때 한 번 평가하고 표시를 켠다. 컬렉션 이름이 있고 컬렉션 인덱스가 -1이면 표시를 켜지 않고 건너뛴다 (인덱스가 정해질 때까지 기다린다) |
| always_when_visible(3), visible(4) | 넘겨받은 보임 플래그가 참일 때만 평가 |
| visibility_changed(5) | 보임 플래그가 레코드에 저장된 이전 값과 다를 때만 평가하고 값을 저장 |

목록별 호출:

- +0x40 목록(always, always_when_visible): 화면 업데이트 0x146427070이 매 업데이트마다, 뷰에 등록된 컨트롤 목록을 돌며 평가한다.
- +0x28, +0x10 목록: 0x146421550이 갱신 대기열에 오른 컨트롤에 대해 깊이 우선으로 평가한다. 컨트롤마다 +0x28을 먼저, 그다음 +0x10을 평가한다. 0x146421550은 0x14641f6a0에서 대기열이 비어 있지 않거나 화면 쪽 갱신 표시가 있을 때 불린다. 화면 컨트롤러가 갱신을 알리는 조건 자체는 이 문서에서 따라가지 않았다.

보임 플래그는 세 호출 위치 모두 컨트롤 플래그 바이트 +0x18의 비트 0x10이다. JSON `visible`이 저장되는 비트는 0x04이고 `enabled`는 0x20이므로, 0x10은 계산된 보임 상태로 보이나 쓰는 코드를 찾지 못했다 (확신도 낮음).

0x145e9eb00(컴포넌트 vtable 슬롯 13)은 세 목록에서 view가 아닌 레코드의 once 완료 표시를 모두 끈다. 이 슬롯을 부르는 쪽은 확인하지 않았다.

타입별 평가 내용: global은 화면 컨트롤러의 전역 값 조회, collection은 컬렉션 이름과 컨트롤의 컬렉션 인덱스로 조회 (인덱스가 0 이상이고 컬렉션 이름이 있을 때만), view는 소스 컨트롤의 속성 묶음에서 식을 계산한다. 결과는 0x145e9fd70이 대상 속성에 적용한다.

## NB-150 바인딩 순환 검출 0x145e76e40

- 함수: 0x145e76e40, 0x145e77060, 0x145ec1c60
- 확신도: 높음 (깊이 조건), 중간 (view 소스 변경이 이 경로로 전파된다는 연결)

0x145e76e40은 속성 묶음에 값을 쓰는 함수다. 값을 쓰고, 이전 값과 달랐으면 그 속성 이름을 듣는 리스너들(0x145e77060)에게 깊이 + 1로 알린다. view 바인딩 리스너 0x145ec1c60은 소스 속성이 바뀌었다는 알림을 받으면 자기 대상 컨트롤의 속성 묶음에 0x145e76e40으로 값을 쓰고 적용한다. 그래서 view 바인딩 사슬은 이 함수를 거쳐 연쇄로 전파된다.

검출 규칙은 실제 순환 탐지가 아니라 깊이 제한이다.

- 깊이 0에서 18까지는 값이 바뀌었을 때 전파한다.
- 깊이 19 이상에서는 값은 쓰되 전파하지 않고 에러 "JSON UI binding loop detected: View bindings on property '%s' form a cycle"을 남긴다. '%s'는 그때 쓰려던 속성 이름이다.

값이 같으면 전파하지 않으므로, 서로를 가리키는 view 바인딩도 값이 수렴하면 메시지가 나오지 않는다. 반대로 순환이 없어도 바뀌는 값이 19단계 넘게 이어지면 메시지가 나온다. 메시지는 해당 깊이에 도달할 때마다 나온다. 깊이는 전파 가지마다 따로 세므로 변경 하나의 전체 계산 횟수를 막지 않는다(NB-645).

## NB-643 view 바인딩 식은 `#속성` 자리마다 따로 구독한다

- 함수: 0x145e9f900 (바인딩 평가), 0x140da85b0 (토큰 목록에서 바인딩 이름마다 콜백), 0x145e9a9f0 (구독 만들기), 0x145e2c930 (bag 키 구독), 0x145e9b100 (구독 콜백, vtable 0x1504f9970), 0x145ec1c60
- 확신도: 높음 (토큰마다 구독을 만들고 중복을 거르지 않음, 실측과 일치)

view 바인딩을 평가하면서 소스 컨트롤을 구독할 때, 식의 토큰 목록을 처음부터 끝까지 훑어 종류 5(바인딩 이름) 토큰마다 소스 bag의 그 키를 구독한다. 괄호 묶음 안도 들어간다. 같은 이름이 이미 나왔는지는 보지 않는다. 구독 콜백은 그 속성이 바뀔 때마다 식 전체를 다시 계산해 0x145ec1c60으로 대상에 쓴다.

그래서 한 식에 같은 `#속성`이 n번 나오면 그 속성이 한 번 바뀔 때 식 전체가 n번 계산된다. 두 번째부터는 값이 같아 전파되지 않는다(NB-150). 속성이 바뀌지 않으면 계산하지 않는다. 실측은 measurements.md의 ka5r-1 bnd10-count에 있다.

## NB-645 깊이 제한은 전파 가지마다 걸리고, 자기 참조가 둘 이상이면 계산이 이어진다

- 함수: 0x145e76e40 (쓰기와 알림), 0x145e77060 (구독 차례로 부르기), 0x145e9b100 (식 다시 계산), 0x145ec1c60 (쓰기와 적용), 0x145e2c930 (구독하고 바로 한 번 부르기)
- 확신도: 높음 (깊이가 인자로만 전달됨, 구독을 차례로 부름, 계산마다 bag의 지금 값을 읽음, 20을 넘는 반복이 끝 값에 닿는 것, 실측 일치), 중간 (로그 줄 수를 미리 계산하는 것)

깊이는 0x145e76e40이 호출 인자로 받아 + 1 해서 넘기는 수다. 변경 하나의 전체 횟수를 세는 곳은 없다. 0x145e77060은 그 키의 구독을 등록 순서대로 하나씩 부르고, 한 구독의 전파가 끝까지 돌아온 뒤 다음 구독을 부른다. 구독 콜백은 처음 알린 값이 아니라 bag의 지금 값으로 식 전체를 계산한다.

- 자기 참조가 하나인 식(`(#c + 1)`)은 구독도 하나(NB-643)라 한 줄로만 이어진다. 처음 계산이 깊이 0이므로 깊이 19까지 20번 계산하고 `binding loop detected` 한 줄과 함께 멈춘다.
- 자기 참조가 둘 이상이면 깊이 19에서 막힌 뒤 되돌아오면서 바깥 깊이의 다음 구독이 지금 값에서 계산을 이어 간다. 값이 더 바뀌지 않을 때까지 같은 호출 안에서 돈다. 20을 넘는 반복도 같은 업데이트에 끝 값에 닿는다.
- 이때도 깊이 19에 닿을 때마다 오류 줄이 남는다. `(#c + (#c < 100))`은 계산과 실측(jui70-ka6-1) 모두 33줄이다.
- 값이 멈추지 않는 식은 구독 수의 거듭제곱으로 계산이 늘 수 있다. 자기 참조가 둘이면 상한이 2의 19제곱 자릿수다.
- 센 값을 읽는 다른 바인딩이 세는 바인딩보다 먼저 구독했으면, 마지막 변경이 깊이 19에서 쓰였을 때 1이나 2 작은 값을 들고 남을 수 있다(계산. 실측한 구성에서는 나오지 않았다).
- 실측: jui70-ka6-1 bnd30-count에서 `(#c + (#c < 100))`은 100, 자기 참조 하나인 식은 20, 타이틀 길이를 세는 식은 3, 4, 5, 17, 19, 40, 100을 모두 맞게 냈다. 길이를 세는 식의 오류 줄은 3, 5에서 0줄, 17과 19에서 2줄, 40에서 14줄, 100에서 44줄이고 모두 같은 초 안에 찍혔다.

## NB-151 1.26.65 와의 차이

- 함수: 0x141c8b080 (1.26.65)
- 확신도: 중간, 1.26.65 파서의 호출 구조와 문자열 사용 순서가 같음을 확인했다. 하위 함수(타입과 condition 표)는 1.26.65에서 따로 열어 보지 않았다.

1.26.65 파서는 같은 필드를 같은 순서로 읽고 같은 에러 문자열을 쓰며, 타입별 분기와 등록 함수 구조가 같다. 바인딩 쪽에서 눈에 띄는 변경은 01 문서 NB-110의 해석 실패 로그뿐이다.

## 남은 것

- 바인딩 원소 안의 모르는 키가 "Unknown properties" 보고에 걸리는지 (0x140dac480, 작업자 B 영역).
- `#maximum_grid_items`, `#collection_length` 특수 목록 판정에 쓰이는 두 컴포넌트의 정체.
- 보임 플래그 비트 0x10을 쓰는 코드.
- 0x146421550을 부르는 갱신 조건(화면 컨트롤러 쪽 플래그 2, 4)의 의미.
- collection_details 평가가 바꾸는 속성과 binding_collection_prefix의 사용 방식.
- resolve_* 플래그에 불리언이 아닌 값을 줬을 때의 변환 규칙.
