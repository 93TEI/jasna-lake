# Jasna Lake

야스나 호수에서 최대 30명이 함께 산책하고 낚시하는 브라우저 3D 게임입니다. 닉네임으로 공용 호수에 입장하며, 초대 링크로 같은 호수를 공유합니다. 계정·텍스트 채팅은 없으며 도감과 포획 기록은 각 브라우저에 저장됩니다. 닉네임과 임시 접속 토큰은 인증 수단이 아닙니다.

## 실행

Node.js 22 이상에서 `npm ci` 후 두 터미널에서 각각 실행합니다.

```sh
npm run server
npm run dev
```

개발 주소는 http://localhost:5173 입니다. Vite가 `/ws`를 3001번 서버로 전달합니다. 연결하지 않고 혼자 플레이할 수도 있습니다.

## 검사 및 운영

```sh
npm test
npm run build
npm start
```

운영 서버 하나가 `dist/`와 WebSocket `/ws`, 상태 확인 `/health`를 제공합니다. 기본 포트는 3001이며 `PORT` 환경변수로 변경합니다. 서버 메모리에서 호수와 세션을 관리하므로 **단일 인스턴스**로 실행해야 합니다. 연결 해제 후 30초 동안 자리를 예약하고 낚시를 멈추며, 재접속하면 진행과 미확인 포획을 복구합니다. 서버 재시작은 진행 중 낚시를 취소합니다. 저장된 도감에는 영향이 없습니다.

`npm run test:multiplayer`는 개발 서버와 실시간 서버가 실행 중일 때 31개 실제 WebSocket 연결과 독립 데스크톱·모바일 브라우저를 검사합니다. Chrome 실행 파일은 `PLAYWRIGHT_CHROMIUM_EXECUTABLE`로 지정합니다. `npm run test:load`는 30명 × 초당 10회 이동 부하를, `npm run test:remote`는 원격 모델과 신화 효과의 수명·자원 정리를 검사합니다. 기존 혼자 플레이 브라우저 검사는 `npm run test:browser`입니다. `npm run test:map -- after`는 같은 해상도의 지도 시점별 프레임 시간과 그림자 캐시 픽셀 동일성을 검사합니다(`--mobile`은 모바일 화면 크기 에뮬레이션). 이미지와 검사 보고서는 Git에서 제외된 `docs/`에만 저장합니다.

## Render 배포

저장소의 `render.yaml`을 Render Blueprint로 연결하면 Free Web Service 하나가 생성됩니다. 빌드는 `npm ci --include=dev && npm run build`, 실행은 `npm start`, 상태 확인은 `/health`입니다. Render 계정에서 GitHub 저장소와 배포할 브랜치를 연결하세요. 비밀 키는 필요하지 않습니다. 향후 키를 추가하면 호스팅 환경변수에만 저장하세요.

[Render 무료 서비스 안내](https://render.com/docs/free)에 따라 수신 트래픽이 15분 없으면 서비스가 중지되고 다음 요청 때 약 1분 준비할 수 있습니다. 무료 월 사용량 제한을 넘는 무제한 운영은 보장하지 않습니다. HTTPS 공개 주소에서 두 실제 기기가 같은 초대 링크로 만나는 최종 검증은 배포 후 수행해야 합니다.

## 조작과 자료

WASD/방향키 또는 터치 조이스틱으로 이동, 드래그로 시점 회전, F 또는 낚시 버튼으로 낚시합니다. 물고기·물건·신화 보물 총 30종을 수집합니다. 플레이어는 서로 통과하며 인사와 발견 자랑을 공유합니다.

지도·고도·텍스처는 `public/`에 포함됩니다. [데이터 및 에셋 출처](public/data/ATTRIBUTION.md)를 참조하세요.
