# 클라이언트 실측 기록 (Windows 1.26.70.3)

코드 읽기로 세운 규칙을 실제 클라이언트에서 확인한 결과다. 코드 읽기와 실측이 다르면 둘 다 적고, 실측을 설명할 때까지 코드를 다시 읽는다.

## 측정 방법

- 게임: Windows Minecraft 1.26.70.3, 창 1920x1009, GUI 좌표계 480x253 (GUI 1 px = 화면 4 px).
- 측정 팩을 개발 리소스 팩으로 설치하고 빈 시험 월드에만 적용한 뒤 HUD에서 본다.
- 컨트롤 크기와 위치는 게임 안 컨트롤 트리(`ui_tree`)의 사각형으로 읽는다. 아래 px 값은 GUI px다.
- 콘텐츠 로그 파일은 약 4 KB 단위로 버퍼에 모였다가 기록된다. 게임을 강제 종료하면 기록되지 않은 줄이 사라지므로, 창을 정상 종료한 뒤 파일을 읽는다.

## 레이아웃, 바인딩, 식, 컬렉션 jui70-ka (2026-12-12)

kit 은 `golden-measure/cases/ka-1.mjs` .. `ka-6.mjs`, 사례별 예상은 같은 이름의 `.expect.md` 다. ka-6 의 단계는 `ka-6.steps.mjs` 다. 판정한 39건 가운데 37건이 코드 예상과 맞았다. 1건(bnd26)은 kit 예상이 틀렸고 결과는 규칙 BND-26 과 같다. 1건(lay20)은 코드 예상대로 나와 규칙 LAY-20 을 고쳤다. lay34 는 예상보다 경고가 많았고 코드로 설명된다.

ka-5 (8건)는 월드에 들어가지 못해 `ka-5a.mjs` .. `ka-5d.mjs` 로 나눠 다시 쟀다. a, b, c 는 월드에 들어갔고(창 1920x1057, GUI 480x265), d (`lay32-vertical` 하나)만 매번 월드 진입 중 게임이 끝나 Ore UI 플레이 화면으로 돌아왔다. Windows 응용 프로그램 이벤트 로그에 Minecraft.Windows.exe 1.26.70.3 의 예외 0xc0000094 (정수 0 나누기), 오프셋 0xe72a4a 가 ka-5 실행마다 남았다(7 회). 그 위치는 셀 위치 항의 vertical 분기 `idiv` 다(15 문서 NB-665). col28 은 split 때 길이 소스 `ka5len` 이 다른 사례(col30)에 남아 이름을 찾지 못했다. kit 잘못이라 col28 에 자기 bag `ka5len28` 을 주고 `ka-5b.mjs` 를 다시 쟀다(두 번째 시도에 월드 진입). 다시 잰 col28 과 lay25 를 합쳐 ka-5 의 7건이 모두 맞았다. 예상에 없던 것은 col42 의 문자열 `factory_variables` 경고 1줄과, col28 의 `control_ids` 만 둔 줄에서 `was not found in the control_id list!` 로그가 나오지 않은 것이다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| ka1 exp05-prec | 연산자 우선순위대로 묶음 (EXP-05, NB-727) | true, true, false | 맞음 |
| ka1 exp07-contains | `-` 는 문자열에서 부분 문자열을 지움, 포함 검사 관용구 (EXP-07, NB-732, 734) | true, false, false | 맞음 |
| ka1 exp08-prefix | 접두사 검사 관용구 (EXP-08, NB-735) | true, false, true | 맞음 |
| ka1 exp30-reparse | 결과 문자열을 다시 숫자로 읽음 (EXP-30, NB-724, 725, 737) | 43, 421, true | 맞음 |
| ka1 exp33-zero | 0 으로 나누기와 나머지 처리 (EXP-33, NB-734, 737) | 1, 100, 15 | 맞음 |
| ka1 exp34-eqmix | 종류가 다른 값의 `=` 비교 (EXP-34, NB-732) | false, true, false | 맞음 |
| ka1 exp35-hashgroup | `#` 이름 묶음 읽기 (EXP-35, NB-726, 727) | HIT, true | 맞음 |
| ka1 exp36-tokens | 토큰 나누기 (EXP-36, NB-721) | OK, P | 맞음 |
| ka1 exp37-unary | 단항 연산 (EXP-37, NB-727) | 0, false | 맞음 |
| ka1 exp39-bits | 비트 연산과 범위 (EXP-39, NB-734, 736, 737, 738) | 1, 0, 1073741823, 빈 값 | 맞음 |
| ka2 exp40-startswith | 접두사 비교 (EXP-40, NB-733, 734, 737) | true, false, true | 맞음 |
| ka2 exp41-select | 선택 식 (EXP-41, NB-722, 727, 738) | 7, 5, -1 | 맞음 |
| ka2 exp47-freeze | 값을 고정해 다시 계산하지 않음 (EXP-47, NB-724, 737) | 12, y, 7 | 맞음 |
| ka2 exp11-slice | 문자열 자르기 (EXP-11, NB-722, 734, 735) | de, xy, de | 맞음 |
| ka2 exp14-term | 항 읽기 (EXP-14, NB-734) | false, true | 맞음 |
| ka2 bnd28-bag | bag 값 우선순위 (BND-28, NB-619) | 3, VAR, OWNPK | 맞음 |
| ka2 bnd15-propalpha | 속성 바인딩으로 알파 (BND-15, NB-417, 617) | 픽셀 255, 128, 128, 255, 128 | 맞음 |
| ka2 bnd20-sibling | 형제와 부모 대상 찾기 (BND-20, NB-101, 102, 103) | PAR, SHAL, OWN | 맞음 |
| ka2 bnd25-scope | 대상 검색 범위 (BND-25, NB-09, 101..109) | ANC, TOP, HID | 맞음 |
| ka2 bnd36-both | 두 범위를 함께 쓰면 오류, 대상 속성이나 컬렉션 이름이 없으면 로그 (BND-36, NB-09, 101, 144, 145) | SIB, SELF, 나머지 두 줄은 기본 글. 세 로그가 불러올 때와 다시 불러올 때 한 번씩 | 맞음 |
| ka3 bnd23-cond | 조건 바인딩은 조건이 참일 때만 옮김 (BND-23, NB-09, 142, 144, 149) | 상자 0..2 보임, 3..5 숨음 | 맞음 |
| ka3 bnd22-unknown | 모르는 `binding_type`, 문자열이 아닌 값, 이름 빠짐 (BND-22, NB-09, 141, 142) | 0..3 보임, view 와 none 숨음. 문자열 기대 로그 2줄, 이름 없음 로그 1줄 | 맞음 |
| ka3 bnd16-override | override 이름 (BND-16, NB-144) | a 숨음, b, c 보임, 글 false | 맞음 |
| ka3 bnd17-varname | 바인딩 이름이 변수일 때 (BND-17, NB-143, 239) | a, c 보임, b 숨음. 이름 없음 로그와 속성 없음 로그 | 맞음 |
| ka3 bnd26-exprbind | kit 예상: 컴포넌트도 원래 값을 받아 상자 보임 (NB-144) | 상자 숨음, `#bt` true, `#hotbar_visible` true | kit 예상 틀림, 규칙 BND-26 과 같음. 경로는 17 문서 남은 것 |
| ka4 lay16-anchors | 앵커 9종, 모르는 앵커는 기본 위치와 로그 (LAY-16, NB-307) | 모두 예상 위치, 잘못된 앵커 (30, 15) 와 로그 | 맞음 |
| ka4 lay17-offset | offset 식 (LAY-17, NB-308) | (52, 2), (52, 22), (30, 12), (37, 7) | 맞음 |
| ka4 lay34-size-expr | 대문자 키워드와 단위 없는 문자열은 0 (LAY-34, 35, 44, NB-301..303) | 폭 0, 0, 0, 100, 10, 85, 50, 30. Dangling 경고가 `"10"` 뿐 아니라 `"Fill"`, `"DEFAULT"` 에도 나옴 | 맞음, 경고는 숫자로 못 읽은 낱말도 남은 숫자로 쳐서 남 (규칙 LAY-34 보탬) |
| ka4 lay06-minmax | min, max 크기 (LAY-06, NB-309) | 50, 30, 20 | 맞음 |
| ka4 lay38-stack | stack 크기와 위치 (LAY-38, NB-504, 505, 670) | 가로 50 x 10 (r 0, g 20), 세로 100 x 16 (r (0, 0), g (0, 8)) | 맞음 |
| ka4 lay40-priority | 숨은 자식은 자리를 차지하지 않음 (LAY-40, NB-669) | 줄 0 g, b, 줄 1 y, c, m, 줄 2 r 만 | 맞음 |
| ka4 lay69-inherit | 크기 상속 (LAY-69, NB-310, 671) | r 폭 30 | 맞음 |
| ka4 lay33-alpha-layer | 알파 곱, 자식 layer 가 부모 아래 (LAY-21, 23, 33, NB-417, 611, 964, 966) | (128, 25, 25) 위 흰 자식 255, 빨강이 초록 위 (206 아래 207), layer 300 그려짐, 로그 없음 | 맞음 |
| ka4 lay22-clip-alpha | 클립과 상속, 크기 식 하한 (LAY-22, 24, NB-613, 671, 965, 966) | 빨강 20 에서 잘림, 초록과 파랑 60 까지, ka4w24_a 폭 42, ka4w24_b 폭 4 | 맞음 |
| ka4 lay20-items | 절대 layer 로 화면 전체 정렬, 아이템 1 노드가 아이템 2 외곽선 위 (NB-611, 613, 773, 774) | GUI x 31 에 빨강 노드 보임 | 맞음, 규칙 LAY-20 (BA 5장 주장) 고침 |
| ka6 col14-title | 타이틀 팩토리 셀 (COL-09, 14, NB-122, 124, 336, 762) | AAAA 다음 WIDE 하나만 | 맞음. 셀 이름은 마지막 트리가 `/title clear` 뒤라 보지 못함 |
| ka6 col25-actionbar | 팩토리 셀 이름은 요청 이름, 붙는 곳은 팩토리 꼴에 따름 (COL-25, 43, 45, NB-05, 06, 13, 760, 761) | 둘 다 `hud_actionbar_text`, 타입 팩토리 셀은 부모 ka6w25, 객체 꼴 셀은 ka6f45 아래. AB1 다음 AB2 | 맞음 |
| ka6 col16-chat | `max_children_size`, 앞에 넣기 (COL-16, 17, NB-761, 762) | max 3 에서 3칸, mk 빠짐. `"Front"` 은 mk 먼저, `"front"` 은 셀이 mk 앞. 앞에 넣은 셀은 모두 x 928 px 로 stack 위치를 다시 계산하지 않음 | 맞음 |
| ka6 lay15-sizebind | 크기 바인딩이 바뀌면 다시 레이아웃 (LAY-15, NB-314, 335) | s0, s1 폭 10, s2 폭 60 | 맞음 |
| ka5a col06-slots | 고정 인덱스, 없으면 -1, `ignoreCollectionItem` 이면 0 과 모르는 속성 경고 (COL-06, 44, NB-766, 767, 768, 906) | R2, R-1, R0. r2 에 `Unknown property [collection_index]` 1건 | 맞음 |
| ka5a col32-expr-index | `collection_index` 식은 `$` 와 상수식을 풀고 정수만 저장 (COL-32, NB-720, 737, 906, 940) | R21, R-1, R7 | 맞음 |
| ka5a col33-grid-index | grid 칸 번호가 `#collection_index`, 클립 홀더에는 아랫줄만 (COL-33, NB-733, 767, 768) | n1 n2 n3 n4, 아래는 n3 n4 만 보임 (2 x 2 grid 가 y 56 px 에서 시작) | 맞음 |
| ka5a col30-sizes | `#collection_number_size`, `#grid_number_size` 를 씀, `#collection_total_items` 는 없음 (COL-30, NB-764, 769) | 셀 2, R2. 셀 3, R3. total_items 줄은 빈 글(폭 0) | 맞음. 예상한 `R` 도 나오지 않아 `#t` 가 쓰이지 않은 것으로 보인다(코드 확인 안 함) |
| ka5b col28-name-vs-ids | `control_name` 이 있으면 `control_ids` 를 보지 않음 (COL-28, NB-760, 761, 764) | 첫 실행: 길이 소스를 못 찾아 셀 0 (kit 잘못). 다시 잼: a 초록 1, b 셀 0, c 초록 3. a 의 팩토리에 `Unknown property [control_ids]` 경고 | 맞음. b 에서 예상한 `was not found in the control_id list!` 로그는 없었다(18 문서 NB-761: 로그 여부가 켜졌을 때만 남김) |
| ka5b lay25-grid | `grid_dimension_binding`, horizontal rescaling (LAY-25, NB-320, 322, 323, 668) | 셀 3, R3. 셀 5 (3 열 2 행), R5 | 맞음 |
| ka5c col42-factory-logs | 빈 이름, 문자열이 아닌 항목, 모르는 type 은 로그, 나머지는 조용함 (COL-08, 41, 42, 45, LAY-02, NB-401, 760) | 빈 이름 오류, `[1]` 항목 오류, `scroll_box` type 오류와 그 컨트롤의 `anchor_from`, `anchor_to`, `size` 모르는 속성 경고. `type: factory` 직접, `factory` 문자열은 로그 없음. 문자열 `"$ka5fv"` 는 `Expected variable not found in ancestor tree: '$ka5fv'` 경고 | 맞음. 문자열 `factory_variables` 의 경고는 예상에 없었고 규칙 COL-41 에 적음 |
| ka5d lay32-vertical | 크래시 없음, 셀 5 (LAY-32, NB-668) | 세 번 모두 월드 진입 중 프로세스 종료, 예외 0xc0000094 at +0xe72a4a, 콘텐츠 로그 없음 | 예상 틀림. NB-665 vertical 분기의 열 수에 하한이 없어 0 나누기. 규칙 LAY-32 고침 |

## 입력, 텍스트, 이미지 jui70-kb (2026-12-12)

kit 은 `golden-measure/cases/kb-1.mjs` .. `kb-5.mjs`, 사례별 예상은 같은 이름의 `.expect.md` 다. 50건 가운데 47건이 맞고, 1건은 예상과 달랐으나 코드를 다시 읽어 설명되며(NB-602 고침), 2건은 판정하지 못했다. kb-4 의 인벤토리 ui_tree 는 일부만 담겨 kb4 컨트롤이 없으므로, hover, press 단계는 고정 좌표(패널 원점 GUI (2, 2), x4)로 잰다. kb-2, kb-4 다시 재기는 창이 1920 x 1057 (GUI 480 x 265)이었고, 패널이 왼쪽 위에 붙어 있어 좌표는 그대로 맞았다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kb1-fontsize-names | `medium`, `Large` 는 모르는 이름이라 normal, `large` 만 2배 (NB-531, 550) | medium, Large 24 x 10, large 48 x 20 | 맞음 |
| kb1-parent-locked | 부모가 `enabled: false` 면 `locked_color` (NB-983) | 잠긴 쪽 (127, 25, 25), 아닌 쪽 흰색 | 맞음 |
| kb1-ellipses-notify | 말줄임이 생기면 대상의 `#using_ellipses` 가 true (NB-538, 934) | 말줄임 쪽 대상(초록) 보임, 아닌 쪽 숨음 | 맞음 |
| kb1-format-table | `§w` 는 `$party_blue_color`, `§g` 는 `$coin_color`, 변수로 바꾼 색이 쓰임 (NB-241, 549) | `§w` (255, 51, 255), `§g` (239, 206, 22), 변수 칸 (255, 51, 255) | 맞음 |
| kb1-fonttype-binding | `#font_type` 바인딩은 알려진 별칭만 바꾸고 모르는 이름은 기본 글꼴 (NB-935) | MinecraftTen 23 x 11.75, NoSuchFont 24 x 10 | 맞음 |
| kb1-localize-expr | view 식으로 만든 키도 현지화 (NB-546) | localize 켬 14 x 10 (번역문), 끔 40 x 10 (키 글자) | 맞음 |
| kb1-missing-key | 없는 키는 키 글자를 그대로 찍음 (NB-546) | 둘 다 70 x 10 | 맞음 |
| kb1-hotbar | 개수 1 은 빈 글, 5 와 2 는 한 자리, 64 는 두 자리 (NB-551) | HUD hotbar 에 개수 글이 하나도 그려지지 않고 트리에 item_count 컨트롤이 없음. 같은 칸을 kb-4 인벤토리 화면 hotbar 에서 보면 1개 칸은 빈 글, 나머지는 `5`, `64`, `2` | HUD 는 판정 못 함 |
| kb2-clip-zero | `clip_ratio` 0 은 자르기를 건너뛰어 keep_ratio 정사각, 0.01 은 자르기 분기에 들어가 내림 0 이라 전체, 0.5 는 반 (NB-566, 568, 571) | 0 은 가운데 정사각형, 0.01 은 막대 전체, 0.5 는 왼쪽 반 | 맞음 |
| kb2-hex-color | 색 이름 표만 읽고 `#rrggbb` 는 흰색, 로그 없음 (NB-406) | `#ff3333` 흰색, 배열 (255, 51, 51), 이름 `red` (255, 0, 0) | 맞음 |
| kb2-tiled-names | `"xy"`, `"yx"` 는 두 축 반복, 대문자 `"XY"` 는 반복 안 함 (NB-570) | xy, yx 반복, XY 는 20 x 20 하트 하나가 가운데 | 맞음 |
| kb2-nineslice-json | 텍스처 옆 JSON 의 `nineslice_size` 가 쓰임 (NB-563, 566, 572) | 셋이 같은 그림 | 판정 못 함, cell_image 는 안이 고르게 칠해져 두 값이 같은 그림을 낸다. kit 설계를 바꿔야 함 |
| kb2-aseprite | 옆 JSON 의 프레임 순서대로 uv 가 바뀜 (NB-563, 610) | `ase` 가 10번 칸 기준과 같고 0번과 다름 | 맞음 |
| kb2-texture-binding | `#texture` 경로를 그대로 찾고, 대문자 경로는 없는 텍스처 (NB-561, 577) | ok 하트, 대문자 경로 자홍 체커, p1024 빈칸, p1023 체커 | 맞음 |
| kb2-gray-tint | 틴트를 먼저 곱한 뒤 흑백 (NB-575, 986) | 회색 126 | 맞음 |
| kb2-gradient-defaults | 기본 흰색, 세로는 위가 color1, `horizontal` 은 왼쪽이 color1 (NB-579) | c1 빨강에서 흰색, 지정 없음 흰색, 가로 흰색에서 (78, 128, 255) | 맞음 |
| kb2-glint | aux 에 32768 을 더하면 반짝임 (NB-895, 896) | 첫 실행: 상수 id 가 NB-895 다시 쓰기에 걸려 `Invalid aux value in item ID "minecraft:iron_helmet:32768"` 이 남고 아무것도 안 그려짐. 다시 재기: `#item_name` 을 가진 숨은 패널의 값을 view 바인딩으로 넘기자 두 renderer 모두 아무것도 그리지 않고 로그도 없음. 세 번째: renderer bag 에 정수 65536, 98304 를 바로 두어도 둘 다 아무것도 안 그려지고 content log 도 비었다 네 번째(kb-4 인벤토리 패널): `#item_name` 대조군은 다이아몬드 검, 65536 은 3D 돌 블록, 98304 는 반짝이는 돌 블록 | 맞음 (인벤토리 화면). HUD 에서는 같은 값이 그려지지 않는다. 0x14a523230 은 bag 판이 바뀔 때마다 `#item_id_aux` 를 정수로 읽으므로 값은 닿는다. 그 뒤 숫자 ID 를 레지스트리(0x1431b93e0)에서 찾지 못하면 조용히 비우고, 찾았는데 ItemStack 이 비면 `InventoryItemRenderer::_onItemChanged` 로 "Trying to construct an ItemStack with a valid '{}' Item pointer resulted in a null ItemStack." 을 남긴다. 이 줄은 content log 로 가지 않는다. 인벤토리에서 ID 1 이 그려졌으므로 HUD 실패는 값이 아니라 HUD 그리기 문맥 탓이고, 정확한 지점은 정하지 않았다. 바닐라도 이 renderer 를 HUD 에 쓰지 않는다 |
| kb2-flip-orientation | `flip_book` 은 가로 시트면 x 로, 세로면 y 로 넘김 (NB-601, 610) | 가로 0번 프레임, 세로는 18 x 3.33 칸을 늘이지 않고 keep_ratio 로 약 12 x 2.2 GUI 에 그림 | 맞음. 칸 크기는 예상대로이고, 늘어난 그림을 적은 예상 문구가 이미지 기본 keep_ratio 를 빠뜨렸다 |
| kb3-unknown-type | 모르는 `anim_type` 은 애니메이션 객체를 만들지 않음, 대문자도 모름 (NB-601) | `fade`, `Alpha` 는 흰 상자 그대로, `alpha` 는 사라짐. 로그 `Unknown property [duration]` 등 | 맞음 |
| kb3-clip-anim | clip 애니메이션이 `clip_ratio` 를 바꿈 (NB-571, 609) | 왼쪽 반만 흰색(20 GUI), 애니메이션 없는 쪽 전체 | 맞음 |
| kb3-size-stack | size 애니메이션이 스택 배치를 다시 풂 (NB-604) | 첫 칸 80 x 0, 둘째 y 223, 셋째 y 255 | 맞음 |
| kb3-color-wait | color 애니메이션 끝 색, wait 는 아무것도 안 바꿈 (NB-606, 609) | (255, 51, 51), wait 쪽 검정 | 맞음 |
| kb3-destroy | `destroy_at_end` 이름이 맞는 가장 가까운 컨트롤을 지움 (NB-606) | 이름이 틀린 쪽 검정이고 트리에 남음, `kb3_self` 는 트리에서 사라짐 | 맞음 |
| kb3-easing-formula | `in_expo`, `spring` 이 NB-603 공식대로 (NB-603) | t=0.0685 에서 spring 예상 223.3, 측정 223.25, expo 예상 1.57, 측정 1.5 | 맞음 |
| kb3-easing-case | 대소문자를 구분해 `In_Expo` 는 linear (NB-602) | `In_Expo` 가 `in_expo` 와 매 장 같은 위치 | 예상과 다름, 코드로 설명. 0x140b9c150 이 해시 전에 0x140d152b0 (ASCII 소문자 변환)을 부른다. NB-602 와 ANI-10 을 고침 |
| kb3-grid-next | grid 셀마다 복제된 컨트롤이 next 애니메이션 객체를 함께 씀 (NB-352, 608, 778) | 처음 gnext 점 234.75 대 혼자 63.5 (약 3.7배), 끝에 gnext 600 에 막힘, 따로 만든 둘은 혼자와 같음 | 맞음 |
| kb3-uv-loop | `next` 로 이은 uv 단계가 원형으로 돎 (NB-352, 606) | 72, 72, 0, 0, 72, 0 칸을 오감 | 맞음 |
| kb3-flip-loop | flip_book 은 끝나면 0번으로 돌아가 반복 (NB-610) | 매 장 프레임이 바뀜 | 맞음 |
| kb3-title | `/title times 100 20 100` 이면 페이드 인이 5초 (NB-914) | 1초 어두움(밝은 픽셀 1295), 5.5초 밝음(13560) | 맞음 |
| kb4-wheel-props | 휠 속성은 모두 아는 속성 (NB-410) | `Unknown property` 로그 없음 | 맞음 |
| kb4-mapping-fields | 매핑 항목의 12 키는 모두 아는 키 (NB-801, 802) | `Unknown property` 로그 없음 | 맞음 |
| kb4-hover-state-var | `$hover_state`, `$pressed_state` 는 조상에 없으면 경고 (NB-825) | 해당 상자만 `Expected variable not found in ancestor tree: '$hover_state'`, `'$pressed_state'` | 맞음 |
| kb4-open | 잠긴 버튼은 `locked_control`, 나머지는 default (NB-811) | 잠긴 버튼만 빨강, 나머지 회색. `kb4_follow` 는 숨어 있고 파랑 `kb4_after` 가 stack 맨 위 | 맞음 |
| kb4-hover-btn | hover 면 `hover_control` 만 (NB-811) | 노랑 | 맞음 |
| kb4-held-btn | 왼쪽 버튼을 누르고 있는 동안 `pressed_control` 만 (NB-811) | 초록 | 맞음 |
| kb4-held-locked | 잠긴 버튼은 눌러도 `locked_control` 만 (NB-811) | 빨강 그대로 | 맞음 |
| kb4-hover-locked | 잠긴 버튼은 hover 를 보지 않음 (NB-811) | 빨강 그대로 | 맞음 |
| kb4-hover-nomap | `button_mappings: []` 여도 hover 는 `hover_enabled` 만 봄 (NB-809) | 노랑 | 맞음 |
| kb4-hover-nohover | `hover_enabled: false` 면 hover 없음 (NB-800, 809) | 회색 그대로 | 맞음 |
| kb4-hover-tip | `hover_text_renderer` 는 `#hover_text` 를 현지화하지 않음 (NB-823, 937) | 커서 옆에 `gui.done` 그대로 | 맞음 |
| kb4-hover-bare | 정의 없는 `unchecked_hover_control` 이 골라져 아무것도 안 보임 (NB-816) | 회색 칸이 사라짐 | 맞음 |
| kb4-press-full | 누른 뒤 `checked_hover`, `#toggle_state` 를 읽는 형제가 보이고 stack 이 아래를 밈 (NB-817) | 시안, 초록 `kb4_follow` 가 생기고 파랑이 그 아래로 내려감 | 맞음 |
| kb4-press-type | `mapping_type: "Pressed"` 는 모르는 값이라 오류를 남기고 pressed 로 처리 (NB-802) | `Unrecognized mapping type String: Pressed` (kb4_t_type), 토글이 시안으로 뒤집힘 | 맞음 |
| kb4-press-gaze | `gamepad_and_not_gaze` 는 조건 없음 (NB-802, 825) | 시안으로 뒤집힘 | 맞음 |
| kb4-press-pad | `gamepad` 조건은 마우스에서 통과 못 함 (NB-805) | 노랑 그대로 | 맞음 |
| kb4-press-listen-plain | `consume_hover_events` 패널 아래에서 `always_listen_to_input` 토글만 눌림 (NB-804, 806, 809) | listen 초록, plain 회색 | 맞음 |
| kb4-away | 커서를 치우면 full, type, gaze 초록, pad 회색, bare 회색 (NB-816, 817) | 그대로. 다만 커서를 (960, 40) 에 둔 이 장에서 `kb4_link_bad` 가 노랑이었고, 다음 link-bad 장에서는 회색이었다. press-plain 장에서는 입력창 테두리가 흰색이었다. 원인은 정하지 않았다 | 맞음 (토글), 노랑은 기록만 |
| kb4-link-bad | 목록에 없는 `#hyperlink` 는 열리지 않음 (NB-822) | 누른 뒤 `inventory_screen` 그대로 | 맞음 |
| kb4-edit-typed | 입력 글은 `text_control` 라벨 bag 에만 들어감 (NB-922) | 라벨을 읽은 쪽 `abc`, 입력창을 읽은 쪽 `-` | 맞음 |
| kb5-menu-cancel | Esc(`button.menu_cancel`)는 처리기가 없어 인벤토리가 열린 채, 인벤토리 키는 닫음 (NB-351) | 연 뒤 `inventory_screen`, Esc 뒤 `inventory_screen`, 인벤토리 키 뒤 `hud_screen` | 맞음 |

## 파일, modifications, 화면 호스트 jui70-kc (2026-12-12)

kit 은 `golden-measure/cases/kc-1.mjs` .. `kc-8.mjs`, 사례별 예상은 같은 이름의 `.expect.md` 다. 40건 가운데 37건이 맞고, 1건은 처음 예상과 달랐으나 코드로 설명되며, 2건은 기록만 하는 사례다. 첫 실행에서 kit 잘못으로 판정하지 못한 4건은 kit 을 고쳐 kc-1, kc-2, kc-4, kc-7 을 다시 재었고, 아래 표의 그 4행은 다시 잰 결과다. 다시 잰 kit 의 다른 사례 결과는 첫 실행과 같았다. kc-5 부터 kc-8 은 게임을 다시 켜지 않고 이어 재어 content log 파일이 kc-4 와 같고, 새 `[UI]` 줄은 없었다. 모든 실행에서 월드에 들어갈 때 채팅에 `At least one of your resource or behavior packs failed to load.` 가 나왔다(사본 오류가 없는 kc-1, kc-3 포함).

1.26.70.3 ui.brarchive 에는 `perf_turtle` 파일이 없다. 그래서 `ui/perf_turtle.json` 을 쓴 세 사례는 바닐라 사본이 아니라 새 첫 파일이 되었고, 그 `modifications` 는 연산으로 모이지 않고 일반 멤버로 남아 `Unknown property [modifications]` 를 냈다(NB-880 의 첫 사본 갈래와 같다). 세 kit 은 1.26.70.3 에 있는 `toast_screen` 정의로 고쳤다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kc-file09-default | 넘긴 값이 없으면 `$t|default` 로 `DEF`, 넘기면 `PASS` (NB-230, 231, 904) | `DEF`, `PASS` | 맞음 |
| kc-file33-fixed | 바깥 값 `OUT` 이 쓰이고, null 은 건너뛰어 `DEF` (NB-230, 904) | `OUT`, `DEF` | 맞음 |
| kc-file11-exprvar | `('a' + 'b')` 는 `ab`, 같은 정의의 `$n` 을 쓴 `('x' + $n)` 은 `xkc` (NB-232, 236) | `ab`, `x`. `Expected variable not found in ancestor tree: '$n'` 이 그 정의 키에서 남 | 처음 예상과 다름, 코드로 설명됨. 정의의 `$` 속성은 지역 변수 객체를 범위 스택에 올리기 전에 부모 쪽 범위에서 풀리므로(NB-208 의 2 단계와 4 단계, NB-232) 같은 정의에 함께 적은 `$n` 은 보이지 않고 null 이 된다 |
| kc-file13-variables | 조건을 통과한 뒤 항목이 이김, 객체 하나도 됨, 거짓은 적용 안 함 (NB-233) | `R2`, `OBJ`, `NONE` | 맞음 |
| kc-file14-ctlvar | `$slot` 에 넘긴 controls 만 생김 (NB-209, 693) | 초록 하나, 넘기지 않은 쪽은 자식 없음 | 맞음 |
| kc-file36-keyvar | 정의 키 안 `$` 가 풀려 이름 `kk`, `nn` (NB-234) | `kk`, `nn` | 맞음 |
| kc-file35-ignored | `true`, `1`, `-1` 만 숨김. 문자열, 실수, 배열, 객체, null, 못 찾은 변수는 보임 (NB-209, 260) | i0..i2 없음, i3..i9 있음, `'$kc_unset'` 경고 1줄 | 맞음 |
| kc-file43-ownvars | 자기 `variables` 의 `$hide` 는 자기 `ignored` 에 닿지 않음, 배열의 객체 아닌 항목은 건너뜀 (NB-208, 233, 260) | 두 객체 항목에 `requires: true` 를 둔 다시 잰 결과: 초록 보임과 `'$hide'` 경고, 둘째 상자 `OK` | 맞음. 첫 실행은 `requires` 가 없어 항목이 적용되지 않았다(NB-233 의 null 줄) |
| kc-file38-null | 덮는 쪽 `color: null` 은 바탕 값을 지우지 않고 기본값 쪽으로 감 (NB-204, 209) | 흰색, 빨강 | 맞음 |
| kc-file37-bag | `property_bag` 은 객체 병합되어 `#b` 는 남음 (NB-204, 209, 212) | `B`, 빈 글, 빈 글 | 맞음 |
| kc-file01-unreg | 등록하지 않은 파일의 정의는 없음, `Type not specified` (NB-201, 202, 206) | 초록 없음, 파랑 있음, `Type not specified ... control: u` 한 줄 | 맞음. 예상 문서에 적은 `UI control reference not found` 줄은 없었는데, namespace `kc2u` 자체가 맵에 없어 조용히 null 을 돌려주는 NB-206 그대로다 |
| kc-file02-ext | `.r4ui` 확장자도 등록하면 읽힘 (NB-699) | 초록 | 맞음 |
| kc-file03-comment | BOM 과 주석이 있는 파일이 읽힘 (NB-690) | 초록, 로그 없음 | 맞음 |
| kc-file04-globals | 등록하지 않은 `_global_variables.json` 이 읽힘 (NB-241, 904) | `GLOBAL`, 파랑 보임. 팩이 `false` 로 준 `$test_infrastructure_disabled` 로 숨긴 초록은 숨음 | 맞음. 엔진 값이 팩 값을 이긴다(1.26.65 실측과 같음) |
| kc-file05-nsomit | `namespace` 없는 사본의 새 정의가 바닐라 namespace 로 찾아짐 (NB-202, 210) | 초록 | 맞음 |
| kc-file06-ns | 최상위 상속은 파일 namespace, controls 원소의 상속은 바탕 namespace (NB-203, 204, 692) | 초록, 빨강 | 맞음 |
| kc-file32-dot | 키 `kc.dot` 은 이름 `dot`, `@.green` 은 같은 파일 (NB-203) | 트리 이름 `dot`, 둘 다 초록 | 맞음 |
| kc-file20-path | 경로 키 병합과 깊은 연산 먼저 (NB-211, 880) | `toast_screen.splitscreen_join_popup` 으로 다시 잰 결과: 자홍 20 x 8 (경로 키로 바뀐 `join_button_icon`), 60 폭 `join_prompt_text_panel` 안 빨강 x 20 과 `J`, 파랑 x 80. 로그 없음 | 맞음. 경로 키 병합이 되고, 깊은 경로 키의 연산이 얕은 정의의 연산보다 먼저 적용된다(NB-880 의 정렬 방향). 첫 실행은 1.26.70.3 에 없는 `perf_turtle` 을 써서 판정하지 못했다 |
| kc-file40-escape | 키와 값의 `\u` 이스케이프가 풀림, 서로게이트 쌍은 한 글자 (NB-690, 541) | 초록, `ABCA0 ` 뒤 대체 글자 하나와 `|` | 맞음 |
| kc-file23-bag | bag 값의 `$v` 와 식이 풀림 (NB-619) | `BAGVAR`, `ab` | 맞음 |
| kc-debug-fill | `debug` 색 0.2 로 칠함 (NB-890, 903) | panel 초록, 빨강 image 가 파랑으로, label 은 흰 바탕과 글자 모두 흐림 | 기록 (코드와 어긋나지 않음) |
| kc-debug-alpha | `debug` 와 `alpha: 1` 의 적용 순서 (NB-903, 코드로 못 정함) | 초록이 흐림 | 기록. `debug` 가 `alpha` 뒤에 적용된다 |
| kc-mod10-slot | `$` 로 받은 controls 자리에 넘긴 것만 생김 (NB-231, 260) | 첫째는 회색만, 둘째는 회색과 초록 x 25 | 맞음 |
| kc-host34-section | `§` 는 다음 글자와 함께 그리지 않음, 포함 검사는 바이트 그대로 (NB-528, 734) | 첫 라벨 폭 0, `OK`, 초록 보임, 빨강 숨음 | 맞음 |
| kc-host35-exact | 문자열 `=` 는 정확히 같을 때만 참 (NB-732) | 초록 보임, 빨강 숨음 | 맞음 |
| kc-host32-nosize | `size` 없는 패널은 부모 크기 (NB-305) | 래퍼 880 x 80 px 로 부모와 같고 초록이 오른쪽 아래 GUI (432,74) | 맞음 |
| kc-mod07-and | `where` 로 원래 바인딩을 지우고 넣은 바인딩만 남음 (NB-884, 885, 887) | `toast_screen.toast_progress_bar` 로 다시 잰 결과: 초록 보임, 로그 없음 | 맞음. 첫 실행은 1.26.70.3 에 없는 `perf_turtle` 을 써서 판정하지 못했다 |
| kc-mod08-hide | 바탕에 없는 `bindings` 에 insert_back 하면 새 배열이 생김 (NB-881, 885, 894) | 초록 없음, 파랑 있음, `Unknown property [renderer]` | 맞음 |
| kc-mod17-orig | 같은 연산 배열에서 앞서 넣은 원소는 뒤 연산이 못 찾음 (NB-880, 882) | 회색 없음, 초록 x 25 | 맞음 |
| kc-mod24-target | `control_name` 이 있으면 `target_control` 이 쓰임 (NB-883, 886) | 순서 B, C, A | 맞음 |
| kc-mod19-base | 같은 이름의 다른 `@` 바탕은 바이트 순서가 뒤인 키가 이김 (NB-889, 202, 205) | x 0 은 xbox 아이콘(빨강 없음), x 60 은 초록 | 맞음 |
| kc-host14-title | 같은 이름 팩토리마다 요청, exclusive 로 하나만 남음 (NB-850, 762, 761) | `AAAA` 뒤 자식 하나 `AAAA`, `BBBB` 뒤 하나 `BBBB` | 맞음. 만든 컨트롤 이름은 내 키 `kt` 가 아니라 요청 이름 `hud_title_text` 다(NB-761 의 이름 덮기) |
| kc-host28-title | `ignored` 와 `requires` 에서 `$title_text` 판정 (NB-850, 260, 233) | `AAAA` 뒤 초록과 `NO`, `BBBB` 뒤 초록 없음과 `MATCH` | 맞음 |
| kc-host28-actionbar | `$actionbar_text` 는 값 전체로는 풀리고 식 안에서는 문자열과 같지 않음 (NB-697, 235) | `CCCC`, `NO` | 맞음 |
| kc-host29-chat | 채팅 팩토리 요청마다 내 목록에도 하나씩 (NB-762) | 채팅 3줄 직후 내 목록 4개, 바닐라 `chat_grid_item` 4개 | 맞음. 이름은 `chat_grid_item` |
| kc-host42-sidebar | HUD 안에서 `#objective_sidebar_name`, `#hud_title_text_string` 을 읽음, 접두와 포함 검사 (NB-849, 735, 734) | `KCSIDE`, `BBBB`, 초록과 파랑 보임, 빨강 숨음 | 맞음 |
| 바탕 레이어와 F1 | `$screen_bg_content` 레이어는 F1 에 남고, 세 전역 바인딩을 단 쪽만 숨음 (NB-849, 612) | F1 전 둘 다, F1 뒤 키트와 자홍 사라짐, 하늘색 남음 | 맞음 |
| kc-host25-over | 아래 화면의 `force_render_below` 와 HUD 의 `screen_draws_last` 로 HUD 가 인벤토리 위에 그려짐 (NB-960) | 화면 `inventory_screen`, 자홍이 인벤토리 판을 덮음 | 맞음 |
| kc-packerror-join | 사본 오류 8 로 사본이 버려지고 `[UI]` 줄 없음 (NB-881, 888, 909) | `toast_screen` 사본으로 다시 잰 결과: 초록 보임, 같은 사본의 `kc7_probe` 가 없어 x 30 빨강 없음, `UI control reference not found: 'kc7_probe'` 와 `Type not specified ... control: p` 만 남고 사본 오류 자체의 줄은 없음, 입장 문장 나옴 | 맞음 (사본 전체 버리기와 content log 없음). 입장 문장은 사본 오류가 없는 kit 에서도 나와 이 오류가 원인인지는 판정 못 함 |
| kc-mod16-notabs | 탭 컨트롤을 모두 빼도 인벤토리가 열리고 로그 없음 (NB-418, 212) | 두 번 열림, 탭 줄 비고 탭 자식 없음, 새 로그 없음, 아이템 목록은 보임 | 맞음 |

## 파일, modifications, 서버 폼, HUD 채널 jui70-kc3 (2026-12-12)

kit 은 `golden-measure/cases/kc3-1.mjs` .. `kc3-6.mjs`, 사례별 예상은 같은 이름의 `.expect.md`, 단계는 `.steps.mjs` 다. kc3-2, kc3-3 은 행동 팩(`@minecraft/server` 2.0.0, `@minecraft/server-ui` 2.0.0)이 `/scriptevent` 로 폼, 파티클, 타이틀을 띄운다. kc3-4 는 행동 팩 대화 파일과 `/summon npc`, `/dialogue open` 을 쓰고 끝에 `/kill @e[type=npc]` 로 NPC 를 지운다. 네 kit 모두 첫 실행에 재었고 창은 1920 x 1057 (GUI 480 x 265) 이었다. 24건 가운데 20건이 맞고, 2건은 예상과 달랐으나 코드로 설명되어 규칙을 고쳤으며(FILE-51, MOD-18), 1건은 예상과 다르고 코드로 설명하지 못했고(HOST-36), 1건은 kc3-4 에서 판정하지 못했다(ALT-17). kc3-5, kc3-6 은 kc3-4 의 DBG-16 과 ALT-17 을 다시 잰 것으로, 건수에는 넣지 않았다. ALT-17 은 kc3-6 에서 예상과 다르게 판정되었다(일시 정지 인형에서 `query.is_in_ui` 는 0).

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kc3-file18-mapignored | 원소 `ignored` 가 매핑 필드보다 먼저 판정되어 ignored 원소의 모르는 `mapping_type` 은 로그 없음, 부모 변수도 씀 (NB-698, 801, 802) | `Unrecognized mapping type String: KcActiveC`, `KcActiveD` 두 줄만, `KcIgnoredA`, `KcIgnoredB` 줄 없음 | 맞음 |
| kc3-file31-dup | 다른 경로 같은 이름 정의는 섞이지 않고 하나만 남음, 보통 경로 앞 파일 (NB-201, 205) | 불투명 빨강 40 x 8, y +4 (뒤 경로 `kc3_dup_b.json`, `_ui_defs` 에는 먼저 적음), 경고 없음 | 맞음 (허용한 다른 결과). 섞이지 않음은 맞고, 이긴 쪽은 경로 뒤 파일이었다. 규칙 FILE-31 에서 "보통 앞 파일" 을 뺐다 |
| kc3-file51-requires | `false`, `'false'`, `0`, `2`, `[]`, `[0]`, `{}`, `{a:1}`, `($kc3_none)`, `(not $kc3_none)` 이 N Y N Y N Y N Y N Y (NB-233, 696) | N Y N Y N Y N Y **Y** Y. 화면은 정상, `'$kc3_none'` 경고 r8, r9 에 한 줄씩 | 예상과 다름, 코드로 설명. 식 결과가 null 이면 값 풀기가 적힌 문자열 `($kc3_none)` 을 돌려주므로(NB-720) 비어 있지 않은 문자열로 적용된다. NB-696 과 FILE-51 을 고침 |
| kc3-mod18-where | 멤버 하나만 같아도 맞음, JSON 종류까지 비교, `{}`, 배열, 문자열 `where` 는 아무것도 못 고름 (NB-882, 884, 886, 887) | s1, s4 지워짐, s3 남음, 빨강(`{}`), 주황(배열) 없음, 초록, 파랑 들어감. 자홍(문자열 `where` 로 `insert_after`)이 배열 맨 앞에 들어감 | 예상과 다름, 코드로 설명. 0x140db7e80 은 `where` 가 객체도 배열도 아니면 원소 반복에 들어가지 않고 번호 0 을 돌려주므로 첫 원소(앞서 지운 s1)를 고르고, 그 자리 바로 뒤가 맨 앞이다(NB-885). NB-884 와 MOD-18 을 고침 |
| kc3-mod18-nocond | 조건 없는 remove 는 팩 오류 6, 사본 전체 버림, `[UI]` 줄 없음 (NB-884, 888) | 초록, 파랑 없음, 새 `[UI]` 줄 없음 | 맞음 |
| kc3-mod15-missing | 없는 `control_name` 은 팩 오류 4, 사본 전체 버림 (NB-883, 888) | 바닐라 `library_modal.content` (250 x 150) 그대로, 초록, 파랑 없음, `[UI]` 줄 없음 | 맞음 |
| kc3-mod28-name | 첫 키를 `@` 앞까지 자른 이름, 대소문자 구분, 첫 일치 하나 (NB-883, 887) | `Ab` 빨강, 파랑 남고 초록 `ab` 만 지워짐 | 맞음 |
| kc3-mod28-bindings | `bindings` 원소도 사전순 첫 키로 비교 (NB-880, 883) | 초록 보임, `m` 80 x 32 px (사본 유지) | 맞음 |
| kc3-dbg27-china | 중국판 속성은 `Unknown property`, `stack_grid` 는 `Type ... not recognized` 와 컨트롤 없음 (NB-450, 216, 402) | 여섯 속성의 `- Unknown property [...]`, `Type 'stack_grid' not recognized for control: sg`, `sg` 의 크기 속성 경고, 초록 회전 없음, 빨강 없음, 파랑 보임 | 맞음 |
| kc3-mod21-hud | 같은 경로 사본의 배열은 통째로 바뀌고 `@` 상속은 합친 뒤 펼침 (NB-212, 204, 894) | HUD 의 `w@server_form.long_form_panel` 아래 `kc3_red` 하나만 | 맞음 |
| particles | `setColorRGB`, `setColorRGBA` 는 `.r`, `.g`, `.b` 구조 값 (NB-959) | 왼쪽 초록, 가운데 빨강, 오른쪽(변수 없음) 검정과 `[Molang]` 오류 `unable to find member variable .g` 등 | 맞음 |
| formA (ActionForm) | 같은 이름 팩토리마다 요청, 이름은 `popup_dialog`, bag 의 `#title_text`, `#form_text` (NB-840, 841, 761, 762) | `third_party_server_screen`, 바닐라 틀에 `KC3A` 와 빨강 하나, 내 초록 패널에 `KC3A`, `BODYA`, 자식 이름 `popup_dialog` | 맞음 |
| formX (ActionForm) | 전역 `#title_text` 포함 검사로 `long_form` 숨김 (NB-842, 617, 732) | 바닐라 긴 폼 없음, 초록 패널 `KC3X`, `BODYX` | 맞음 |
| formB (MessageForm) | `popup_dialog_factory` 로 가서 내 팩토리에 자식 없음 (NB-840) | 공통 팝업 `KC3B`, `BODYB`, 버튼 둘, `kc3_host` 자식 없음 | 맞음 |
| formM (ModalForm) | 행 종류 배열로 템플릿, `collection_details` 없이도 행 인덱스, `control_ids.toggle` 만 바꿈 (NB-844, 763, 764, 767) | 내 행 회색 L0, 시안 T1, 노랑 S2, 주황 D3, 자홍 I4. 바닐라 폼은 토글 행만 시안, 나머지 바닐라 | 맞음. 채팅 응답 넷 모두 `canceled: true` |
| kc3-host27-title | 내 타이틀 팩토리는 `$title_text`, `$subtitle_text` 를 받음, `title_frame` 숨김은 부제를 남김 (NB-850, 849, 669, 761) | PLN1: 바닐라 제목, 부제 모두. KCF1: 제목과 배경만 없고 부제가 위로 올라옴. KCW1: 바닐라 없음. 내 사례는 세 장 모두 두 글, 이름 `hud_title_text` | 맞음 |
| kc3-host31-subcont | 같은 이름 팩토리에 자막 컨테이너 요청, `top_right` 와 50 (NB-419, 761, 762) | 내 자식 `subtitle_container`, `top_right` 둘, 시안 y +200 px (50 GUI), 바닐라 `subtitle_container` (1344,199) px | 맞음 |
| kc3-host36 pause | 일시 정지의 기본 `render_game_behind` 와 HUD `render_only_when_topmost: false` 로 HUD 가 일시 정지 아래에 그려짐 (NB-960, 961, 408) | `pause_screen`, 주황 표시 보임(JSON UI 로 열림). 자홍과 HUD 없음, 오른쪽에 게임 월드는 보임 | 예상과 다름, 코드로 설명 못 함. 규칙 HOST-36 에 실측을 적음 |
| kc3-host36 inventory | 인벤토리 `render_game_behind: false` 면 HUD 가 첫 순회 밖 (NB-961) | `inventory_screen`, 자홍 없음. 게임 월드도 보이지 않고 단색 배경 | 맞음. 월드가 사라진 것은 기록 (바닐라 인벤토리는 월드가 보인다, run-kb-4) |
| kc3-4 ddui (ALT-16) | 사용자 팩의 `ddui/root`, `ddui/composition`, `ddui/styling` 은 읽지 않으므로 DataDrivenUI 오류 없음 (NB-939) | 빈 객체 파일 셋과 `minecraft:custom_form` root 파일을 두었으나 이 실행의 content log 에 DataDrivenUI 줄 없음 | 맞음 (로그가 없다는 것만) |
| kc3-4 oreui (DBG-16) | 내장 표시 없는 팩의 `gui/dist/hbui/gameplay.html` 은 열리지 않음 (NB-938) | `ore_tree` 의 `ui://./hbui/gameplay.html` 요소 0개, KC3 노드 없음. `ore_eval` 은 kit 잘못(`document.scripts` 가 없음)으로 오류 | 맞음 (요소 트리만) |
| kc3-4 paper doll (ALT-17) | `query.is_in_ui` 조건 render controller 는 UI 인형에서만 그려짐 (NB-452) | 일시 정지 인형도, 3인칭 월드 플레이어도 자홍 아님. 덮어쓴 `player.entity.json`(기본 `vanilla` 팩에서 꺼낸 파일)이 쓰여 `vanilla_1.26.70` 컨트롤러가 찾는 변수가 없다는 persona Molang 오류가 많이 남음 | 판정 못 함. 조건 없는 대조 render controller 가 없어 조건과 그리기 경로를 가르지 못함 |
| kc3-5 oreui (DBG-16 다시 재기) | 같음 (NB-938) | `ore_eval`: `NO_MARKER`, body 요소 6개, script `/hbui/gameplay-5841fbbe876fcf39a680.js`, 배경 비어 있음 | 맞음. 열린 문서는 설치본 바닐라 문서 |
| kc3-5 paper doll (ALT-17 다시 재기) | `vanilla_1.26.70` 판 `player.entity.json` 에 자홍 `query.is_in_ui`, 대조 시안 `!query.is_in_ui && !variable.is_first_person` (NB-452) | 3인칭 월드 플레이어가 시안이 아님(대조 실패), 일시 정지 인형도 칠해지지 않음. 이 실행 시각 이후 content log 에 Molang 오류도 render controller 오류도 없음 | 판정 못 함. 같은 지오메트리에 overlay 만 다른 컨트롤러는 월드에서도 보이지 않았다. 별도 지오메트리가 필요 |
| kc3-6 world (ALT-17 대조) | 머리 위 상자 지오메트리를 그리는 컨트롤러 둘: 자홍 텍스처 `query.is_in_ui`, 시안 텍스처 `!query.is_in_ui && !variable.is_first_person`. 월드 3인칭은 시안, 1인칭은 상자 없음 (NB-452) | 3인칭 뒤, 앞 모두 머리 위 시안 상자, 1인칭은 상자 없음, 자홍 없음 | 맞음. 대조가 동작함 |
| kc3-6 pause doll (ALT-17) | 일시 정지 인형(`paper_doll_renderer`) 머리 위에 자홍 상자 (NB-452) | 인형 머리 위에 시안 상자, 자홍 없음. 이 실행 시각 이후 content log 의 `[Json]` 오류 두 줄은 HUD 화면 것이고 Molang 이나 render controller 오류는 없음 | 예상과 다름. 인형은 엔티티 render controller 를 돌리지만 `query.is_in_ui` 는 0 이다. NB-452 가 비트를 켜는 함수와 렌더러의 짝을 정하지 못한 부분이라 코드와 어긋나지는 않는다. ALT-17 과 NB-452 를 고침. `live_player_renderer`(인벤토리) 는 재지 않음 |
| kc3-4 npc dialogtext (HOST-21) | `#dialogtext` 로 내 패널만 보임, `scene_tag` 와 `text` 가 달라도 됨 (NB-851) | `kc3_plain` 은 바닐라만, `kc3_scene` (글 `KC3DLG main`) 은 내 자홍 패널. 운영자라 교사 화면이 열렸고 그 위에 내 패널 | 맞음 |
| kc3-4 npc buttons (HOST-22) | 버튼 이름으로 모양, 누르면 `button.student_button` 으로 명령 실행 (NB-851) | 셀 순서 TabB 시안, TabA 노랑(파일 순서), `kc3_pressB` 클릭 뒤 화면 닫힘, 채팅 `kc3btn B`. 정리 뒤 `NPC 사망` | 맞음 |

## 화면 속성, 두 팩, 서버 폼, 입장 문장 jui70-kc4 (2026-12-12)

kit 은 `golden-measure/cases/kc4-1.mjs` .. `kc4-8.mjs`, 사례별 예상은 같은 이름의 `.expect.md`, 단계는 `.steps.mjs` 다. 창 1920 x 1009, GUI 480 x 253, 배율 4. kc4-1, 2 는 `lib/kc4.mjs` 를 함께 쓰고 화면 속성만 다르다. kc4-3 은 kit 팩 아래에 시험 팩 하나를 더 켠다. kc4-5 는 인벤토리 재정의 때문에 뒤쪽 두 사례(stage, 대화)를 재지 못했고, 재정의가 없는 kc4-7 이 둘을 다시 쟀다. 대화는 kc4-7 에서도 교사 보기라 판정하지 못했고, 게임 모드를 서바이벌로 바꾼 kc4-8 이 학생 보기로 다시 쟀다. kc4-4, kc4-7, kc4-8 의 마지막 채팅은 `kc4 left 0` 이고, kc4-8 은 그 앞에 `kc4 mode Creative` 로 게임 모드를 되돌렸다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kc4-1 pause (HOST-36, 38) | `render_only_when_topmost: false` 와 `$screen_animations: []` 를 준 HUD 는 일시 정지 아래에 보이고, `$screen_bg_content` 의 표시는 나가기 페이드로 사라짐 (NB-672, 960, 976) | 자홍과 핫바가 일시 정지 배경에 어둡게 덮인 채 보임, 시안 없음, 닫으면 둘 다 돌아옴. 주황은 자홍과 겹치지 않는 자리에 놓여 겹친 순서는 보지 못함 | 맞음 |
| kc4-2 pause (HOST-36) | 기본값 HUD 는 일시 정지 아래에 그려지지 않음 (NB-408, 960) | 자홍 없음, 주황과 게임 월드는 보임 | 맞음 |
| kc4-1 hurt (HOST-36) | kit 예상은 `close_on_player_hurt: true` 인 서버 폼이 피해에 닫힘. 쓰는 코드는 찾지 못함 | 서바이벌에서 `applyDamage(1)` 이 true, 폼은 그대로 남고 Esc 로 닫을 때 `UserClosed`. 기본값인 kc4-2 도 같음 | 예상과 다름, 코드로 설명 못 함. HOST-36 을 고침 |
| kc4-3 감싸기 (MOD-09) | 래퍼는 어느 팩에 있든 모든 사본을 합친 뒤의 정의를 받음 (NB-204, 894) | 위 팩 래퍼에 아래 팩의 파랑, 아래 팩 래퍼에 위 팩의 시안, `visible: false` 래퍼는 보이지 않음 | 맞음 |
| kc4-3 화면 재선언 (MOD-12) | 같은 속성은 위 팩, 다른 속성은 합쳐짐 (NB-212, 515) | `$screen_bg_content` 는 위 팩의 초록만, 아래 팩만 준 `render_game_behind: false` 도 적용되어 단색 배경 | 맞음 |
| kc4-3 `controls` 와 `modifications` (MOD-21) | 배열은 위 팩 것만, `modifications` 는 둘 다 (NB-212, 515, 885) | `long_form` 자식은 위 팩의 것만, 넣은 노랑과 파랑은 둘 다 있음 | 맞음 |
| kc4-4 엔티티 컨테이너 (HOST-52) | `restrict_to_owner` 에 따라 열림 (NB-917) | false 는 `small_chest_screen`, true 에 소유자 없음은 `hud_screen`, true 에 `tame` 으로 정한 소유자(`tamed true`)는 `small_chest_screen`. 세 번 모두 위치와 시선이 같음 | 맞음. 다른 플레이어가 누르는 경우는 재지 않음 |
| kc4-5 레코드 (HOST-08) | `k012`, `t3`, `n8`, 한글 한 글자 (NB-734, 735, 737) | `k012`, `t3`, 빈 글, `가` | 셋 맞음. `n8` 칸은 식 안의 `))` 뒤 항이 앞 문자열을 버리는 규칙(NB-722)을 빠뜨린 kit 예상 잘못 |
| kc4-5 토큰 (HOST-09) | `~Fo`, `~Xb` 만 참, 대소문자 구분 (NB-732, 734) | 초록과 파랑만 | 맞음 |
| kc4-5 접두사 (HOST-15) | 접두사 하나로 바닐라와 내 표시를 반대로 켬 (NB-849, 735) | 접두사 있음: 시안만. 없음: 바닐라 타이틀 `PLAIN` 만 | 맞음 |
| kc4-5 동적 속성 (HOST-20) | 쌓이는 아이템은 1개여도 오류 (NB-675) | 돌은 `Cannot set dynamic properties on stackable items.` 가 든 오류, 다이아몬드 검은 ok | 맞음 |
| kc4-5 폼 둘 (HOST-10) | 둘째는 바로 `UserBusy`, 쌓아 두지 않음 (NB-674) | `SECOND` 는 `UserBusy`, 화면에는 `FIRST`, 닫으면 `UserClosed` | 맞음 |
| kc4-5 인벤토리 위 폼 (HOST-10) | `is_showing_menu: false` 인 화면 위에는 폼이 열림 (NB-674) | `inventory_screen` 다음 `third_party_server_screen` | 맞음 |
| kc4-5 스크롤 (HOST-10) | 다시 열면 맨 위 (NB-779) | 목록이 내려가지 않고 강조만 `LONG_2` 로 옮겨 감. 다시 열면 `LONG_0` 강조 | 판정 못 함 |
| kc4-5 stage, 대화 (HOST-40, 23) | 기록하는 사례 (NB-676) | `is_showing_menu: false` 를 준 인벤토리에서 Esc 가 인벤토리를 닫지 않아 그 뒤 단계가 모두 `pause_screen` 에서 돌았음 | 판정 못 함, kit 잘못 |
| kc4-7 stage (HOST-40) | 기록하는 사례. 닫기 패킷 처리 함수를 찾지 못함 (NB-674) | 같은 틱에 `closeAllForms` 와 `STAGE2` 를 보내자 `STAGE2` 가 열림. `STAGE1` 은 `UserClosed`, `STAGE2` 는 Esc 로 닫아 `UserClosed` | 같은 틱에 닫고 열 수 있음(로컬 월드). 사이의 한 프레임은 재지 않음 |
| kc4-7 대화 (HOST-23) | 학생 보기에서 `open`, `close`, `user` 기록 (NB-676) | 크리에이티브 운영자라 교사 보기가 열림. `open_kc4_a`, `close_kc4_a`, `user_kc4_a` 가 하나도 없음. 노랑 버튼을 누른 뒤에도 `npc_screen` 이지만 장면 글을 그리지 않아 어느 장면인지 모름 | 탭 구분은 판정 못 함. 명령 기록이 없는 것은 코드로 설명(NB-678). kit 예상의 화면 이름 `npc_interact_screen` 은 잘못 |
| kc4-8 학생 보기 Esc (HOST-23) | 서바이벌이면 학생 보기가 열리고 열림, 닫힘 요청을 보냄 (NB-678) | `KC4 scene A` 대화 화면, 채팅 `open_kc4_a`, `close_kc4_a`, `user_kc4_a` 순서 | 맞음 |
| kc4-8 학생 보기 탭 (HOST-23) | 이전 장면의 닫힘 다음에 새 장면의 열림 (NB-678). kit 예상은 태그가 있어 `user_*` 없음 | 노랑 버튼 뒤 글이 `KC4 scene B`. `open_kc4_a`, `close_kc4_a`, `user_kc4_a`, `open_kc4_b`, Esc 뒤 `close_kc4_b`, `user_kc4_b` | 순서는 맞음. 탭 구분은 예상과 다름: `execute unless entity @initiator[tag=kc4tab]` 이 두 번 다 실행됨. 태그가 붙지 않은 것인지 명령 꼴이 맞지 않는 것인지는 kc5-1 이 가름(명령 꼴) |
| kc4-6 입장 문장 (MOD-27) | UI 사본 오류는 문장을 더하지 않음 (NB-673) | 사본 오류가 났다는 로그 있음. 입장 문장은 UI 오류가 없는 kb4r-1, kb4r-2 에도, 매니페스트가 엄격한 JSON 이 아닌 폴더 둘을 치우기 전과 뒤에도 나옴 | 판정 못 함. 원인 팩을 찾지 못함 (NB-677) |

## 대화 닫힘 명령, 폼 사이의 HUD, 화면 입력 속성 jui70-kc5 (2026-12-12)

kit 은 `golden-measure/cases/kc5-1.mjs` .. `kc5-3.mjs`, 예상은 `.expect.md`, 단계는 `.steps.mjs`, 폼 스크립트와 입력 단계는 `lib/kc5.mjs` 다. 창 1920 x 1009, GUI 480 x 253, 배율 4, 로컬 월드. kit 마다 새로 켠 게임의 content log(11-36-07, 11-37-26, 11-39-23)에 그 kit 팩 이름과 `kc5` 줄이 있고 `[UI]`, `[Json]` 줄은 없다. kc5-1 의 마지막 줄은 `kc5 mode Creative left 0 tags 0`, kc5-2 와 kc5-3 의 `restored` 줄은 `before` 줄과 같다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kc5-1 Esc (HOST-23) | 태그가 없으면 f2, f3, f4, f5 가 실행됨. f1 은 예상하지 않음 (NB-676, 678) | `open_a close_a f1 f2 f3 f4 close[kc5f5]` | 맞음 |
| kc5-1 탭 (HOST-23) | 태그가 있으면 f2, f3, f4, f5 는 실행되지 않음. f1 은 예상하지 않음 | `open_a press[kc5tab] close_a f1 close[kc5tab] open_b`, 이어 Esc 로 `close_b f1 close[kc5tab]` | 맞음. f1 `execute unless entity @initiator[tag=..]` 만 둘을 가르지 못함. 태그를 지우지 않아 B 를 Esc 로 닫을 때도 f2 부터 f5 가 실행되지 않음 |
| kc5-2 간격 20틱 (HOST-40) | 폼 사이마다 HUD 가 `screen.entrance_pop` 을 받아 상자가 한 칸 감 (NB-674, 976) | 칸 번호가 stage1 1, stage2 2, stage3 3, 닫은 뒤 4 | 맞음 (세는 방법의 대조) |
| kc5-2 같은 틱 (HOST-40) | 닫기와 넣기가 한 묶음이면 움직이지 않음 (NB-674). 한 묶음인지는 예상하지 않음 | stage1, 2, 3 모두 0, 닫은 뒤 1. 폼은 세 번 다 열림 | HUD 가 사이에 맨 위로 돌아오지 않음. 프레임을 하나씩 찍은 것은 아님 |
| kc5-2 제목 접미 (HOST-40) | `(#title_text = 'KC5M§N')` 은 바이트가 모두 같을 때만 참 (NB-732, 842) | stage1 빨강만, stage2 초록만, stage3 파랑만. 바닐라 제목은 세 번 다 `KC5M` | 맞음 |
| kc5-2 입력 기본값 (HOST-36) | `absorbs_input` true 인 폼에서는 변화 없음 (NB-679) | `before` 와 `after` 가 같음 | 맞음 |
| kc5-3 입력 (HOST-36) | `absorbs_input: false` 면 위치나 칸이, `should_steal_mouse: true` 면 시선이 바뀔 수 있음 (NB-679) | `before` 와 `after` 가 같음 (`-1.9 11.3 2.3 0.0 slot 6`) | 예상과 다름. 두 속성만으로는 폼이 떠 있는 동안 입력이 플레이어에 닿지 않음. 막는 조건은 읽지 않음. 폼 없이 같은 입력을 보내는 대조는 없음 |

## 닫을 수 없는 폼, 자르기 방향 값, 상자형 폼 jui70-kc6 (2026-12-12)

kit 은 `golden-measure/cases/kc6-1.mjs` .. `kc6-6.mjs`, 예상은 `.expect.md`, 단계는 `.steps.mjs`, 폼 스크립트는 `lib/kc6.mjs` 다. 창 1920 x 1009, GUI 480 x 253, 배율 4, 로컬 월드. 폼 결과 줄은 kit 마다 새로 켠 게임의 content log(13-02-50, 13-04-40, 13-00-26, 13-06-28)에서 읽었다. `[UI]`, `[Json]` 줄은 네 로그 모두 없다. `closing` 은 스크립트가 `closeAllForms` 를 부르기 바로 전에 남기는 줄이다. Esc, X, `closeAllForms` 는 모두 `UserClosed` 이므로 이 줄로 가른다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kc6-1 Esc (INP-29) | 화면의 `button_mappings` 가 `[]` 면 Esc 로 닫히지 않음 (NB-351) | 두 폼 모두 Esc 뒤 `third_party_server_screen` | 맞음 |
| kc6-1 버튼 (INP-29) | 둘째 버튼이 답함 | `selection` 1, 폼 닫힘 | 맞음 |
| kc6-1 스크립트 닫기 (INP-29) | `closeAllForms` 는 매핑과 상관없이 닫음 | `closing` 뒤 `UserClosed`, `hud_screen` | 맞음 |
| kc6-1 X (INP-29) | 화면에 준 `$show_close_button: false` 는 `control_ids` 로 만든 폼에 닿지 않아 X 가 남고, X 는 `button.menu_exit` 를 바로 보내 닫음 | X 가 보임. 누르자 `closing` 없이 `UserClosed` | 맞음 |
| kc6-2 표식 있는 제목 (INP-29) | 숨은 `input_panel` 의 `global` 매핑은 발동하지 않아 Esc 에 남음. 폼 쪽 `$show_close_button: false` 로 X 가 없음 | 두 폼 모두 X 없음, Esc 뒤 폼이 남음. 둘째 버튼은 `selection` 1, 스크립트 닫기는 `closing` 뒤 `UserClosed` | 맞음 |
| kc6-2 표식 없는 제목 Esc, X (INP-29) | 보이는 `input_panel` 의 `global` 매핑으로 Esc 가 닫고, X 도 닫음 | 둘 다 `closing` 없이 `UserClosed` | 맞음 |
| kc6-2 표식 없는 제목 버튼 (INP-29) | 둘째 버튼 `selection` 1 | `selection` 0, 폼 닫힘 | 측정 방식 탓. 포인터가 앞 폼에서 누른 좌표에 그대로 있어 첫 버튼의 강조가 바뀌지 않았다. kc6-6 의 N 대조에서 재현됨 |
| kc6-3 자르기 방향 (DBG-24) | `down` 과 `left` 는 절반, `dwn`, `top`, `bottom`, 방향 없음은 전체. 로그 없음 (NB-571) | 같음 | 맞음 |
| kc6-3 바닐라 대조 (INP-29) | Esc, X, 버튼, 스크립트가 모두 닫음 | Esc 는 `closing` 없이 `UserClosed`, 버튼 `selection` 1, 스크립트 닫기 됨. X 누름 뒤에는 폼이 남아 안전 닫기로 닫힘 | X 는 판정 못 함. 누른 뒤의 화면을 찍지 않아 원인을 모름. X 가 닫는다는 것은 kc6-1, kc6-2 에서 쟀다 |
| kc6-4 모양 (PAT-14) | 플래그 있는 제목은 상자만, `kc6_grid2` 만 생성, 칸 2 와 5 는 그림, 나머지는 돌과 다이아몬드 (NB-732, 734, 735, 737) | 같음 | 맞음 |
| kc6-4 수량 (PAT-14) | 잘라낸 정수만 쓴 label 은 비고 `('x' + 수량)` 은 보임 (NB-737) | 정수 label 폭 0, 나머지 `x5`, `x64`, `x12`, `x7`, `x33`, `x99`. 머리말 정확 일치 점은 칸 3 에만 | 맞음 |
| kc6-4 내구도 막대 (PAT-14) | kit 예상은 0, 0.25, 0.5, 0.4, 0.75, 0.99 만큼 잘림 | 여섯 칸 모두 가득 참 | kit 식의 잘못. `((('%.14s' * #t) - ('%.12s' * #t)) * .01)` 의 `))` 가 묶음 하나만 닫음 (NB-722). 고친 식은 kc6-5 |
| kc6-5 막대 식 (PAT-14) | HUD 막대 100 x 6, 머리말 `stack#07dur#40`. 곱하기를 뒤에 이으면 가득, 나머지 세 꼴은 60 (NB-722, 734, 735, 737) | 곱하기를 뒤에 이은 식 100. 다른 컨트롤에 자른 값을 둔 꼴, 같은 컨트롤의 두 바인딩, `(.01 * (...))` 은 모두 60 | 맞음 |
| kc6-6 표식 없는 폼의 Esc 자리 넷 (INP-29) | 두 번째 팩토리 안 `input_panel`(크기 100%, [0, 0]), `main_screen_content` 맨 앞의 형제, 폼 가지 안. 네 꼴 모두 Esc 로 닫히고 둘째, 셋째 버튼이 `selection` 1, 2 | 네 꼴 모두 같음 | 맞음 |
| kc6-6 매핑 없는 대조 N (INP-29) | Esc 에 남고, 포인터를 옮긴 누름은 1, 2, 포인터를 움직이지 않은 누름은 0 | 같음. 움직이지 않은 폼에서는 첫 버튼이 강조됨 | 맞음 |
| kc6-6 표식 있는 폼 (INP-29) | X 없음, Esc 에 남음, 셋째 버튼 `selection` 2 | 같음 | 맞음 |
| kc6-4 툴팁과 누름 (PAT-14) | 머리말 없는 이름과 설명, 누른 칸 번호 | `Four`, `One` 과 둘째 줄. `selection` 4, 1 | 맞음 |
| kc6-4 플래그 없는 제목 (PAT-14) | 바닐라 폼, 둘째 버튼 1 | 바닐라 모양, `selection` 1 | 맞음 |

## 입력, 텍스트, 이미지, 애니메이션 jui70-kb3 (2026-12-12)

kit 은 `golden-measure/cases/kb3-1.mjs` .. `kb3-8.mjs`, 사례별 예상은 같은 이름의 `.expect.md`, 단계는 `.steps.mjs` 다. kb3-3 은 행동 팩 ActionFormData 를 `/scriptevent jui:form go` 로 띄운다. 창은 1920 x 1057 (GUI 480 x 265). kit 마다 새로 켠 게임에서 재고 끝나면 게임을 닫는다. kb3-5, kb3-7, kb3-8 게임은 content log 파일을 하나도 만들지 않았다(로그 줄이 한 줄도 없었다). kb3-6 게임의 `ContentLog2026-12-12_04-07-23_1.txt` 에는 `[Localization][warning]` 줄만 있어 `[UI]`, `[Json]` 만 남기는 `ui_log.txt` 에서는 빠졌다. kb3-5, kb3-7, kb3-8 화면에는 `하나 이상의 리소스 팩 또는 행동 팩을 불러오지 못했습니다.` 알림(`%multiplayer.packErrors`)이 떠 있었다. 이 알림은 플레이어 입장 알림 함수 0x14765e8e0 이 팩 목록 검사 0x142eb7320 에서 어느 팩의 오류 목록(+0x78)이 비어 있지 않을 때 띄운다. 이 목록은 팩 저장소가 폴더의 팩을 읽을 때 만든 보고서이고(NB-673), `ui/` 파일만 가진 kf-1, kb3-4 화면에도 알림이 있으므로 `textures/`, `font/` 는 원인이 아니다. 알림이 없는 화면(kb3-6)은 늦게 찍은 한 장이라 근거로 쓰지 않는다. 46건 가운데 42건이 맞고, 3건은 예상과 달라 코드로 설명했으며(kb31-known-props 의 `use_last_focus`, kb31-wait-scaler 는 일부만, kb3-7), 1건은 일부만 판정했다(kb31-renderers 의 인형). kb3-5 의 companion 로그가 나오지 않은 것은 따로 적는다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kb31-nineslice-prop | `dialog_background_opaque` 40 x 40 에서 옆 json 과 `[0,0,0,0]` 은 흰 띠 2 GUI, `nineslice_size: 1` 은 약 5.4 GUI (NB-566, 572) | json 과 zero 띠 약 2 GUI, p1 약 5.5 GUI | 맞음. kb-2 의 남은 nineslice 사례를 닫음 |
| kb31-fill-cover | `fill` 은 가운데를 잘라 채움. `sq` 30 x 30 은 uv [66,0] 30 x 30, `wide` 80 x 10 은 uv [0,4.875] 162 x 20.25 와 같음 (NB-569) | 두 쌍의 픽셀 차 평균 2 이하 (255 기준) | 맞음 |
| kb31-parent-color | 부모 image `color` 는 자식에 곱해지지 않음 (NB-972) | 부모 빨강 (128,26,26), 자식 상자 (128,128,128) 로 다른 흰 상자와 같음, 글 `AB` (255,255,255) | 맞음 |
| kb31-dur-zero | alpha `duration` 0, -1 은 바로 끝나 to 0, 1000 은 그대로 보임 (NB-605) | 0, -1 칸 검정, 1000 칸은 다른 상자와 같은 밝기, t0 .. t24 내내 | 맞음 |
| kb31-wait-scaler | property_bag `wait_duration_scaler` 를 wait duration 에 곱함. plain 사라짐, slow(1 x 1000) 남음, fast(1000 x 0.001) 사라짐, w_alpha 투명 (NB-609, 606) | t0 트리에 plain, slow 없음. fast 는 끝(30 초 뒤)까지 남음. w_alpha 는 투명하고 트리에 남음 | 예상과 다름, 일부만 설명. 정의의 property_bag 값은 wait 길이를 어느 쪽으로도 바꾸지 않았다. 곱하는 0x145e36650 은 팩토리가 컨트롤을 만들 때만 불리므로(NB-650) 정의에 있는 컨트롤에는 곱해지지 않는다. 팩토리 쪽은 아래 jui70-kb4r 의 kb4r-3 에 있다 |
| kb31-easing | offset 30 에서 180, 30 초. `out_back`, `out_elastic`, `in_out_elastic`(주기 0.3) 식 (NB-603, 605) | 흰 `e_lin` 의 x 로 t 를 구해 t = 0.29 .. 1.0 의 아홉 장을 비교. 차이 0.3 GUI 이하, t = 0.485 의 `in_out_elastic` 만 1.2 GUI (가파른 곳의 프레임 차). Penner 주기 0.45 열과는 맞지 않음 | 맞음 |
| kb31-format-mn | `§m` 약 (238,34,44), `§n` 약 (200,115,99), `§z` 는 흰색이고 폭에 안 듦 (NB-528, 549) | `§m` (238,34,44), `§n` (200,115,99), 밑줄, 취소선 없음. `§zABCD` 와 `ABCD` 폭 같고 `z` 안 보임 | 맞음 |
| kb31-renderers | 모르는 이름 두 줄 `Unrecognized renderer`, `background_renderer` 로그 없음, `rotation: AUTO` 는 `none`, 인형 def 에 `modelname`, `entity_identifier` Unknown (NB-616, 823, 350, 216) | 로그 두 줄과 Unknown 두 줄은 예상대로. 세 칸 모두 아무것도 안 그림. 두 인형도 HUD 에서 아무것도 그리지 않아(t0 .. t12 같은 화면) 회전은 판정 못 함 | 일부만 판정. 로그와 Unknown 은 맞음 |
| kb31-parse-logs | 컨트롤별 한 줄, `kb31_fm_noid` 는 식별자 메시지만, `kb31_fc_blank`, `kb31_bm` 은 로그 없음 (NB-413, 416, 404) | 여덟 컨트롤의 메시지가 예상 문구 그대로 한 줄씩(두 번 불러와 두 번씩). `kb31_fc_blank`, `kb31_bm` 줄 없음. `kb31_fm_noid` 원소의 `focus_change_up` 이 `Unknown property` 로 한 번 더 나옴 | 맞음. 식별자가 없는 원소는 방향 키를 읽기 전에 건너뛰므로 그 키가 남은 키로 보고된다 |
| kb31-known-props | 각 def 의 Unknown 이 `kb3_probe` 뿐, 인형은 `modelname`, `animation_looped` 를 더함 (NB-560, 416, 415, 404, 350, 216) | image, slider, tooltip_trigger, tts button 은 `kb3_probe` 뿐. 인형은 예상대로 셋. manager panel 은 `kb3_probe` 와 `use_last_focus` | 예상과 다름, 코드로 설명. 공통 파서 0x145e57650 은 `use_last_focus` 를 `focus_container` 가 참일 때의 분기 안에서만 읽는다(0x145e5af99). INP-56 을 고침 |
| kb32 survival, adventure | HUD 핫바 `item_count` 는 `#stack_count_visible` 이 참일 때 보임 (NB-551) | `item_count` 폭 0, 24, 48, 24 px (1, 5, 64, 2), 화면에 5, 64, 2 | 맞음 |
| kb32 creative | Creative 에서 `#stack_count_visible` 거짓 (NB-551) | `item_count` 가 트리에 없고 화면에 숫자 없음. 같은 게임의 인벤토리 화면 핫바(run-kb3-4)는 5, 64, 2 를 그림 | 맞음. TXT-25 의 HUD 사례를 닫음 |
| kb3-3 a: `form_button` 행 1 | 바닐라 버튼은 `collection_details` 로 `#collection_index` 를 넘겨 그 행을 고름 (NB-843, 768) | 폼 닫힘, `{"selection":1,"canceled":false}` | 맞음 |
| kb3-3 b: `kb33_nodetail` 행 1 | `collection_details` 가 없으면 응답 없이 닫힘 (NB-843) | 폼 닫힘, `{"canceled":true,"reason":"UserClosed"}` | 맞음 |
| kb3-3 c: `kb33_nohandler` 행 1 | 처리기 없는 버튼 ID 는 아무 일도 없음 (NB-921) | 폼 그대로, Esc 뒤 `UserClosed` | 맞음 |
| kb3-3 글: `gui.done` | `#form_button_text` 는 JSON 의 `text` 문자열 그대로, label 의 `localize` 가 번역 (NB-546) | `완료` (행 1 rawtext 도 `완료`) | 맞음. TXT-11 의 "bare 번역 키는 번역하지 않음" 과 다름. TXT-11 을 고침 |
| kb3-3 글: `§cRed` | 색 코드 유지 (NB-528) | 빨강 `Red` | 맞음 |
| kb3-3 글: `50%` | `%` 다음이 서식 문자가 아니면 `%` 를 지움 (NB-547) | `50` | 맞음 |
| kb3-3 글: `Z` x 200 | 기록만 | 두 줄 뒤 `...` 로 잘림 | 기록 |
| kb3-4 toggles | `toggle_on_button` 은 꺼졌을 때만 켬, `toggle_off_button` 은 켜졌을 때만 끔. 두 번째 누름이 500 ms 안이면 double (NB-815, 805) | 첫 클릭 232 ms, 두 번째는 첫 클릭 시작 뒤 453 ms 에 끝남. `kb34_dbl` 꺼짐, `kb34_ref`(double 매핑 없음) 켜짐, `kb34_slow`(800 ms) 켜짐 | 맞음 |
| kb3-4 nosel-held | `handle_select: false` 면 눌러도 눌림 플래그를 세우지 않아 hover 색 (NB-812) | 노랑 | 맞음 |
| kb3-4 nodesel-released, away, back | `handle_deselect: false` 면 뗀 뒤에도 눌림, hover 를 잃으면 지움 (NB-812) | 초록, 회색, 노랑 | 맞음 |
| kb3-4 leave-held, leave-back-held | 누르는 동안 눌림, 누른 채 나갔다 돌아오면 hover (NB-812) | 초록, 노랑 | 맞음 |
| kb3-4 edit-typed | `max_length` 3 edit box 의 `#item_name` 을 다른 label 이 읽음 (NB-539, 922) | 상자와 아래 label 모두 `abc` | 맞음 |
| kb3-5 num | `nineslice_size: 2`, `base_size` 8 x 8 이면 테두리 2 GUI (NB-563, 572) | 빨강 테두리 약 2 GUI | 맞음 |
| kb3-5 arr | `[2, 0, 0, 0]` 은 왼쪽 2, 오른쪽 약 12.7, 위아래 10 GUI (NB-563, 572) | 왼쪽 2.1, 오른쪽 12.8, 위아래 10 GUI | 맞음 |
| kb3-5 bad, ase, none | 원소 둘인 배열, `meta` 객체, json 없음은 9-slice 없이 늘임, 테두리 10 GUI (NB-563, 572) | 세 칸 모두 테두리 10 GUI. content log 파일이 생기지 않아 companion 오류 두 가지 모두 나오지 않음 | 화면은 맞음, 로그는 예상과 다름. 두 문구는 0x140dcd980 이 `[UI][error]`(구역 0x21, 수준 3)로 쓰는데, 이 길에서는 나지 않았다. 이미지 컨트롤이 옆 json 을 읽는 길은 이 함수를 거치지 않는다(NB-651) |
| kb3-6 `kb36.ok`, `kb36.after` | 깨진 줄 뒤의 줄도 읽힘 (NB-548) | `KB36OK`, `AFTERX` | 맞음 |
| kb3-6 `kb36.broken`, `kb36.tail` | `=` 없이 줄바꿈이나 파일 끝이 오면 그 줄은 저장되지 않음 (NB-548) | 키 그대로. content log 에 `[Localization][warning]-Line: 2 - Invalid lang file format. New line character was found while parsing key: 'kb36.broken'.` 와 `Line: 5 - ... Null character was found while parsing key: 'kb36.tail'.` 이 두 번씩 | 맞음. 경고는 0x140df3ab0 이 구역 0x14(Localization), 수준 2 로 쓴다 |
| kb3-6 `kb36.upper`, `KB36.Upper` | 파일의 `KB36.Upper` 키를 소문자로 저장 (NB-548, 546) | 둘 다 `UPPERX` | 맞음. 찾는 쪽 키도 대소문자를 가리지 않는 것은 기록 |
| kb3-7 | `ascii_extended: false` 면 높이 8 표, 폭 16, 16, 24, 15 GUI (NB-524, 525, 526) | 폭 24.9, 8.9, 24.9, 22.8 GUI (바닐라 값), 글자 정상 | 예상과 다름. 새 게임에서도 월드에 붙인 팩의 `font/default8.json` 은 쓰이지 않았다. 글꼴 json 은 0x142533450 이 0x142533cc0(vtable 슬롯 26)을 불러 읽고, 0x142533450 은 font_metadata 를 읽을 때(0x146673710, 0x14667ec70)와 모든 글꼴을 다시 읽는 고리(0x1412b6ba0)에서 불린다. 0x142533cc0 은 팩 목록을 받지 않고 전역 리소스 로더로 파일을 찾는다. 월드 팩을 붙일 때 이 고리가 도는지는 찾지 못했다 |
| kb3-8 `both` | 확장자 없는 경로는 `.tga` 를 `.png` 보다 먼저 찾음 (NB-562) | 빨강(tga) | 맞음 |
| kb3-8 `tga_only`, `png_only` | 대조 | 빨강, 초록 | 맞음 |
| kb3-8 `both.png`, `both.tga` | 기록만 | 초록, 빨강 | 기록. 확장자를 붙이면 그 파일을 쓴다 |

## 팩토리 wait, 흑백 PNG, 아이템 렌더러, modal, 포커스, 버리기 jui70-kb4r (2026-12-12)

kit 은 `golden-measure/cases/kb4r-3.mjs` .. `kb4r-10.mjs`, 사례별 예상은 같은 이름의 `.expect.md`, 단계는 `.steps.mjs` 다. GUI 배율 4. kb4r-3, 4, 5, 7 의 창은 1920 x 1057(그림 1833 x 1009), kb4r-6, 8, 9, 10 은 1920 x 1009(그림 같은 크기)다. 이 묶음에서 자기 content log 를 남긴 실행은 kb4r-6 뿐이고 `[UI]`, `[Json]` 줄은 0 이었다. 나머지 실행의 `ui_log.txt` 는 앞선 세션의 `ContentLog2026-12-12_09-37-10_1.txt` 를 가리키므로 로그 줄 수를 근거로 쓰지 않는다. kb4r-8 과 kb4r-9 는 `tree.txt` 에 `jui70_` 컨트롤이 없지만 월드는 열려 있었다. 마지막 화면이 HUD 가 아니라 인벤토리(`inventory_screen`)였기 때문이고, 원인은 아래 modal 줄의 Esc 다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kb4r-3 wait 배율 (ANI-60) | 타이틀 팩토리가 만든 컨트롤에서 1 초 x 1000 은 남고 1000 초 x 0.001 은 1 초에 사라짐. `next` 의 wait 는 배율 없음. 정의 컨트롤은 배율 없음 (NB-650) | 배율 1000 은 끝(약 12 초)까지 남음, 0.001 은 a500 에 있고 a2000 에 없음, 0.001 초 다음 `next` 1 초(배율 1000)는 a500 에 있고 a2000(실제 2015 ms)에 없음. 정의 컨트롤은 첫 화면에 이미 없음. 두 번째 타이틀도 같음 | 맞음 |
| kb4r-3 재시작 (ANI-12) | 새로 만든 컨트롤의 애니메이션은 처음부터 (NB-608) | 6 초 offset(0 에서 180)의 x 가 a500 약 24, a4000 약 128, b500 약 27 GUI. 정의 컨트롤은 180 에 멈춤 | 맞음 |
| kb4r-4 흑백 PNG (ANI-34) | 파란 바탕 위 1 채널 (0,0,255), (28,28,198), (113,113,198), (255,255,255), 2 채널과 RGB 는 불투명 (NB-653) | 픽셀 값이 같음 | 맞음 |
| kb4r-4 텍스처 교체 (ANI-30) | 옆 json 을 새로 읽고 경과 시간을 이어 감 (NB-578, 610) | 여섯 번 바꾸는 동안 늘 새 텍스처의 색이고 프레임 번호가 같은 텍스처의 기준 image 와 같음. 기준이 0 번이 아닌 화면에서도 같음 | 맞음 |
| kb4r-5, 6 아이템 렌더러 키 (ANI-61) | 장전된 석궁, 색이 바뀐 모자, 어두운 돌 (NB-896) | 석궁은 256 과 78336 에서 같은 장전 그림, 돌 + 78336 은 그대로. 모자 + 0xff0000 은 빨강(0xRRGGBB). `#disabled_filter_visible` 돌은 어두움 | 맞음. `#item_pickup_time`, `#show_item_pickup` 은 재지 않음 |
| kb4r-5, 6 숫자 ID (ANI-24) | 코드로 등록하는 바닐라 아이템은 밀리지 않고, 팩 정의 아이템은 밀릴 수 있음 (NB-654) | 커스텀 3개를 더해도 1, 306, 849 .. 853 은 같음. 866, 882 .. 885 는 다름. 882 의 노란 꾸러미가 885 로 감 | 맞음. 3 만큼 밀림. 처음 밀리는 번호는 kb5r-2, 3 에서 854 |
| kb4r-7 modal 없음 (INP-26 대조) | 안팎 버튼 모두 반응, 두 scroll view 모두 휠로 움직임 | 버튼 둘 다 hover 노랑, 누름 초록. Esc 로 인벤토리 닫힘. 휠은 어느 scroll view 도 움직이지 못함 | 버튼 맞음. 휠이 닿지 않아 kb4r-7 .. 9 의 scroll view 부분은 판정하지 않음 |
| kb4r-8 `modal: true` (INP-26) | kit 예상은 밖 버튼도 반응 | 밖 버튼은 hover 와 누름에 바뀌지 않음, 안 버튼은 반응. Esc 로 인벤토리가 닫히지 않음 | 예상과 다름, 코드로 설명. 화면 등록이 현재 modal 밖의 컨트롤을 입력 목록에서 뺀다(NB-925) |
| kb4r-9 `modal`, `inline_modal` (INP-26) | kit 예상은 밖 버튼도 반응 | kb4r-8 과 같음 | 예상과 다름, 코드로 설명. `inline_modal` 예외는 scroll view 컨트롤에만 있다(NB-925) |
| kb4r-10 포커스 (INP-22) | 아래 방향키는 `focus_change_down` 대상으로, `FOCUS_OVERRIDE_STOP` 인 위 방향키는 그대로 (NB-820) | 아래 키가 가운데 버튼을 건너뛰고 지정한 버튼으로, 위 키 두 번은 그대로 | 맞음. 키보드 방향키로 확인 |
| kb4r-10 버리기 (INP-46) | 누르는 동안 모든 칸 이름이 빔. kit 예상은 `#visible` 을 바인딩한 버튼에서는 떼도 비어 있음 (NB-652) | 누르는 동안 두 칸 이름이 빔. 바인딩한 버튼은 누르는 동안 숨었지만 떼면 이름과 버튼이 돌아옴 | 누르는 동안은 맞음, 떼고 난 뒤는 예상과 다름. 숨은 버튼도 뗌을 놓치지 않는다 |

## 글꼴별 서식 코드, uv 고리, 아이템 번호 경계, modal 과 스크롤 jui70-kb5r (2026-12-12)

kit 은 `golden-measure/cases/kb5r-1.mjs` .. `kb5r-6.mjs`, 예상은 `kb5r-1.expect.md`, `kb5r-2.expect.md`(2, 3), `kb5r-4.expect.md`(4, 5, 6), 단계는 `.steps.mjs` 다. 여섯 실행 모두 창과 그림이 1920 x 1009, GUI 배율 4 이고 HUD 에서 끝났다. 자기 content log 가 생긴 실행은 kb5r-3 뿐이고 `[UI]`, `[Json]` 줄은 0 이었다. kb5r-1, 2 의 `ui_log.txt` 는 앞선 세션의 파일을, kb5r-4, 5, 6 은 kb5r-3 의 파일을 가리키므로 로그 줄 수를 근거로 쓰지 않는다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kb5r-1 글꼴별 `§z` (TXT-18) | 세 글꼴 모두 `ABCD`, `§zABCD`, `AB§zCD`, `§cABCD` 의 크기가 같고 `z` 가 안 보임 (NB-655) | `MinecraftTen` 네 줄 92 x 47, `smooth` 네 줄 84 x 53, `default` 네 줄 96 x 40 화면 px. 글꼴마다 모양이 다르고 `§z` 줄의 글자는 `ABCD` 와 같음(`MinecraftTen` 의 한 줄만 세로 1 px 반올림 차). `§c` 줄은 빨강 | 맞음 |
| kb5r-1 8단계 uv 고리 (ANI-33) | 1초마다 빨강, 초록, 파랑, 노랑, 흰색, 노랑, 파랑, 초록 (NB-606, 609) | 24장이 초록, 빨강 2, 초록, 파랑 2, 노랑 2, 흰색, 노랑 2, 파랑 2, 초록 2, 빨강 2, 초록, 파랑 2, 노랑 2, 흰색, 노랑. 빨강이 1.4초와 9.5초에 다시 시작 | 맞음 |
| kb5r-2, 3 처음 밀리는 번호 (ANI-24) | 사과 셋이 잇따르고 그 앞은 같고 뒤는 3칸 밀림. 계산은 859 또는 854 (NB-654) | 커스텀 3개가 854, 855, 856. 853 은 픽셀까지 같음. 커스텀 없을 때의 854 .. 865 가 857 .. 868 로, 886(wind_charge)이 889 로 감. 커스텀 없을 때 887 은 바닐라 사과, 888 은 발광 열매, 889 는 빈칸 | 맞음. 처음 밀리는 번호는 854. 859 계산은 1.26.50 과 1.26.70 팩의 아이템 다섯을 뺀 값이었다 |
| kb5r-4 modal 없음, 트랙 클릭 (INP-26 대조) | 두 scroll view 모두 움직임 | 안팎 모두 내용 y 가 8 에서 -471 화면 px 로(끝), 빨강에서 노랑 | 맞음 |
| kb5r-5 `modal: true`, 트랙 클릭 (INP-26) | 밖은 그대로, 안만 움직임 (NB-925) | 밖 y 8 빨강 그대로, 안 y -471 노랑 | 맞음 |
| kb5r-6 `modal`, `inline_modal`, 트랙 클릭 (INP-26) | kb5r-5 와 같음 (NB-925) | kb5r-5 와 같음 | 맞음. 휠과 스틱 입력의 예외는 재지 않음 |
| kb5r-4, 5, 6 패널 안의 닫기 매핑 (INP-26) | Esc 로 닫힘 (NB-925) | 세 실행 모두 Esc 뒤 `hud_screen` | 맞음. 이 매핑이 없는 kb4r-8, 9 에서는 닫히지 않았다 |

## 레시피와 디버그 jui70-kd (2026-12-12)

kit 은 `golden-measure/cases/kd-1.mjs` .. `kd-4.mjs`, 사례별 예상은 같은 이름의 `.expect.md` 다. 25건 가운데 23건이 맞고, 1건은 처음 예상과 달라 일부만 설명했고, 1건은 kit 잘못으로 판정하지 못했다. kd-1 과 kd-2 는 UI 로그 줄이 없었다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kd-pat03-source | `source_control_name` 으로 크기 0 소스의 bag 을 읽어 초록 표시, 빨강 숨김, 라벨 `src ok` (NB-102, 103, 145) | 같음 | 맞음 |
| kd-pat05-cut | `ab`, 다시 분류로 빈 글, `Hello`, `'%.3s' * '가나'` 는 `가` 폭 7, `'xaaxaax' - 'aa'` 는 `xxx` (NB-734, 735, 737) | 같음 (빈 라벨 폭 0, `가` 28 px = 7) | 맞음 |
| kd-pat06-bits | 2의 거듭제곱 spacer 와 숨은 자식 0, 표시 y 18 과 12 (NB-333, 504, 507) | y 18, 12 | 맞음 |
| kd-pat11-pick | `$v > 'a'` 로 텍스처는 이미지만, 5 는 아이템 쪽만, pick0 문자열은 x25 (NB-731, 732) | 같음 | 맞음 |
| kd-pat11-runtime | `('%.9s' * #v) = 'textures/'` 는 경로에서 보이고 `'12'` 에서 숨음 (NB-735) | 같음 | 맞음 |
| kd-pat12-default | 변수를 안 준 버튼은 기본값 거짓, 준 버튼과 바깥에서 준 버튼은 툴팁 (NB-230, 231) | 같음 | 맞음 |
| kd-pat13-row | 높이 0 그림 패널과 숨은 sizer 로 둘째 항목이 같은 줄 x30, 셋째는 y10 (NB-333, 504, 507) | 같음 | 맞음 (배치만. hover 는 HUD 에서 잴 수 없음) |
| kd-pat14-expr | `'%.8s'` 비교와 `(#v - 0) = 12` 는 보이고, 바로 `= 12` 는 숨음 (NB-732, 735, 737) | 같음 | 맞음 |
| kd-pat08-title | `hud_title_text_factory` 에 exclusive 요청, 두 번째 title 뒤에도 자식 1개 (NB-762, 761, 850) | title-1 자식 1개 `kdA`, title-2 자식 1개 `kdB` (애니메이션이 처음부터 다시) | 맞음 |
| kd-pat09-chat | 같은 이름 팩토리마다 요청, `max_children_size` 3, `kd:` 로 시작하는 줄만 보임 (NB-761, 762) | 자식 3개, 세 줄 모두 보이고 글이 빔 | 처음 예상과 다름, 다시 읽어 일부 설명함 (NB-453). 개수 한도는 맞다. 1.26.70.3 에는 `#chat_text`, `chat_text_grid` 가 문자열로도 해시로도 없고 채팅 요청은 줄 글을 `#text` 키로 싣는다. 글이 빈 것은 이것으로 설명되나, 줄이 숨지 않은 까닭은 코드로 확인하지 못했다 |
| kd-dbg08-ext | `_ui_defs` 경로의 확장자를 보지 않아 `.txt` 와 확장자 없는 파일도 읽힘 (NB-699) | 둘 다 보임 | 맞음 |
| kd-dbg09-orphan | 참조하지 않은 최상위 정의는 화면에 생기지 않음 (NB-206, 847) | cyan 만 보임 | 맞음 |
| kd-dbg15-version | `format_version`, `min_engine_version` 을 읽지 않고 로그도 없음 (NB-891) | 보이고, 관련 로그 없음 | 맞음 |
| kd-dbg32-path | 다른 경로의 `modifications` 는 적용되지 않고 `Unknown property [modifications]` (NB-880, 210) | 회색만, 로그 그대로 | 맞음 |
| kd-dbg32-comma | 따옴표 안의 주석 모양과 쉼표는 글로 남음 | `Hello/*x*/, world` | 맞음 |
| kd-dbg24-clip | `clip_direction` 잘못된 값은 자르지 않음 (NB-571) | 컨트롤이 생기지 않음, `Type not specified ... control: 0` | 판정 못 함. kit 이 자식을 `kids()` 로 두 번 감싸 이름 없는 정의가 되었다. kd-3.mjs 를 고쳤고 다시 재야 한다 |
| kd-dbg24-font | 모르는 `font_size` 는 normal (NB-550) | `huge` 24x10, `large` 48x20 | 맞음 |
| kd-dbg24-anchor | `left`, `top`, `center_middle` 은 모르는 값이라 가운데, 상자마다 로그 2줄 (NB-307) | 세 상자 모두 (25,8), `unrecognized anchor` 6줄 | 맞음 |
| kd-dbg30-literals | `0.01` 은 0, `2.5` 는 2 같은 strtol 분류와 `1e-2` 의 토큰 나눔 (NB-721, 724, 727) | `n0`, `n4`, `n-13`, `n7`, `ntrue`, `ctrue` | 맞음 |
| kd-dbg25-vanilla | `fill%` 폭 0, `["100%, 100%"]` 은 100%, 닫히지 않은 괄호 `ignored`, 빈 `max_size` 는 제한 없음 (NB-451) | 같음, 로그 없음 | 맞음 |
| kd-dbg34-bind | 바인딩 파싱 문구 6가지 (NB-892, 440) | 모두 나옴 (`Must define a binding name!` 뒤에 `Data bindings must have at least one property to bind!`) | 맞음 |
| kd-dbg34-factory | `The factory name should not be empty!`, `factory_variables should all be strings ...` | 둘 다 나옴 | 맞음 |
| kd-dbg34-misc | `anims ['nope']` 는 `Invalid anim reference!`, 객체 `images` 는 `Must define 'images' as an array!` | 둘 다 나옴. anim 은 `Invalid anim reference!` 2줄과 `UI control reference not found: 'nope'` 1줄 | 맞음. `@` 검사와 이름 찾기 실패가 각각 문구를 낸다 (09 문서 `anims` 항목) |
| kd-dbg34-type | label `text` 12 는 `expected a string.`, `property_bag []` 는 `expected an object.` | 둘 다 나옴, 라벨 폭 0 | 맞음 |
| kd-dbg34-silent | `clips_children "true"` 는 경고 없이 기본값 거짓 | 문자열 쪽 40 폭(자르지 않음), bool 쪽 20 폭, 로그 없음 | 맞음 |

## 대안과 디버그 jui70-kd5 (2026-12-12)

kit 은 `golden-measure/cases/kd5-1.mjs` .. `kd5-4.mjs`, 사례별 예상은 같은 이름의 `.expect.md`, 단계는 `.steps.mjs` 다. 창은 kd5-1 .. kd5-3 이 1920 x 1057, kd5-4 가 1920 x 1009 다. 20건 가운데 14건이 맞고, 1건은 예상과 달랐고, 5건은 판정하지 못했다. 판정하지 못한 것 가운데 kd5-hud 와 kd5-1 inventory 두 건은 kd5-4 가 다시 재어 정했다. kd5-1, kd5-3, kd5-4 의 세션은 ContentLog 파일이 남지 않았고 harness 가 앞 세션 파일을 읽었으므로 로그로 판정한 것은 없다. kd5-2 의 로그에는 `[UI]`, `[Json]` 줄이 없다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kd5-1 월드 대조 | 3인칭 월드 플레이어는 시안 상자 (NB-452) | 시안, 자홍 없음 | 맞음 |
| kd5-paper-live (ALT-17) | HUD 의 `paper_doll_renderer` 와 `use_live_player: true` 는 자홍 (NB-680) | 1인칭, 3인칭 앞 사진 모두 자홍, 시안 상자 없음 | 맞음 |
| kd5-1 pause (ALT-17) | 바닐라 일시 정지 인형에 `use_live_player: true` 하나만 더하면 자홍 (NB-680) | 자홍. 속성이 없는 kc3-6 은 시안 | 맞음 |
| kd5-paper-default | HUD 의 속성 없는 `paper_doll_renderer` 는 시안 (NB-680) | 인형이 그려지지 않음 | 판정 못 함. 이 길의 대조는 kc3-6 |
| kd5-live | HUD 의 `live_player_renderer` 는 자홍 (NB-680) | 인형이 그려지지 않음 | 판정 못 함 |
| kd5-hud | HUD 의 `hud_player_renderer` 는 자홍 (NB-680) | 인형이 그려지지 않음 | 판정 못 함. 남은 표시 시간이 0 이면 그리지 않는다(NB-680) |
| kd5-1 inventory (ALT-17) | 인벤토리 인형은 자홍 (NB-680) | 크리에이티브 검색 탭이 열려 화면에 인형이 없음 | 판정 못 함 |
| kd5-2 uv (ALT-03, ALT-09 의 파티클 쪽) | `variable.glyph` 0..3 이 아틀라스 칸을 고르고 색은 틴트 (NB-681) | 왼쪽부터 빨강 꽉 찬 칸, 초록 왼쪽 반, 파랑 위쪽 반, 흰 칸. 빨강은 (255, 25, 25) 로 준 틴트와 같음 | 맞음 |
| kd5-2 material (ALT-05) | `particles_blend` 는 섞이고 `particles_alpha` 는 없거나 불투명 (NB-682) | blend: 배경 (150, 192, 255) 위에서 알파 0.3 은 (182, 211, 255), 0.8 은 (234, 243, 255). alpha: 0.3 은 배경 그대로, 0.8 은 (255, 255, 255) | 맞음 |
| kd5-2 lookat (ALT-07) | `lookat_xyz` 는 세 방향에서 카메라를 향하고 `emitter_transform_xy` 는 옆에서 얇아짐 (NB-681) | 같음. 고정 줄은 옆에서 보이지 않음 | 맞음 |
| kd5-2 center (ALT-07) | 네 글자의 가운데가 화면 중심 | 고정 줄의 양 끝 538 과 1296, 가운데 917. 사진 폭 1833 의 중심은 916.5 | 맞음 |
| kd5-2 player (ALT-06) | `Player.spawnParticle` 은 그 플레이어에게 보임 (NB-683) | 보임. 다른 플레이어 쪽은 재지 않음 | 맞음 |
| kd5-fixed-hud (ALT-01) | 카메라를 옮기고 돌려도 HUD 컨트롤 자리는 같음 (NB-308, 512) | 다섯 번 모두 472,52 80 x 32. 사진에서도 같은 자리. 그동안 글리프 줄은 화면에서 약 300 px 옮겨짐 | 맞음 |
| kd5-facet 없는 이름 (ALT-14) | OUC 의 여섯 이름은 `updated` 없음 (NB-959) | 여섯 모두 `error` `activate-facet-not-found`. 대조 `vanilla.screenTechStack` 은 `updated` | 맞음 |
| kd5-facet 대조 | `vanilla.resourcePackOverrides` 는 `updated` (NB-928) | `error` `facet-is-already-active` | 예상과 다름. 문서가 이미 구독한 이름을 다시 요청하면 값 대신 이 오류가 온다 |
| kd5-facet 화로 (ALT-14) | `updated` 또는 `error` (NB-959) | `error` `activate-facet-not-found`, 없는 이름과 같음 | 판정 못 함. 화로를 열지 않은 상태에서는 받을 수 없다는 것까지만 확인 |
| kd5-4 inventory (ALT-17) | 서바이벌 인벤토리 인형(`live_player_renderer`)은 자홍 (NB-680) | 인형 머리 위 자홍 상자, 시안 상자 없음 | 맞음 |
| kd5-4 hud standing | 가만히 서면 `hud_player_renderer` 는 그리지 않음 (NB-680) | kit 것도 바닐라 HUD 것도 인형 없음 | 맞음 |
| kd5-hud-sneak (ALT-17) | 웅크리는 동안 kit 의 `hud_player_renderer` 가 그려지고 자홍 (NB-680) | 인형과 자홍 상자, 시안 없음 (사진 두 장) | 맞음 |
| kd5-4 vanilla hud (ALT-17) | 바닐라 HUD 왼쪽 위 인형도 자홍 (NB-680) | 같은 사진 두 장에서 자홍, 시안 없음 | 맞음 |

## UI 인형, 레이어 경계, 화로 이름 jui70-kd6 (2026-12-12)

kit 은 `golden-measure/cases/kd6-1.mjs` .. `kd6-4.mjs`, 사례별 예상은 같은 이름의 `.expect.md`, 단계는 `.steps.mjs` 다. 창 1920x1009. 17건 가운데 14건이 맞고, 2건은 예상과 달랐고, 1건은 판정하지 못했다. 판정하지 못한 kd6-3 query 는 kd6-4 가 다시 재어 정했다. 네 kit 의 로그에는 `[UI]`, `[Json]` 줄이 없다. 레이어는 `ui_tree` 의 실효 값이다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| kd6-live-97 (ANI-38, ALT-17) | 레이어 97 의 `live_player_renderer` 는 그려짐 (NB-687) | 인형과 `query.is_in_ui` 상자 | 맞음 |
| kd6-live-102 (ANI-38, ALT-17) | 레이어 102 는 그려지지 않음 (NB-687) | 없음 | 맞음 |
| kd6-item (ANI-38) | 돌 아이콘은 97 만 그려짐 (NB-687) | 97 만 보임 | 맞음 |
| kd6-paper-noskin (ALT-17) | `use_selected_skin: false` 는 아무것도 그리지 않음 (NB-688) | 없음 | 맞음 |
| kd6-paper-selected (ALT-17) | 기본값은 고른 스킨을 그리고 `query.is_in_ui` 는 0 (NB-688, NB-680) | 인형과 시안 상자 | 맞음 |
| kd6-paper-live | 레이어 207 에서 인형과 `query.is_in_ui` 상자 (NB-680) | 같음 | 맞음 |
| kd6-horse (ANI-38, ALT-17) | 레이어 207 에서 플레이어와 `query.is_in_ui` 상자 (NB-680, NB-687) | 같음 | 맞음 |
| kd6-hud (ALT-17) | 웅크릴 때만 그려짐 (NB-680) | 같음 | 맞음 |
| kd6-1 camera, hud (ALT-17) | `hud_player_renderer` 의 `query.camera_rotation` 은 카메라를 따름 (NB-688) | 앞면이 yaw 0 은 빨강, yaw 90 은 노랑 | 맞음 |
| kd6-1 camera, live 인형 (ALT-17) | `live_player_renderer`, `use_live_player: true`, 플레이어를 그린 `live_horse_renderer` 는 늘 같은 면 (NB-688) | 서 있을 때는 다섯 방향 모두 같은 면. HUD 인형이 그려지는 동안에는 이 셋도 yaw 90 에서 노랑 | 예상과 다름. 뼈 애니메이션은 엔티티마다 한 프레임에 한 번만 계산된다(NB-688) |
| kd6-2 world | 월드의 말 위는 시안 상자 (NB-452) | 같음 | 맞음 |
| kd6-2 horse screen (ALT-17) | 말 화면의 말 인형은 자홍 상자 (NB-680) | 자홍, 시안 없음. 크리에이티브에서 `horse_screen` 이 열려 서바이벌 단계는 돌지 않음 | 맞음 |
| kd6-3 facet (ALT-14) | 화로를 닫은 때와 연 때 모두 `activate-facet-not-found` (NB-689) | 두 이름 모두 두 때에 같은 오류 | 맞음 |
| kd6-3 query (ALT-14) | 대조 query 와 화로 query 에 `subscribed` (NB-689) | 둘 다 답이 없음 | 판정 못 함. 대조도 답이 없다. kit 이 id 를 문자열로 주었고 번들은 숫자를 쓴다 |
| kd6-4 대조 query (ALT-14) | 숫자 id 로 `vanillaGameplayIsLocalPlayerAliveQuery` 를 구독하면 `subscribed` (NB-689) | 닫은 때와 연 때 모두 `isAlive` true | 맞음 |
| kd6-4 화로 query (ALT-14) | `subscribed` 와 `litProgress`, `burnProgress` (NB-689) | 닫은 때와 연 때 모두 두 값이 옴 | 맞음 |
| kd6-4 화로 값 (ALT-14) | 타는 화로를 연 동안 `updated` (NB-689, 중간 확신) | `furnace_screen` 을 연 4초 동안 0, 0 그대로이고 `updated` 없음. 사진에서는 불꽃과 화살표가 진행 중 | 예상과 다름. 값을 채우는 코드는 읽지 않아 까닭은 모름 |

kd6-1 의 `paper-selected` 상자는 pitch 60 에서 기울었다(NB-688). 이 상자는 한 색이라 yaw 는 jui70-kn-15 에서 쟀다.

## 레이아웃 해석, 폼, 팩토리 jui70-ka3 (2026-12-12)

kit 은 `golden-measure/cases/ka3-1.mjs` .. `ka3-4.mjs`, 사례별 예상은 같은 이름의 `.expect.md` 다. GUI 480x265, 클라이언트 1920x1057 (배율 4). ka3-1 .. ka3-3 의 19건 가운데 15건이 맞고, 3건은 일부만 판정했고, 1건은 예상과 달랐다. ka3-4 는 그 4건을 다시 재고 단위 없는 크기를 더했다. 5건 가운데 4건이 맞고 1건(`#scrolled_to_end` 의 맨 위 뷰)은 예상과 달랐다. ka3-1 은 같은 UI 로그 7줄이 로드마다(두 번) 나왔고, ka3-2 와 ka3-3 은 unsolvable 줄이 로드마다 1줄씩, ka3-4 는 `Dangling number` 1줄이 로드마다였다.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| ka3-lay27-nineslice | `keep_ratio` 기본값이어도 nineslice 가 늘려 그리고, 배너와 progress bar 모두 1 GUI 테두리 (NB-563, 566, 572) | 세 판 모두 40x20 에 얇은 테두리, 안은 흰색 | 맞음 |
| ka3-lay28-tiled | `tiled: true` 만 9 px 간격 반복, false 와 숫자 1 은 한 장 늘림 (NB-570) | true 는 하트 줄 반복, false 와 1 은 20x20 하트 한 장 | 맞음 |
| ka3-lay77-cull | 클립 밖으로 민 부모는 안 그려지고 클립 안 자식은 그려짐, 부모가 `clips_children` 이면 자식도 없음 (NB-965, 967) | 왼쪽 초록만 보임, 빨강 없음. 오른쪽 아무것도 없음 | 맞음 |
| ka3-lay81-scalar | `size` 20, `"50%"` 스칼라는 default(40x6), `[null,4]` 40, `"100PX"` 100, `"50%s"` 20 (NB-301, 302) | 40x6, 40x6, 40x4, 100x4, 20x4, 로그 없음 | 맞음 |
| ka3-lay82-dangling | 토큰 나누기가 공백 토큰을 내고 `+` 는 숫자 대기를 끄지 않음. a `"10px 20"` 10, b `"10 px"` 10, c `"50% + 10"` 20, d `"10px "` 10, e `"50%+10px"` 30, 경고는 a, c, d (NB-303) | 10, 10, 20, 10, 30. `Dangling number` 3줄이 ka3d_a, ka3d_c, ka3d_d 경로로 | 맞음. 옛 LAY-82 글(`"50% + 10"` 은 경고 없음)과 다르다. LAY-82 를 고쳤다 |
| ka3-lay84-boolstr | `inherit_max_sibling_width "true"` 는 거짓이라 10 폭, bool 은 30 (NB-313) | 10, 30, 로그 없음 | 맞음 |
| ka3-lay87-invisible | `#ka3c2_invisible` 은 자식 bag, `#ka3sp_first_hidden_child_index` 는 스택 bag 에 씀. 라벨 `true`, `1`, `-` (NB-669) | s0 스택 40 폭에 `#ka3c2` 숨음. 세 라벨은 빈 글, 빈 글, `-`. s1 스택 80 폭에 `#ka3c2` 보임, 라벨 그대로 | 일부. 두 키가 써지고 `#` 이름이면 바인딩으로 읽힌다(bag 기본값 `-` 가 빈 글로 바뀜). bool 과 int 가 라벨 글로 빈 글이 되어 값과 다시 보인 뒤의 값은 판정하지 못했다 |
| ka3-exp58-hash | 따옴표 없는 `#` 1줄, 닫히지 않은 문자열 1줄, `('a' + '#')` 는 `a#` (NB-236, 237) | 같음. 닫히지 않은 문자열 뒤에 `Invalid expression.`, `Must define a source property name in the binding!` 이 이어짐 | 맞음 |
| ka3-bnd43-prefix | prefix `p` 의 `collection_details` 는 `#p_collection_name`, `#p_collection_index` 를 씀, prefix 없이 `#collection_index` 를 읽는 칸은 빈 값 (NB-146, 768) | 위 grid `ka3g0 ka3g1 ka3g2`, 아래 grid `-` 셋 | 맞음 |
| ka3-lay79-scroll | `jump_to_bottom_on_update` 켠 쪽은 끝, 끈 쪽은 위. `#scrolled_to_end` 는 true, false (NB-779) | 켠 쪽 ka3j4 아래 끝이 뷰 아래 끝(128), 끈 쪽 ka3k0 이 뷰 위(48). 두 라벨 모두 빈 글 | 일부. 위치는 맞다. bool 이 라벨 글로 빈 글이 되어 `#scrolled_to_end` 값은 판정하지 못했다 |
| ka3-lay83-dep | 순환 `100%c`/`100%` 와 그 값에 기대는 자식, 자기 `100%y`/`100%x` 가 한 줄에 (NB-312) | `'ka3cy_p', 'ka3cy_c', 'ka3cy_g', 'ka3cy_s'` 1줄, `, ...` 없음. 순환 컨트롤 폭 0, ok 상자 10 | 맞음 |
| ka3-lay83-many | 6개 자식이 기대는 순환은 앞 5개와 `, ...` (NB-312) | `'ka3m_p', 'ka3m_c0' .. 'ka3m_c3', ...` | 맞음 |
| ka3-lay76-nested | 가장 가까운 클립(60 폭)만 보므로 바깥 클립(20 폭) 밖 x 42 를 눌러도 토글, 가장 가까운 클립이 20 폭인 쪽은 안 눌림 (NB-614) | 위 토글 켜지고 ka3r1 초록 보임, 아래 토글과 ka3r2 그대로 | 맞음 |
| ka3-lay85-follow | `follows_cursor` 는 가운데가 커서, `inside_parent` 는 커서 + 10 과 뒤집기, 문자열 `"true"` 는 고정 (NB-512, 313) | 네 커서 위치 모두 magenta, cyan, yellow 가 선언 위치 그대로 | 예상과 다름. 다시 읽어 설명함: 커서 이동 이벤트는 입력 컴포넌트만 만들고 image 에는 입력 컴포넌트가 없다(11 NB-512). ka3-4-lay85-follow 로 확인 |
| ka3-exp47-itemid | 정수 65536 과 `(#s - 0)`, `"0065536"`, `(('x65536' - 'x') - 0)` 는 돌, 글 `"65536"`, 실수, 그냥 `#s` 는 빈 칸 (NB-725, 734, 737, 896) | x 8 돌, 88 빈 칸, 168 빈 칸, 248 돌. 328 부터는 바닐라 인벤토리 창에 가려 보이지 않음 | 일부. 보인 4건은 맞다 |
| ka3-col19-rows | label, button, divider, button 은 네 행, 두 버튼은 selection 0 과 1 (NB-776, 944) | 행 label, button, divider, button. f1 `{"selection":0,"canceled":false}`, f2 `{"selection":1,"canceled":false}` | 맞음 |
| ka3-pat01-second | `main_screen_content` 에 넣은 두 번째 `server_form_factory` 도 같은 요청으로 컨트롤을 만듦 (NB-762, 840) | `ka3pat_host` 아래 `popup_dialog` (magenta 160x40 client px), 바닐라 `popup_dialog` 도 따로 생김 | 맞음. 만든 컨트롤 이름은 `popup_dialog` 였다 |
| ka3-pat09-hidden | `max_children_size` 2 는 선언해 둔 숨은 자식도 세어 먼저 지움 (NB-761, 762) | `ka3mk` 없음, `chat_grid_item` 2개 | 맞음 |
| ka3-lay83-self | 위 lay83-dep 과 같은 줄에 나옴 | `ka3cy_s` 폭 0x0, ok2 10 | 맞음 |
| ka3-4-lay87-visible | `visible: false` 상자를 `#visible` 로 켬. s0 과 s1(자식 다시 보임) 모두 `#ka4c2_invisible` 참, `not` 거짓, `(#ka4sp_first_hidden_child_index = 1)` 참, `#ka4c1_invisible` 없음 (NB-669) | s0, s1 모두 ka4v_inv, ka4v_idx 만 보임. s1 스택 80 폭에 `#ka4c2` 보임 | 맞음. true 는 되돌려지지 않는다 |
| ka3-4-lay79-visible | 켠 쪽 `#scrolled_to_end` 참, 끈 쪽(맨 위) 거짓 (NB-779) | 켠 쪽 참. 끈 쪽도 참(ka4e_n 보임, ka4e_nn 숨음), 뷰는 맨 위 그대로 | 예상과 다름. 다시 읽어 설명함: 생성자가 참을 써 두고(15 NB-640), 그 뒤에는 1/8 위치가 바뀐 프레임에만 쓰므로 움직이지 않은 뷰는 참을 가진다(15 NB-779) |
| ka3-4-lay82-unitless | `"100"` 은 폭 0 에 `Dangling number`, `"100px"` 는 100 에 경고 없음 (NB-303) | 0x16, 400x16 client px. 경고 1줄(ka4d_a) | 맞음 |
| ka3-4-exp47-cells | `"0065536"` 과 `'x'` 표식 빼기는 돌, 그냥 `#s` 는 빈 칸 (NB-725, 734, 737, 896) | x 8 돌, 88 돌, 168 빈 칸 | 맞음 |
| ka3-4-lay85-follow | 입력 컴포넌트가 있는 button, input_panel 만 움직임. 왼쪽 위 client px m1..m4: magenta (140,180) (200,180) (100,320) (220,500), yellow +8, cyan (200,240) (140,240) (160,260) (160,440). `"true"` 와 `hover_enabled: false` 는 고정 (NB-512, 800, 809, 313) | 모든 위치가 1 px 안에서 같음. green (288,176), white (288,232) 고정. `always_handle_pointer` 없는 orange 도 따라옴 | 맞음. orange 는 기록만(입력 목록 순서에 달림) |

## 스크롤 뷰, 스크롤 패널, 생성, 바인딩 계산 횟수 jui70-ka5r (2026-12-12)

kit 은 `golden-measure/cases/ka5r-1.mjs` .. `ka5r-6.mjs` 와 `ka5r-10.mjs`, `ka5r-11.mjs`, 예상은 같은 이름의 `.expect.md` 다(5 와 6 은 `ka5r-5.expect.md`, 10 과 11 은 `ka5r-7.expect.md`). GUI 480x265, 클라이언트 1920x1057 (배율 4). ka5r-10 만 클라이언트 1920x1009.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| ka5r-1 lay79-first, 움직이지 않은 HUD 뷰 | 내용 50, 뷰 20. `#scrolled_to_end` 참, `#scrollbar_hit_bottom` 거짓, 내용이 80 으로 늘어도 그대로 (NB-640, 779) | 네 단계 모두 초록과 자홍(참, 거짓). 움직이지 않은 채 내용 높이가 50, 80, 50 으로 바뀌어도 같음 | 맞음 |
| ka5r-1 lay79-first, 끝으로 보낸 뷰 | `#force_scroll_to_end` 로 끝에 감 | 뷰가 움직이지 않음 | 판정 못 함. kit 이 전역 바인딩의 식 이름으로 값을 넘겨 bag 에 참이 아니라 글이 들어갔다 (BND-26) |
| ka5r-1 lay48-touch | `$touch` 참은 `scroll_touch` 만, 거짓은 `scroll_mouse` 만 (NB-208, 260, 693) | 같음. 내용 폭은 240, 208 client px | 맞음 |
| ka5r-1 col12-exists | 숨은 컨트롤의 bag 은 읽히고, `ignored` 컨트롤은 없음 (NB-208, 671, 693) | ka5x_fok, ka5x_fvis 보임, ka5x_fign 숨음. 로그 `JSON UI control name could not be resolved: 'ka5x_ign' (referenced by control 'ka5x_fign')` | 맞음 |
| ka5r-1 bnd10-count | 계산마다 로그를 남기는 식. 타이틀 변화마다 7줄, 자식이 다시 계산하면 15줄 (NB-739) | 시각별로 변화마다 26줄, 가만히 있는 동안 0줄 | 예상과 다름. 다시 읽어 설명함: 식에 나온 `#s` 자리마다 구독한다(06 NB-643). `#s` 가 2번인 1줄짜리 식 셋(6)과 5번인 4줄짜리 식 하나(20)의 합. 자식 식은 로그를 남기지 않고 원본 `#r` 도 바뀌지 않아 자식 재계산은 재지 못했다 |
| ka5r-2 still | 인벤토리 뷰(내용 240, 뷰 60), 맨 위. 참, 거짓 (NB-640) | 초록과 하늘(참, 참) | `#scrolled_to_end` 는 맞음. `#scrollbar_hit_bottom` 은 예상과 다름. 내용 크기 0 에서 비율 1.0 으로 참을 쓰는 길이 있다(NB-640) |
| ka5r-2 down1, end | 끝에서 참, 참 (NB-779) | 트랙 아래쪽을 한 번 눌러 바로 끝에 감(`ka5w0` y 8 에서 -710 client px). 초록과 하늘 | 맞음. 가운데 위치의 값은 재지 못했다 |
| ka5r-2 up1, top | 맨 위로 되돌리면 `#scrolled_to_end` 거짓, `#scrollbar_hit_bottom` 참 그대로 (NB-640) | 트랙 위쪽을 한 번 눌러 맨 위로(`ka5w0` y 8). 빨강과 하늘 | 맞음. 같은 위치의 still 은 초록이었다 |
| ka5r-3 lay14-cell | 인벤토리를 두 번 열어도 종료 없음 (NB-642, 771, 772) | 새로 켠 게임에서 첫 인벤토리 열기 직후 프레임이 멈춤. 화면 세 장이 바이트까지 같고, UI 스레드가 3초 안에 프레임을 돌리지 않음. 프로세스는 2분 넘게 남아 있으나 응답 없음, CPU 시간은 8초에 0.7초만 늘어남. 스레드 스택에서 메인 스레드는 `(#stack / 64.0)` 의 문자열 나누기 반복 안에 있음 | 예상과 다름. 예상할 때 빠뜨린 단계: `#inventory_stack_count` 는 문자열이고 문자열 나누기 수는 끝나지 않는다 (NB-736, EXP-49). 크기 바인딩과 앵커는 원인이 아니다 |
| ka5r-4 lay14-two-terms | `[20, 8]` 에 `#size_binding_x` 0.5 는 부모 폭 100 의 절반 (NB-771) | 200x32 client px (50x8 GUI) | 맞음 |
| ka5r-4 ka5n_fill | `[20, "default"]` 에 같은 바인딩을 걸면 인벤토리를 열 때 종료 (NB-642) | 인벤토리를 열자 종료. 이벤트 로그 예외 0xc0000005, 모듈 오프셋 0x5ea1853 (0x145ea1853) | 맞음. 예상한 읽기 명령의 주소와 같다 |
| ka5r-10 lay14-no-anchor-quiet | ka5r-3 에서 `use_anchored_offset` 을 뺀 구성, 식은 `(#stack / 64.0)` 그대로. 화면을 찍기 전에 `ui_tree`, `ui_screen` 을 부르지 않아도 멈춤 (NB-736) | 새로 켠 게임에서 1회. 첫 인벤토리 열기 뒤 찍은 `open1.png`, `open1b.png`, `closed.png` 가 인벤토리 없는 HUD 로 바이트까지 같음. 그 뒤 부른 `ui_screen` 은 화면을 잡지 못했고 `ui_tree` 는 UI 스레드가 3초 안에 프레임을 돌리지 않아 실패. 프로세스 응답 없음 | 맞음. UI 를 읽는 호출과 앵커는 멈춤의 원인이 아니다. 주입된 DLL 은 올라와 있었으므로 DLL 없는 결과는 아니다. 스택은 읽지 않았다 |
| ka5r-11 lay14-safe-expr | ka5r-3 과 같은 구성에서 식만 `((#stack - 0) * .015625)`. 멈추지 않고, 개수 32, 64, 16 의 폭은 칸 폭 18 의 9, 18, 4.5 GUI (NB-736, 771) | 새로 켠 게임에서 1회. 인벤토리가 열리고 닫힘. 폭 36, 72, 18 client px (9, 18, 4.5 GUI), `clips_children` 을 켠 `ka5g_clip` 과 끈 `ka5g_open` 이 같음 | 맞음. ka5r-3 의 멈춤은 세 요소의 조합이 아니라 문자열 나누기 때문이다 |
| ka5r-5, ka5r-6 lay70-flush | 속성을 준 쪽(5)만 인벤토리가 남으면 차원 이동이 비우기를 부르는 것 (NB-641) | 네더로 옮길 때 둘 다 인벤토리가 닫히고 로딩 화면, HUD 순서. 돌아올 때 ka5r-5 는 인벤토리가 열리지 않아 비교하지 못함 | 차이 없음. 이 길은 비우기가 아니거나 모두 닫는 모드다 |

## 순환 크기, 자기 참조 반복, 템플릿 grid 자식, 스크롤 위치, 크기 바인딩 종료 jui70-ka6 (2026-12-12)

kit 은 `golden-measure/cases/ka6-1.mjs` .. `ka6-6.mjs`, 예상은 같은 이름의 `.expect.md` 다. 클라이언트 1920x1009, GUI 480x253, 배율 4. 여섯 개 모두 새로 켠 게임에서 1회.

| 사례 | 코드 예상 (NB) | 결과 | 판정 |
| --- | --- | --- | --- |
| ka6-1 bnd30-count, 값 | 자기 참조 둘 이상이면 20 을 넘어 끝 값, 하나면 20 (NB-645) | `(#c + (#c < 100))` 100, `(#u + 1)` 20, 타이틀 길이 3, 4, 5, 17, 19, 40, 100 모두 맞음 | 맞음 |
| ka6-1 bnd30-count, 오류 줄 | `#ka6c` 33줄, `#ka6u` 1줄, 길이 19 는 4줄 | 33줄, 1줄. 길이 3, 5 는 0줄, 17 과 19 는 2줄, 40 은 14줄, 100 은 44줄. 모두 같은 초 | 33 과 1 은 맞음. 길이 19 의 줄 수는 예상과 다름(구독 순서를 흉내 낸 계산의 차이) |
| ka6-1 lay46-static | 처음부터 순환인 부모와 `%` 자식 폭 0, 고정 형제 40x10, 오른쪽 앵커 형제 X 0 (NB-644) | 같음. 오류 줄에 `ka6p_s`, `ka6p_half`, `ka6p_right` | 맞음 |
| ka6-1 lay46-runtime, 순환이 생길 때 | 부모 60, 자식 40 이 그대로 남음 (NB-644) | 같음. 오류 줄은 `ka6q_move` 만 적음 | 맞음 |
| ka6-1 lay46-runtime, 순환을 없앨 때 | 자식 px 50, 부모 70 | 자식 50, 부모 60 그대로 | 부모는 예상과 다름. 다시 읽어 설명함: 풀리지 못한 규칙은 의존 규칙을 다시 고를 때 빠진다(NB-644) |
| ka6-1 lay80-own-child | 템플릿 grid 의 선언 자식은 지워지고 템플릿 칸 둘 | 선언 자식이 첫 칸 자리에 그려지고 템플릿 칸은 둘째 자리에 하나 | 예상과 다름. 다시 읽어 설명함: grid 파서가 비우는 때는 `controls` 자식이 붙기 전이다(07 NB-324) |
| ka6-1 lay79-force | view 바인딩으로 `#force_scroll_to_end` 에 참을 쓰면 끝으로 감. `#scrolled_to_end` 참, `#scrollbar_hit_bottom` 참. 내용이 80 으로 늘어도 둘 다 참 (NB-779, 640) | 내용(50, 뷰 20) 위쪽이 client y 223 에서 104 로 30 GUI 올라감. 초록과 자홍에서 초록과 하늘로. 내용 80 에서 위치와 값 그대로 | 맞음 |
| ka6-2 중간 위치 | 트랙을 누른 자리에 비례하는 위치, 중간에서 `#scrolled_to_end` 거짓, 끝에 닿은 적 없어도 `#scrollbar_hit_bottom` 은 처음 값 참 (NB-640, 779) | `ka6w0` client y: 처음 8, 누른 y 127 에서 -347, 180 에서 -558, 끝 -710, 다시 127 에서 -347, 맨 위 8. 중간 셋과 되돌린 맨 위는 빨강, 처음과 끝은 초록. 내내 하늘 | 맞음 |
| ka6-3 `[20, "fill"]` 에 `#size_binding_x` | 인벤토리를 열 때 종료, 0x145ea1853 (NB-642) | 0xc0000005, 모듈 오프셋 0x5ea1853. HUD 의 `[20, 8]` 은 50x8 | 맞음 |
| ka6-4 `["default", 20]` 에 `#size_binding_y` | 종료, 0x145ea1937 | 0xc0000005, 0x5ea105b. HUD 의 `[20, 8]` 은 20x10 (부모 높이 20 의 0.5) | 종료는 맞음. 주소는 ka6-6 과 바뀐 예상 표의 잘못이고, 해시 비교를 다시 읽은 갈래(NB-642)와 맞음 |
| ka6-5 `[20, "default"]` 에 `#size_binding_x_absolute` | 종료, 0x145ea15ad | 0xc0000005, 0x5ea15ad. HUD 의 값 30 은 30x8 | 맞음 |
| ka6-6 `["default", 20]` 에 `#size_binding_y_absolute` | 종료, 0x145ea105b | 0xc0000005, 0x5ea1937. HUD 의 값 12 는 20x12 | 종료는 맞음. 주소는 ka6-4 와 바뀐 예상 표의 잘못 |

## 식과 % 토큰 jui70-exp (2026-12-11)

코드에서 계산한 예상과 비교했다. 게임 언어는 ko_KR 이다. 13건 모두 코드로 설명된다 (range 2 는 처음 예상이 NB-737 을 빠뜨렸다).

| 사례 | 식 또는 text | 코드 예상 | 결과 | 판정 |
| --- | --- | --- | --- | --- |
| paren-drop 0 | `('x' + (('a' + ('b')) + 'c'))` | `abc` | `abc` | 맞음. `'x' +` 가 버려진다 (NB-722) |
| paren-drop 1 | `('x' + ('a' + ('b') + 'c'))` | `xabc` | `xabc` | 맞음 |
| paren-drop 2 | `('x' + (('a' + ('b'))) + 'c')` | `xabc` | `xabc` | 맞음. `)))` 는 둘을 닫는다 |
| range 0 | `('R' + (((6 - 0) > 5) and ((6 - 0) < 17)))` | `Rtrue` | `Rtrue` | 맞음 |
| range 1 | `('R' + ((5 < (6 - 0)) and ((6 - 0) < 7)))` | 빈 글, `expected a string.` 경고 | 같음 | 맞음 (NB-722, NB-405) |
| range 2 | `('n' + ('' + ((-1 + ((1 > 0) * 2)) * 5)))` | `9` | 빈 글, `expected a string.` 경고 | 코드와 맞음. 예상할 때 빠뜨린 단계: `'' + 9` 가 만든 글자 `9` 를 분류 함수가 다시 정수 9 로 바꾼다 (NB-737, NB-722 대조표) |
| file48 0 | `__rawtext` 가 있는 `$raw` | `(1 + 2)` | `(1 + 2)` | 맞음 |
| file48 1 | `__rawtext` 없는 `$noraw` | 빈 글, 경고 | 같음 | 맞음 (FILE-48) |
| file48 2 | `(1 + 2)` | 빈 글, 경고 | 같음 | 맞음 (NB-405) |
| file48 3 | `('%.3s' * 'abcdef')` | `abc` | `abc` | 맞음 |
| txt17 | `50%`, `%%`, `a%b c`, localize false 인 `50%` | `50`, `%`, `ab c`, `50%` | 같음 | 맞음 (NB-547) |
| txt17 | `%gui.done!`, `gui.done` | 번역 + `!`, 번역 | `완료!`, `완료` | 맞음 |

경고는 월드에 들어갈 때와 `ui_reload` 때 4줄씩 나왔다 (range 1, 2와 file48 1, 2).

## 그리기 순서와 클립 jui70-draw (2026-12-11)

9건 모두 코드 예상과 맞았다. 사례마다 root `layer` 를 달리 주어 사례끼리 묶음이 섞이지 않게 했다.

| 사례 | 구성 (같은 layer, 이 순서) | 결과 | 판정 |
| --- | --- | --- | --- |
| lay55-cover | label `AAAA`, 빨강 image 전체, label `CCCC` | 빨강 띠만 보이고 글 둘 다 가려짐 | 맞음. `CCCC` 가 첫 글자 묶음에 합쳐져 빨강 묶음보다 먼저 그려진다 (NB-773, NB-774) |
| lay55-cover-color | 위와 같고 `CCCC` 노랑 | 빨강 띠만 | 맞음. 글자 묶음 키에 색이 없다 |
| lay55-layer-up | `CCCC` 만 layer 1 | `CCCC` 보임, `AAAA` 가려짐 | 맞음 |
| lay55-early-bg | `AAAA` 앞에 같은 텍스처, 같은 색 4 x 4 빨강 | `AAAA`, `CCCC` 둘 다 보임 | 맞음. 큰 빨강이 앞서 만든 빨강 묶음에 합쳐진다 |
| nb611-layer-sum | 패널 layer 10 안 빨강 0, 패널 5 안 초록 4 또는 6 | 왼쪽 빨강 위, 오른쪽 초록 위 | 맞음. layer 는 부모 값에 누적된다 (NB-611) |
| nb773-same-key | 같은 자리 빨강, 초록, 빨강 | 초록이 위 | 맞음. 마지막 빨강이 첫 빨강 묶음에 합쳐진다 |
| clip-nest | 40 x 40 클립 안 20 x 20 클립, 안쪽을 바깥 밖으로 걸침 | 겹친 8 x 8 만 칠해짐 | 맞음. 조상 클립과 교차한다 (NB-965) |
| clip-offset | 40 x 40 클립, `clip_offset [10, 0]` | 보이는 폭 20 (왼쪽, 오른쪽 모두 10 씩 안으로) | 맞음 (NB-965) |
| label-color-anim | label 에 color 애니메이션 | 흰색 그대로 | 맞음. label 에는 쓸 곳이 없어 바로 끝난다 (NB-609) |

## 픽셀 반올림과 우선순위 jui70-pix (2026-12-11)

10건 모두 화면 픽셀 단위까지 코드 예상과 맞았다. 화면 px 는 GUI x 4 이다.

| 사례 | 구성 | 코드 예상 (화면 열) | 결과 |
| --- | --- | --- | --- |
| p2-negative-x | 10 x 4, GUI x -0.3 | 0..38 | 0..38 (NB-661: 왼쪽 위는 버림, 크기는 올림) |
| p1-frac-edges A | offset 10.3, 폭 33.3 | 49..182 | 49..182 |
| p1-frac-edges D | offset 10.9, 폭 33.2 | 51..183 | 51..183 |
| s6-frac-left | offset 0.3, 20.5, 40.7, 61.5 | 9..48, 90..129, 170..209, 254..293 | 같음 |
| p3-clip-right | 클립 offset 10.3, 폭 33.3 | 49..181 | 49..181 (NB-662: 클립은 위치와 크기 모두 버림) |
| lay03-pct-xy | `25%x`, `50%y`, `25%X`, `25%` | 40 x 10, 6 x 12, 40 x 10, 40 x 5 | 같음 (NB-302) |
| p9-priority | use_priority, 합 150 > 100 | 초록, 노랑만 | 같음 (NB-669) |
| p10-show-hidden | 넘칠 때와 넘치지 않을 때 | 넘치면 show_when_controls_are_hidden 자식 보임, 아니면 숨김 | 같음 (NB-669) |
| p12-orient-none | orientation none, 자식 셋 | 첫 자식만 | 같음 (NB-670) |
| p13-size-bind | `#size_binding_x` 0.5, Y `100% - 20px` | 50 x 30 | 같음. Y 의 px 항이 사라진다 (NB-771) |
| p14-anchored | use_anchored_offset, right_middle, 0.1 | 오른쪽에서 10 안쪽 | 같음 (NB-772) |

## grid jui70-grid (2026-12-11)

5건 모두 맞았다.

| 사례 | 결과 | 판정 |
| --- | --- | --- |
| p4-grid-step | 셀 x 2, 27, 52, 77. size 없는 템플릿은 25 폭으로 이어짐 | 맞음 (NB-666) |
| p5-grid-default | size 없는 grid 80 폭, `100%c + 10px` 도 80 | 맞음 (NB-667) |
| p6-grid-rescale | 첫 열 x 7, 행 y 0 과 20 | 맞음. 15 문서 제안의 행 0, 10 이 아니라 NB-666 식의 0, 20 (NB-668) |
| p7-grid-fill-dir | fill_direction vertical 인데 셋 모두 같은 행 (x 232, 272, 312) | 맞음. 템플릿 셀은 행 먼저 (NB-665) |
| p8-grid-template-pos | 템플릿의 grid_position 무시 | 맞음 (NB-665) |

## 애니메이션 jui70-anim (2026-12-11)

판정할 수 있는 8건 중 7건이 처음 예상과 맞았고, 나머지 1건은 코드를 다시 읽어 설명했다 (NB-974). 스크린숏 한 장이라 flip_book 반복 여부는 판정하지 않았다.

| 사례 | 결과 | 판정 |
| --- | --- | --- |
| ani26-next | looping, resettable 모두 false 인 쪽만 next 로 넘어가 사라짐 | 맞음 (ANI-26, NB-610) |
| ani19-scale | scale_from_starting_alpha true 는 회색 (0.5), false 는 흰색 | 맞음 (ANI-19, NB-609) |
| ani19-ignored | `activated: false`, `start_event` 둘 다 무시되어 재생되고 사라짐 | 맞음. 다만 로그에 `Unknown properties found in def[...]` 와 `- Unknown property [activated]` 경고가 나온다 (아래) |
| ani-destroy | 형제 이름은 아무것도 지우지 않고, 부모 이름은 부모째 지움 | 맞음 (NB-606) |
| ani-next-event | next 가 있는 애니메이션은 end_event 를 내지 않음 (빨강 보임) | 맞음 |
| ani-next-event | next 로 넘어간 둘째 애니메이션의 end_event 로 사라져야 할 초록이 보임 | 처음 예상과 다름, 다시 읽은 코드와 맞음. `end_event` 는 화면 컨트롤러로만 가고 `play_event` 는 다른 종류의 이벤트만 받으므로, 팩의 `end_event` 로 형제 애니메이션을 시작할 수 없다 (NB-974) |
| ani-easing-name | 세 상자가 같은 x, 같은 y 에 겹쳐 맨 위 청록만 보임 | 맞음. 모르는 easing 은 linear 이고, offset 애니메이션은 정적 offset 을 통째로 대체한다 (NB-602, NB-604) |
| propagate-alpha | 바깥 true 안 false: 0.5, 둘 다 false: 1, 둘 다 true: 0.25 | NB-964 읽기와 맞음. propagate_alpha 는 자기 alpha 를 넘길지만 정하고 조상 값은 잇는다 |

```
Unknown properties found in def[fade_activated] from namespace[jui70_animdef]
- Unknown property [activated]
```

## HUD 타이틀 사슬 jui70-hudtitle (2026-12-12)

`20-screens-hosts.md` 의 c-hud-title-two. 팩이 `hud_title_text` 와 `hud_title_text/title_frame/title_background` 의 `alpha` 를 1.0 으로 덮는다. 테스트 월드의 치트를 켜고(`commandsEnabled`, `cheatsEnabled`), `/title @s times 5 20 5` 뒤에 명령을 보냈다. 각 경우 0.5 초 뒤와 5.5 초 뒤에 찍었다.

| 경우 | 코드 예상 (NB-914) | 0.5 초 | 5.5 초 | 판정 |
| --- | --- | --- | --- | --- |
| `title AAAA` 만 | 페이드가 지나도 남음 | 배경과 함께 보임 | 남음 | 맞음 (NB-914) |
| 이어서 `subtitle BBBB` 다음 `title CCCC` | 끝나면 사라짐 | `CCCC` 만 보이고 `subtitle` label 폭 0 | 남음 | 다름. 부제가 그려지지 않았다 |

둘째 경우는 NB-914 를 다시 읽어 설명했다. 타이틀이 떠 있다고 기록된 동안(+0xec7 = 1) 따로 온 부제는 그 타이틀에 붙고 대기 글에서 지워진다. 덮기 팩에서는 끝 알림이 오지 않아 이 값이 1 로 남는다. 그래서 CCCC 는 빈 부제로 요청되었고, 부제 destroy 사슬도 돌지 않았다.

이어서 월드를 새로 열고 C 가 제안한 순서로 쟀다(같은 팩, 단계 사이 `/title @s clear`). 네 단계 모두 코드 예상과 맞았다.

| 단계 | 명령 | 코드 예상 | 0.5 초 | 5.5 초 |
| --- | --- | --- | --- | --- |
| 1 | subtitle BBBB, title CCCC | 둘 다 보이고 부제 사슬이 지운다 | title, subtitle 48 x 20 | `hud_title_text_area` 자식 없음 |
| 2 | clear, title AAAA | 남는다 | title, subtitle 폭 0 | 남음 |
| 3 | clear | 지운다 | 자식 없음 | |
| 4 | subtitle DDDD, title EEEE | +0xec7 이 1 로 남아 부제 폭 0, 남는다 | title, subtitle 폭 0 | 남음 |

처음 실행은 무효다. kit.mjs 가 extraFiles 의 `ui/hud_screen.json` 을 kit 를 끼우는 같은 이름 파일로 덮어써서 alpha 덮기가 팩에 없었다(바닐라 조건에서 둘 다 사라짐). kit.mjs 를 고쳐 두 내용을 한 파일에 합친 뒤 다시 쟀고, 위 표는 그 결과다. 둘째 경우는 첫 타이틀이 남아 있는 상태에서 이어 보낸 것이다.

## 빈 곳 규칙 확인 jui70-k2 (2026-12-12)

노트 15, 16, 18, 20 의 실측 제안을 한 kit 로 모았다. 10건 중 7건이 처음 예상과 맞았다. t-dhash 는 코드를 다시 읽어 설명했고, 나머지 2건은 측정 도구가 읽지 못한 것이었다.

| 사례 | 코드 예상 | 결과 | 판정 |
| --- | --- | --- | --- |
| lay51-cycle | `unsolvable` 줄, c1 과 c2 가 풀리지 않음 | `JSON UI unsolvable layout rule set for controls: 'row', 'c1', 'c2'`, c1 과 c2 폭 0 | 맞음 (NB-949) |
| lay51-panel | 두 열 높이 10, panel 높이 10 | 같음 | 맞음 |
| lay54-empty | 자식 없는 `100%c + 8px` panel 높이 8 | ui_tree 에서 `unpositioned`. 다음 칸은 높이 40 px(GUI 10, 바깥 panel)만큼 내려 놓였다 | 판정 못 함. 그리는 자손이 없는 panel 은 절대 위치 캐시 비트(+0x18 bit 0x01)가 켜진 채 남아 ui_tree 가 `unpositioned` 로 적는다(NB-660). image 로 바꾼 `lay54-empty-img` (jui70-k3) 는 100 x 8 로 코드 예상과 맞았다 (NB-304, NB-671) |
| lay54-two | 높이 28 | 28 | 맞음 |
| t-dhash | `##abc` 는 빈 글, bag 의 `##abc` 는 `ok`, `§r#abc` 는 `#abc` | `##abc`, `##abc`, `#abc` | 처음 예상과 다름, 다시 읽어 설명함. 그릴 글은 0x145e25950 이 만들고, `##` 로 시작하면 bag 을 보지 않고 글 전체를 그대로 쓴다 (NB-942) |
| c-colidx-image | 초록 둘 다 보임, `ci_out` 만 경고 | 초록 둘 다 보임. 원본 콘텐츠 로그에 `Unknown properties found in def[ci_out]` 과 `- Unknown property [collection_index]` 가 있다. `ci_pan` 은 `unpositioned` | 맞음 (NB-906). 경고는 여러 줄 항목이라 측정 도구가 첫 줄만 모았던 것이다. `ci_pan` 은 lay54-empty 와 같은 이유 |
| c-bag-plain | bag 의 size, offset, alpha 무시 | 20 x 8, (0, 0), 불투명 | 맞음 (NB-915) |
| c-bag-target-names | 같음 | 같음 | 맞음 |
| c-bag-view-alpha | alpha 0.2 | 하늘색 위 (140, 213, 213), 0.2 섞임과 같다 | 맞음 |
| c-static-slider | 화면이 열리고 assert 없음 | 초록이 보이고 assert 줄 없음 | 맞음 (NB-916) |

## lang 키 글의 번역 jui70-t3d (2026-12-11)

`12-text.md` 의 kit T3d. 게임 언어는 바꾸지 않고 한국어(ko_KR)로 쟀다. ko_KR 에서 `gui.done` 은 `완료` 다. 4건 모두 코드 예상과 맞았다.

| 사례 | 코드 예상 | 결과 (label rect, GUI px) | 판정 |
| --- | --- | --- | --- |
| nb956-static-key | 번역 | `완료` 14 x 10 | 맞음 (NB-546) |
| nb956-static-key-nolocalize | `gui.done` | `gui.done` 40 x 10 | 맞음 |
| nb956-bag-key | 번역 | `완료` 14 x 10 | 맞음. bag 으로 들어온 글도 같은 경로로 번역된다 |
| nb956-bag-key-nolocalize | `gui.done` | `gui.done` 40 x 10 | 맞음 |

TXT-11 의 "bare 번역 키는 번역되지 않음" 은 이 label 경로에서는 나오지 않았다. 서버 폼이 label 에 글을 넘기기 전에 바꾸는지는 이 kit 로 가리지 못한다.

## 클립, 정렬, 색 jui70-e (2026-12-11)

`23-render-core.md` 의 그리기 둘째 키트. 9건 중 7건이 처음 예상과 맞았고, 나머지 2건은 코드를 다시 읽어 설명했다. 열은 루트 왼쪽에서 센 화면 픽셀이다.

| 사례 | 구성 | 코드 예상 | 결과 | 판정 |
| --- | --- | --- | --- | --- |
| e1 a | clips_children, offset 10.2, 폭 33.3 | 41..173 (스텐실, 실수 가장자리) | 40..172 | 처음 예상과 다름, 다시 읽어 설명함. 이 클라이언트는 셰이더 클립 길(NB-978)을 타고, 결과는 x = 버림(L), 폭 = 버림(R - L) 이다 |
| e1 b | 같은 것, 안쪽에 enable_scissor_test | 40..172 | 40..172 | 맞음 (NB-662) |
| e2 | image color 네 번째 값 0, 그리고 alpha 0.5 | 불투명 빨강, 반투명 빨강 | 같음 | 맞음 (NB-984) |
| e3 | label color 네 번째 값 0 | 흰색 불투명 | 같음 | 맞음 (NB-983) |
| e4 | `AAAA` 폭 100, right | 잉크 304..395 | 304..395 | 맞음 (NB-981, NB-982) |
| e5 | `AAA` 폭 101, center | 잉크 시작 166 | 166 | 맞음 (NB-981) |
| e6 | gradient 와 image, offset 10.3, 폭 20.3 | gradient 41..121, image 41..122 | 같음 | 맞음 (NB-979) |
| e7 | nineslice image 와 보통 image | nineslice 41..121, 보통 41..122 | 둘 다 41..122 | 처음 예상과 다름, 다시 읽어 설명함. image 그리기는 길을 고르기 전에 바깥 사각형을 먼저 맞추므로 nineslice 도 같은 열이 된다 (NB-979, NB-661) |
| e8 | 빨강 (1, 0.2, 0.2) grayscale | 회색 112 | 112 | 맞음 (NB-986) |
| e9 | `enabled: false`, locked_color 빨강, locked_alpha 0.5 | 반투명 빨강 | (127, 25, 25) | 맞음. `enabled: false` 만으로 잠긴 색이 쓰인다 (NB-983) |

## 측정기, 글꼴 별칭, 수 값 jui70-t3c (2026-12-11)

`12-text.md` 의 kit T3c. 10건 중 9건이 코드 예상과 맞았다.

| 사례 | 구성 | 코드 예상 | 결과 | 판정 |
| --- | --- | --- | --- | --- |
| nb931-width3 | `A`, size [3, 10] | 그리지 않음 (폭 < 공백 4) | 그리지 않음 | 맞음 (NB-931) |
| nb931-height7 | `A`, size [20, 7] | 그리지 않음 (높이 < 8) | 그리지 않음 | 맞음 |
| nb931-height8 | `A`, size [20, 8] | 보임 | 보임 | 맞음 |
| nb934-ellipsis-4 | `AAAA AAAA`, size [30, 10] | `AAA...` | `AAAA...` | 처음 예상과 다름, 다시 읽어 설명함. 처음 지우는 바이트는 줄 끝 `\n` 이고, 글자는 `...` 가 폭을 넘을 때만 지운다. 24 + 6 = 30 이 들어가 글자를 지우지 않는다 (NB-934) |
| nb934-ellipsis-5 | `AAAAA AAAAA`, size [30, 10] | `AAAA...` | `AAAA...` | 맞음 (NB-934) |
| nb935-alias-missing | font_type `NoSuchFont` | 기본 글꼴 24 x 10 | 기본 글꼴 `AAAA` | 맞음 (NB-935) |
| nb935-minecraftseven | font_type `MinecraftSeven` | 기본 글꼴로 그림 | 기본 글꼴 `AAAA` | 맞음. 예전 실측(TXT-03)의 "아무것도 그리지 않음"은 1.26.70.3 에서 나오지 않았다 |
| nb935-minecraftten | font_type `MinecraftTen` | 다른 글꼴 | 다른 글꼴, label 23 x 11.75 | 맞음 (대조) |
| nb936-bag-int | text `#v`, property_bag `#v` 5 | 그리지 않음 | 그리지 않음 | 맞음 (NB-936) |
| nb936-bag-string | 같은 것, `"5"` | `5` | `5` | 맞음 |

이 실행에서는 콘텐츠 로그 파일이 새로 생기지 않았다. 별칭이 없는 두 사례에서 `Could not find font alias` 줄은 콘텐츠 로그에 남지 않는다.

## 컬렉션과 팩토리 jui70-col (2026-12-11)

호스트 stack_panel 에 view 바인딩으로 `#collection_length` 를 넣고 셀 수를 셌다. 판정한 14건 중 10건이 처음 예상과 맞았고, 나머지 4건은 코드를 다시 읽어 설명했다 (NB-907). 채팅과 `/title` 이 필요한 두 사례는 명령을 보내지 않아 판정하지 않았다.

| 사례 | 값 또는 구성 | 코드 예상 | 결과 | 판정 |
| --- | --- | --- | --- | --- |
| col27 B | `true` | 0 | 1 | 다름 |
| col27 R | `3.0` | 0 | 1 | 다름 |
| col27 S | `"3"` | 0 | 1 | 다름 |
| col27 M1 | `-1` | 0 | 1 | 다름 |
| col27 I | `3` | 3 | 3 | 맞음 |
| col27 AN | `["a","a","a"]` | 3 | 3 | 맞음 |
| col27 AX | `["a","zz","a"]`, control_ids {a} | 2 | 2 | 맞음. 예상한 `zz was not found` 로그는 이번 실행에서 로그 파일이 새로 생기지 않아 확인하지 못했다 |
| col27 II | `3`, control_ids {a} | 0 | 0 | 맞음 |
| col16 M2 | 길이 3, max_children_size 2 | 2 | 2 | 맞음 (COL-16) |
| col16 M0 | 같은 것, max 0 | 3 | 3 | 맞음. 0 은 한도 없음 |
| col16 BK | 선언 빨강, 초록, 배열 길이 3, max 2 | 초록, 회색 | 같음 | 맞음. 선언 자식도 수에 들고 넘치면 첫 자식을 지운다 |
| col16 FR | 같은 것, insert_location front | 회색, 빨강 | 같음 | 맞음 |
| declared N | control_name, 선언 빨강, 길이 3 | 회색 3 | 같음 | 맞음 (NB-760) |
| declared D | control_ids, 선언 빨강, 길이 3 | 빨강, 회색 2 | 같음 | 맞음 (NB-764) |

정수가 아닌 값 넷은 모두 셀 1개가 되었다. 코드를 다시 읽어 설명했다: 정수가 아닌 `#collection_length` 는 빈 문자열 하나짜리 목록이 되고, 팩토리는 목록 길이 1 로 셀 하나를 만든다 (NB-907). 처음 읽은 "이전 길이를 유지한다"는 틀렸다.

## 유니코드 글자 폭 jui70-txtuni (2026-12-11)

10건 모두 `ui_tree` 의 label 크기가 코드 예상과 맞았다 (GUI 폭 x 높이).

| 사례 | 글 | 결과 | 근거 |
| --- | --- | --- | --- |
| u-cjk1, u-cjk2 | U+4E00 하나, 둘 | 8, 16 | NB-541 한자 최소 8 |
| u-jamo1, u-jamo2 | U+3131 하나, 둘 | 7, 13 | 6.5 를 더한 뒤 올림 |
| u-kana | U+3042 | 7 | 6.5 |
| u-choseong | U+1100 | 9 | 고정 9.0 범위 |
| u-snowman | U+2603 | 9 | 16 x 0.5 + 1 |
| u-aa-cjk | `AA` + U+4E00 | 16 | 유니코드가 섞인 줄의 A 는 4.0 |
| u-bold-cjk | `§lA` + U+4E00 | 14 | 굵게 +1 이 유니코드 글자에도 붙는다 |
| u-hangul-15 | U+AC00, font_scale_factor 1.5 | 11 x 15 | 7 x 1.5 올림 (NB-542) |

## 이미지 jui70-img1, jui70-img2 (2026-12-11)

12건 중 7건이 처음 예상과 맞았고, 다른 3건은 코드를 다시 읽어 설명했다. i11 의 bilinear 는 아직 설명하지 못했다. i4 는 기록만 하고, i8-clip 은 팩 오류 알림 창에 가려 판정하지 못했다.

| 사례 | 결과 | 판정 |
| --- | --- | --- |
| i1-keep-ratio | 기본값과 keep_ratio true 는 가운데 69.8 폭, false 는 전체 | 맞음. keep_ratio 기본은 켜짐 (NB-568) |
| i2-white-case | `White` 는 120 전체, `white` 는 8 x 8 정사각, `White` + keep_ratio false 는 전체, `white` + false 는 검은 테두리 안쪽만 빨강 | 처음 예상과 다름, 다시 읽어 설명함. `White` 는 2 x 2 흰 텍스처에 nineslice 1 이 붙어 keep_ratio 를 무시하고, `white` 는 검은 2 px 테두리가 있는 15 x 15 텍스처다 (NB-910) |
| i3-uv-units | uv, uv_size 가 텍셀 단위로 하트의 왼쪽, 오른쪽 4 열을 고름 | 맞음 (NB-567) |
| i4-uv-size-default | uv [3,3] 에서 텍스처 밖은 투명 | 기록 |
| i5-nineslice-scale | dialog_background_opaque 테두리가 약 1 GUI 두께 | 코드와 맞음. nineslice 는 4 GUI 이고, 그 안의 검은 외곽선이 텍스처 1 px 이라 1 GUI 로 보인다 (NB-572, NB-911) |
| i6-nineslice-prop | 하트가 60 x 30 전체로 늘어남 | 맞음 (NB-572) |
| i7-tiled | true, "x", "y", tiled_scale 모두 예상한 반복 방향 | 맞음 |
| i10-ratio-default | default_size_scales_to_ratio 로 폭 116 | 맞음 (NB-574) |
| i11-gray-bilinear | grayscale 은 무채색, bilinear 는 이 배율에서 눈에 띄는 차이가 없음 | grayscale 맞음. bilinear 는 재질 이름만 바꾸며, 샘플러가 실제로 바뀌는지는 확인하지 못했다 (NB-913) |
| i12-gradient | 기본 세로, `horizontal` 가로, `Horizontal` 세로 | 맞음. 방향 이름은 대소문자를 가린다 |
| i13-missing-texture | 기본은 자홍, 검정 바둑판. allow_debug_missing_texture false 는 자홍 단색 | 처음 예상과 다름, 다시 읽어 설명함. false 는 첫 프레임만 건너뛰고, 크기 역수가 0 으로 남아 한 텍셀이 늘어나 자홍 단색이 된다 (NB-912) |

## 진행 막대 예제 jui70-kg1 (2026-12-12)

`docs/json-ui/images-and-animation.mdx`의 예 3을 `textures/blocks/emerald_block` 100 x 8 막대로 그렸다. `#percent`는 막대의 `property_bag`에 두었고, 바인딩은 `((100 - #percent) * .01)`, `clip_direction`은 `left`다. 폭은 GUI 배율 4의 화면 사진에서 읽었고 막대 전체는 400 px다. 이 실행의 콘텐츠 로그 파일은 생기지 않아 로그는 확인하지 못했다.

| `#percent` | `keep_ratio` | 결과 | 판정 |
| --- | --- | --- | --- |
| 0 | false | 아무것도 그리지 않음 | 맞음 (ANI-48) |
| 25 | false | 왼쪽 100 px | 맞음 |
| 75 | false | 왼쪽 300 px | 맞음 |
| 100 | false | 400 px 전체 | 맞음 (ANI-50) |
| 100 | true | 가운데 32 px 정사각형 하나 | 맞음 (ANI-50) |

같은 kit로 월드 입장 때의 `%multiplayer.packErrors` 문장(MOD-27)도 쟀다. 개발 팩 폴더의 시험 팩 281개를 옮겨 가며 매번 새로 켠 게임으로 들어갔다. 이 팩들은 월드에 켜지 않은 것이다.

| 폴더에 둔 시험 팩 | 문장 |
| --- | --- |
| 전부 | 나옴 |
| 없음 | 나오지 않음 |
| 모듈 종류가 `app_script`인 동작 팩 하나 | 나옴 |
| 그 팩만 뺀 280개 | 나옴. 원인 팩이 더 있다 |

## 팩 없는 서버 폼과 창 크기 jui70-ki1 (2026-12-12)

폼 화면을 고치지 않은 팩으로 로컬 월드에 들어갔다. 옵션 `gfx_guiscale_offset`은 0이다. 창은 게임 중에 위에서 아래 순서로 바꿨고 마지막에 처음 크기로 되돌렸다.

| 항목 | 결과 | 판정 |
| --- | --- | --- |
| 제목 `§c§h§6§rKI1 shop`, 안내문 본문 (HOST-39) | 제목은 `KI1 shop`만, 안내문은 본문에 보임. 버튼 글의 머리말 `stack#05dur#00`도 그대로 보임 | 맞음 |
| 데이터 전용 둘째 버튼 (HOST-39) | `selection` 1, 폼 닫힘 | 맞음 |

| 창 (화소) | GUI | 배율 | 식의 GUI (LAY-78) |
| --- | --- | --- | --- |
| 1920 x 1009 (시작) | 480 x 253 | 4 | 480 x 253 |
| 1280 x 720 | 640 x 360 | 2 | 640 x 360 |
| 1128 x 750 | 376 x 250 | 3 | 376 x 250 |
| 1100 x 740 | 551 x 371 | 2 | 550 x 370. 앞 배율 3의 배수로 올리면 551 x 371 |
| 752 x 500 | 376 x 250 | 2 | 376 x 250 |
| 740 x 490 | 740 x 490 | 1 | 740 x 490 |
| 600 x 400 | 600 x 400 | 1 | 600 x 400 |
| 1920 x 1009 (되돌림) | 480 x 252 | 4 | 480 x 253. 앞 배율 1의 배수로 올리면 480 x 252 |

## 셀 크기와 폼 여는 시간 jui70-kl-1, kl-2 (2026-12-12)

`server_form.main_screen_content`에 `server_form_factory` 호스트를 하나 더 넣고, 그 안의 세로 스택이 `form_buttons`마다 셀 하나를 만들게 했다. 셀은 panel 하나와 1 x 1 이미지들이다. kl-1은 셀당 컨트롤 300개, kl-2는 10개다. 바닐라 폼의 버튼도 함께 만들어지므로 시간에는 그 비용이 들어 있다. 로컬 월드에서 ActionForm을 열며 PresentMon 2.6.0으로 프레임 시간을 9초씩 재고 가장 긴 프레임을 적었다. 단위는 ms, 세 번 잰 값이다. `ui_tree` 출력은 약 400줄에서 잘려 버튼이 많은 폼의 셀 수는 트리로 확인하지 못했다.

| 버튼 | 셀당 10개 (kl-2) | 평균 | 셀당 300개 (kl-1) | 평균 | 더 든 컨트롤 하나당 |
| --- | --- | --- | --- | --- | --- |
| 1 | 21.4, 24.1, 20.4 | 22.0 | 24.8, 20.5, 20.7 | 22.0 | 구별 안 됨 |
| 10 | 31.6, 32.7, 37.0 | 33.8 | 67.8, 83.0, 63.7 | 71.5 | 0.013 |
| 30 | 93.0, 91.6, 99.5 | 94.7 | 162.9, 197.4, 160.1 | 173.5 | 0.009 |
| 100 | 306.3, 374.4, 355.9 | 345.5 | 664.3, 680.5, 571.2 | 638.7 | 0.010 |
| 300 | 1711.6, 1882.9, 1687.6 | 1760.7 | 2789.7, 3004.7, 2379.4 | 2724.6 | 0.011 |

마지막 열은 두 평균의 차이를 (290 x 버튼 수)로 나눈 값이다. 셀에 더 든 컨트롤의 비용이 컨트롤 수에 비례하므로 COL-18의 "셀 크기 x 개수"와 맞다.

## 플레이어 스킨 jui70-kh1 ~ kh10 (2026-12-12)

로컬 월드에서 캐릭터 생성기(페르소나) 스킨을 쓰는 계정으로 3인칭 앞모습을 찍었다. 들어간 뒤 30초 넘게 기다린 사진으로 판정했다. 페르소나 스킨은 수염, 소매 단, 신발 무늬가 `textures/entity/steve`와 달라 구별된다. 팩 매니페스트의 `min_engine_version`은 모두 `[1, 21, 0]`이고, 엔티티 파일은 설치된 게임의 `vanilla_1.26.70` 것을 바탕으로 했다. "뿔"은 머리에 더한 4 x 12 x 4 큐브다.

| 사례 | 구성 | 결과 | 판정 |
| --- | --- | --- | --- |
| kh-1 | 플레이어 파일 없음 | 페르소나 스킨 | 기준 |
| kh-2 | 바닐라 엔티티 사본 | Steve 텍스처 | 맞음 (NB-647, NB-658) |
| kh-3 | kh-2 + `"min_engine_version": "1.13.0"` | 페르소나 스킨 | 맞음 (NB-658) |
| kh-4 | 뿔을 넣은 `geometry.humanoid.custom` 파일만 | 페르소나 스킨, 뿔 없음 | 맞음 (NB-648) |
| kh-5 | 엔티티 `geometry.default`를 뿔 지오메트리로 | Steve 텍스처, 뿔 있음 | 맞음 (NB-647, NB-649) |
| kh-6 | kh-5 + `"1.13.0"` | 페르소나 스킨, 뿔 없음 | 맞음 (NB-649) |
| kh-7 | `"1.13.0"`, 새 열쇠의 전신 뿔 지오메트리, `Texture.default` | 뿔 자리가 그려지지만 무늬가 깨지고 일부 면이 투명 | 새 열쇠는 덮이지 않는다 (NB-649 맞음). 페르소나 텍스처의 배치가 표준 UV와 다르다 |
| kh-8 | `"1.26.0"`, `scripts.scale` `"0.5"` | 크기 그대로, 페르소나 스킨 | 맞음. 파일이 버려졌다 (NB-658, NB-659) |
| kh-9 | `"1.13.0"`, `scripts.scale` `"0.5"` | 절반 크기, 페르소나 스킨 | 맞음, kh-8의 대조 |
| kh-10 | `"1.13.0"`, 새 열쇠의 뿔만 있는 지오메트리, 자기 텍스처와 추가 렌더 컨트롤러 | 페르소나 스킨에 뿔이 더해짐 | 맞음 (NB-649) |

## 식을 담은 변수 jui70-km-1 (2026-12-12)

`$e`는 `"('a' + 'b')"`이고 속성은 label의 `text`다. 폭은 GUI px, `[UI]` 로그는 없었다.

| 사례 | 구성 | 결과 | 판정 |
| --- | --- | --- | --- |
| km-same | 같은 정의의 `$e`, `('x' + $e)` | `xab`, 18 | 계산된 값이 들어간다 (NB-232) |
| km-outer | 바깥 정의의 `$e`, 한 겹과 두 겹 안 | `xab`, 18 | 같음 |
| km-ref | 참조 지점의 `$e` | `xab`, 18 | 같음 |
| km-chain | 바깥 `$e`, 자기 `$f: "('x' + $e)"`, `$f`와 `('y' + $f)` | `xab` 18, `yxab` 24 | 같음 |
| km-default | `$e\|default` | `xab`, 18 | 같음 |
| km-view | view 바인딩 `(#v + $e)`, `#v`는 `V` | `Vab`, 18 | 같음 |
| km-gate | `requires`와 `ignored`의 `($e = 'ab')` | 참 | 같음 |
| km-block | `variables` 항목의 `$e`, `('x' + $e)`와 `$e` | `x('a' + 'b')` 48, `ab` 12 | 항목의 식은 계산되지 않고 글자로 들어간다 (NB-233) |

## 글꼴별 폭과 높이 jui70-km-2 (2026-12-12)

값은 클라이언트 px(폭 x 높이)이고 GUI 배율은 4다.

| 글 | MinecraftTen | smooth |
| --- | --- | --- |
| `ABCD` | 92 x 47 | 84 x 53 |
| `A` 20개 | 460 x 47 | 404 x 53 |
| `i` 20개 | 240 x 47 | 164 x 53 |
| `M` 16개 | 496 x 47 | 456 x 53 |
| `AV` 8번 | 368 x 47 | 312 x 53 |
| `A A A A A A` | 176 x 47 | 164 x 53 |
| `Hello World 123` | 308 x 47 | 236 x 53 |
| `A가B` | 60 x 40 | 76 x 53 |
| `ABCD` 두 줄 | 96 x 80 | 84 x 106 |
| `A` 세 줄 | 24 x 120 | 24 x 160 |
| `ABCD`, `font_scale_factor` 2 | 180 x 94 | 168 x 106 |
| `A` 20개, `font_scale_factor` 0.5 | 232 x 24 | 204 x 27 |
| `ABCD`, `small` | 48 x 24 | 44 x 27 |
| `A` 두 줄, `line_padding` 3 | 24 x 104 | 24 x 138 |
| `§lABCD` | 108 x 47 | 100 x 53 |

`MinecraftTen`의 `A가B`와 줄바꿈이 있는 글은 화면에서도 비트맵 글꼴이었고 크기도 비트맵 글꼴의 값과 같다. 다른 이름의 `ABCD`는 SmoothSmall 84 x 40, MinecraftTenEmoticon 92 x 60, SmoothWithEmoticons와 SmoothFontLatin 84 x 53, unicode 64 x 40, rune 84 x 40이었다.

## HUD 정적 사례 jui70-kn-1 (2026-12-12)

크기는 GUI px다.

| 사례 | 구성 | 결과 | 판정 |
| --- | --- | --- | --- |
| file10 | `"$kn_title"`, `"Title: $kn_title"`, `"$kn_title tail"` | `TITLE`, 나머지는 적힌 그대로. `$`로 시작하는 글은 변수 경고 | 맞음 (NB-209) |
| file15 | `$gate\|default` 호스트를 `$gate` 둘과 기본값으로 참조 | 셋 다 그려짐 | 맞음 (NB-234) |
| lay07 | `100%cm` 상자, `100%sm` 배경, 행 6과 10 | 16, 큰 행을 숨기면 6, 아래 컨트롤이 올라옴 | 맞음 (NB-304, NB-671) |
| lay08 | `100%cm` 패널의 라벨과 버튼 `100%sm` / `100%c` | 48 x 10 / 버튼과 패널 0 x 0, `unsolvable layout rule set` | `100%c`는 순환이라 풀리지 않는다 |
| txt07 | `''`와 `§r`, `default` 크기 | 0 x 10 | 맞음 (NB-534, NB-536) |
| lay69 | 형제 60, `max_size` 40인 상속 컨트롤 / 80과 30이 둘 다 상속 | 60 / 80, 80 | `max_size`는 다시 걸리지 않는다 (NB-310) |
| lay80 | `[3, 1]`에 자식 둘 / `[2, 1]`에 자식 셋 | 자식, 자식, 템플릿 / 셋째 자식이 x -14에 그려짐 | 칸 수를 넘는 자식도 그려진다 (NB-667) |
| bnd09 | 정적 `visible: false`에 `(#n >= 2)` / `(#nothing * 1)` | 보임, `Invalid expression` / 숨은 그대로 | 앞은 맞음 (NB-617) |
| bnd27 | `#visible`에 실수 0.0, `#enabled`에 정수 0과 거짓 | 보임, 켜짐, 잠김 | 맞음 (NB-617) |
| exp48 | `Info: a`, `nancy`, `0x12`, `inf`, `infinityx` / `§rInfo: a`, `Innerx` | 빈칸 / 보임 | 맞음 (NB-724, NB-737) |
| exp46 | 306 x 65536에 `(#n - (#n % 65536))`을 `#item_id_aux`로 | 다이아몬드가 그려짐, `Invalid expression` | 맞음 (NB-722) |
| bnd24 | global 없는 view 바인딩으로 `#hud_title_text_string` / global을 앞에 둠 | 빈칸 / 값 | 맞음 (NB-145) |
| ani38 | 아이템 렌더러 실효 레이어 97, 98, 99 / 100 / 101 | 그려짐 / 작은 조각 / 없음 | 경계 100 (NB-687) |

`alignment`, `use_place_holder`, `vr_mode`, `use_player_paperdoll`, `precached_grid_item_count`, `focus_container_custom_down`은 panel과 label에서 모두 `Unknown property`였다. kn-5에서 grid, input_panel, edit_box, custom, stack_panel, image에 적어도 같았다.

## HUD 팩토리와 채팅 jui70-kn-2, kn-5 (2026-12-12)

| 사례 | 구성 | 결과 | 판정 |
| --- | --- | --- | --- |
| col29 | 액션바 호스트 1(`factory_variables`, 값 `one`), 호스트 2(값 `two`, 적지 않음), 채팅 호스트(적지 않음) | `one`, `one`, 채팅은 기본값이다가 액션바 뒤에 `one` | 다른 인스턴스의 값이 보인다. NB-761의 읽기로는 설명되지 않는다 |
| lay12 | 길이를 식으로 계산한 팩토리 셀의 `#size_binding_x`, `#anchored_offset_value_x`, `#alpha` | 정적 컨트롤과 같음 | 맞음 (NB-771, NB-772) |
| ani14 | 채팅 줄의 `destroy_at_end`를 `chat_grid_item` / `chat_item` / 정의 이름으로 | 지워짐 / 남음 / 남음 | 맞음 (NB-606) |
| bnd30 | 글자 수 6에서 18까지의 길이 세기 | 16까지 로그 없음, 17과 18에서 2줄 | 맞음 (NB-643, NB-645) |
| pat09 | 항목 안 라벨 `(#text - 'myhud:c:')` | 접두사를 뺀 글 | 맞음 (NB-453) |
| pat09-visible | 접두사 조건 `#visible`을 뿌리에(`always` 포함) / 안쪽 패널에 걸고 뿌리 `100%c` | 일반 메시지도 보임 / 숨고 자리도 없음 | 안쪽 패널에 건다 |
| pat09-anim | 4초 기다린 뒤 `size` 높이 11에서 0, `destroy_at_end: "chat_grid_item"` | 줄이 접히고 지워짐 | 맞음 (NB-604, NB-606) |
| dbg32 | `(#s = 'a/*x*/b')`, `#s`가 `a/*x*/b` / `ab` | 참 / 거짓, 로그 없음 | 따옴표 안 주석은 글자다 (NB-721) |
| mod | `(#n - (#n % 65536))`, 65539 | 65539, `Invalid expression` | 맞음 (NB-722) |
| lay58 | 레이어 합이 같은 바탕과 글자, 바탕 먼저 / 글자 먼저 | 글자 보임 / 바탕이 덮음 | 맞음 (NB-774) |

## 서버 폼 jui70-kn-3 (2026-12-12)

| 사례 | 구성 | 결과 | 판정 |
| --- | --- | --- | --- |
| bnd04 | 버튼의 `#form_button_text` 바인딩, 두 단계 아래 라벨 | 빈칸. 직접 바인딩한 라벨은 보임 | 맞음 (NB-149) |
| bnd37 | grid 칸에서 컬렉션, view 순서와 거꾸로 | 둘 다 채워짐 | 맞음 (NB-104) |
| col26 | 팩토리 항목의 `('i' + #collection_index)`, `collection_details` 없음 / 있음 | 빈칸 / `i0`~`i3` | 맞음 (NB-767, NB-768) |
| inp25 | 입력창에 `ap`, 버튼 글 포함 검사로 `#visible` | 네 줄에서 두 줄로, Esc 뒤에도 유지 | 맞음 (NB-922) |
| pat14 | 제목 `KN3x2` / `KN2x4`, `_global_variables.json`의 `$`로 `ignored` | 6칸 / 8칸, 맞는 쪽만 생김 | 맞음 (NB-241) |
| lay42 | 내용 6381, 뷰포트와 트랙 239 (클라이언트 px) | 박스 24 | 하한 0.1 (NB-779) |

버튼 29개에 `button.menu_*` ID 하나씩을 `global`로 걸고 입력마다 폼의 `selection`을 읽었다. 폼이 첫 ID에서 닫히므로 먼저 발동한 ID만 나온다.

| 입력 | 먼저 발동한 ID |
| --- | --- |
| Q | `menu_inventory_drop` |
| E | `menu_inventory_cancel` |
| Tab | `menu_right` |
| 화살표 위, 아래 | `menu_textedit_up`, `menu_textedit_down` |
| 화살표 왼쪽, 오른쪽 | `menu_left`, `menu_right` |
| Enter | `menu_ok` |
| `[`, `]` | `menu_tab_left`, `menu_tab_right` |
| 오른쪽 클릭, 가운데 클릭 | `menu_secondary_select`, `menu_tertiary_select` |

스페이스, Delete, 백스페이스, Home, End, Page Up, Page Down, Z, X, C, R, F, B, 1~4, W, A, S, D, 쉼표, 마침표에서는 폼이 열린 채였다. 측정 도구가 보낸 Ctrl과 Shift 조합은 조합으로 들어가지 않아 판정하지 않았다.

## 파티클 알파 경계와 대화 태그 jui70-kn-8 (2026-12-12)

- 256x64 그림에서 가로 픽셀 x 의 알파를 x 로 두고 그렸다. `particles_alpha` 는 가로 가운데(x 128)부터 오른쪽을 불투명하게 그렸고 왼쪽은 그리지 않았다. `particles_blend` 는 알파대로 이어지는 투명도로 그렸다(ALT-05).
- 대화 장면 a 를 Esc 로 닫은 기록은 `open_a close_a cleanup_a` 였다. 탭 버튼(태그 붙이기, `dialogue open b`)을 누르고 b 를 Esc 로 닫은 기록은 `open_a close_a open_b close_b cleanup_b` 였다. 닫힘 명령 마지막에 태그를 지우므로 두 경우 모두 끝난 뒤 태그가 없었다(HOST-23).
- 이 게임 실행에는 패킷 캡처가 붙지 않아 `spawnParticle` 패킷 수(ALT-08)는 재지 못했다.

## 엔티티 보관함 창 jui70-kn-4 (2026-12-12)

- 우클릭으로 연 화면(HOST-16): `container`(`private: false`), `inventory`, `minecart_chest`, `chest_boat` 는 `small_chest_screen`, `hopper` 와 `minecart_hopper` 는 `hopper_screen`. `container` 에 `private: true`, `none`, `horse` 는 열리지 않았다.
- 수동 라디오(INP-14): 인덱스 0, 1, 0, 2 인 토글 넷(a, b, c, d)을 a, b, c, a, d 순서로 누르면 켜진 것은 a, b, c, a 와 c, d 였다.
- `button.drop_one`(INP-46, INP-17): 누르는 동안 세 칸의 `#hover_text` 가 모두 비고 떼면 돌아왔다. 칸 `#hover_text` 로 `#visible` 을 정한 버튼도 같았고 3초 뒤에도 이름이 있었다. 스크립트 이벤트는 같은 틱에 `entitySpawn minecraft:item`, `entityItemDrop minecraft:player` 순서였다.
- `#item_custom_color`(EXP-23): `0x123456` 으로 염색한 커스텀 아이템 -15584170, 염색하지 않은 가죽 모자 -6265536, 막대기 -1.
- 상자 화면에서 `$gate|default` 를 선언한 호스트 하나를 `$gate` 둘과 기본값으로 세 번 참조하자 셋 다 그려졌다(FILE-15).
- 빈 칸을 2틱마다 다이아몬드 5개로 채우게 하고 그 칸을 집자 합계가 5에서 10이 됐다(HOST-20).

## 서버 폼 jui70-kn-6, kn-9, kn-10, kn-13 (2026-12-12)

- 버튼 60개 폼의 버튼 목록 y 는 처음 253, 스크롤 막대 아래쪽을 누른 뒤 -6794, 닫고 다시 열면 253 이었다(HOST-10).
- `third_party_server_screen` 의 `button_mappings` 를 비운 모달 폼은 Esc 로 닫히지 않았고 제출과 `closeAllForms` 는 동작했다(INP-29).
- 토글, 머리글, 라벨, 구분선, 드롭다운 폼의 `formValues` 는 `[false,null,null,null,0]` 이었다.
- 높이 0 패널을 넘친 버튼 넷은 눌렸고 `selection` 은 0, 1, 2, 3 이었다(PAT-13).
- 측정 도구의 휠 입력은 `feed`, `post` 어느 쪽으로도 스크롤을 움직이지 못해 LAY-71 의 한 칸 거리는 재지 못했다.
- `button_mappings` 에 `insert_back` 한 `global` 매핑(`button.menu_inventory_drop` 에서 `button.menu_exit`)으로 Q 가 폼을 닫았다(MOD-03).
- 두 팩의 `replace`(MOD-13): `chat_screen_content` 의 `new_messages_button` 을 둘 다 같은 이름으로 바꾸면 위 팩 것이 남고 두 팩의 `insert_back` 은 모두 들어갔다. `pause_screen_content` 의 `skin_panel` 을 아래 팩이 다른 이름으로 바꾸면 위 팩의 `replace` 와 `insert_back` 이 모두 빠졌고 content log 에는 줄이 없었다.

## HUD 마우스 입력 jui70-kn-7, kn-7b (2026-12-12)

- `hud_screen` 에 `always_accepts_input: true` 를 준 kn-7 과 주지 않은 kn-7b 의 결과가 같았다. HUD 가 맨 위일 때 포인터를 버튼에 두면 `hover_control`, 누르고 있어도 `hover_control` 이었다(INP-16).
- 채팅과 인벤토리를 열면 두 팩 모두 HUD 에 넣은 컨트롤이 화면에 없었다.

## Ore UI 문서의 팩 그림 jui70-kn-16 (2026-12-12)

- `gameplay.html` 문서에 `background-image: url("pack://textures/...png")` 칸 넷을 넣었다. Ore UI 화면이 없는 HUD 에서는 그려지지 않았고, `CustomForm` 을 띄우자(`/gameplay/data-driven`) 그려졌다.
- 월드 리소스팩이 바꾼 `items/apple` 은 팩의 자홍색, 팩에만 있는 `kn14/own` 은 초록색, 바닐라 `items/stick` 은 막대기, 없는 `kn14/none` 은 빈 칸이었다(ALT-12).

## 기본 인형의 카메라 회전 jui70-kn-15 (2026-12-12)

- 기본 `paper_doll_renderer` 인형의 머리 위 상자 뼈를 `query.camera_rotation` 으로 돌렸다. 플레이어 yaw 0, 45, 90, 180, -90 에서 앞을 본 면은 빨강, 빨강과 노랑, 노랑, 초록, 파랑이었다(ALT-17).

## 블록 ID, 작은 창 jui70-kn-11, kn-12 (2026-12-12)

- `#item_id_aux` 로 그린 -1235 부터 -1274 까지의 칸은 커스텀 블록이 없을 때와 3개 있을 때가 같았다. -1247, -1248, -1251 부터 -1255 까지는 두 경우 모두 빈 칸이다. 커스텀 블록은 c, b, a 순서로 -9745, -9746, -9747 이었다(ANI-24).
- 창 안쪽을 376x250 이하로 줄이려 하면 Windows 가 464x231 에서 멈췄다. 464x250 에서 GUI 464x252, 464x240 에서 464x240, 464x231 에서 464x231 이었다(LAY-47).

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
