# Script API 실측 순서표 (script-api-probes v1.0.0)

위키가 `@minecraft/server` 2.11.0 타입 정의(npm)로 확인한 주장을 게임에서 다시 재는 애드온이다. 2026-12-02 검토 때 클라우드 환경에서 BDS를 띄울 수 없어 타입 정의 대조(`{코드}`)까지만 했다. 이 순서표대로 재면 해당 문장을 `{실측}`으로 올릴 수 있다.

## 준비

1. `static/downloads/[bedrock-research]script-api-probes_v1.0.0.mcaddon`을 연다. 26.60 이상 게임이 필요하다(BP가 `@minecraft/server` 2.11.0에 의존한다).
2. 새 평지 월드(치트 켬)를 만들고 행동 팩 `[bedrock-research]script-api-probes-bp`를 켠다. 실험 토글은 필요 없다.
3. 크리에이티브 인벤토리 맨 뒤에서 "Script API Probes"(책과 깃펜 아이콘)를 꺼내 들고 사용한다.
4. 채팅에 `PASS`/`FAIL` 열 줄이 나온다. 이어서 채팅에 `/bwiki:probe`를 친다.

## 항목

| ID | 확인하는 위키 문장 | 기대 결과 |
|---|---|---|
| P1 | 커스텀 커맨드 권한 열거형은 `CommandPermissionLevel`이다 (scripting/commands) | PASS |
| P2 | `CommandPermissionLevel.Any`로 커맨드를 등록할 수 있다 | PASS, `/bwiki:probe`가 "bwiki:probe OK"로 답한다 |
| P3 | `minecraft:planks`는 해석되지 않고 `minecraft:oak_planks`는 된다 (overview-and-modules) | PASS |
| P4 | 2.x에는 `runCommandAsync`가 없다 (versions-and-beta) | PASS |
| P5 | `world.afterEvents.playerAttack`은 없고 `entityHitEntity` 등이 있다 (content/entities) | PASS |
| P6 | `playerSwingStart`가 안정판에 있다 (events) | PASS |
| P7 | `BlockDynamicPropertiesComponent`가 안정판에 있다 (dynamic-properties-and-storage) | PASS |
| P8 | `setGameMode("creative")`는 거부되고 `GameMode.Creative`는 된다 (overview-and-modules) | PASS. 게임 모드는 원래대로 돌려 놓는다 |
| P9 | `setTitle`에 옵션을 주면 세 시간 값이 모두 필요하다 (entities-and-components) | PASS |
| P10 | `isValid`는 속성이다 | PASS |

## 적어 보낼 것

- 플랫폼과 게임 버전(설정 화면 아래쪽 번호, 예: Windows 1.26.66.1)
- 채팅 첫 줄의 `N/10 PASS`와 FAIL인 항목 ID
- FAIL이 있으면 콘텐츠 로그에서 `bwiki:script-api-probes`가 들어간 줄 전체(각 항목의 실제 값이 들어 있다)
- `/bwiki:probe`의 응답
