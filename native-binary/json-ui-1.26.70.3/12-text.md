# 12 label 글자 측정과 그리기

대상: Minecraft Bedrock Windows 1.26.70.3 (`Minecraft.Windows.exe`). label 속성 파싱(0x145e6f7f0), 측정, 줄 나눔, 비트맵 글꼴 폭, 글꼴 선택을 다룬다. 속성 형식과 오류 메시지는 09 NB-413 에 이미 있고, 여기서는 그 값이 어디에 저장되고 크기와 그리기에 어떻게 쓰이는지 적는다.

게임 데이터 기준: 설치본 1.26.7003.0 의 `data/resource_packs/vanilla/__brarchive/font.brarchive` (235 항목), `font/minecraft-ten.ttf`, `font/smooth/*`, `data/fonts/Mojangles.ttf`.

## NB-520 label 컴포넌트의 저장 위치와 생성자 기본값

- 함수: 0x145e6f7f0 (파서), 0x145e23dc0 (생성자), vtable 0x1504f8340
- 확신도: 높음. 파서가 쓰는 오프셋과 생성자 초기값을 직접 읽었다.

label 컴포넌트는 0x300 바이트다. 파서가 쓰는 자리는 다음과 같다.

- `text` +0x148. 글이 `#` 로 시작하면 0x140dd3160 으로 바인딩/속성 이름으로 따로 처리한다.
- `color` +0x114..+0x120, 기본 흰색. `locked_color` +0x128, 없으면 `color` 값. `locked_alpha` +0x124, 기본 1.0.
- `font_size` +0x138 (0x140db49e0, 기본 1 = normal). `font_scale_factor` +0x13c, 기본 1.0. `line_padding` +0x140, 기본 0. `text_alignment` +0x144 (0x140db2770, 기본 0 = left).
- 플래그 바이트 +0x2fc: bit0 shadow, bit2 localize, bit4 hide_hyphen, bit5 enable_profanity_filter, bit7 backup 글꼴 있음. 생성자는 0x44 를 넣으므로 localize 는 기본 켜짐이고 bit6 도 기본 켜짐이다(bit6 의 뜻은 모름).
- `notify_ellipses_sibling` +0x2fd bit0. `notify_on_ellipses` 이름 목록 +0x2c0.
- 주 글꼴 핸들 +0x70, backup 글꼴 핸들 +0xc0.

09 의 properties.json 은 `font_size` 기본을 null 로 적었지만 실제 효과는 normal 이다.

## NB-521 font_type 이름 해석

- 함수: 0x14256f6e0, 별칭 찾기 0x142568e60, 메시지 0x142576e00
- 확신도: 높음. 문자열 비교와 슬롯 선택을 직접 읽었다.

비교는 대소문자를 구분하는 정확 일치다.

- `rune`: RuneFont (font/ascii_sga, 표준 은하 문자)
- `smooth`: smooth 글꼴 슬롯
- `unicode`: UnicodeFont (font/glyph_ 페이지만)
- `default` 또는 빈 문자열: DefaultFont
- 그 밖의 이름: font_metadata.json 의 글꼴 이름과 별칭(`MinecraftTen`, `SmoothFontLatin`, `SmoothFontWithHangulFallback`, `SmoothWithEmoticons`, `MinecraftTenEmoticon`, `SmoothSmall` 등)에서 찾는다. 못 찾으면 `Could not find font alias {}` 를 남기고 기본 글꼴을 쓴다.

label 파서는 `font_type` 이 해석되지 않으면 화면의 기본 글꼴, 그것도 없으면 전역 기본 글꼴을 쓴다. `backup_font_type` 은 있을 때만 +0xc0 에 넣고 +0x2fc bit7 을 켠다.

## NB-522 기본 글꼴 묶음 구성

- 함수: 0x14256a370, 0x14256b5e0, 0x14256c810, 경로 정적 초기화 0x142584890
- 확신도: 높음. 등록 호출의 이름과 경로 인자를 읽었다.

| 이름 | ASCII 원본 | 유니코드 페이지 |
| --- | --- | --- |
| DefaultFont | font/default8 | font/glyph_XX |
| UIFont | font/default8 | font/glyph_XX |
| RuneFont | font/ascii_sga | 없음 |
| UnicodeFont | 없음 | font/glyph_XX |
| SmoothFontLatin, SmoothSmall | font/smooth/smooth_ (msdf) | |

못 찾은 글자 그림은 `font/notfound` 를 쓴다. 바닐라 font.brarchive 에는 glyph_00..glyph_FF 중 225 페이지(256x256, glyph_E0 만 512x512)가 있고 `glyph_sizes.bin` 은 없다.

## NB-523 font_metadata.json 키

- 함수: 0x14257b010
- 확신도: 중간. 키 문자열과 읽는 순서는 확인했고 각 키의 효과는 일부만 읽었다.

읽는 키: `version`, `fonts`, `font_format`, `font_name`, `generate_pages_on_start`, `lowPerformanceCompatible`, `ascii_font_file`, `unicode_file_prefix`, `first_page`, `last_page`, `font_aliases`, `alias`, `font_reference`, `font_ranges`, `first`, `last`, `font_language_code`, `font_scale`, `font_scale_factor_override`.

바닐라 파일 내용: `MinecraftTen` 은 ttf(`font/minecraft-ten`), `OldSmoothFont` 는 msdf(`font/smooth/smooth_`). `SmoothWithEmoticons` 는 57600..57855 범위를 UnicodeFont 로 넘기며 `font_scale` 0.65, `SmoothSmall` 은 `font_scale_factor_override` 1.0 을 쓴다.

## NB-524 비트맵 ASCII 글꼴 json

- 함수: 0x142533cc0 (Font vtable 0x15039b2b0 슬롯 26)
- 확신도: 높음. 기본값과 허용 범위를 직접 읽었다.

`<ascii 파일>.json` 의 키는 `ascii_extended`, `ascii_character_height`, `ascii_character_y_offset` 이다. `ascii_extended` 가 bool 일 때만 나머지를 읽는다.

- `ascii_extended` true: 높이 기본 12, y 오프셋 기본 -3. false: 8 과 0.
- `ascii_character_height` 는 8..16, `ascii_character_y_offset` 은 -128..128 만 받는다. 범위를 벗어나거나 `ascii_extended` 가 bool 이 아니면 8, 0, false 로 남는다.

바닐라 값: default8.json 은 extended, 높이 12, y -3. ascii_sga.json 은 높이 8, y 0.

## NB-525 ASCII 글자 폭 계산

- 함수: 0x142533cc0, 글자 폭 조회 0x142537b80
- 확신도: 높음. 계산식을 읽었고 바닐라 텍스처로 값을 다시 계산했다.

페이지 텍스처를 가로 16칸으로 나눈다. 칸 폭은 텍스처 폭/16, 칸 높이는 글자 높이 x 텍스처 높이/128 이다. 한 페이지의 글자 수는 (128/높이) x 16 이고 default8 은 160, 높이 8 글꼴은 256 이다.

각 글자 칸을 오른쪽 열부터 보며 알파가 0 이 아닌 픽셀이 있는 가장 오른쪽 열을 찾는다. 픽셀 폭은 그 열 번호 + 1 (비어 있으면 0)이다. 진행 폭은 픽셀 폭 / (칸 폭 x 0.125) + 1.0 이다. 즉 칸을 8 단위로 본 폭에 1 을 더한다. 첫 페이지의 공백(0x20)은 4.0 으로 고정한다.

바닐라 default8 로 계산한 진행 폭(normal 크기 단위):

- 2: `!` `'` `,` `.` `:` `;` `i` `|`
- 3: `` ` `` `l`
- 4: 공백, `"` `(` `)` `*` `I` `[` `]` `t` `{` `}`
- 5: `<` `>` `f` `k`
- 7: `@` `~`
- 6: 나머지 출력 가능한 ASCII (숫자, 대부분의 영문 대소문자, `#$%&+-/=?\^_` 등)

## NB-526 글자 순서 표

- 함수: 0x142536fb0, 0x142536f70, 0x142536f90; 표 0x15039d698, 0x15039da98, 0x15039c090, 0x15039c890
- 확신도: 높음. 표를 직접 읽었다.

`ascii_extended` false 이면 256 개짜리 옛 표(Java 순서: 0..31 은 악센트 문자와 몇 기호, 32..126 은 ASCII, 128 이후 CP437 비슷한 문자)를 쓴다. true 이면 480 개짜리 확장 표를 쓴다(앞 224 개는 같고, 뒤에 라틴 확장, 키릴, 그리스 문자가 붙는다). 0x80 미만 코드 포인트는 번호가 그대로 칸 번호다. 그 이상은 정렬된 (코드 포인트, 번호) 표에서 찾는다. 확장 글꼴의 페이지 수는 json 이 아니라 글꼴 객체 +0x2f0 값이고, 바닐라는 default8, default8_1, default8_2 세 장이다.

## NB-527 문자열 전체를 유니코드 페이지로 그리는 조건

- 함수: 0x142550280
- 확신도: 높음.

문자열에 다음 조건을 모두 만족하는 글자가 하나라도 있으면 그 문자열 전체를 glyph_XX 유니코드 페이지로 그리고 잰다: 0x7f 초과, 0xa0 아님, E000..F8FF(사용자 영역) 아님, ASCII 표에 없거나 표 번호가 페이지에 담긴 글자 수를 넘음. 그래서 한 글자 때문에 같은 줄의 영문 폭도 바뀐다. 0 과 0xa0 은 공백으로 그린다.

## NB-528 서식 코드

- 함수: 0x1425535c0 (Font vtable 슬롯 4 0x142556d40 이 부름), 색 찾기 0x1427c22a0
- 확신도: 높음.

`§` 다음 한 글자를 서식으로 본다.

- 숫자와 `a`..`w`: `§x` 이름으로 색을 찾는다. 모르는 코드는 흰색. 알파는 원래 값을 유지한다.
- `k` 난독(같은 진행 폭의 다른 글자를 무작위로 그린다), `l` 굵게, `o` 기울임.
- `r`: 기본 색(또는 덮어쓴 색)으로 돌리고 난독과 기울임을 끈다.
- `m`, `n`: 일반 모드에서는 색 찾기로 가고, 다른 그리기 모드에서만 취소선과 밑줄이다.

`§` 와 다음 글자는 폭에 들어가지 않는다. 색 기호를 보이게 하는 모드에서는 `§` 자체도 그린다.

## NB-529 굵게, 결합 문자, 줄 끝 처리

- 함수: 0x1425535c0
- 확신도: 높음(코드), 줄 끝 1.0 의 실제 크기 효과는 중간.

굵게는 같은 글자를 두 번 그린다. 두 번째는 ASCII 글자면 x+1.0, 유니코드 페이지 글자면 x+0.5 이고 진행 폭도 그만큼 늘어난다. 유니코드 일반 범주가 결합 부호인 글자는 자기 폭만큼 x 를 뒤로 당겨 앞 글자 위에 겹친다. 글자를 그린 뒤 줄 끝 위치는 누적 폭 - 1.0 으로 기록한다(마지막 글자의 오른쪽 여백 1 을 뺀다). 시작 y 는 0.5 x 줄 간격 인자이고 줄바꿈마다 줄 높이 + 그 인자를 더한다.

## NB-530 그림자

- 함수: 0x14254fe00
- 확신도: 높음.

shadow 가 켜지면 먼저 그림자 색으로 한 번 그리고 본문을 그린다. 그림자 오프셋은 x, y 모두 ASCII 로 그리는 문자열이면 1.0, NB-527 로 유니코드 페이지가 강제된 문자열이면 0.5 이다. 그림자는 측정 크기를 바꾸지 않는다(측정 경로에 오프셋이 없다).

## NB-531 font_size 와 font_scale_factor

- 함수: 0x145e25950 (label 갱신 vtable 슬롯 16), 표 0x1504f9f30
- 확신도: 높음.

글자 배율 = 표[font_size] x font_scale_factor. 표는 small 0.5, normal 1.0, large 2.0, extra_large 4.0 이고 번호 4 이상은 0 이다. font_scale_factor 를 정수로 반올림하는 코드는 이 경로에 없다. 측정 함수(0x1425508e0)는 최대 폭을 배율로 나눠 글꼴 단위로 줄을 나누고 줄 높이에 배율을 곱한다.

## NB-532 측정에 넘기는 최대 폭과 높이

- 함수: 0x145e25950
- 확신도: 높음.

layout 의 크기 모드가 기본(0)인 축은 32767 을 최대값으로 쓴다.

- 두 축 다 기본: 32767 x 32767
- x 만 기본: 폭 32767, 높이는 컨트롤 높이
- y 만 기본: 폭은 컨트롤 폭, 높이 32767
- 둘 다 지정: 컨트롤 폭과 높이

여기에 max_size 가 켜져 있으면 그 값으로 줄이고 min_size 가 켜져 있으면 그 값으로 올린다. 두 값이 모두 1.19e-7 보다 작으면 재지 않는다. 그래서 `size` 를 주지 않은 label 은 줄을 나누지 않고 한 줄로 잰다(`\n` 은 지킨다).

측정 입력에는 배율, line_padding, shadow, hide_hyphen, 정렬이 들어간다. 주 글꼴이 글을 다 그리지 못하고(0x142552e40) backup 글꼴이 있으면 backup 으로 잰다.

## NB-533 size 를 주지 않은 label 의 크기는 글자 크기

- 함수: 0x145e25950, 0x145eb8540, 0x140e80200
- 확신도: 중간. 크기 저장과 재계산 호출은 확인했다. 0x140e80200 이 만든 항이 절대값 항이라는 판단은 항 생성 인자(종류 0)에서 추론했다.

측정 뒤 내용 크기는 기본 축이면 잰 값, 아니면 컨트롤 크기이고, min_size 가 켜져 있으면 그 값과 큰 쪽을 쓴다. 컴포넌트 +0x14(폭), +0x18(높이)에 저장한다. 높이가 바뀌면 `newline_refresh` 를 보낸다.

그 다음 0x145eb8540 은 컨트롤 폭과 내용 폭이 다르면 Width 규칙을, 높이가 다르면 Height 규칙을 다시 만든다. 0x140e80200 은 컨트롤의 컴포넌트 중 크기 모드가 기본인 것의 내용 크기 최댓값으로 기존 항을 지우고 하나의 항을 넣는다. 즉 label 은 08 NB-305 의 "기본 크기 = 부모 100%" 대신 글자 크기를 쓴다. NB-305 는 label 같은 내용 크기 컴포넌트가 없는 컨트롤에 해당한다.

## NB-534 줄 나눔 규칙

- 함수: 0x1425508e0
- 확신도: 높음(순서), 중간(줄 수 제한 인자의 뜻).

- 최대 폭을 배율로 나눈다. 공백 한 글자 폭보다 좁으면 아무 줄도 만들지 않고 높이 0 을 돌려준다.
- 지금 위치에서 다음 공백 또는 `\n` 까지를 한 토큰으로 자른다. 토큰은 그 공백이나 줄바꿈을 포함한다.
- 현재 줄 + 토큰의 폭이 최대 폭 이하면 붙인다. 붙인 결과가 `\n` 으로 끝나면 그 줄을 내보낸다.
- 넘치면, 토큰 혼자 폭이 최대 폭 이상인 경우 NB-535 의 단어 끊기로 간다. 아니면 현재 줄을 내보내고 토큰으로 새 줄을 시작한다. 토큰이 공백 하나뿐이면 현재 줄 끝에 붙이고 바로 뒤 `\n` 하나를 먹는다.
- 줄을 내보낼 때마다 y 에 줄 높이 x 배율을 더한다. 결과 높이는 마지막 y + 줄 높이 x 배율 - 시작 y 를 정수로 자른 값이다.

폭 비교는 글꼴의 정수 폭 함수를 쓰고 비교는 "이하"이다. 그래서 글자 폭이 최대 폭과 꼭 같으면 줄이 나뉘지 않는다.

## NB-535 긴 단어 끊기와 하이픈

- 함수: 0x142551b20, 들어가는 글자 수 0x142552fb0, 하이픈 판정 0x1425526d0
- 확신도: 높음(판정 조건), 중간(판정 스위치의 출처).

한 토큰이 최대 폭보다 넓으면 들어가는 글자 수만큼 앞 조각을 한 줄로 내보내고 나머지를 다시 잰다. 앞 조각 끝에 `-` 를 붙이는 조건:

- 판정 스위치(전역 객체 0x1539a8038 의 가상 호출 결과)가 켜져 있다.
- 자르는 자리 앞뒤 글자(§ 서식 쌍은 건너뜀) 중 어느 쪽도 `-` 가 아니고, 앞 글자가 공백이나 0 이 아니다.
- 앞 글자와 뒤 글자가 모두 다음 범위 밖이다: 1100..11FF, 2329..232A, 2E80..A4CF, AC00..D7FF, F900..FAFF, FE10..FE6F, FF01..FFEF, 1B000..1B16F, 20000..323AF. 즉 한중일 문자와 한글 사이에서는 하이픈 없이 자른다.
- 앞 조각이 이미 `-` 로 끝나지 않는다.

`hide_hyphen` 은 label 측정 입력에 들어가지만 이 판정 스위치와 같은 값인지는 확인하지 못했다.

## NB-536 줄 높이와 line_padding

- 함수: 0x1425508e0, 0x1425535c0
- 확신도: 낮음. 줄 높이는 글꼴 가상 호출 값이고 비트맵 글꼴에서의 숫자는 읽지 못했다.

줄 높이는 글꼴 객체의 가상 함수가 돌려준다. 그리기 쪽은 줄마다 줄 높이 + 줄 간격 인자를 더하고 첫 줄을 그 인자의 절반만큼 내린다. 이 인자가 `line_padding` 이라고 보지만 측정 경로(0x1425508e0)에는 줄 간격 인자를 더하는 곳이 보이지 않았다. 측정 높이에 line_padding 이 들어가는지는 실측으로 정한다.

## NB-537 가운데 정렬 그리기 경로

- 함수: 0x142550450
- 확신도: 중간. 계산은 읽었고 label 의 text_alignment 와의 연결은 추론이다.

정렬 플래그가 켜지면 글을 `\n` 으로 나눠 줄마다 x 를 시작 x - 0.5 x (그 줄의 폭)으로 둔다. 줄 폭은 정수 폭 함수 값이다. 꺼지면 한 번에 그린다. right 정렬의 x 계산은 이 함수에서 찾지 못했다.

## NB-538 줄임표 알림

- 함수: 0x145e25950, 0x145e299e0
- 확신도: 중간. 이벤트 이름과 대상은 읽었고 줄임표를 넣는 위치는 읽지 못했다.

측정이 줄임표를 썼다고 알려 주면 label 은 `#using_ellipses` 를 내보내고 `notify_on_ellipses` 에 적힌 이름의 컨트롤(`notify_ellipses_sibling` 이 켜지면 형제 쪽)에 알린다. 측정 결과의 줄별 정보는 컴포넌트 +0x2a0 에 남는다.

## NB-539 edit_box 입력 폭 검사도 같은 측정을 쓴다

- 함수: 0x145e2c030
- 확신도: 중간.

입력 글의 글자 수가 최대 길이를 넘으면 거부하고, 한 줄 제한 모드에서는 0x1425508e0 으로 잰 폭이 컨트롤 폭 이하일 때만 받는다. label 과 같은 측정 규칙이 입력 칸에도 쓰인다.

## 실측 제안

모두 기본 글꼴, 줄바꿈 없는 짧은 글, 부모는 충분히 넓은 panel 이다. label 의 rect 폭과 높이를 잰다.

- `AAAA` normal: NB-525, NB-529 예상 폭 4 x 6 - 1 = 23. 24 면 줄 끝 -1 이 크기에 반영되지 않는 것이다.
- `iiii` 와 `WWWW` normal: 예상 7 과 23. 글자별 폭 표 확인.
- `AAAA` small, large, extra_large: 예상 11.5(또는 반올림 값), 46, 92. 반올림 여부 확인.
- `AAAA` 에 font_scale_factor 1.5: 예상 34.5 근처. font_scale_factor 반올림 여부.
- `Aé` 와 `A` + U+4E00: é 는 확장 ASCII 표에 있으므로 ASCII 폭, U+4E00 은 줄 전체가 유니코드 페이지로 바뀌어 `A` 폭도 달라진다(NB-527).
- `§lAAAA` normal: 예상 4 x 7 - 1 = 27 (NB-529).
- 한 줄 `A` 의 높이와 `A\nA` 의 높이 차이: 줄 높이 값 (NB-536). 같은 글에 line_padding 4 를 주고 높이가 바뀌는지 본다.
- size [30, "default"] 에 `AAAA AAAA`: 예상 두 줄. size [23, "default"] 에 `AAAA`: 폭이 같으므로 한 줄(NB-534 의 "이하").
- size [20, "default"] 에 `AAAAAAAA`: 단어 끊기와 끝의 `-` 여부(NB-535), hide_hyphen true/false 비교.
- size 를 주지 않은 label 을 `%c` 를 쓰는 부모 안에 두고 부모 폭이 글 폭과 같은지 본다(NB-533).
- shadow true 인 label 의 rect 가 false 와 같은지 본다(NB-530).
- text_alignment right 와 center 에서 size [100, 10] label 안 글의 x 위치.

## 남은 것

- 비트맵 글꼴의 줄 높이 숫자와 line_padding 이 측정 높이에 들어가는지.
- 유니코드 페이지(glyph_XX) 글자의 폭 계산 함수. glyph_sizes.bin 이 없으므로 텍스처를 스캔할 것으로 보지만 함수를 찾지 못했다.
- 최대 줄 수와 줄임표를 넣는 자리, `max lines` 에 해당하는 JSON 속성이 label 에 있는지.
- text_alignment right 의 x 계산, 정렬이 rect 크기에 주는 영향.
- localize 와 `%` 치환, `#` 바인딩 글의 갱신 시점. 이번에는 읽지 않았다.
- enable_profanity_filter 경로(가상 호출만 확인).
- ttf(MinecraftTen)와 msdf(smooth) 글꼴의 크기와 `font_scale`, `font_scale_factor_override` 적용 방식.
- 생성자 플래그 bit6 의 뜻, 하이픈 판정 스위치 0x1539a8038 의 정체.
- 0x140e80200 이 넣는 항이 절대값 항인지 최종 확인.
