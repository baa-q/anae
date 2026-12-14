# 기술 설계·운영

## 구성

서버나 데이터베이스를 따로 운영하지 않는 정적 웹 앱이다. GitHub Pages가 `main`의 공개 파일을 서빙한다.

```text
index.html (로비)
  → 게임별 HTML·CSS
    → 브라우저 조작과 진행 UI
    → 규칙·충돌·판 데이터
    → Three.js / Canvas / 이미지 레이어로 표시
    → 결과 → 다음 판, 다시 하기, 게임 목록
```

- **화면**: 로비 썸네일은 `lobby-shot-*.webp`, 공통 버튼·버전 표시는 [release-ui.css](./release-ui.css). 각 게임 HTML에서 실제로 불러오는 모듈을 먼저 확인한다.
- **게임**: 가능한 곳에서 판 규칙과 표시를 분리한다. 예: 주차장 [규칙](./park-rules.mjs)·[판 데이터](./park-levels.mjs)·[3D 화면](./park-view.mjs)·[Canvas 대체 화면](./park-fallback.mjs), 강아지 [충돌 규칙](./dog-physics.mjs)·[작화](./dog-art.mjs).
- **아트**: Three.js는 저장소에 포함돼 있다. 이미지·스프라이트는 주로 WebP다. [눈꽃 어시장](./ice.html)의 실제 진입은 [ice-model-play.mjs](./ice-model-play.mjs)이며, 8방향 모델 이미지 원본 작업은 [ice-model-bake.py](./ice-model-bake.py)(Python 3·Pillow)에 있다. `ice-models.html`은 작업용 별도 화면이다.
- **상태·데이터**: 게임 진행은 현재 페이지 메모리에만 있고 재접속하면 초기화된다. [사용 통계](./arcade-analytics.mjs)는 공개 주소에서 GA4로 접속·판 진입·시도·결과 등을 보낸다. 지원 이벤트는 후원 링크 클릭이며 결제 확인이 아니다. 로비에서 통계를 끌 수 있고 브라우저의 DNT 및 GPC도 확인한다. 사용 통계 거부 설정과 게임 진행 저장은 별개다.

## 수정·검증·배포

1. 최신 `main`에서 시작한다. 기획·범위 변경 승인은 [NOTICE.md](./NOTICE.md)를 따른다. 게임별 상세 문서에 최신 변경을 적되 승인된 이전 이력은 남긴다.
2. 로컬 미리보기: `python -m http.server 8000` → [localhost:8000](http://localhost:8000/). Windows에서는 Python 설치 방식에 따라 `py -m http.server 8000`도 사용할 수 있다.
3. 규칙·렌더링 회귀: `node --test *.test.mjs`. 이어서 게임 목록에서 진입해 모바일 터치, 좁은 화면, 실패·다시 시작·클리어·목록 복귀를 실제로 확인한다. 실제 iPhone과 모바일 브라우저 에뮬레이션 결과는 구분한다.
4. 게임 배포 시 [versions.json](./versions.json)에 사이트 및 변경된 게임의 버전·날짜만 올린다. `node stamp-release.mjs`로 배지를 맞춘 뒤 `node stamp-release.mjs --check`로 확인한다. 모듈·CSS·썸네일이 바뀌면 참조 URL도 갱신한다. 문서만 수정할 때는 플레이 버전을 올리지 않는다.
5. 변경을 커밋하고 [GitHub Pages 실행 결과](https://github.com/baa-q/anae/actions)를 확인한다. 배포가 성공하면 [공개 로비](https://baa-q.github.io/anae/)의 카드와 실제 게임의 버전·진입을 다시 확인한다.
6. 운영판에 문제가 생기면 어떤 배포 커밋을 되돌릴지 먼저 확인하고, 이후 변경을 덮어쓰지 않도록 해당 커밋을 되돌리는 새 커밋을 만든다. 배포 결과와 복구된 화면을 다시 확인한다.

## 용량을 다시 재는 법

`git ls-tree -lr HEAD`의 파일 크기 합계는 현재 버전의 소스·아트 크기다. 전체 이력을 받은 복제본에서 `git count-objects -v`의 `size-pack`은 압축된 Git 객체의 크기(KiB)다. Actions의 Pages 산출물 크기는 배포 압축 파일이며, 방문자가 모든 게임의 자산을 한 번에 다운로드한다는 뜻이 아니다.
