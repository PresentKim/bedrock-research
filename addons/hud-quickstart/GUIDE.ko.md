# 게임 확인 순서표 (hud-quickstart v1.0.0)

이 애드온의 UI 파일은 [HUD와 타이틀 채널](../../docs/server-ui/hud-and-titles.mdx) 10절의 실측 예제 그대로다. 애드온으로 묶은 형태(manifest 이름과 UUID, 행동 팩, 테스트 아이템)는 아직 게임에서 켜 보지 않았다. 아래를 확인하고 결과를 적어 보내면 페이지의 `{실측 필요}`를 고친다.

## 준비

1. `static/downloads/[bedrock-research]hud-quickstart_v1.0.0.mcaddon`을 연다.
2. 새 월드(치트 켬)를 만들고 행동 팩 `[bedrock-research]hud-quickstart-bp`를 켠다. 리소스 팩이 의존성으로 함께 켜지는지 본다.
3. 크리에이티브 인벤토리 아이템 분류에서 "HUD Quickstart"(이름표 아이콘)를 꺼낸다.

## 확인할 것

| 순서 | 할 동작 | 기대 결과 | 적어 보낼 것 |
|---|---|---|---|
| 1 | 아이템 사용 | 위쪽 가운데에 `Welcome`, 약 4초 뒤 사라짐. 바닐라 타이틀은 안 뜸 | 맞는지, 스크린숏 |
| 2 | 웅크린 채 아이템 사용 | 바닐라 타이틀 `Plain title`, 라벨은 안 뜸 | 맞는지 |
| 3 | 채팅에 `/title @s title hudlabel_demo:Welcome` | 1과 같음 | 맞는지 |
| 4 | 콘텐츠 로그 | 이 팩의 오류 없음 | 오류 문구 그대로 |

게임 버전과 기기(Windows, Android, iOS)도 함께 적는다.
