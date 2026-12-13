# 강아지 구하기 · 아니, 바닥까지 막으라고!

## 기준과 승인
- 2026-12-13 기획 검토 및 투박한 얼굴 시안 승인. 전신 없음, 동동 떠 있는 황갈색 시바 얼굴, 쏘이면 실제로 혹들이 윤곽 밖으로 올라온다. 시안의 좌우 비교는 검토용일 뿐, 게임은 단일 화면이다.
- 광고 조사: [AppGrowing의 실제 한붓그리기 광고 사례, “Save the Dog” 컷](https://appgrowing.net/blog/dogeads/#:~:text=Save%20the%20Dog), [Sensor Tower의 광고 사례 모음, 왼쪽 Save the Doge 컷](https://sensortower.com/ja/blog/state-of-mobile-games-advertising-2023-report-JP), [SocialPeta 실제 X-HERO 광고 캡처, PDF 46쪽](https://investgame.net/wp-content/uploads/2023/06/SocialPeta-2022-global-mobile-game-app-marketing-white-paper-final.pdf#page=46). 화면 관찰 기준은 강아지 머리, 벌집, 검은 한붓 방어선. 별도의 설치판 RPG나 다른 광고의 함정은 합치지 않았다.
- [Valor Legends 광고 YouTube 후보](https://www.youtube.com/watch?v=bctoFbNB4lQ)는 아카이브에서 식별했으나 재생 및 영상 타임스탬프는 검증하지 못했다. 캡처 기준을 영상 구간으로 단정하지 않는다.
- 원화나 로고는 추출하지 않았다. 투박한 색면/외곽선은 Canvas로 직접 그렸다. 폰 비율이 바뀌어도 배경만 채우고 캐릭터와 판은 같은 비율을 유지한다.

## 작동
- 손가락이나 마우스 한 선, 놓으면 중력과 지형이 적용되고 벌떼가 출발한다. 열린 틈은 벌떼가 우회하며, 벌이 실제로 얼굴에 닿으면 실패한다. 땅과 선은 실제 충돌 장벽이다. 잘 막으면 강아지를 감싸거나 벌집을 막는 해법 모두 허용. 5초 버티면 성공.
- v2 승인: 잉크 게이지와 길이 제한 없이 한붓으로 그린다. 얼굴이나 지형 안쪽을 지나 그릴 수는 없다. 길이가 긴 낙서도 중간에서 끊지 않는다. 벌-선 충돌은 회전하는 선의 로컬 공간 인덱스로 검사한다.
- 1판 평지에서 기본 아치, 2판 골짜기 양쪽 턱 사이를 가로지르기, 3판 높은 계단을 한쪽 받침으로 이용하기, 4판 물 위의 작은 섬에서 균형 잡기. 물은 받침이 아니다.
- 5판은 오른쪽이 열린 동굴, 6판은 튀어나온 지붕의 턱과 낮은 바닥에 선을 받치는 동굴, 7판은 옆 입구와 천장 슬릿을 모두 막는 동굴, 8판은 지붕을 한붓으로 넘어 양쪽 입구를 막는 동굴이다. 지형과 충돌벽은 같은 좌표에서 그린다. 5초 규칙, 실패 얼굴과 혹, 즉시 재시작은 그대로다.
- 지형 보완 참고: [실제 X-HERO 골짜기 광고 캡처](https://investgame.net/wp-content/uploads/2023/06/SocialPeta-2022-global-mobile-game-app-marketing-white-paper-final.pdf#page=46), [Save the Doge 설치판 비교 컷](https://www.mmgameshop.com/games/images/20230424/save_the_doge_1682307298113.jpg)은 지형 아이디어 비교용. 승인된 별도 지형 시안과 회의에 따라 구현했으며 어느 쪽에서도 모델은 추출하지 않았다.
- 각 스테이지를 여러 벌 배치로 풀 수 있는지, 네 동굴의 덜 막힌 입구와 7판 천장 틈으로 벌이 실제로 들어오는지, 6,000 유닛 넘게 이어 그려도 입력이 끊기지 않는지 검증한다. 캔버스 좌표와 작은 폰 화면도 확인한다. 즉시 재시작, 음소거, 조작 중 이탈, 광고 없이 플레이, 게임 목록 복귀를 제공한다. 진행을 저장하지 않는다.
