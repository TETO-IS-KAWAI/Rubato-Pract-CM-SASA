# Rubato-Pract-CM-SASA
IN SASA 10TH / 3학년 2학기 창의 경영 IR 발표 실습 위한 서비스 프로토타입 제작

## rubato 프로토타입 실행

빌드 없이 돌아가는 정적 사이트입니다 (HTML/CSS/JS, 폰트는 Pretendard CDN).

```
python -m http.server 5173
```

브라우저에서 http://localhost:5173 을 열면 됩니다.

- `#/dig` 태그 디깅 (덜 발굴된 순 / 신보 / 무작위 탐색)
- `#/feed` 아티스트 + 팬 피드
- `#/artist/<id>/music|feed|wiki|links` 아티스트 페이지 (음악, 게시물, 팬 위키, 링크·머치)
- `#/crate` 저장한 음반, 팔로우
- 모든 아티스트와 사용자는 가상의 데이터이며, 재생은 시뮬레이션입니다.
