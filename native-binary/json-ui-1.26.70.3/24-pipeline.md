# 24. 팩 파일에서 픽셀까지: 다시 구현하기 위한 전체 흐름

Windows 1.26.70.3 `Minecraft.Windows.exe` 를 읽은 01 에서 23 문서와 `measurements.md` 를 한 흐름으로 묶은 명세다. 새 사실은 없고, 각 단계는 근거 NB 를 단다. 다른 JSON UI 구현이 같은 화면을 그리려면 아래 13 단계를 이 순서로 따르면 된다.

확신도 표시:
- [코드]: 함수를 직접 읽어 정한 것.
- [코드+실측]: 코드 읽기를 클라이언트 실측이 확인한 것.
- [추론]: 코드 일부와 정황으로 짐작한 것. 다시 구현할 때 바뀔 수 있다.

단위: 크기와 위치는 GUI px(UI 단위)다. 화면 픽셀은 GUI px 에 GUI 배율을 곱한 값이다(실측 환경은 배율 4). 텍스처 px 는 실제로 읽힌 이미지 파일의 픽셀이다.

## 전체 순서

```
로드 (한 번, ui_reload 때 다시)
  1 파일 찾기와 파싱
  2 정의 저장과 같은 경로 병합, 같은 이름 경쟁
  3 modifications
  4 @ 상속과 변수
화면을 열 때
  5 컨트롤 트리 만들기 (팩토리, 컬렉션, grid)
매 프레임
  6 바인딩과 식
  7 레이아웃 풀기
  8 애니메이션 진행
  9 그리기 목록 (layer, 클립, 알파, 보이기 비트)
  10 묶음과 제출
  (11 글자 측정, 12 이미지는 7 과 9, 10 안에서 불린다)
  13 화면 스택 순회 (어느 화면의 9, 10 을 돌지)
```

## 1. 파일 찾기와 파싱

1. 켜진 리소스 팩마다 `ui/_ui_defs.json` 을 읽어 `ui_defs` 배열을 모두 합친다. [코드, NB-201]
2. 합친 경로 목록을 대소문자를 가리는 사전 순으로 정렬하고, 완전히 같은 문자열을 하나로 줄인다. [코드, NB-201]
3. 경로 문자열은 검사하지 않는다. 확장자나 `ui/` 폴더 여부를 보지 않는다. [코드, NB-699]
4. 경로마다 읽기 작업을 하나씩 큐에 넣는다. 작업은 병렬로 끝날 수 있다(2 단계 경쟁의 원인). [코드, NB-201, NB-205]
5. 같은 경로의 파일이 여러 팩에 있으면 모두 읽어 병합한다(2 단계). [코드, NB-210]
6. 파서는 jsoncpp 규칙이다. [코드, NB-690]
   - `//`, `/* */` 주석을 허용한다. 앞의 UTF-8 BOM 은 건너뛴다.
   - 문자열은 큰따옴표만 받는다.
   - 끝의 쉼표는 오류다. 단 바로 앞 키가 `""` 이면 통과한다.
   - `\u` 는 16진 4자리만 받고 서로게이트 쌍을 합친다.
   - 오류가 나도 그때까지 읽은 값은 남는다.
7. `format_version` 은 읽지 않는다. [코드, NB-891]
8. 파일 하나에서 기본 namespace 는 `_root` 이고, 최상위 `namespace` 문자열이 있으면 그것을 쓴다. [코드, NB-202]
9. null 이 아닌 최상위 멤버는 모두 정의 기록이 된다. `namespace` 키 자신도 기록이 된다. 완료 콜백은 키를 역순으로 넣는다. [코드, NB-202]
10. 키 나누기: 첫 `@` 에서 이름과 바탕을 나누고, 바탕은 첫 `.` 에서 ns 와 이름으로 나눈다. `@` 가 없는 키는 첫 `.` 에서 ns.이름으로 나눈다. [코드, NB-203]

## 2. 정의 저장, 같은 경로 병합, 같은 이름 경쟁

같은 경로(여러 팩의 같은 파일):

1. 팩 스택 배열을 마지막 원소에서 0번 쪽으로 돈다. 처음 읽힌 사본이 바탕이고, 뒤 사본을 차례로 덮어 0번 원소가 이긴다. 0번이 맨 위 팩이라는 것은 [추론], 도는 방향은 [코드]. (NB-210, NB-211, NB-515)
2. 바탕 사본이 파싱에 실패하면 병합을 건너뛴다. [코드, NB-691]
3. 뒤 사본의 최상위 키를 `@` 앞 이름으로 바탕의 키와 맞춘다. 맞으면 병합, 없으면 추가한다. [코드, NB-211]
4. 경로 키 `a/b/c` 는 `controls` 배열을 따라 내려가 해당 자식에 병합한다. [코드, NB-212]
5. 병합 규칙: 객체는 재귀로 합치고, 배열과 스칼라는 통째로 바꾼다. [코드, NB-211]
6. 뒤 사본이 구조 오류(코드 2 에서 9)를 하나라도 내면 그 사본 전체를 버린다. [코드, NB-212, NB-888]
7. 이미지 병합에서 `texture:<n>` 키가 생기며, 12 단계의 texture 읽기가 가장 큰 n 을 고른다. [코드, NB-212, NB-583]

다른 경로의 같은 ns.이름:

8. 정의 맵에 넣을 때 덮어쓰지 않는다. 먼저 끝난 작업의 파일이 이긴다. [코드, NB-205]
9. 결과는 실행마다 다를 수 있다. 실측 6 번 중 5 번은 사전 순으로 앞 파일이 이겼다. [코드+실측, NB-205, measurements.md golden kit same-name]
10. 같은 경로 안에서 같은 이름을 다른 `@바탕` 으로 두 번 적으면 서로 다른 두 키가 되고, 사전 순으로 뒤 키가 이긴다. [코드, NB-889]
11. 전체 우선순위 요약은 NB-516 에 있다.

## 3. modifications

1. `modifications` 는 같은 경로의 둘째 사본부터, 최상위 또는 경로 키 병합 자리에서만 모은다. 첫 사본의 것은 쓰지 않는다. [코드, NB-880]
2. 모든 일반 병합이 끝난 뒤 적용한다. 더 깊은 경로 키의 것을 먼저 적용한다. 순서는 [코드], 실측은 없다. (NB-880)
3. 항목마다: [코드, NB-881]
   - `array_name` 이 없고 `control_name` 이 있으면 `controls` 로 본다.
   - 배열 이름이 없으면 오류 5, `operation` 이 없으면 8, 모르는 이름이면 9.
   - 연산 번호: insert_back 1, insert_front 2, insert_after 3, insert_before 4, move_back 5, move_front 6, move_after 7, move_before 8, swap 9, remove 10, replace 11.
4. 대상 배열마다 칸 목록을 만든다. 찾기는 늘 원래 인덱스로 하고, 끼워 넣은 칸은 인덱스 -1 이다. 끝에 배열을 다시 만들며, 값이 배열이면 펼쳐 넣는다. [코드, NB-882]
5. `control_name` 은 원소 객체의 첫 키에서 `@` 앞 이름과 비교한다. 못 찾으면 오류 4 이고 사본 전체를 버린다. [코드, NB-883]
6. `where` 는 객체의 멤버 중 하나라도 타입까지 같으면 맞다. 배열 `where` 는 늘 맞지 않는다. 맞는 것이 없으면 조용히 아무것도 하지 않는다. 문자열, 수, 불리언 `where` 는 비교 없이 원래 배열의 첫 원소를 고른다. [코드, NB-884, 실측 jui70-kc3-1]
7. move, swap 의 둘째 대상은 `target_control` 또는 `target` 이다. 지운 원소를 move 하면 다시 나타난다. replace 뒤 같은 원소에 대한 연산은 효과가 없다. [코드, NB-885, NB-886, NB-887]
8. 오류 1 에서 9 는 uiPackError 번역 키로 알림 창에 나오고 콘텐츠 로그에는 쓰이지 않는다. [코드, NB-888]
9. modifications 는 4 단계 `@` 상속보다 먼저다. 그래서 insert 는 물려받을 배열을 가리고, 물려받기만 한 배열에 대한 `control_name` 은 오류 4 로 사본을 버린다. [코드, NB-894]
10. 일반 클라이언트에서 꺼져 있는 전역 플래그가 자식과 오류 1 검사를 건너뛴다. 다시 구현할 때는 무시해도 된다. [코드, NB-908]

## 4. @ 상속과 변수

최상위 상속(모든 파일을 읽은 뒤 한 번):

1. 최상위 정의의 `@바탕` 을 펼친다. 얕은 채우기다: 자식 값이 이기고, 자식의 null 은 바탕 값을 막고, 배열은 합치지 않는다. [코드, NB-204]
2. 순환은 조용히 멈추고, 없는 바탕은 아무 일도 하지 않는다. type 이 있으면 그려진다. [코드+실측, NB-204, NB-217, measurements.md missing-base, self-base]
3. 그다음 `_global_variables.json` 을 읽는다. 색 형식 키는 `§` 색 표를 채운다. 범위 스택 어디에 들어가는지는 모른다. [코드, NB-241]

컨트롤마다 정의 객체 만들기:

4. 먼저 `ignored` 를 읽는다(식 평가 켬, 바탕에서 물려받음). 값이 int, uint, bool 일 때만 판정하고 그 밖은 거짓이다. 참이면 여기서 끝나고 모든 속성 읽기가 null 이다. [코드, NB-208, NB-260, NB-261]
5. `$` 로 시작하는 멤버를 지역 변수 객체에 모은다. [코드, NB-208, NB-232]
6. `variables` 배열을 차례로 적용한다. 각 항목의 `requires` 가 참이면 그 값을 쓰고, 뒤 항목이 앞 항목을 덮는다. 참 판정 표는 NB-233 에 있다. `variables` 안에서 풀리지 않는 `$` 는 무한 반복한다. [코드, NB-233, NB-696]
7. 지역 객체가 비어 있지 않으면 범위 스택에 올린다. [코드, NB-208]
8. 자식 정의를 찾을 때의 namespace 는 부모 정의 객체의 namespace 필드에서 온다. [코드, NB-692]
9. 자식 키의 `$` 치환은 controls 배열 키에서만 한다. [코드, NB-234]

속성 읽기(모든 단계 공통):

10. 정의 자신의 값, 없으면 바탕 값을 쓴다. [코드, NB-209]
11. 값이 `$` 로 시작하면 변수로 푼다. 찾는 순서: 지역 객체, 범위 스택(안쪽부터), 그다음 같은 순서로 `|default`. `|default` 는 이름의 일부다. 못 찾으면 `Expected variable not found in ancestor tree` 경고와 null. [코드+실측, NB-230, NB-231, NB-904, measurements.md unset-binding-type]
12. 값이 `(` 로 시작하면 식으로 평가한다(6 단계 식 규칙과 같다). [코드, NB-209, NB-720]
13. 결과가 null 이면 원래 문자열을 돌려준다. [코드, NB-209]
14. `__string`, `__rawtext` 객체는 각각 문자열과 평가하지 않는 문자열이다. [코드+실측, NB-235, NB-697, measurements.md file48]
15. 엔진 변수(`$is_holographic` 등)의 목록은 NB-240 에 있다. 범위 스택 안 위치는 모른다. [코드, NB-240, NB-904]
16. 변수 바탕(`child@$x`)을 못 찾으면 그 자식은 만들지 않는다. [코드+실측, NB-206, measurements.md unset-variable-base]

## 5. 컨트롤 트리 만들기

컨트롤 하나(0x145e57650):

1. type 이름으로 24 종 표를 찾는다. 모르는 type 은 오류를 남기고 null 이다. [코드, NB-401, NB-402]
2. 컨트롤을 만들고 부모에 붙인다. 처음 플래그는 0x6d 이고 bit 0x10(실제 보임)은 꺼져 있다. alpha(+0x60)는 1.0 이다. [코드, NB-905, NB-106]
3. 부모에 이름 있는 컬렉션 컴포넌트가 있으면 type 과 상관없이 `collection_index` 를 읽는다. 타입 파서보다 먼저다. [코드, NB-906]
4. 공통 속성과 type 별 컴포넌트 파서를 돈다. 바인딩, grid 템플릿도 여기서 읽는다. 값 종류 규칙은 NB-405, 색 값은 NB-406, type 별 속성은 NB-407 에서 NB-417. [코드, NB-106, NB-403, NB-404]
5. stack_panel 과 collection_panel 은 늘 컬렉션 컴포넌트를 만든다. [코드, NB-775]
6. `controls` 배열의 자식을 순서대로 만든다. ignored 원소는 건너뛰고, 같은 형제 이름은 검사하지 않는다. [코드, NB-106, NB-693]
7. 팩토리는 마지막에 처리한다. [코드, NB-106]
8. 서브트리를 다 만든 뒤 view 바인딩의 원천 컨트롤을 한 번 찾는다(6 단계 4 번). [코드, NB-101, NB-113]

팩토리:

9. 두 형식이 있고 `control_name` 이 `control_ids` 보다 우선이다. `control_name` 은 호스트의 선언 자식을 지운다. [코드+실측, NB-120, NB-760, measurements.md declared N]
10. 원형을 복제해 셀을 만들고 셀은 정의 이름을 이름으로 갖는다. 요청에 `name` 이 있으면 해석 뒤 그 이름으로 바꾼다. [코드, NB-121 에서 NB-127]
11. `insert_location` 은 값이 정확히 `"front"` 일 때만 앞이다. `max_children_size` 를 넘으면 반대쪽 끝부터 지운다. 0 은 한도 없음. 선언 자식도 수에 든다. [코드+실측, NB-761, measurements.md col16]
12. 이름으로 찾으면 그 이름의 모든 팩토리에 만든다. [코드, NB-762]
13. 복제한 컨트롤은 플래그를 복사하되 0x10, 0x02 는 뺀다. 복제를 붙인 뒤 view 원천을 다시 찾는다. [코드, NB-778, NB-113]

`#collection_length`:

14. 컬렉션 컴포넌트가 있는 컨트롤에만 적용한다. 호스트가 실제로 보이지 않으면 길이 0 이다. [코드, NB-763]
15. 정수는 그 길이, 배열은 원소마다 control_id 를 고른다(없는 id 는 건너뜀), 정수가 아닌 값은 셀 1 개다. [코드+실측, NB-764, NB-907, measurements.md col27]
16. 동기화 때 `#collection_number_size` 를 쓴다(읽지 않는다). grid 는 `#grid_number_size` 에 쓴다. [코드, NB-764, NB-322, NB-328]
17. 셀의 인덱스는 부모를 거슬러 올라가 찾는다. `collection_details` 바인딩이 `#collection_index` 를 쓴다. [코드, NB-766, NB-767, NB-768]

grid:

18. `grid_item_template` 이 있는 grid 의 선언 자식은 남아서 앞쪽 셀 자리를 차지하고 그만큼 템플릿 셀이 준다. 셀 수는 `maximum_grid_items` 또는 x 곱하기 y. 풀이 셀을 다시 쓴다. [코드, NB-320 에서 NB-326. 선언 자식은 코드+실측, jui70-ka6-1]
19. 다시 만들기는 값이 바뀔 때만 한다. [코드, NB-335, NB-323]

## 6. 바인딩과 식 (매 프레임)

바인딩 파싱(5 단계 안):

1. `binding_type`: none 0, global 1, collection 2, collection_details 3, view 4. 모르거나 없으면 global. [코드, NB-140]
2. `binding_condition`: none 0, once 1, always 2, always_when_visible 3, visible 4, visibility_changed 5. [코드, NB-141]
3. `binding_name` 은 `#` 로 시작하거나 식이어야 한다. [코드, NB-142, NB-143]
4. 기록 목록 배정: always 와 always_when_visible 은 +0x40(매 갱신 평가). 구조 대상 `#maximum_grid_items`, `#collection_length` 는 +0x28(먼저 평가). 나머지는 +0x10. view 바인딩은 조건과 상관없이 +0x10, 조건 none 이고 등록은 대기 목록으로 미룬다. [코드, NB-144, NB-145]

view 원천 찾기(서브트리 생성 또는 복제 부착 뒤 한 번):

5. 범위 모드: 1 자기, 2 부모 서브트리 BFS, 3 자기와 조상, 0 트리 루트부터 BFS. 기본 범위는 앞뒤 형제, 사촌, 자손을 모두 찾는다. [코드+실측, NB-101 에서 NB-113, measurements.md creation-order]
6. 팩토리, grid 원형은 부분 트리에서 풀리므로 뒤쪽 컨트롤을 못 찾고 `could not be resolved` 오류를 낸다. 실제 셀은 다시 푼다. [코드+실측, NB-108, measurements.md factory-template]

매 프레임 평가:

7. 0x146427070 이 모든 컨트롤의 +0x40 목록을 평가한다. [코드, NB-149]
8. 0x146421550 이 큐에 오른 컨트롤을 깊이 우선으로 돌며 +0x28, 그다음 +0x10 을 평가한다. 조건 판정은 bit 0x10(실제 보임)을 쓴다. [코드, NB-149]
9. 값을 property bag 에 쓰고, 이전 값과 같으면 퍼뜨리지 않는다. 퍼뜨림 깊이가 19 를 넘으면 binding loop 메시지다. [코드, NB-150]
10. 대상별: `#visible`, `#enabled` 는 bool 만 받고 기본 참. `#alpha` 는 수. 식 바인딩의 정수는 32 비트로 읽는다. [코드, NB-617, NB-618]
11. `#size_binding_x` 는 부모 크기의 배수, `_absolute` 는 px 다. 이 바인딩이 있는 축은 px 항이 사라진다. anchored offset 은 NB-772. [코드+실측, NB-314, NB-771, NB-772, measurements.md p13, p14]
12. `property_bag` 은 자식 값이 이기고, 부모의 `property_bag_for_children` 은 두 bag 에 모두 합쳐진다. [코드, NB-619]
13. image 의 바인딩 대상은 12 단계 표(NB-577)를 본다.

식(속성 읽기와 바인딩 공통, 17 문서가 04 를 대신한다):

14. 상수식은 그 자리에서 평가하고 `#x` 는 글자로 본다. [코드, NB-720, NB-694]
15. 토큰화 뒤 괄호 규칙: 바로 붙은 `)` 만 그룹을 닫는다. `)` 가 이어지면 1, 3, 5 번째가 닫는다. 결과는 가장 안쪽 열린 그룹 하나다. [코드+실측, NB-721, NB-722, measurements.md paren-drop]
16. 상수 여부는 마지막 `#` 토큰이나 그룹이 정한다. [코드, NB-723]
17. 토큰 분류 순서: or, and, not / 따옴표 문자열 / `#` 토큰 / strtol 정수 / strtof 실수 / bool 단어(대소문자 무시) / 연산자 글자 / 문자열. [코드, NB-724]
18. 우선순위 `* /` 4, `+ -` 3, `> < =` 2, `and or` 1, 왼쪽 결합, 단항 `+ - not`. [코드, NB-725, NB-726, NB-727]
19. 연산자 의미는 NB-730 에서 NB-736. 문자열 나누기 수는 멈춘다. 타입이 섞인 비교는 NB-695. [코드, NB-730 에서 NB-736, NB-695]
20. 결과 글자는 다시 분류된다(`'' + 9` 는 정수 9). [코드+실측, NB-737, measurements.md range 2]
21. 참 판정과 정수 변환은 32 비트다. 잘못된 식은 null 이다. 캐시는 없다. [코드, NB-728, NB-729, NB-738, NB-739]
22. 식 안의 `$` 는 NB-740. [코드, NB-740]

## 7. 레이아웃 풀기

크기 식:

1. 문자열을 소문자로 바꾸고 `% m px x y c s + -` 로 나눈다. 숫자가 남으면 Dangling number 경고. 모드: default 0, 일반 1, fill 2, 빈 값 3. [코드+실측, NB-301, NB-302, NB-303, measurements.md lay03]
2. 항 종류는 NB-304. `%cm`, `%sm` 은 계수를 무시한다. 템플릿 grid 에서 `default` 나 `%c` 축은 계수 x 차원 x 템플릿 크기 항 하나가 되고 다른 항은 지워진다. [코드+실측, NB-304, NB-667, measurements.md p5-grid-default]
3. 크기를 주지 않으면 부모의 100% 다. 단 label 은 측정 크기를 쓰고(11 단계), stack_panel 쌓는 축은 100%c 다. [코드+실측, NB-305, NB-533, NB-670]
4. 숨은 컨트롤은 크기 0 이고 `%c` 합에 들지 않는다. [코드+실측, NB-507, NB-671, measurements.md hidden-in-c]
5. `default_size_scales_to_ratio` 인 image 는 텍스처 크기로 default 축을 정한다(12 단계 9 번). [코드+실측, NB-574]

해결기:

6. 축마다 규칙(크기, 위치)을 만들고, 의존하는 값이 모두 풀린 규칙부터 계산하는 반복을 한다. 진전이 없으면 unsolvable 메시지에 컨트롤을 5 개까지 적는다. [코드, NB-311, NB-312, NB-514]
7. 값은 항의 합이고 NaN, 무한은 0 이다. [코드, NB-501]
8. min_size, max_size 로 자른다. 상한을 먼저 적용하고 기본은 -32768, 32767 이며 너비, 높이에만 적용한다. [코드, NB-309]
9. `inherit_max_sibling_width/height` 는 두 번 푼다. [코드, NB-310]
10. 반올림하지 않는다. [코드+실측, NB-509, NB-660]

위치:

11. 일반 부모: 위치 = anchor_from x 부모 크기 - anchor_to x 자기 크기 + offset 항(모드 1 일 때만) + OffsetDelta. 앵커 기본은 center. offset 의 % 는 부모 기준. [코드+실측, NB-307, NB-308, NB-508, measurements.md anchor-offset-expr]
12. 절대 위치 = 부모 절대 위치 + 상대 위치. [코드, NB-660]
13. contained, draggable, follows_cursor 는 NB-510, NB-511, NB-512. [코드]

stack_panel:

14. orientation 기본 vertical, `none` 은 쌓기 계산에서 vertical 처럼 다루지만 실측에서는 첫 자식만 보였다. [코드+실측, NB-670, measurements.md p12]
15. 쌓는 축 fill = (부모 크기 - 보이는 fill 아닌 형제 합) / 보이는 fill 수, 0 아래로 내려가지 않는다. 소수로 나눈다. [코드+실측, NB-502, measurements.md fill-three-odd, stack-fill-two]
16. fill 의 max_size 검사는 X 모드를 보는 버그가 있어, max_size X 가 default 면 세로 fill 상한이 붙지 않는다. [코드+실측, NB-503, measurements.md vfill-max]
17. 쌓는 축 위치 = 앞 자식 위치 + 앞 자식 크기. 자식 offset 과 delta 는 무시한다. [코드+실측, NB-504, measurements.md stack-offset]
18. `use_child_anchors` 는 쌓는 축을 (from - to) x 자기 크기만큼 밀고 교차 축은 앵커 식. [코드+실측, NB-505, measurements.md child-anchors]
19. 교차 축과 일반 부모 아래 fill 은 0 이고 min_size 까지만 커진다. [코드+실측, NB-306, NB-506, measurements.md cross-fill, panel-fill]
20. `use_priority`: priority 오름차순으로 넣고 넘치면 뒤를 숨긴다. `_invisible`, `_first_hidden_child_index` 를 쓴다. [코드+실측, NB-513, NB-669, measurements.md p9, p10]

grid:

21. 행 먼저 놓는다(템플릿 셀은 fill_direction 과 상관없이). 셀 간격 = grid 크기 / 차원. 템플릿 grid 크기 = 차원 x 템플릿 크기. fill 차원과 동적 차원 식은 NB-667, NB-668. [코드+실측, NB-664 에서 NB-668, measurements.md grid]

scroll_view 물리는 NB-779 에 있다. [코드]

## 8. 애니메이션 진행

1. anim_type: alpha 0, clip 1, color 2, flip_book 3, aseprite 4, offset 5, size 6, uv 7, wait 8. [코드, NB-601]
2. 상태: 0 재생, 1 play_event 기다림, 2 첫 그리기 기다림. t = 경과 / max(duration, 0.01). [코드, NB-605]
3. easing 은 이름 표, 모르는 이름은 linear. sin 은 65536 칸 표, in_out_elastic 주기 0.3. [코드+실측, NB-602, NB-603, measurements.md ani-easing-name]
4. offset, size 애니메이션은 항마다 보간해 정적 식을 통째로 바꾼다. [코드+실측, NB-604]
5. 값을 쓰는 곳은 type 별로 NB-609. label 의 color 애니메이션은 쓸 곳이 없어 바로 끝난다. flip_book 은 한 틱에 한 프레임 넘어간다. [코드+실측, NB-609, NB-610, measurements.md label-color-anim]
6. 첫 프레임 빨리 감기와 `disable_anim_fast_forward` 는 NB-608. [코드]
7. 끝날 때 순서: destroy_at_end, 그다음 next(남은 시간을 넘기고 end_event 를 내지 않음), 없으면 end_event. [코드+실측, NB-606, measurements.md ani-destroy, ani-next-event]
8. end_event 는 화면 컨트롤러로만 간다. play_event 는 다른 종류 이벤트만 받으므로 팩의 end_event 로 형제 애니메이션을 시작할 수 없다. [코드+실측, NB-607, NB-974]
9. 틱 반환값 0 에서 3 은 NB-973. 화면 들어오기, 나가기 애니메이션은 NB-976. [코드]

이 단계의 위치(바인딩, 레이아웃과의 앞뒤)는 노트에 한 줄로 정해져 있지 않다. [추론] 순서는 이 문서 머리의 표를 따른다.

## 9. 그리기 목록 만들기

1. 절대 layer = 부모 절대 layer + 자기 layer. [코드+실측, NB-611, measurements.md nb611-layer-sum]
2. 보이기: bit4 = 부모 bit4 AND bit2 AND bit3. bit3 은 엔진만 바꾼다. [코드, NB-612, NB-969]
3. 알파: 그릴 알파 = 자기 alpha x 물려받은 값. 자식에게 넘기는 값은 propagate_alpha 일 때만 자기 alpha 를 곱하고, 조상 값은 늘 잇는다. 렌더러 알파는 [0, 1] 로 자른다. [코드+실측, NB-964, measurements.md propagate-alpha]
4. color 는 물려받지 않는다. [코드, NB-972]
5. 클립: `clips_children` 이면 새 클립 = 자기 사각형을 사방 clip_offset 만큼 줄인 것과 조상 클립의 교차. 클립은 그 컨트롤 자신에게도 적용된다. 컬링은 네 모서리와 클립 가운데로 검사한다. [코드+실측, NB-965, measurements.md clip-nest, clip-offset]
6. `allow_clipping` false 는 루트 클립을 쓴다. `enable_scissor_test` 는 항목 플래그다. [코드, NB-966]
7. 전위 순회로 항목을 넣는다. 화면 밖 검사는 roundf 를 쓴다. [코드, NB-967]
8. 자식은 bit2, bit3 이 모두 켜졌을 때만 방문한다. 미룬 자식 목록이 따로 있다. [코드, NB-968]
9. layer 로 안정 정렬한다. 누적 알파가 FLT_EPSILON 보다 작은 항목은 건너뛴다. image color 의 a 가 0 인 것은 이 검사에 들지 않는다. [코드, NB-613, NB-576]
10. 입력 적중 검사는 가장 가까운 클립 조상만 본다(그리기와 다르다). [코드, NB-614]

## 10. 묶음과 제출

1. 매 프레임 묶음을 새로 만든다. [코드, NB-970]
2. 항목마다 묶음 목록을 뒤에서부터 같은 키를 찾아 넣고, 없으면 새 묶음을 만든다. [코드+실측, NB-773, NB-971, measurements.md nb773-same-key]
3. 키: label 은 layer, 알파, 클립만(색 없음). image 는 여기에 color, 재질, 텍스처. 클립 비교는 유효 여부와 사각형 실수 값이고 scissor 플래그는 비교하지 않는다. [코드+실측, NB-774, NB-971, measurements.md lay55]
4. 묶음은 만든 순서로 그린다. 묶음 안은 image, custom 렌더러, label 순서다. 그래서 같은 layer 의 뒤 label 이 앞 label 묶음에 합쳐져 그 사이 image 아래로 갈 수 있다. [코드+실측, NB-773, NB-774, measurements.md lay55-cover]
5. 클립: 측정한 Windows 클라이언트는 전역 서비스 객체가 켜져 있어 클립을 0..1 로 나눈 사각형 상태로 넘기고(NB-978), 결과는 x = 내림(왼), 너비 = 내림(오른 - 왼)인 정수 사각형이다. 서비스가 꺼진 길은 `ui_fill_stencil` 을 ref +1 로 그리고 끝나면 -1 하는 스텐실(실수 가장자리)이다. scissor 는 `enable_scissor_test` 일 때만 더해지고 같은 식이라 열이 바뀌지 않는다. [코드+실측, NB-970, NB-977, NB-978, measurements.md jui70-e e1]
6. image 사각형은 화면 픽셀로 왼쪽 위를 내림, 크기를 올림한다. image 그리기가 길을 고르기 전에 맞추므로 9-slice, tiled, clip_direction 도 바깥 사각형은 맞춘다. 단색 사각형과 gradient 는 맞추지 않는다(픽셀 중심 규칙). [코드+실측, NB-661, NB-979, measurements.md p1, p2, s6, jui70-e e6, e7]
7. scissor 사각형은 위치와 크기를 모두 내림한다. 보통 클립과 같은 식이다. [코드+실측, NB-662, NB-977, measurements.md p3-clip-right, jui70-e e1]
8. 글자 시작점과 정렬 몫은 배율 격자로 버린다. [코드, NB-980, NB-981]
9. 셰이더: 현재 색 = (color 의 r, g, b, 누적 알파). image 와 label 의 color 네 번째 값은 쓰지 않는다. UI/Blit 은 텍스처 x TintColor, 알파 x HudOpacity, grayscale 은 틴트를 곱한 뒤 0.3, 0.59, 0.11 내적. 미리 곱한 알파가 아니다. [코드, NB-983, NB-984, NB-985, NB-986]
10. GUI 배율은 GuiData 값이다. 고르는 규칙은 모른다. [코드, NB-663]

## 11. 글자 측정과 글자 폭

1. 기본 글꼴 default8 의 글자 진행 폭 = 픽셀 폭 / (칸 폭 x 0.125) + 1, 공백은 4. 예: A 6, i 2, W 6. [코드+실측, NB-520 에서 NB-529, measurements.md 텍스트 r2]
2. 줄 폭 = ceilf(진행 폭 합 x 배율). 굵게(`§l`)는 글자마다 +1, 유니코드 글자에도 붙는다. [코드+실측, NB-529, NB-540, measurements.md u-bold-cjk]
3. 측정 줄 끝에서 1 을 빼지 않는다. 그리기 함수가 빼는 줄 끝 -1 은 글꼴 객체에 적는 위치에만 들어가고 글자 x 와 정렬에는 쓰이지 않는다. [코드+실측, NB-540, NB-529, NB-982]
4. 측정기는 vtable 0x150508ce0 의 구현이다. 최대 폭이 공백 한 글자 폭(기본 4)보다 작거나 최대 높이가 배율 x ((글꼴 배율 - 1) x 0.5 + 1) x 8 + line_padding 보다 작으면 글을 비운다. 기본 글꼴에서 폭 3 이하 또는 높이 8 미만인 label 은 아무것도 그리지 않는다. [코드, NB-543, NB-931]
5. 줄 간격 = 배율 x (줄 높이 + line_padding) x 글꼴 배율, 기본 글꼴은 배율 x (10 + line_padding). 다음 줄은 현재 y 에 min(배율 x (8 + line_padding), 줄 간격) 을 더한 값이 최대 높이 이하일 때만 넣는다. 결과 높이 = max(줄 간격, 줄 수 x 줄 간격), 폭 = 줄 폭의 최댓값. line_padding 은 마지막 줄에도 더해진다. [코드+실측, NB-536, NB-932, measurements.md line_padding]
6. 다음 줄이 높이에 들어가지 않으면 마지막 줄에 `...` 를 단다. `...` 폭이 최대 폭보다 크면 마지막 줄을 비우고, 아니면 끝 바이트를 지우고 `...` 를 붙인 뒤 넘치는 동안 앞 바이트를 하나씩 더 지운다. 바이트 단위라 UTF-8 글자 중간에서 잘릴 수 있다. [코드, NB-934, NB-538]
7. font_size: small 0.5, normal 1, large 2, extra_large 4. font_scale_factor 는 반올림 없이 곱한다. [코드+실측, NB-531, NB-550, measurements.md 텍스트 r2]
8. 축이 default 인 label 의 최대 폭은 32767. [코드, NB-532]
9. 줄 나누기: 토큰은 다음 공백이나 `\n` 까지이고 폭이 최대 이하이면 들어간다. 공백 하나만 든 줄은 비운다. [코드+실측, NB-534, NB-932, measurements.md 텍스트 r2]
10. 최대 폭보다 넓은 단어는 들어가는 만큼 잘라 줄을 만든다. hide_hyphen 이 켜지면 하이픈 자리 없이 재고 `-` 를 붙이지 않는다. 꺼져 있으면 하이픈 판정이 참일 때만 붙이고, ja, ko, zh 언어에서는 판정이 늘 거짓이다. 한국어 실측에서 두 경우 모두 하이픈이 없었던 것과 맞다. [코드+실측, NB-535, NB-544, NB-933]
11. 줄에 NB-527 조건의 글자가 있으면 줄 전체가 유니코드 페이지로 바뀐다. 이때 ASCII 도 유니코드 페이지 폭(A 4.0)이다. [코드+실측, NB-527, measurements.md u-aa-cjk]
12. 유니코드 페이지 폭 표는 NB-541(한자 최소 8, 한글 자모 6.5 올림, 가나 6.5, U+1100 고정 9.0 등). [코드+실측, NB-541, measurements.md 유니코드 글자 폭]
13. `§` 서식 코드는 NB-528, 색 29 개 표는 NB-549 이고 표 일부는 `_global_variables.json` 이 채운다. [코드, NB-241, NB-528, NB-549]
14. 그림자 오프셋은 1 또는 0.5 이고 크기에 들지 않는다. [코드+실측, NB-530]
15. 정렬(left 0, right 1, center 2)은 줄마다 x = 시작점 + 상자 몫 - 줄 몫이다. right 는 상자 너비와 측정 줄 폭, center 는 그 절반을 각각 배율 격자로 버린 값이다. 색은 `color` 의 rgb 와 누적 알파이고, 잠긴 label 은 `locked_color` 와 누적 알파 x `locked_alpha` 다. [코드, NB-981, NB-983]
16. `%` 처리와 번역은 NB-546, NB-547. [코드+실측, NB-547, measurements.md txt17]
17. `text` 가 `#` 로 시작하면 bag 값이 문자열일 때만 쓰고, 수나 bool 이면 빈 글이다. [코드, NB-936]
18. 모르는 font_type 별칭은 코드상 기본 글꼴로 그린다. 바인딩 `#font_type` 도 같은 경로다. 실측 TXT-03 과는 맞지 않는다. [코드, NB-521, NB-935]

## 12. 이미지

준비:

1. `texture` 는 문자열, 1024 바이트 이상이면 빈 경로다. 경로를 바꾸지 않는다(소문자화, 확장자 제거 없음). 그래서 `textures/ui/White` 와 `textures/ui/white` 는 다른 파일이다. [코드+실측, NB-561, NB-910]
2. 정의에 `uv` 또는 `uv_size` 가 있으면 `texture:<n>` 키 중 가장 큰 n 을 고른다. [코드, NB-583]
3. 확장자 시도 순서는 .tga, .png, .jpg, .jpeg, .hdr, .ktx 로 보인다. 그리기 로드가 같은 순서인지는 확인하지 못했다. [코드(UI 존재 확인만), NB-562]
4. 텍스처 옆 `경로.json` 에서 nineslice_size, base_size, 또는 aseprite `meta` 를 읽고 경로별로 캐시한다. [코드, NB-563]
5. 로드는 그리기 때 한다. 텍스처 정보가 바뀐 첫 그리기에서 텍스처 px 크기의 역수를 저장한다. 없는 텍스처는 자홍과 검정 바둑판 대체 텍스처다. `allow_debug_missing_texture: false` 는 첫 그리기만 건너뛰고 이후 대체 텍스처 첫 텍셀 단색이다. [코드+실측, NB-578, NB-912]
6. `clip_direction` 이 있고 `clip_ratio` 가 정확히 1.0 이면 그리지 않는다. 텍스처가 준비되지 않아도 그리지 않는다. [코드, NB-566]

uv:

7. uv, uv_size 단위는 텍스처 px, 그릴 때 역수를 곱해 0 에서 1 로 바꾼다. uv_size 가 (0, 0) 이면 호환 표 값 또는 텍스처 전체, 한 축만 0 이면 0. uv 가 (0, 0) 이고 호환 표 항목이 있으면 그 uv. 범위 검사는 없다. 텍스처 밖은 투명으로 보였다. [코드+실측, NB-564, NB-565, measurements.md i3, i4]

크기:

8. image 크기는 보통 텍스처와 상관없다. [코드, NB-574]
9. `default_size_scales_to_ratio` 가 켜지면 default 축을 텍스처 비율로 정하고(둘 다 default 면 텍스처 px 크기), min/max 로 자른 뒤 레이아웃을 다시 푼다. [코드+실측, NB-574, measurements.md i10]

그리기 분기 (순서대로 처음 맞는 것):

10. nineslice 판정: 속성 nineslice_size 에 0 이 아닌 값이 있으면 그것, 아니면 옆 `.json` 값, 둘 다 없으면 nineslice 아님. [코드, NB-566]
11. nineslice 이면 keep_ratio, fill 을 보지 않는다. 화면 모서리는 값 그대로 UI 단위, 텍스처 쪽은 값 x (uv_size / base_size). 가운데는 늘인다. L + R 이 너비보다 큰 경우를 막지 않는다. [코드+실측, NB-572, NB-910, NB-911, measurements.md i5, i6]
12. nineslice 와 tiled, clip 을 함께 쓰면 조각마다 적용한다. 모서리는 타일하지 않는다. [코드, NB-573]
13. nineslice 가 아니면:
    1. clip_direction 이 있고 clip_ratio > 0: 자르기, tiled 면 자른 뒤 타일. [코드+실측, NB-566, NB-571]
    2. tiled: 칸 크기 = uv_size x tiled_scale, 왼쪽 위부터, 마지막 칸은 잘린다. `x` 는 세로를 한 칸으로 늘이고 `y` 는 가로를 한 칸으로 늘인다. [코드+실측, NB-570, measurements.md i7]
    3. fill: cover, uv 를 가운데 기준으로 잘라 비율을 맞춘다. [코드, NB-569]
    4. keep_ratio(기본 켬): contain, s = min(너비 / uv_w, 높이 / uv_h), 가운데 둔다. 컨트롤 사각형은 그대로다. [코드+실측, NB-568, measurements.md i1]
    5. 그 밖: 사각형 전체에 늘인다. [코드, NB-567]
14. 자르기: 방향 left 1, right 2, up 3, down 4, center 5. 크기와 uv_size 에 (1 - r) 을 곱하고, right, down, center 는 위치와 uv 를 옮긴다. `clip_pixelperfect`(기본 켬)는 r = floor(r x uv_size) / uv_size. 바인딩 `#clip_ratio` 는 [0, 1] 로 자르고 JSON 값은 자르지 않는다. [코드+실측, NB-571, NB-581]

색과 재질:

15. 재질: 기본 ui_textured_and_glcolor_sprite, grayscale 은 ui_grayscale, bilinear 는 `_bilinear` 변형. ui.material 의 bilinear 재질은 샘플러 0 을 Bilinear 로 바꾸지만 렌더 백엔드는 정점 형식으로 UI/Base, UI/Fill, UI/Blit, UI/Sprite 를 고르고, 그 연결과 bilinear 의 실제 효과는 정하지 못했다. [코드+실측, NB-575, NB-913, NB-985, NB-987]
16. 묶음 키에는 color 네 값과 누적 알파가 따로 들어가지만, 그릴 때 현재 색은 (color 의 r, g, b, 누적 알파)다. color.a 는 쓰이지 않는다. 셰이더는 텍스처 x 틴트, 알파 x HudOpacity 이고 미리 곱한 알파가 아니다. [코드, NB-576, NB-984, NB-986]
17. 바인딩으로 바꿀 수 있는 것: `#texture`, `#texture_file_system`, `#zip_folder`, `#grayscale`, `#bilinear`, `#nineslice_size`, `#color`(label 색도 함께), `#clip_ratio`. [코드, NB-577]
18. 사각형은 10 단계 6 번대로 화면 픽셀에 맞춘다. 9-slice, tiled, clip_direction 도 바깥 사각형은 같고, 안쪽 조각 경계는 따로 맞추지 않는 것으로 보인다. [코드+실측, NB-661, NB-979, measurements.md jui70-e e7]
19. gradient_renderer: color1, color2, 방향(`horizontal` 정확 일치만 가로), 꼭짓점 4 개 선형 보간, 8 비트로 자름(반올림 아님), 렌더러 알파는 A 에만 곱한다. 바인딩되지 않는다. 사각형은 실수 그대로라 픽셀 맞춤이 없다. [코드+실측, NB-579, NB-582, NB-979, measurements.md i12]

## 13. 화면 스택 순회

1. 맨 위 화면부터 아래로 내려가며 `force_render_below` 가 켜진 동안 경계 T 를 정한다. [코드, NB-960]
2. 같은 방식으로 `render_game_behind` 가 켜진 동안 경계 B 를 정한다. [코드, NB-960, NB-961]
3. 1 차: B 부터 맨 위까지 `screen_draws_last` 가 거짓인 화면을 그린다. [코드, NB-962]
4. 2 차: 0 부터 맨 위까지 `screen_draws_last` 가 참인 화면을 그린다. [코드, NB-962]
5. 인덱스가 T 아래인 화면은 `render_only_when_topmost` 면 건너뛴다. [코드, NB-963]
6. 건너뛰기 플래그가 `is_showing_menu`, `low_frequency_rendering` 화면을 뺀다. [코드, NB-975]
7. 화면 속성 기본값은 NB-408, 화면 단위 처리는 NB-615. [코드]
8. 그려지는 화면마다 9, 10 단계를 돈다.

## 노트 사이 모순과 고친 기록

| 주제 | 한쪽 | 다른 쪽 | 이 문서가 따른 것 |
| --- | --- | --- | --- |
| 같은 이름 경쟁 | ROUND2.md: 뒤 정의가 이긴다(관찰 1 번) | NB-205: 먼저 끝난 파일이 이긴다, 실측 6 번 중 5 번은 사전 순 앞 파일, 결과가 고정되지 않음 | NB-205 |
| `#collection_number_size`, `#grid_number_size` | 07 NB-322, NB-328 처음 읽기: 읽어서 셀 수를 덮는다 | 18 NB-764: 동기화 때 쓴다 | NB-764. 0x140dd3090 이 값이 다를 때 bag 에 쓰는 함수임을 다시 확인했고 07 을 고쳤다 |
| stack fill 몫 | 예전 NB-331: fill 마다 남은 공간 전부 | NB-502 와 실측 stack-fill-two: 똑같이 나눈다 | NB-502. 07 도 지금은 맞다 |
| 줄 끝 -1 | NB-529 그리기 경로: 줄 끝에서 1 을 뺀다 | NB-540 측정 경로와 실측 `AAAA` 24: 빼지 않는다 | 둘 다 맞다. -1 은 그리기 함수가 글꼴 객체 +0x260 에 적는 줄 끝 위치에만 들어가고, 글자 x 와 정렬(NB-981)은 측정 폭을 쓴다(NB-982) |
| 식의 `True`, 캐시 | 04 NB-237, NB-238 | 17 NB-741: `True` 는 bool, 캐시 없음 | 17 |
| 기본 크기 | 08 NB-305: 부모의 100% | 12 NB-533: label 은 측정 크기 | 둘 다 맞다. label 이 예외 |
| 클립 픽셀 맞춤 | NB-662: 클립은 내림 | NB-970: 보통 클립은 스텐실이고 실수 가장자리, 내림은 scissor 일 때만 | NB-662 의 식이 결과로 맞다. 측정한 클라이언트는 NB-978 길(0..1 클립 상태)을 타고 결과가 내림 식과 같다(실측 e1 a 40..172, p3-clip-right 49..181). NB-970 의 스텐실 실수 가장자리는 서비스가 꺼진 길에만 해당한다(NB-977) |
| image 의 `collection_index` | bedrock-core 의 주장 | NB-906: type 과 상관없이 읽는다 | NB-906 |
| 모르는 font_type 별칭 | 코드: 기본 글꼴로 돌아간다(NB-521, NB-935) | 실측 TXT-03: 아무것도 그리지 않음 | 미해결 |
| 측정기 위치 | NB-543: 측정기 구현을 찾지 못함, line_padding 은 실측만 | NB-931, NB-932: vtable 0x150508ce0, line_padding 식 | NB-931, NB-932 (12 문서 안에서 고쳐짐) |
| `#form_button_length` | 실측 COL-34(옛 빌드, 가장 큰 폼의 수가 남음) | NB-777: 읽을 때마다 지금 폼의 `buttons` 를 센다, 저장된 최댓값 없음. 1.26.65.1 실측에서도 재현되지 않음 | NB-777. 1.26.70.3 코드에는 큰 값이 남는 길이 없다. 옛 실측은 바인딩이 다시 평가되지 않은 경우로 보고(추론) 규칙 COL-34 도 그렇게 적고 있다 |
| `#collection_length` 비정수 | 처음 읽기 NB-763: 이전 길이 유지 | 실측 col27 과 NB-907: 셀 1 개 | NB-907 |
| dialog_background_opaque 테두리 | 실측 i5: 약 1 GUI | NB-572: 4 GUI | NB-911 이 풀었다. 조각은 4, 검은 외곽선이 1 |
| 없는 텍스처 | 처음 NB-578: 그리지 않음 | 실측 i13: 바둑판, 자홍 단색 | NB-912 가 풀었다 |

## 다시 구현할 때 아직 못 하는 것

코드를 읽지 못해 다시 구현이 다른 픽셀을 낼 수 있는 곳이다. 렌더링 결과에 주는 영향이 큰 순서로 적었다.

| 순위 | 빈 곳 | 영향 | 근거 |
| --- | --- | --- | --- |
| 1 | GUI 배율을 고르는 규칙 | 모든 컨트롤의 화면 픽셀 크기와 10 단계 픽셀 맞춤 결과가 바뀐다 | NB-663 |
| 2 | default8 밖 글꼴(ttf, msdf)의 글자 폭과 높이, 모르는 font_type 이 그리지 않는 이유 | 다른 글꼴을 쓰는 label 의 크기와 모양 | NB-521, NB-935, 12 남은 것 |
| 3 | 글자 그리기 쪽: 코드로 풀렸다(정렬 식 NB-981, -1 은 위치에 영향 없음 NB-982). 남은 것은 실측 확인(23 실측 제안 e4, e5)과 글꼴 +0x260 을 읽는 곳 | label 의 가로 위치 1 px 차이 | NB-981, NB-982 |
| 4 | 셰이더: 곱셈(color rgb 와 누적 알파, color.a 무시), straight 알파, grayscale 식은 풀렸다(NB-984, NB-986). 남은 것은 JSON 재질 이름과 렌더 백엔드 인자의 연결, 실제 샘플러(bilinear), 블렌드 상태 바이트 | 반투명 image 의 가장자리, bilinear | NB-985, NB-987, NB-913 |
| 5 | 픽셀 맞춤: image 는 모든 길의 바깥 사각형을 맞추고 단색과 gradient 는 맞추지 않음(NB-979, 실측 e6, e7). 글자는 시작점 버림(NB-980). 남은 것은 9-slice 안쪽, tiled, clip_ratio 의 안쪽 경계가 소수일 때 | 소수 위치에서 1 화면 픽셀 차이 | NB-979 |
| 6 | 클립 가장자리는 풀렸다(정수 사각형, x 내림, 너비 내림, NB-977, 실측 e1). 남은 것은 NB-978 길을 켜는 서비스 객체의 뜻, 0..1 사각형을 정수로 바꾸는 백엔드 코드, 세로 가장자리 실측 | 클립 가장자리 픽셀 | NB-977, NB-978 |
| 7 | 같은 경로 병합에서 팩 스택 0 번이 맨 위 팩인지 | 같은 파일을 여러 팩이 덮을 때 어느 팩이 이기는지 | NB-515 |
| 8 | 같은 이름 경쟁에서 순서가 바뀌는 조건 | 어느 정의로 그릴지 | NB-205 |
| 9 | 전역 변수와 엔진 변수의 범위 스택 위치 | 같은 이름 변수가 겹칠 때의 값 | NB-904, NB-241 |
| 10 | 풀리지 않은 규칙의 최종 값 | unsolvable 일 때 크기와 위치 | NB-312 |
| 11 | 미룬 자식 목록을 쓰는 컴포넌트 | 일부 자식의 그리기 순서 | NB-968 |
| 12 | 그리기 로드의 확장자 순서, 대소문자, zip_folder | 같은 이름의 .tga/.png 가 있을 때 고르는 파일 | NB-562, NB-578 |
| 13 | uv, flip_book, aseprite 애니메이션이 uv 를 바꾸는 식, grid 안 next 가속 | 프레임 애니메이션 | 13 남은 것, ANI-18 |
| 14 | 8 단계(애니메이션)와 6, 7 단계의 프레임 안 순서 | 애니메이션 첫 프레임 값 | 노트에 정해 둔 곳 없음 |
| 15 | color 문자열 `#rrggbb` 지원 | 그 형식을 쓴 색 | 13 남은 것 |
