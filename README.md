# Rubato-Pract-CM-SASA
IN SASA 10TH / 3학년 2학기 창의 경영 IR 발표 실습 위한 서비스 프로토타입 제작

## rubato 프로토타입 실행

빌드 없이 돌아가는 정적 사이트입니다 (HTML/CSS/JS, 폰트는 Pretendard CDN).

```
python -m http.server 5173
```

브라우저에서 http://localhost:5173 을 열면 됩니다.

- `#/dig` 디깅: Simple(씬·무드·질감) / Fine-tune(305개 장르 트리·장르 맵·키(Camelot)·BPM)
- `#/dig/genre/<id>`, `#/dig/like/<artist>` 장르 바로가기, 아티스트 스타일로 디깅
- `#/feed` 아티스트 + 팬 피드
- `#/artist/<id>/music|feed|wiki|links` 아티스트 페이지 (음악, 게시물, 팬 위키, 링크·머치)
- `#/release/<id>` 앨범 정보, `#/track/<id>/<번호>` 곡 정보 (가사, Song DNA, 크레딧, 믹스 궁합)
- 화면 구성: 왼쪽 라이브러리 / 가운데 본문 / 오른쪽 재생 중 패널 (플레이어의 ◨ 버튼으로 열고 닫기)
- `#/crate` 저장한 음반, 팔로우, 플레이리스트(플레이리스트 기반 추천곡 포함)
- 상단 바: 한국어/English 전환, 라이트·다크 테마, 설정(기록 초기화)
- 장르 분류: `js/genres.js`, 카탈로그 자동 생성: `js/generate.js`, 곡별 정보: `js/tracks.js`, 아이콘: `js/icons.js`
- 번역: `js/locale.js`, 메뉴·선택 애니메이션: `js/interactions.js`, 커버 이미지 배치: `js/cover-art.js`, 추천: `js/recommendations.js`
- 스타일: `css/style.css`(기본) + `css/glass.css`(글래스 테마), 가상 아티스트 사진·커버: `images/`
- 파일을 고친 뒤에는 `index.html`의 `?v=` 숫자를 올려야 GitHub Pages 방문자에게 새 버전이 보입니다.
- 모든 아티스트와 사용자는 가상의 데이터이며, 재생은 시뮬레이션입니다.
