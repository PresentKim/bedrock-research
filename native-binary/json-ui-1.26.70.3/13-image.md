# 13. image 컨트롤이 속성을 픽셀로 바꾸는 방법

Windows 1.26.70.3 `Minecraft.Windows.exe` 정적 분석 결과다. image 컴포넌트의 파싱(0x145e61050), 그리기(0x145e1efc0), 텍스처 옆 `.json` 읽기, 재질 선택, gradient 렌더러를 다룬다. 속성 형식 대부분은 09 문서 NB-412에 있고, 여기서는 그 값이 화면에 어떻게 쓰이는지를 적는다.

용어:
- UI 단위: 컨트롤 크기와 위치의 단위(GUI px). 화면 픽셀은 GUI 배율을 곱한 값이다.
- 텍스처 px: 실제로 읽힌 이미지 파일의 픽셀.
- 컴포넌트 필드 오프셋은 image 컴포넌트(크기 0x208, 생성 0x145e1e980) 기준이다.

## NB-560 image 컴포넌트 필드와 기본값

- 함수: 0x145e1e980 (생성), 0x145e61050 (파싱)
- 확신도: 높음. 생성자 초기값과 파서가 쓰는 오프셋을 직접 맞췄다.

| 필드 | 속성 | 기본값 |
| --- | --- | --- |
| +0x20, +0x28 | texture_file_system 번호, texture 경로 | 0 (InUserPackage), "" |
| +0x194 | uv | (0, 0) |
| +0x19c | uv_size | (0, 0) |
| +0x1a4 | color (r, g, b, a) | (1, 1, 1, 1) |
| +0x1b4 | nineslice_size (왼, 위, 오른, 아래) | 모두 0 |
| +0x1c4 | clip_direction 번호 | 0 (자르지 않음) |
| +0x1c8 | tiled_scale | (1, 1) |
| +0x1d8 | tiled 번호 | 0 |
| +0x1dc | clip_ratio | 1.0 |
| +0x1e0 비트 0 | clip_pixelperfect | 켬 |
| +0x1e0 비트 1 | nineslice 값이 하나라도 0이 아님 (파서가 계산) | 끔 |
| +0x1e0 비트 2 | pixel_perfect | 켬 |
| +0x1e0 비트 3 | keep_ratio | 켬 |
| +0x1e0 비트 4 | fill | 끔 |
| +0x1e0 비트 5 | grayscale | 끔 |
| +0x1e0 비트 6 | bilinear | 끔 |
| +0x1e1 비트 0 | force_texture_reload | 끔 |
| +0x1e1 비트 1 | 텍스처를 다시 읽어야 함 (내부) | 켬 |
| +0x1e1 비트 2 | allow_debug_missing_texture | 켬 |
| +0x1e1 비트 3 | color_corrected | 끔 |
| +0x10 | default_size_scales_to_ratio | 끔 |
| +0x190 | 재질 번호 (NB-575) | 1 |
| +0x1e8 | zip_folder | "" |

09 문서 NB-412에서 정하지 못한 값: `tiled_scale` 기본은 (1, 1), `clip_ratio` 기본은 1.0, `clip_direction`의 `center`는 5번이다(NB-571).

파서가 애니메이션(`"@이름"` 문자열 또는 `anim_type` 객체)을 받는 키는 `uv`와 `color`, 그리고 `clip_ratio`(0x145e5e230)다. `uv_size`는 이 파서 안에서 애니메이션 분기가 없고 2개 수 배열만 읽는다. `uv_size`와 `tiled_scale`은 배열일 때 0번, 1번 원소를 수로 읽고, 배열이 아니면 기본값을 둔다. 숫자 하나(`"uv_size": 16`)는 기본값 (0, 0)이 된다.

## NB-561 texture 문자열과 파일 시스템

- 함수: 0x140db6100 (texture 읽기), 0x140fed830 (파일 시스템 이름), 0x140fe3aa0 (리소스 위치 생성), 0x145e22a30 (텍스처 설정)
- 확신도: 높음

- `texture`는 문자열로 읽는다. 문자열이 아니면 "" 이다.
- 경로가 1024바이트 이상이면 빈 경로가 된다(1024바이트 버퍼에 들어갈 때만 복사).
- 리소스 위치를 만들 때 경로를 바꾸지 않는다. 소문자 변환, `textures/` 접두어 추가, 확장자 제거, 구분자 변환이 없다. 경로 문자열의 FNV-1a 64 해시와 파일 시스템 번호를 함께 키로 쓴다.
- `texture_file_system` 이름과 번호(대소문자 구분 정확 일치). 빈 문자열이면 InUserPackage(0)다. 표에 없는 이름은 12번(이름 없음)이 된다.

| 이름 | 번호 |
| --- | --- |
| InUserPackage | 0 |
| InAppPackage | 1 |
| RawPath | 2 |
| RawPersistent | 3 |
| InSettingDir | 4 |
| InExternalDir | 5 |
| InServerPackage | 6 |
| InDataDir | 7 |
| InUserDir | 8 |
| InWorldDir | 9 |
| StoreCache | 10 |
| MaterialsDir | 11 |

- 텍스처 설정 함수는 경로와 파일 시스템이 이전과 같으면 아무것도 하지 않는다. 다르면 경로를 바꾸고 "다시 읽기" 비트(+0x1e1 비트 1)를 켠다. 실제 로드는 다음 그리기 때 일어난다(NB-578).
- `zip_folder`가 비어 있지 않으면 그리기 때 zip 경로를 받는 다른 로드 함수를 부른다. 그 함수 안은 보지 않았다.

## NB-562 텍스처 파일 확장자 순서

- 함수: 0x140fe9ca0 (확장자 목록), 0x140dc9800 (팩 안 존재 확인)
- 확신도: 중간. 목록과 순서는 높음. UI 그리기 경로가 이 목록을 쓰는 것까지는 따라가지 못했고, 같은 목록을 쓰는 UI 쪽 존재 확인 함수만 확인했다.

확장자 목록 함수는 종류 번호별 목록을 돌려준다.

| 번호 | 목록 |
| --- | --- |
| 0 | .tga, .png, .jpg, .jpeg, .hdr, .ktx |
| 1 | 확장자 없음(경로 그대로), 그다음 0번 목록 |
| 2 | .fsb, .ogg, .wav |
| 3 | 확장자 없음 하나 |
| 4 | 확장자 없음, 그다음 0번 목록 |

UI 정의 쪽 0x140dc9800은 0번 목록으로 두 팩 스택(+0x130, +0x138)에서 파일 존재를 확인한다. 따라서 같은 이름의 `.tga`와 `.png`가 같은 팩에 있으면 `.tga`가 먼저 맞는 것으로 읽힌다. 실제 그리기 로드가 같은 순서인지는 실측이 필요하다(실측 제안 I-9).

## NB-563 텍스처 옆 .json (nineslice_size, base_size, aseprite)

- 함수: 0x140daaa20 (읽기와 캐시), 0x140db4340 (nineslice 값)
- 확신도: 높음

- 파일 경로는 텍스처 경로 끝에 `.json`을 붙인 것이다. 파일 시스템은 텍스처와 같다. 경로 길이가 1019에서 1023바이트이면 빈 경로가 된다.
- 읽은 결과는 텍스처 경로별로 캐시된다.
- 최상위에 `meta`가 없으면 일반 형식이다.
  - `nineslice_size`: 수 하나면 네 변이 모두 그 값, 길이 4 배열이면 [왼, 위, 오른, 아래]. 다른 형식은 무시한다. 있으면 "json에 nineslice 있음" 표시를 켠다.
  - `base_size`: 원소가 2개 이상인 배열이면 0번, 1번을 너비, 높이로 읽는다.
- 최상위 `meta`가 객체이면 aseprite 형식으로 읽는다. `meta.image`(문자열), `meta.size.w`, `meta.size.h`(수), `frames`(배열)가 모두 맞아야 한다. `meta.size`의 w, h는 base_size 자리에 저장된다. 프레임마다 `duration`(수)과 `frame.x`, `frame.y`(수)를 읽고 duration 합을 저장한다. 프레임 하나라도 형식이 틀리거나 duration이 1보다 작거나 x, y가 음수이면 프레임 목록과 크기를 모두 비운다. 이 경로에서는 nineslice_size를 읽지 않는다.

바닐라 예: `textures/ui/dialog_background_opaque.json`은 `{"nineslice_size": 4, "base_size": [16, 16]}`, `textures/ui/cell_image.json`은 nineslice 1, base_size [5, 5]이고 png는 10x10이다.

## NB-564 texture_backwards_compatibility_mapping.json

- 함수: 0x140fe3cc0 (읽기), 0x1411d8d30 (호출), 0x145e1efc0 (그리기에서 조회)
- 확신도: 중간. 읽는 키와 그리기에서 쓰는 자리는 높음. 이 표가 실제로 어느 텍스처를 읽게 하는지는 따라가지 않았다.

게임 `data/texture_backwards_compatibility_mapping.json`(1.26.70.3에 464 항목)은 텍스처 경로를 키로 `uv_size`, `uv`, `base_size`, `back_compat_texture`를 가진다. 예: `textures/ui/White`는 uv_size [2, 2], uv [0, 0], base_size [2, 2], back_compat_texture `textures/gui/newgui/White`.

그리기 함수는 읽힌 텍스처의 리소스 위치로 이 표를 찾아 항목이 있으면 그 uv, uv_size를 기본값으로 쓴다(NB-565). base_size도 항목에 저장되지만 그리기 함수는 이 항목의 base_size를 쓰지 않고 텍스처 옆 `.json`의 base_size만 쓴다(NB-572).

## NB-565 uv, uv_size의 단위와 기본값

- 함수: 0x145e1efc0
- 확신도: 높음

- 단위는 텍스처 px다. 그릴 때 읽힌 텍스처의 실제 픽셀 크기의 역수(+0x1d0, 크기가 0인 축은 1로 봄)를 곱해 0에서 1 범위 좌표로 바꾼다. 텍스처 크기가 다른 리소스 팩으로 바꾸면 같은 uv가 다른 영역을 가리킨다.
- `uv_size`가 (0, 0)이면(두 값이 모두 0일 때만): NB-564 표 항목이 있고 그 uv_size가 둘 다 0이 아니면 그 값, 아니면 텍스처 전체 픽셀 크기. 한 축만 0이면 그대로 0을 쓴다.
- `uv`가 (0, 0)이고 NB-564 표 항목이 있으면 항목의 uv를 쓴다. 없으면 (0, 0).
- uv와 uv_size에 음수나 텍스처 밖 값을 막는 코드는 없다. 샘플러 반복 방식은 확인하지 않았다.

## NB-566 그리기 분기 순서

- 함수: 0x145e1efc0
- 확신도: 높음(분기 구조). keep_ratio 결과는 실측과 맞지 않는다(NB-568).

그리기 전 조건:
1. `clip_direction`이 0이 아니고 `clip_ratio`가 정확히 1.0이면 아무것도 그리지 않는다.
2. 텍스처가 아직 읽히지 않았거나 준비되지 않았으면 그리지 않는다.
3. 렌더 묶음 단계(0x146427070)에서 누적 알파가 약 1.19e-7보다 작으면 이 image는 묶음에 들어가지 않는다(NB-576).

nineslice 판정: `nineslice_size` 속성 값이 하나라도 0이 아니면 그 값을 쓴다. 모두 0이면 텍스처 옆 `.json`의 nineslice를 쓴다. 둘 다 없으면 nineslice가 아니다.

nineslice가 아닐 때 우선순위:

| 순서 | 조건 | 그리는 방법 |
| --- | --- | --- |
| 1 | clip_direction이 0이 아니고 clip_ratio > 0 | 자르기(NB-571). tiled가 0이 아니면 자른 뒤 타일 |
| 2 | tiled가 0이 아님 | 타일(NB-570) |
| 3 | fill | 덮기(NB-569) |
| 4 | keep_ratio | 비율 유지 맞추기(NB-568) |
| 5 | 그 밖 | 늘이기(NB-567) |

nineslice이면 keep_ratio와 fill을 보지 않는다(NB-572, NB-573).

## NB-567 늘이기 (기본 그리기)

- 함수: 0x145e1efc0
- 확신도: 높음

컨트롤 위치와 크기 사각형 전체에 uv 영역을 늘여 그린다. 렌더 컨텍스트 그리기 함수(가상 +0x40)에 텍스처, 위치, 크기, 정규화한 uv, 정규화한 uv_size, color_corrected 비트를 넘긴다. 위치와 크기를 정수로 맞추는 코드는 이 함수에 없다.

## NB-568 keep_ratio

- 함수: 0x145e22900
- 확신도: 높음. 명령어 수준에서 다시 읽었고, emerald_block 실측(ANI-50)과 맞는다.

코드: 축별 비율 rx = 너비 / uv_size.x, ry = 높이 / uv_size.y를 구한다. |rx - ry|가 1.19e-7보다 크면 s = min(rx, ry)로 그릴 크기를 (s * uv_size.x, s * uv_size.y)로 줄이고, 남는 공간의 절반만큼 위치를 옮겨 가운데에 둔다. uv는 바꾸지 않는다. 즉 contain 방식이다.

파서에서 keep_ratio가 없으면 비트가 켜진다(명령어 수준에서 확인). 그래서 nineslice, clip, tiled, fill이 아닌 비정사각 image는 기본으로 가운데에 텍스처 비율대로 줄어든다. 컨트롤 사각형(ui_tree 크기)은 줄지 않고 그려지는 픽셀만 줄어든다.

실측 대조: Windows 1.26.65.1에서 `textures/blocks/emerald_block`(16x16) 80x5 막대에 `clip_direction: "left"`, `clip_ratio` 0을 주자 막대 대신 가운데에 5x5 GUI(화면 20x20 px) 정사각형이 그려졌다(ANI-50). clip_ratio가 0이면 자르기 분기 조건(clip_ratio > 0)이 거짓이라 keep_ratio 분기로 가고, 16x16을 80x5 안에 contain으로 넣으면 5x5가 가운데에 온다. clip_ratio가 0보다 크면 자르기 분기가 keep_ratio보다 앞이라 막대 전체로 늘어난다(같은 실측의 0.25, 0.5와 맞음).

`textures/ui/White`로 그린 비정사각 image가 사각형 전체를 칠하는 실측은 NB-581에서 설명한다.

## NB-569 fill (덮기)

- 함수: 0x145e227c0
- 확신도: 높음

컨트롤 사각형 전체에 그리되, uv 영역을 컨트롤 비율에 맞춰 잘라낸다(cover 방식). uv_size 비율(너비/높이)이 컨트롤 비율 이하이면 uv 높이를 uv_size.x * 높이 / 너비로 줄이고 v를 (원래 높이 - 새 높이) * 0.5만큼 옮긴다. 그렇지 않으면 uv 너비를 uv_size.y * 너비 / 높이로 줄이고 u를 같은 식으로 옮긴다. 잘린 부분은 가운데 기준이다.

## NB-570 tiled, tiled_scale

- 함수: 0x145e23450, 0x145e61050
- 확신도: 높음

- `tiled` 값: bool true는 xy(3), false는 0. 문자열 `x`는 1, `y`는 2, `xy`나 `yx`는 3, 그 밖 문자열과 다른 형식은 0.
- 타일 한 칸 크기(UI 단위) = uv_size(텍스처 px) * tiled_scale. 기본 tiled_scale (1, 1)이면 텍스처 1 px이 1 UI 단위다.
- `x`(1): 세로로는 컨트롤 높이 전체를 한 칸으로 쓴다(세로로 늘임). `y`(2): 가로로 컨트롤 너비 전체를 한 칸으로 쓴다.
- 칸은 컨트롤 왼쪽 위에서 시작해 오른쪽, 아래로 놓는다. 마지막 칸이 넘치면 그 칸의 크기와 uv를 같은 비율로 잘라 텍스처 앞부분만 보인다(줄이지 않음).
- 칸 간격은 칸 크기의 절댓값이다. 칸 크기가 0이면 무한 반복이 될 수 있는 구조인데, 이를 막는 코드는 보지 못했다.

## NB-571 clip_direction, clip_ratio, clip_pixelperfect

- 함수: 0x140db1f10 (방향 이름), 0x145e23110 (자르기 계산), 0x145e9fd70 (#clip_ratio)
- 확신도: 높음

방향 이름(대소문자 구분 정확 일치): `left` 1, `right` 2, `up` 3, `down` 4, `center` 5. 그 밖 문자열은 0(자르지 않음). 문자열이 아닌 값은 `JSON UI parse failure - expected a string.` 경고 뒤 0.

`clip_ratio`는 잘라 없앨 비율이다. 1.0이면 다 없어져 그리지 않는다(NB-566), 0 이하이면 자르지 않는다.

| 방향 | 줄어드는 축 | 남는 쪽 |
| --- | --- | --- |
| left | 가로 | 왼쪽. 오른쪽 끝부터 사라진다 |
| right | 가로 | 오른쪽. 위치와 u가 잘린 만큼 옮겨진다 |
| up | 세로 | 위쪽 |
| down | 세로 | 아래쪽. 위치와 v가 옮겨진다 |
| center | 양축 | 가운데. 위치와 uv가 잘린 양의 절반씩 옮겨진다 |

크기와 uv_size에 같은 비율 (1 - r)을 곱하므로 남은 부분은 늘어나지 않고 원래 자리의 텍스처를 그대로 보인다.

`clip_pixelperfect`(기본 켬)이면 r을 텍스처 px 단위로 내림한다: r = floor(r * uv_size) / uv_size (해당 축). center는 축마다 따로 내림한다. 끄면 r을 그대로 쓴다.

JSON의 `clip_ratio`는 범위를 자르지 않는다. 바인딩 `#clip_ratio`로 들어온 값은 [0, 1]로 자른다. 1보다 큰 JSON 값은 크기가 음수가 되는 계산이 되며 결과 화면은 확인하지 않았다.

## NB-572 nineslice 그리기

- 함수: 0x145e1efc0, 0x140db4340
- 확신도: 높음(늘이기 경우). 자르기와 겹칠 때 세부는 중간.

nineslice 값 [왼 L, 위 T, 오른 R, 아래 B]는 두 공간에서 따로 쓰인다.

- 화면: 모서리 크기는 값 그대로 UI 단위다. 왼쪽 열 너비 L, 오른쪽 열 너비 R, 위 행 높이 T, 아래 행 높이 B. 가운데 너비는 너비 - L - R, 높이는 높이 - T - B. 컨트롤 너비가 0이면 L, R을 0으로, 높이가 0이면 T, B를 0으로 둔다. L + R이 너비보다 큰 경우를 막는 코드는 없다(가운데 크기가 음수).
- 텍스처: uv 공간 값 = nineslice 값 * (uv_size / base_size). base_size는 텍스처 옆 `.json`의 값이고, 두 값 중 하나라도 0이거나 없으면 uv_size를 써서 배율이 1이 된다. 즉 nineslice_size는 base_size 기준 픽셀이고, 텍스처가 base_size보다 크면 텍스처 쪽 조각만 커지고 화면 모서리 크기는 그대로다.

예: `cell_image`(png 10x10, base 5x5, nineslice 1)는 텍스처 2 px 테두리를 화면 1 UI 단위 테두리로 그린다.

조각 9개: 모서리 4개는 크기 그대로, 위아래 변은 가로로, 좌우 변은 세로로, 가운데는 양축으로 늘인다(tiled가 0일 때).

## NB-573 nineslice와 tiled, clip을 함께 쓸 때

- 함수: 0x145e1efc0, 0x145e23450, 0x145e23010, 0x145e232c0
- 확신도: 중간. 분기 조건은 직접 읽었고 화면 결과는 계산으로만 얻었다.

- 좌우 변은 tiled가 `x` 또는 `xy`일 때 타일 함수로 그린다. 타일 함수는 `x`이면 세로로 한 칸을 쓰므로, 좌우 변이 세로로 반복되는 것은 `xy`일 때뿐이다. `y`이면 좌우 변은 늘인다.
- 위아래 변은 tiled가 `y` 또는 `xy`일 때 타일 함수로 그린다. 같은 이유로 가로 반복은 `xy`일 때뿐이다.
- 가운데는 tiled가 0이 아니고 가운데 uv 크기가 0이 아니면 tiled 축대로 타일, 아니면 늘인다.
- 모서리는 타일하지 않는다.
- clip_direction이 있으면 방향에 따라 각 조각에 자르기를 적용한다. clip_ratio가 0이면 자르지 않은 것과 같다. clip_ratio가 0보다 작을 때는 변 조각을 그리지 않는 분기가 있다(세부 확인 안 함).

## NB-574 텍스처 크기와 컨트롤 크기 (default_size_scales_to_ratio)

- 함수: 0x145e1efc0, 0x145eb8540
- 확신도: 중간. 레이아웃 컴포넌트 필드 +0xe0, +0xe4를 크기 모드(0 = default)로 본 것은 08 문서 NB-301의 모드 번호에 맞춘 추론이다.

텍스처 크기가 컨트롤 크기에 영향을 주는 곳은 `default_size_scales_to_ratio`가 켜진 경우뿐이다. 텍스처가 새로 읽히거나 크기가 바뀐 그리기에서만 계산한다.

- 가로, 세로 크기 모드가 둘 다 default(크기 없음 또는 `"default"`)이면 컨트롤 크기를 텍스처 px 크기로 둔다(1 텍스처 px = 1 UI 단위).
- 가로만 default이면 너비 = 높이 / 텍스처 높이 * 텍스처 너비.
- 세로만 default이면 높이 = 너비 / 텍스처 너비 * 텍스처 높이.
- 그 뒤 min_size(모드가 일반일 때), max_size(모드가 일반일 때)로 자른다.
- 결과가 현재 크기와 1.19e-7 넘게 다르면 해당 축 레이아웃 규칙을 다시 풀게 한다.

이 경우가 아니면 image 크기는 텍스처와 상관없다. 크기 없는 image는 부모의 100%(NB-305, 실측 맞음)이고, image는 자식이 없으면 `%c`, `%cm`이 0이다. uv_size, base_size가 컨트롤 크기에 쓰이는 코드는 찾지 못했다.

## NB-575 재질(셰이더) 선택

- 함수: 0x146427070 (묶음 만들기), 0x145eb8780 (재질 표), 0x141c3d7d0 (일반 UI 재질)
- 확신도: 높음

image 묶음의 재질 번호:

| bilinear | grayscale | 번호 | 재질 |
| --- | --- | --- | --- |
| 끔 | 끔 | 컴포넌트 +0x190 (기본 1) | ui_textured_and_glcolor_sprite |
| 끔 | 켬 | 3 | ui_grayscale |
| 켬 | 끔 | 2 | ui_textured_and_glcolor_bilinear_sprite |
| 켬 | 켬 | 4 | ui_grayscale_bilinear |

재질 표 나머지: 5 ui_inventory_item_glint, 6 ui_item_glint_stencil, 7 ui_item_unglint_stencil, 8 ui_banner, 9 ui_shield, 10 ui_dragon_head, 11 ui_mob_head, 12 ui_conduit, 13 ui_item, 14 ui_item_multicolor_tint. 0번은 기본 재질 사본이다. 15 이상은 0번으로 간다.

bilinear가 꺼진 재질 이름에 bilinear가 없으므로 기본은 점 샘플링으로 읽힌다. 실제 샘플러 상태와 grayscale 셰이더 식은 재질 파일 안에 있어 확인하지 않았다.

일반 UI 재질(0x141c3d7d0): ui_textured, ui_fill_color, ui_fill_gradient, ui_texture_and_color, ui_texture_and_color_blur, ui_textured_and_glcolor, ui_fill_stencil.

## NB-576 color, alpha와 묶음

- 함수: 0x146427070
- 확신도: 중간. 묶음 키와 조건은 높음, 셰이더 안 곱셈 방식은 확인 못함.

- image는 (재질 번호, color 4개 값, 렌더 누적 알파, 텍스처, 그 밖 렌더 상태)로 묶여 한 번에 그려진다. 묶음을 그릴 때 color(r, g, b, a)와 누적 알파를 따로 넘긴다.
- 렌더 누적 알파(렌더 항목 +0x24)가 약 1.19e-7보다 작으면 묶음에 넣지 않는다. color의 a가 0인 것은 이 검사에 들어가지 않는다.
- 텍스처 색에 color를 곱하는 것은 재질 이름(glcolor)과 묶음 구조로 보인다. 미리 곱한 알파(premultiplied)인지, 누적 알파가 color.a에 곱해지는지는 셰이더를 보지 않아 정하지 못했다.
- `alpha` 속성과 `#alpha` 바인딩은 컨트롤(+0x60) 값이고 image 컴포넌트에는 없다. 누적 알파 계산(propagate_alpha)은 다른 영역이다.

## NB-577 바인딩으로 바꿀 수 있는 image 속성

- 함수: 0x145e9fd70
- 확신도: 높음. 해시를 FNV-1a 32로 다시 계산해 맞췄다.

| 바인딩 이름 | 효과 |
| --- | --- |
| `#texture` | 경로 교체(1024바이트 이상이면 빈 경로). 같으면 무시 |
| `#texture_file_system` | 파일 시스템 교체, 경로 유지 |
| `#zip_folder` | zip 폴더 교체 |
| `#grayscale` | 비트 5 |
| `#bilinear` | 비트 6 |
| `#nineslice_size` | 4개 값 교체, 하나라도 0이 아니면 nineslice 비트를 켠다(끄지는 않음) |
| `#color` | image color와, 같은 컨트롤의 label 색을 함께 바꾼다 |
| `#clip_ratio` | [0, 1]로 잘라 저장 |

`#uv`, `#uv_size`, `#keep_ratio`, `#tiled`, `#fill`, `#clip_direction`은 이 함수에 없다. uv는 `uv` 애니메이션, flip_book 애니메이션으로만 바뀌는 것으로 보인다(애니메이션 쪽은 보지 않음).

## NB-578 텍스처 로드, 다시 읽기, 없는 텍스처

- 함수: 0x145e1efc0
- 확신도: 낮음에서 중간. 흐름은 읽었으나 렌더 컨텍스트 로드 함수 안은 보지 않았다.

- 그리기 때 텍스처가 없거나 "다시 읽기" 비트가 켜져 있으면 렌더 컨텍스트에서 텍스처를 받는다. 강제 다시 읽기 인자는 force_texture_reload와 "다시 읽기" 비트가 둘 다 켜졌을 때만 참이다. 즉 force_texture_reload는 텍스처가 바뀐 때(경로 변경)만 효과가 있다.
- 텍스처 정보(크기 등)가 이전과 달라지면 저장 값을 바꾸고, 텍스처의 상태 바이트(+0x50)가 0이고 allow_debug_missing_texture가 꺼져 있으면 그 그리기를 끝낸다. 켜져 있으면 텍스처 px 크기의 역수를 저장하고 계속 그린다. 끄면 다음 그리기부터 한 텍셀 단색으로 그려진다(NB-912). 없는 텍스처의 대체 텍스처는 실측 i13 에서 자홍과 검정 바둑판이었다.
- 텍스처 옆 `.json` 메타데이터를 아직 받지 않았으면 받는다(NB-563).

## NB-579 gradient 렌더러

- 함수: 0x145e60d60 (파싱), 0x14e63cf80 (그리기), 0x141c3ed10 (세로), 0x141c3f060 (가로)
- 확신도: 높음

- `"type": "custom", "renderer": "gradient_renderer"`에서 쓴다.
- `gradient_direction`: 문자열, 기본 `vertical`. 정확히 `horizontal`일 때만 가로, 나머지는 모두 세로.
- `color1`, `color2`: 색, 기본 흰색 (1, 1, 1, 1).
- 그리기는 컨트롤 사각형 하나에 꼭짓점 4개를 놓는다. 세로: 위 두 꼭짓점이 color1, 아래 두 꼭짓점이 color2. 가로: 왼쪽 두 꼭짓점이 color1, 오른쪽 두 꼭짓점이 color2. 그 사이는 GPU 꼭짓점 색 보간(선형)이다.
- 꼭짓점 색은 채널마다 c * 255를 정수로 자르고(반올림 아님) [0, 255]로 제한한 8비트 값이다.
- 두 색의 알파에 렌더러의 알파 값(+0x8, 생성 때 1.0)을 곱한다. RGB에는 곱하지 않는다.
- 재질은 ui_fill_gradient다.

## NB-580 쓰는 곳을 찾지 못한 속성

- 함수: 0x145e1efc0, 0x145e227c0, 0x145e22900, 0x145e23110
- 확신도: 중간

- `pixel_perfect`(+0x1e0 비트 2): image 그리기 함수와 그 보조 함수에서 읽지 않는다. 다른 곳에서 쓰는지 찾지 못했다.
- `color_corrected`(+0x1e1 비트 3): 그리기 함수 인자로 넘기기만 한다. 효과는 렌더 컨텍스트 안이라 확인하지 않았다.
- `uv`, `uv_size`가 없을 때 `texture`를 읽는 함수는 정의에 `uv`나 `uv_size` 키가 있으면 다른 기록 경로(정의의 속성 집합에 `texture` 추가)를 탄다. 효과는 확인하지 않았다.

## NB-581 textures/ui/White가 다르게 그려지는 이유

- 함수: 0x145e1efc0, 0x145e22900, 0x145e23110
- 확신도: 높음 (keep_ratio, clip_ratio 0), 중간 (clip_pixelperfect 조각별 결과)

실측 세 가지가 White에서만 다른 텍스처와 다르게 나왔다. `White` 는 옆 `.json` 에 nineslice 1 을 가진 2x2 흰색 텍스처다(NB-910).

| 실측 | 코드 설명 |
| --- | --- |
| 비정사각 White image가 keep_ratio 없이 사각형 전체를 칠함 (실측 i2) | nineslice 이면 keep_ratio 를 보지 않는다 (NB-566, NB-572) |
| White 막대에 clip_ratio 0이 꽉 찬 막대로 보임 (ANI-50 기록) | clip_ratio 0 은 자르지 않고, nineslice 라 keep_ratio 로 줄지 않는다 |
| clip_pixelperfect 기본에서 left 0.25가 왼쪽 1 GUI 조각, down 0.5가 아래 1 GUI 줄, center 0.5가 아무것도 그리지 않음 (ANI-49) | 자르기가 조각마다 적용되고(NB-573), uv 크기 0 인 가운데 조각에서 내림이 0 / 0 이 된다 (NB-910) |

- clip_pixelperfect: false면 비율을 그대로 쓰므로 정상적으로 잘린다(ANI-48 실측과 맞음).
- NB-564 의 호환 표 항목(White 는 uv_size [2, 2])은 실제 텍스처 크기와 같아 결과를 바꾸지 않는다.

## NB-582 gradient_renderer의 색은 바인딩되지 않는다

- 함수: 0x145e60d60, 0x145e9fd70
- 확신도: 높음

gradient 렌더러의 color1, color2, 방향은 파서(0x145e60d60)만 쓴다. 바이너리 코드 영역 전체에서 `#color1`, `#color2`, `#gradient_direction`의 FNV-1a 32 해시를 즉값으로 쓰는 명령이 0개다. `#color` 해시는 image 바인딩 함수(0x145e9fd70, image color와 label 색만 바꿈)와 다른 두 곳(0x1466c9495, 0x1466c9745)에만 있다. 그래서 바인딩으로는 그라데이션 색을 바꿀 수 없다.

## NB-583 texture:<n> 키 읽기

- 함수: 0x140db6100, 0x140deaf10
- 확신도: 높음

image의 texture를 읽을 때 정의에 `uv` 또는 `uv_size` 키가 있으면(자신 또는 바탕) 정의의 모든 키를 훑는다. 키 안에 `texture:`가 있으면 그 뒤를 10진 정수로 읽고, 읽은 값이 지금까지의 최댓값(처음 0)보다 크면 그 키를 고른다. 그 뒤 고른 키(없으면 `texture`)의 값을 texture로 읽는다. 그래서
- 번호는 1 이상이어야 하고 큰 번호가 이긴다. 같은 번호는 먼저 본 키가 남는다. 키 순서는 상관없다.
- 숫자로 읽히지 않는 접미사(`texture:x`)는 무시된다.
- `uv`와 `uv_size`가 모두 없으면 이 훑기를 하지 않고 `texture`만 읽는다.

`texture:<n>` 키를 쓰는 쪽은 팩 병합(03 문서 NB-212)이다.

## NB-895 정의 JSON 의 `#item_id_aux` 다시 쓰기
- 함수: 0x140dd6a10 (키 하나 방문), 0x140d9ca60 (정의 저장소 vtable 0x15030b950 의 +0x70 칸), 0x140d9c7d0 (JSON 재귀 방문), 0x1431b9140 (옛 숫자 ID 이름 찾기)
- 확신도: 높음 (조건과 결과 값), 중간 (언제 불리는지는 가상 호출이라 호출하는 쪽을 찾지 못했고 실측에 기댄다)

- 0x140d9ca60 은 저장소의 모든 namespace 의 모든 정의 JSON 을 0x140d9c7d0 으로 끝까지 훑으며, 객체의 키와 값마다 0x140dd6a10 을 부른다. `panel`, `image` 등 타입과 상관없이 정의 JSON 전체가 대상이다.
- 키가 정확히 `#item_id_aux` 이고 값이 JSON 정수일 때만 일한다. 실수, 문자열이면 아무 일도 없다.
- 같은 객체의 `#item_name` 이 길이 1 이상인 문자열이면 그 이름으로 아이템(개수 1)을 만들고 `#item_id_aux` 를 그 아이템이 내는 값(지금 숫자 ID 와 데이터 값)으로 바꾼다. 원래 값은 쓰지 않는다. 이름을 못 찾으면 0 이 된다.
- `#item_name` 이 없거나 빈 문자열이면 값을 부호 있는 정수로 0x1010000(257 x 65536)과 비교한다. 작으면(음수 포함) 그대로 둔다.
- 0x1010000 이상이면 위 16비트를 옛 숫자 ID 로 보고 이름 표(0x1431b9140)에서 찾는다. 없으면 그대로 둔다. 있으면 아래 16비트가 0 일 때 그 이름을, 아니면 `이름:데이터` 형식(`{}:{}`)을 같은 객체의 `#item_name` 에 쓰고, 그 이름으로 위와 같이 값을 다시 만든다.
- 이 단계는 JSON 원문만 본다. `"#item_name": "$n"` 은 변수를 풀지 않고 `$n` 이라는 이름을 찾으므로 0 이 된다. 바인딩으로 넣는 값은 이 단계 뒤에 생기므로 바뀌지 않는다.
- 같은 vtable 의 +0x8, +0x10 칸(0x140d98530, 0x140d9ad80)만 `_ui_defs` 읽기(0x140d98fe0)를 부른다. 다시 쓰기는 그와 다른 칸이다.

## NB-896 inventory_item_renderer 의 `#item_id_aux` 풀기와 반짝임
- 함수: 0x14a523230
- 확신도: 높음

- property bag 이 바뀌었을 때 `#item_id_aux`(JSON 정수일 때만, 아니면 -1), `#charged_item`(기본 0), `#item_custom_color`(기본 -1), `#disabled_filter_visible`(bool), `#item_pickup_time`, `#show_item_pickup`(기본 true)를 읽어 둔다.
- 숫자 ID 는 값을 16비트 오른쪽으로 민 값(부호 유지), 데이터 값은 `값 & 0x7fff` 다. -1 이면 아이템이 없다. 숫자 ID 는 지금 월드의 아이템 레지스트리에서 찾고(0x1431b93e0), 없으면 로그 없이 그리지 않는다. 찾았는데 만든 ItemStack(개수 1, 데이터 값)이 비면 `InventoryItemRenderer::_onItemChanged` 이름으로 "Trying to construct an ItemStack with a valid '{}' Item pointer resulted in a null ItemStack." 을 엔진 로그에 남기고 역시 그리지 않는다. 이 줄은 content log 에 나오지 않는다. 그래서 같은 숫자가 무엇을 그리는지는 그 월드의 숫자 ID 배정에 달려 있다.
- 비트 15(0x8000)는 데이터 값에 들어가지 않고 반짝임 표시로 쓰인다. 값이 -1 이 아니고 이 비트가 켜져 있으면 반짝임을 켜고, 꺼져 있으면 아이템 자신의 반짝임 판정을 쓴다. 반짝임이면 그리기 방식 6, 아니면 13 이다. 이 분기는 블록과 아이템을 나누지 않는다.
- 실측 jui70-kb-4 (2026-12-12): 인벤토리 화면에서 65536 은 숫자 ID 1 인 3D 돌 블록, 98304 는 반짝이는 돌 블록으로 그려졌다. 같은 정수를 HUD 의 renderer 에 두면 아무것도 그려지지 않고 content log 도 비었다(jui70-kb-2). 값은 같고 ID 1 은 레지스트리에 있으므로 원인은 HUD 쪽 그리기 문맥이다. 이 함수가 받는 문맥의 레지스트리 참조가 HUD 에서 비는지, 그리기 단계가 HUD 에서 돌지 않는지는 정하지 않았다.
- `#charged_item` 이 0 보다 크면 위 비트(8비트 오른쪽 민 값)를 숫자 ID, 아래 8비트를 데이터 값으로 보고 장전된 아이템을 따로 만든다.
- 실측 jui70-kb4r kb4r-5, kb4r-6, 인벤토리 화면: 석궁에 `#charged_item` 256(숫자 ID 1)이나 78336(숫자 ID 306)을 주면 두 값 모두 같은 장전된 석궁 그림이 나왔다. 돌에 78336 을 주면 바뀌지 않았다. 가죽 모자에 `#item_custom_color` 0xff0000 을 주면 빨강이므로 값은 0xRRGGBB 다. `#disabled_filter_visible` 이 참인 돌은 훨씬 어둡게 그려졌다. `#item_pickup_time`, `#show_item_pickup` 은 재지 않았다.

## NB-897 progress_bar_renderer
- 함수: 0x14a538bb0
- 확신도: 높음 (키, 보이기 조건, 색 계산), 중간 (그림자 크기)

모든 값은 그리기 때마다 그 컨트롤의 property bag JSON 에서 직접 읽는다. 바인딩이 쓰는 곳과 같은 객체이므로 `property_bag` 에 적은 정적 값도 똑같이 쓰인다.

| 키 | 읽는 종류 | 없을 때 |
| --- | --- | --- |
| `is_storage_bar` | bool | false |
| `is_durability` | bool | false |
| `#progress_bar_visible` | bool | false |
| `#touch_progress_bar_visible` | bool | false |
| `#progress_bar_total_amount` | 수 | 0 |
| `#progress_bar_current_amount` | 수 | 0 |
| `drop_shadow` | bool | false |
| `round_value` | bool | false |

- 보이기: 기본은 `#progress_bar_visible` 이다. `is_storage_bar` 가 거짓이고 (`is_durability` 가 참이거나 입력 방식이 터치)이면 `#touch_progress_bar_visible` 을 대신 본다. 고른 키가 bool true 가 아니면 그리지 않는다. 그래서 `is_durability` 막대는 마우스 입력에서도 `#touch_progress_bar_visible` 이 있어야 보인다.
- 비율 r 은 current / total 이고 1 을 넘으면 1 이다.
- 바탕과 채움 색은 렌더러 객체의 값이다. `is_durability` 면 바탕을 검정(0, 0, 0)으로 두고, 채움 색을 색상 r / 3, 채도와 명도 1 의 HSV 에서 만든다. r 0 은 빨강, r 1 은 초록이고 r 0.37 은 주황(빨강 1, 초록 약 0.74), 0.9 는 초록 쪽이다.
- `round_value` 는 채움 길이를 정수 단위로 맞춘다. `is_storage_bar` 는 채움 길이를 바탕 폭 안으로 제한하고, 가득 찼을 때 렌더러의 다른 색(플래그가 켜진 경우)을 쓴다.
- `drop_shadow` 면 컨트롤보다 가로 세로 1 단위 큰 검정 사각형을 먼저 그리고, 바탕과 채움은 오른쪽과 아래를 1 화면 픽셀 줄여 그린다.

## NB-898 actor_portrait_renderer 의 property bag
- 함수: 0x145e7a8c0, 0x145e7a6f0 (scale, rotate, translate 세 값 읽기)
- 확신도: 높음 (키와 종류), 중간 (각도 증가량의 단위)

- `actor_id` 는 JSON 정수일 때만 64비트 정수로 읽고, 아니면 0 이다. 그 ID 의 엔티티를 지금 레벨에서 찾고, 없으면 그 그리기를 끝낸다. 식 문자열(`"(0 + $subtitle_text)"`)은 정수가 아니므로 0 이 되어 아무것도 그리지 않는다.
- `use_live_animation` 은 bool, `skin` 은 문자열을 JSON 으로 다시 읽어 `variant`, `mark_variant` 정수를 꺼낸다.
- `rotate_mode` 가 정확히 `auto`(대소문자 구분)이면 그리기 때마다 렌더러 객체 안의 각도에 프레임 시간에 상수를 곱한 값을 더한다. 아니면 각도를 0 으로 둔다. 각도는 렌더러 객체에 있으므로 컨트롤을 새로 만들면 처음 각도로 돌아간다.
- property bag 은 그리기마다 다시 읽는다. 화면 코드가 그 키를 다시 써 넣으면 팩이 적은 값은 남지 않는다(NPC 화면이 그렇게 하는지는 보지 않았다).

## NB-899 profile_image_renderer 의 `#profile_image_options`
- 함수: 0x14a5376b0 (갱신), 0x1429bd6f0 (옵션 읽기), 0x1429bd0e0 (옵션 객체), 0x1429bdc10 (이전 옵션과 비교)
- 확신도: 높음 (키), 낮음 (종류 번호의 뜻)

- property bag 의 `#profile_image_options` 문자열을 jsoncpp 로 JSON 으로 읽는다. 읽기에 실패하면 옵션이 없다.
- `type` 을 부호 없는 정수로 읽고 10 이상이면 옵션이 없다. `userId`, `url`, `profileHash` 를 문자열로 읽는다.
- 이전 옵션과 같으면 다시 요청하지 않는다. 다를 때만 새 옵션을 저장하고 그림을 요청한다.
- `type` 7 이 `url` 의 그림을 받는 종류라는 것은 실측이고, 종류별 요청 분기는 따라가지 않았다.

## NB-910 `textures/ui/White` 와 `textures/ui/white` 는 다른 파일이다
- 함수: 0x145e1efc0 (nineslice 판정과 그리기 분기, NB-566), 0x140daaa20 (텍스처 옆 `.json`, NB-563)
- 확신도: 높음. 두 파일을 설치된 1.26.70.3 클라이언트의 팩 묶음(`__brarchive`)에서 직접 꺼내 보았고, 실측 i2 와 맞는다.

- 대문자 `White` 는 `vanilla_base` 팩의 `textures/ui/White.png` 다. 2x2 RGB 흰색 텍스처이고, 옆에 `textures/ui/White.json` (`{"nineslice_size":1,"base_size":[2,2]}`)이 있다. `vanilla` 팩에는 이 이름의 파일이 없다.
- 소문자 `white` 는 `vanilla` 팩의 `textures/ui/white.png` 다. 15x15 RGBA 이고, 바깥 2 px 가 불투명한 검정, 안쪽 11x11 이 흰색이다. 옆 `.json` 은 없다. bedrock-samples 의 같은 파일과 바이트가 같다.
- 실행 파일에 `textures/ui/White` 문자열은 `debug` 속성(NB-903)에만 있다. 엔진이 이 이름을 따로 만들어 넣는 코드는 없다.

그리기 결과(NB-566 분기 순서):

| 텍스처 | nineslice | keep_ratio 기본(켬) | keep_ratio false |
| --- | --- | --- | --- |
| `White` | 옆 `.json` 의 1 | nineslice 이므로 keep_ratio 를 보지 않고 사각형 전체. 텍스처가 모두 흰색이라 color 로 칠한 단색 | 같음 |
| `white` | 없음 | 15x15 비율로 contain, 120x8 이면 가운데 8x8 (NB-568). 검은 테두리도 같이 줄어든다 | 사각형 전체로 늘임. 검은 2 px 테두리가 함께 늘어나 color 를 곱해도 검정으로 남고, 안쪽만 color 로 보인다 |

- `White` 의 nineslice 는 1 이고 base_size 가 텍스처 크기와 같아 화면 모서리 1 UI 단위가 텍스처 1 px 에 대응한다(NB-572). 가운데 조각의 uv 크기는 2 - 1 - 1 = 0 이다. 텍스처가 모두 흰색이라 늘이기에서는 차이가 보이지 않는다.
- clip 과 함께 쓰면 자르기는 조각마다 적용되고(NB-573), `clip_pixelperfect` 내림 floor(r x uv 크기) / uv 크기는 uv 크기가 0 인 가운데 조각에서 0 / 0 이 된다. ANI-49 의 `White` 실측(가운데가 사라지고 1 GUI 띠만 남음)은 이 가운데 조각과 1 텍셀짜리 테두리 조각(내림하면 자르기 0)으로 읽힌다. 조각별 결과를 끝까지 계산하지는 않았다.

## NB-911 dialog_background_opaque 의 보이는 테두리 두께
- 함수: 0x145e1efc0, 0x140db4340 (NB-572)
- 확신도: 높음. 텍스처 픽셀을 직접 읽었고 실측 i5 와 맞는다.

- `textures/ui/dialog_background_opaque.png` 는 16x16 이고 옆 `.json` 은 nineslice 4, base_size [16, 16] 이다. 그래서 NB-572 대로 화면 모서리 조각은 컨트롤 크기와 상관없이 4 UI 단위이고, 텍스처 1 px 이 1 UI 단위다.
- 모서리 4 px 안의 내용은 바깥 1 px 검정 외곽선, 그 안 2 px 흰색(위, 왼쪽) 또는 2 px 짙은 회색 `#555555`(아래, 오른쪽) 빗면, 그리고 가운데 색 `#c6c6c6` 이다. 둥근 모서리 자리 몇 px 은 투명하다.
- 따라서 눈에 띄는 검은 테두리는 1 GUI 두께이고, 빗면까지 합친 조각 전체가 4 GUI 다. 실측의 "약 1 GUI" 는 검은 외곽선을 잰 값으로 NB-572 와 어긋나지 않는다.

## NB-912 allow_debug_missing_texture false 는 첫 그리기만 건너뛰고, 그 뒤 한 텍셀로 늘인다
- 함수: 0x145e1efc0 (텍스처 정보 비교와 역수 저장), 0x145e1e980 (image 컴포넌트 생성자)
- 확신도: 높음 (분기와 필드), 중간 (대체 텍스처의 첫 텍셀이 자홍이라는 것은 실측 i13 에서 온 것)

- 그리기 때 받은 텍스처 정보(크기, 형식 등)를 컴포넌트에 저장한 값(+0x138)과 비교한다. 다를 때만 다음을 한다: 저장 값을 새 정보로 바꾸고 "다시 읽기" 비트를 켠다. 텍스처 상태 바이트(+0x50)가 0 이고 `allow_debug_missing_texture`(+0x1e1 비트 2)가 꺼져 있으면 여기서 그 그리기를 끝낸다. 그렇지 않으면 텍스처 px 크기의 역수를 +0x1d0 에 저장하고 계속한다.
- 저장 값을 먼저 바꾸므로 다음 그리기부터는 정보가 같아 이 블록 전체를 건너뛰고 바로 그린다. 즉 false 는 처음 한 번만 그리지 않는다.
- 생성자는 +0x1d0 을 (0, 0) 으로 둔다. false 인 없는 텍스처는 역수 저장을 건너뛰었으므로 +0x1d0 이 0 으로 남고, 정규화한 uv 와 uv_size 가 모두 0 이 된다(NB-565). 텍스처의 (0, 0) 한 점을 사각형 전체에 늘여 그리므로 대체 텍스처의 첫 텍셀 색 단색이 된다.
- 기본(켬)은 역수를 저장하므로 대체 텍스처 전체가 보인다. 실측 i13 에서 기본은 자홍과 검정 바둑판, false 는 자홍 단색이었다.
- 같은 비트를 쓰는 곳은 이 한 곳뿐이다. 그래서 `allow_debug_missing_texture: false` 로 없는 텍스처를 감출 수는 없다.

## NB-913 bilinear 는 재질 이름만 바꾼다
- 함수: 0x145e1efc0 (재질 번호, NB-575)
- 확신도: 높음 (재질 이름), 낮음 (실제 샘플러 상태)

- `bilinear` 비트는 재질을 `ui_textured_and_glcolor_bilinear_sprite`(grayscale 이면 `ui_grayscale_bilinear`)로 바꾸는 데만 쓰인다(NB-575).
- 설치된 클라이언트의 `resource_packs/vanilla/materials/ui.material` 은 이 두 재질에 `samplerStates` `textureFilter: "Bilinear"` 를 더한다. 그러나 Windows 렌더러가 실제로 쓰는 `renderer/materials/UISprite.material.bin` 에는 샘플러가 `s_MatTexture` 하나뿐이고 bilinear 변형 이름이 없다. 실행 파일이 `ui.material` 경로 문자열을 갖지 않아, 이 JSON 재질의 샘플러 설정이 적용되는지 코드로 확인하지 못했다.
- 실측 i11 에서 9x9 하트를 40x40 으로 늘였을 때 bilinear 켬과 끔이 눈에 띄게 다르지 않았다. 샘플러 설정이 렌더러에서 쓰이지 않는다는 뜻으로 읽을 수 있지만 추론이다.

## NB-957 NPC 외형 목록은 칸마다 초상 키를 다시 쓴다
- 함수: 0x143a57100 (칸 bag 쓰기, 클로저 vtable 0x150446468), 0x143a12150 (scale, rotate, translate 아홉 값 쓰기), 등록 0x143a13750 (NPC 화면 컨트롤러 생성, 0x143a144d7)
- 확신도: 높음 (쓰는 키와 값), 중간 (부르는 빈도)

- NPC 화면 컨트롤러는 컬렉션 `skins_collection`(바닐라 `npc_interact_screen.json` 의 `skin_model` 이 쓰는 컬렉션) 바로 앞에 칸 bag 쓰기 함수 0x143a57100 을 등록한다.
- 이 함수는 칸 인덱스(스크롤 위치 +0xd90 을 더한 값)가 외형 목록 범위 안이면 그 칸의 bag 에 다음을 쓴다: 외형 항목에 저장된 `scale_x/y/z`, `rotate_x/y/z`, `translate_x/y/z` 아홉 값, `skin`, `rotate_mode`, `actor_id`(지금 편집 중인 NPC 의 ID).
- `rotate_mode` 는 그 칸이 hover 된 칸(+0xda0)이면 `auto`, 아니면 빈 글이다. NB-898 대로 `auto` 만 돌므로 hover 한 외형만 돈다.
- `actor_id` 가 실제 NPC 이므로 초상은 그 NPC 의 상태를 따라 그려진다. 팩이 `property_bag` 에 적은 같은 이름의 키는 이 쓰기로 덮인다.

## NB-958 트림 재료 바인딩은 아이템의 `Trim.Material` 글을 그대로 준다
- 함수: 칸 값 0x1416a43a0 (클로저 vtable 0x15034f770), 전역 값 0x1416a2de0 (vtable 0x15034f560), 등록 0x14166c9f0 (컨테이너 화면, 문자열 컬렉션 0x146415c30, 문자열 전역 0x146410590), HUD 컨트롤러 0x14676ad10
- 확신도: 높음

- `#armor_trim_material`(0xe535d04e)은 컨테이너 화면 컨트롤러 공통 함수(22 NB-950)와 HUD 컨트롤러(0x14676ad10, 핫바)가 칸 컬렉션 문자열 바인딩으로 등록한다.
- 칸 값 함수는 그 칸 아이템의 사용자 데이터에서 compound `Trim` 의 문자열 `Material` 을 꺼내 그대로 돌려준다. 없으면 빈 글이다. 재료 등록 표와 대조하거나 아이템 종류(갑옷인지)를 보는 코드는 없다.
- `#inventory_selected_armor_trim_material`(0x9dc9c62d)은 컨테이너 화면 컨트롤러만 전역 문자열 바인딩으로 등록한다. 컨트롤러가 가진 플레이어(+0xd48)의 커서 아이템에서 같은 방식으로 꺼낸다. HUD 컨트롤러는 이 이름을 등록하지 않으므로 HUD 에서 이 전역을 읽으면 값을 주는 쪽이 없다(20 NB-849 와 같은 구조).
- 바닐라 아이콘이 등록되지 않은 재료의 갑옷을 그리지 않는 것은 item renderer 쪽이라 여기서 보지 않았다.

## NB-350 paper_doll_renderer 가 읽는 속성
- 함수: 0x14a52f0b0 (속성 읽기, 0x145e45510 의 custom 분기에서 부름), 0x142578a20 (다른 호출자)
- 확신도: 높음 (키 이름, 기본값, rotation 문자열 비교를 직접 읽음), 중간 (+0xd0 에 저장하는 `coco_presentation` 해시 두 개의 뜻)

custom 컨트롤의 렌더러가 `paper_doll_renderer` 이면 컨트롤 생성(0x145e45510)이 0x14a52f0b0 을 불러 정의에서 다음 키를 이름으로 읽는다. 속성 읽기 객체의 가상 함수로 읽으므로 값의 `$` 변수와 식 처리는 다른 속성과 같다.

| 키 | 형식 | 기본 |
| --- | --- | --- |
| `use_selected_skin` | bool | true |
| `use_skin_by_name` | bool | false |
| `use_live_player` | bool | false |
| `shrink_to_fit` | bool | false |
| `use_skin_gui_scale` | 모름 | 이름으로 읽지만 결과를 저장하는 자리를 이 함수에서 보지 못함 |
| `use_uuid` | 모름 | 위와 같음 |
| `camera_tilt_degrees` | 수 | 0 |
| `coco_presentation` | 문자열 | 빈 글. FNV-1a 64 해시가 미리 정한 두 값 중 하나일 때만 저장 |
| `rotation` | 문자열 | `none` |
| `starting_rotation` | 수 | 0 |

`rotation` 은 길이와 글자를 정확히 비교한다: `auto` 1, `gesture_x` 2, `custom_y` 3, `custom_y_head_follow_mouse` 4, 그 밖(`none` 포함) 0. `enable_scissor_test` 는 이 함수가 아니라 컨트롤 공통 속성 파서(0x145e5d9c0)가 읽는다. 모델 이름, 엔티티, 애니메이션을 받는 키는 이 목록에 없다. 스킨은 렌더러가 엔진 바인딩으로 받는다: `#paper_doll_skin`(FNV-1a 0x6a2e9de8)은 0x143a21380 에, `#classic_skin_index`(0x587a1225)는 스킨 화면 쪽 함수 셋(0x148d6eed0, 0x148d74230, 0x149498230)에 즉시값으로 있다. `button.turn_doll` 의 해시(0x57edfc42)는 실행 파일에 즉시값으로 없으므로 엔진 처리기가 아니라 JSON 매핑 안에서만 쓰이는 이름이다.

## NB-651 companion 텍스처 오류 두 가지는 resourcePackOverrides 에서만 난다
- 함수: 0x140dcd980 (오류 쓰기, vtable 0x15030ba10 슬롯 8), 0x140dc4cf0 (이 객체의 유일한 생성), 0x14eef8230 (생성의 유일한 호출자, 22 NB-928), 0x147237d60 (그 호출자), 0x140daaa20 (JSON UI image 가 옆 `.json` 을 읽는 함수, NB-563)
- 확신도: 높음 (생성자와 호출자 사슬), 중간 (가상 호출로 같은 객체를 받는 다른 길이 없다는 것)

- `Failed to resolve companion texture info for ...` 와 `Companion texture info for ... does not contain nine-slice insets. ...` 를 쓰는 객체는 Ore UI facet `vanilla.resourcePackOverrides` 의 정의 목록을 만들 때만 생긴다.
- JSON UI image 는 옆 `.json` 을 0x140daaa20 으로 읽고, 이 함수는 형식이 틀려도 로그 없이 그 값을 비워 둔다. 그래서 JSON UI image 에 준 잘못된 옆 `.json` 은 두 오류를 남기지 않는다. 실측 jui70-kb3 kb3-5 와 맞는다.

## NB-653 흑백 PNG 는 밝기가 알파가 된다
- 함수: 0x140b99790 (`mce::ImageUtils::loadImageFromMemory`), 0x140fe9560 (파일에서 읽기), 0x143d32d20 (형식 번호 바꾸기, 표 0x150386808), 0x144a067a0 (RGBA8 로 바꾸기), 0x1430379b0 (텍스처 읽기), 0x144b45220 (텍스처 올리기)
- 확신도: 높음 (채널 수에 따른 형식과 변환 값, JSON UI image 에서 실측과 맞음)

- PNG 는 stb_image 로 풀고, 채널 수를 지정하지 않으므로 파일의 채널 수가 그대로 남는다. 텍스처 읽기와 올리기는 RGBA8 이 아닌 8비트 형식을 0x144a067a0 으로 RGBA8 로 바꾼다.

| PNG | 채널 | 변환 뒤 RGB | 변환 뒤 알파 |
| --- | --- | --- | --- |
| 흑백 | 1 | 회색 값 | 회색 값 |
| 흑백 + 알파 | 2 | 회색 값 | 파일의 알파 |
| RGB | 3 | 그대로 | 255 |
| RGBA | 4 | 그대로 | 파일의 알파 |

- 그래서 1 채널 흑백 PNG 는 흰색만 불투명하고 어두울수록 비치며, 검정은 완전히 투명하다. 알파를 가진 흑백 PNG 는 RGBA 와 같은 결과다.
- 실측 jui70-kb4r kb4r-4: 파란 바탕 위 1 채널 PNG 의 밝기 0, 85, 170, 255 는 (0, 0, 255), (28, 28, 198), (113, 113, 198), (255, 255, 255) 로 그려졌다. 밝기를 색과 알파에 모두 쓴 계산값과 같다. 2 채널(알파 255)과 RGB PNG 는 같은 밝기의 불투명 회색이었다.

## NB-654 숫자 아이템 ID 는 등록 순서로 정해지고 클라이언트는 서버 값을 따른다
- 함수: 0x1431999e0 (숫자 ID 로 찾기), 0x1431a97e0, 0x1431aefe0 (레지스트리 비우기, 카운터를 256 으로), 0x1433d89b0 (코드로 등록하는 바닐라 아이템, 호출자 0x1431b5c90), 0x1431a53e0, 0x14319e790, 0x14319e330, 0x14319be90, 0x14319c3c0 (팩의 아이템 정의 등록), 0x143ef5bb0, 0x1431b69c0, 0x1431ae3e0 (클라이언트가 서버 목록을 적용)
- 확신도: 높음 (카운터, 코드 등록이 먼저인 것, 서버 값 적용), 높음 (팩 목록을 앞에서부터 도는 것), 중간 (어느 바닐라 아이템이 팩 정의 쪽인지, 목록의 앞이 팩 순서의 위쪽이라는 것은 실측에서 옴).

- 아이템의 숫자 ID 는 아이템 객체 +0xaa 의 부호 있는 16비트 값이다. 레지스트리를 비울 때 카운터(+0x290)를 256 으로 두고, 새 아이템을 등록할 때마다 카운터 값을 주고 1 올린다.
- 코드에 적힌 바닐라 아이템이 정해진 순서로 먼저 등록되고, 팩의 아이템 정의 파일에서 온 아이템(데이터로 옮겨진 바닐라 아이템과 커스텀 아이템)이 그다음에 목록 순서로 번호를 받는다. 그래서 커스텀 아이템 때문에 밀릴 수 있는 것은 정의 파일에서 온 아이템뿐이고, 코드로 등록하는 아이템의 번호는 커스텀 아이템 수와 관계없이 같다. 바닐라 아이템이 코드에서 정의 파일로 옮겨질 때마다 경계가 달라진다.
- 클라이언트는 서버가 보낸 아이템 목록(이름, ID, 컴포넌트 여부 등)의 ID 로 자기 아이템의 번호를 바꾸고, 모르는 이름은 그 ID 로 새로 만든다. ID 가 -1 인 항목은 건너뛴다. 그래서 JSON UI 의 `#item_id_aux` 가 무엇을 그리는지는 접속한 월드나 서버의 배정에 달려 있다.
- 정의 파일 목록을 만드는 0x1431a4930 은 팩 목록(항목 0x120 바이트)을 첫 항목부터 돌며 팩마다 `items` 폴더의 파일을 모은다. 그래서 번호는 팩 단위로 이어지고, 앞 팩의 아이템이 뒤 팩의 아이템보다 작은 번호를 받는다. 커스텀 아이템이 바닐라 정의 아이템보다 앞이라는 아래 실측과 맞으므로, 데이터로 정의된 바닐라 아이템은 모두 커스텀 아이템 수만큼 밀린다.
- 실제 경계 번호(표의 850, 852)는 이 코드에서 나오지 않는다. 설치본의 바닐라 행동 팩이 정의하는 아이템은 새 팩부터 1.26.70 셋(ice_ball, ice_crystal, icicle), 1.26.50 둘(red_shrub, shelf_mushroom), 창 일곱, 꾸러미 열일곱, 1.21.0 과 1.21.10 넷(breeze_rod, ominous_trial_key, trial_key, wind_charge)이다. 아래 실측의 번호는 이 순서와 같다.
- 실측 jui70-kb4r kb4r-5(커스텀 아이템 없음), kb4r-6(커스텀 아이템 3개), 월드 `BedrockMCP test`: 1, 306, 849 .. 853 은 두 판에서 같은 그림이었다. 866, 882 .. 885 는 달랐고, 커스텀이 없을 때 882 이던 노란 꾸러미가 커스텀 3개일 때 885 로 갔다. 밀린 양이 커스텀 아이템 수와 같으므로, 커스텀 아이템은 이 바닐라 아이템보다 먼저 번호를 받는다.
- 실측 jui70-kb5r kb5r-2(커스텀 없음), kb5r-3(커스텀 3개), 같은 월드: 처음 밀리는 번호는 854 다. 커스텀이 없을 때 854 .. 856 은 ice_ball, ice_crystal, icicle, 857 과 858 은 red_shrub 와 shelf_mushroom, 859 .. 865 는 창(copper, diamond, golden, iron, netherite, stone, wooden), 866 부터는 꾸러미이고, 886 은 wind_charge, 887 은 사과, 888 은 발광 열매, 889 는 빈칸이었다. 커스텀 3개를 더하면 그 셋이 854 .. 856 을 받고, 본 칸 모두에서 바닐라 아이템이 3 만큼 뒤로 갔다(857 ice_ball, 860 red_shrub, 889 wind_charge). 853 은 같았다.

## 남은 것

- flip_book 속성 참조의 `initial_uv`: 문자열은 바이너리에 1개 있으나 읽는 곳을 찾지 않았다.
- 렌더 컨텍스트의 텍스처 로드 함수(가상 호출) 안: 실제 확장자 시도 순서, 대소문자 처리, 없는 텍스처일 때 쓰는 대체 텍스처, zip_folder 처리.
- 셰이더 쪽: 점 샘플링과 bilinear의 실제 샘플러 상태, premultiplied 여부, grayscale 식, 누적 알파 곱셈 위치.
- texture_backwards_compatibility_mapping.json의 back_compat_texture가 언제 쓰이는지.
- 렌더 컨텍스트 그리기 함수가 위치와 크기를 화면 픽셀에 맞추는 규칙(measurements.md fraction-pos는 바깥쪽으로 넓혀 칠한 것으로 보임).
- image_cycler, label_cycler: 이 문서에서 다시 보지 않았다. image_cycler는 09 문서 NB-415의 `images` 항목과 image 속성(IMG 파서)을 함께 받는다는 것까지만 안다.
- uv, flip_book, aseprite_flip_book 애니메이션이 uv를 바꾸는 방식.
- NB-895 를 부르는 쪽. 저장소 vtable 의 +0x70 칸으로만 불리고 호출 지점은 가상 호출이라 찾지 못했다. 월드에 들어갈 때 한 번이라는 것은 1.26.65.1 실측이다.
- `#charged_item` 이 화살 그림을 내는 값과 `#item_pickup_time`, `#show_item_pickup` 의 실측(NB-896).
- `#armor_trim_material` 을 쓰는 나머지 함수(0x1414e9e60, 0x14a523230, 0x14e6357f0)의 쓰임. 컨테이너와 HUD 바인딩 값은 NB-958 이다.
- bilinear 재질의 실제 샘플러 상태(NB-913).

## 실측 제안

모두 HUD에 붙인 panel 안에서, 배경과 구별되는 색의 panel 위에 그린다. GUI 배율을 기록하고 스크린숏 픽셀로 판정한다. 텍스처는 1.26.70.3 바닐라에 있는 것만 쓴다(contents.json에서 존재 확인: `textures/ui/heart.png` 9x9, `textures/ui/title.png` 1937x333, `textures/ui/cell_image` 10x10과 .json, `textures/ui/dialog_background_opaque` 16x16과 .json, `textures/ui/white.png`).

I-1 keep_ratio 기본값. image 셋을 200x20 panel 안에 나란히 둔다.
```
{"a": {"type": "image", "texture": "textures/ui/title", "size": [200, 20]}}
{"b": {"type": "image", "texture": "textures/ui/title", "size": [200, 20], "keep_ratio": false}}
{"c": {"type": "image", "texture": "textures/ui/title", "size": [200, 20], "keep_ratio": true}}
```
- 코드 읽기(NB-568): a와 c는 약 116x20 크기로 가운데(x 약 42에서 158)에만 그려지고, b는 200x20 전체에 납작하게 늘어난다.
- a가 b와 같으면 keep_ratio 기본값이 꺼져 있거나 다른 곳에서 끈다.

I-2 White와 white. 120x8 image 넷: `textures/ui/White`, `textures/ui/white`, 둘 다 `"keep_ratio": false`인 것 둘. color [1, 0, 0].
- 코드와 파일(NB-910): `White` 둘은 120x8 전체 빨강, `white` 기본은 가운데 8x8(검은 테두리 포함), `white` + false 는 검은 2 px 테두리가 늘어난 안쪽만 빨강. 실측 i2 와 같다.

I-3 uv 단위. heart(9x9) image 40x40, keep_ratio false, `"uv": [0, 0], "uv_size": [4, 9]`. 그리고 `"uv": [5, 0], "uv_size": [4, 9]`.
- 코드: 하트 왼쪽 4 px 열과 오른쪽 4 px 열이 각각 40x40으로 늘어난다. 1 텍스처 px이 10 UI 단위 폭이 된다.

I-4 uv_size 기본값. heart image 40x40, keep_ratio false, uv [3, 3], uv_size 없음.
- 코드: uv_size가 9x9 전체로 잡혀 텍스처 밖(오른쪽 아래 3 px)을 읽는다. 밖 부분이 투명인지, 반복인지, 가장자리 늘임인지로 샘플러 반복 방식도 알 수 있다.

I-5 nineslice 화면 크기. `dialog_background_opaque` image 200x40과 20x20. `cell_image` image 50x50.
- 코드: dialog는 모서리 조각이 화면에서 4 UI 단위로, 크기와 상관없이 같다. 그 안의 검은 외곽선은 텍스처 1 px 이라 1 UI 단위로 보인다(NB-911, 실측 i5). cell_image는 테두리 1 UI 단위이며 텍스처 2 px 테두리가 1 UI 단위로 줄어 보인다.

I-6 nineslice 속성 덮기. heart image 60x30, `"nineslice_size": [2, 2, 2, 2]`, keep_ratio 생략.
- 코드: 속성 nineslice가 있으므로 keep_ratio를 보지 않고 60x30 전체에 그린다. 모서리 2x2 UI 단위는 하트 모서리 2x2 px 그대로다.

I-7 tiled. heart image 60x20, `"tiled": true`. 그리고 `"tiled": "x"`, `"tiled": "y"`, `"tiled": true, "tiled_scale": [2, 2]`.
- 코드: true는 9x9 칸이 가로 6.67개, 세로 2.22개. 마지막 칸은 하트 왼쪽 6 px, 위 2 px만 보인다. x는 9 폭 칸이 가로로 반복되고 각 칸 높이 20(세로로 늘임). y는 폭 60으로 늘인 칸이 세로로 반복. scale 2는 18x18 칸.

I-8 clip. White(또는 I-2 결과로 정한 늘이기 되는 텍스처) image 100x10 넷, keep_ratio false, color 서로 다르게:
```
{"clip_direction": "left", "clip_ratio": 0.25}
{"clip_direction": "right", "clip_ratio": 0.25}
{"clip_direction": "center", "clip_ratio": 0.5}
{"clip_direction": "left", "clip_ratio": 1.0}
```
- 코드: left는 x 0에서 75까지, right는 25에서 100까지, center는 25에서 75, 높이 2.5에서 7.5. 마지막은 아무것도 안 그림. 텍스처가 2x2 px이면 clip_pixelperfect 때문에 비율이 0.5 단위로 내려간다: left 0.25는 0으로 내려가 100 전체가 그려진다. 같은 것을 `"clip_pixelperfect": false`로 하면 75. 이것으로 텍스처 px 크기(2x2인지 15x15인지)도 알 수 있다.

I-9 확장자 순서. 시험 팩에 `textures/ui/jui_ext_probe.tga`(빨강 4x4)와 `textures/ui/jui_ext_probe.png`(파랑 4x4)를 함께 넣고 `"texture": "textures/ui/jui_ext_probe"`로 그린다.
- 코드(NB-562): 빨강(.tga 우선).

I-10 default_size_scales_to_ratio. title image에 `"default_size_scales_to_ratio": true`, size `["default", 20]`. 그리고 size 없음.
- 코드: 첫째는 너비 약 116.3(20 / 333 * 1937), 둘째는 1937x333(텍스처 px 크기). ui_tree 사각형으로 판정한다.

I-11 grayscale, bilinear. heart image 90x90, keep_ratio false, 넷: 기본, grayscale, bilinear, 둘 다.
- 코드: grayscale은 무채색. bilinear 는 재질 이름만 바꾸고 실제 샘플러는 렌더러 쪽이라 코드로 정하지 못했다(NB-913). 실측 i11 은 40x40 에서 차이가 보이지 않았다. 더 크게(heart 를 `uv_size` [2, 2] 로 200x200) 늘려 경계를 다시 본다.

I-12 gradient. custom gradient_renderer 100x20, color1 [1, 0, 0, 1], color2 [0, 0, 1, 1], 세로와 `"gradient_direction": "horizontal"`, `"gradient_direction": "Horizontal"`.
- 코드: 세로는 위 빨강 아래 파랑, horizontal은 왼쪽 빨강 오른쪽 파랑, 대문자 H는 세로.

I-13 없는 텍스처. `textures/ui/jui_does_not_exist` image 40x40 둘: 기본, `"allow_debug_missing_texture": false`.
- 코드(NB-912): 첫째는 대체 텍스처(자홍과 검정 바둑판) 전체, 둘째는 첫 프레임만 건너뛴 뒤 대체 텍스처 첫 텍셀 색 단색. 실측 i13 과 같다.

NB-896, NB-897 확인용 키트(`golden-measure/cases` 형식, 마우스 입력에서 잰다):

```js
import { root, TL } from './lib/jui70.mjs';

const bar = (bag, extra = {}) => ({ type: 'custom', renderer: 'progress_bar_renderer', size: [60, 4], ...TL, property_bag: { '#progress_bar_total_amount': 100, '#progress_bar_current_amount': 37, ...bag }, ...extra });
const item = (v, extra = {}) => ({ type: 'custom', renderer: 'inventory_item_renderer', size: [16, 16], ...TL, property_bag: { '#item_id_aux': v }, ...extra });

export const cases = [
  { id: 'c-pbar-durability-vis', root: root(10, { a: bar({ '#progress_bar_visible': true, is_durability: true }), b: bar({ '#progress_bar_visible': true, '#touch_progress_bar_visible': true, is_durability: true }, { offset: [70, 0] }), c: bar({ '#progress_bar_visible': true }, { offset: [140, 0] }) }) },
  { id: 'c-item-glint-bit', root: root(20, { a: item(65536), b: item(65536 + 32768, { offset: [30, 0] }) }) },
];
```

- c-pbar-durability-vis, 코드(NB-897): a 는 그리지 않는다(`is_durability` 는 터치 키를 본다). b 는 검정 바탕에 주황 채움 37%. c 는 렌더러 기본 바탕과 채움 색.
- c-item-glint-bit, 코드(NB-896): a 와 b 는 같은 숫자 ID 1 이고 데이터 값 0 이다. b 만 반짝임이 켜진다. 블록이 3D 로 그려질 때 반짝임이 보이는지가 ANI-23 의 남은 질문이다. 0x1010000 보다 작은 값이라 NB-895 다시 쓰기에 걸리지 않는다.
