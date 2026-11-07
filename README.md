# Jasna Lake

야스나 호수를 배경으로 산책하고 낚시하는 브라우저 3D 게임. 로컬 1인 플레이이며 포획 기록은 브라우저에 저장됩니다.

## 실행

Node.js 22 이상에서:

```sh
npm ci
npm run dev
```

## 빌드 및 검사

```sh
npm test
npm run build
npm run preview
```

브라우저 검사는 개발 서버를 켠 상태에서 `npm run test:browser`로 실행합니다. Chromium 설치가 필요하며 `PLAYWRIGHT_CHROMIUM_EXECUTABLE`로 실행 파일을 지정할 수 있습니다. 검사 결과와 이미지는 로컬 `docs/`에 생성되며 Git에서 제외됩니다.

## 조작

WASD/방향키 또는 터치 조이스틱으로 이동, 드래그로 시점 회전, F 또는 낚시 버튼으로 낚시합니다. 물고기·물건·신화 보물 총 30종을 발견 도감에 모을 수 있습니다.

## 데이터 및 라이선스

게임에 필요한 지도·고도·텍스처는 `public/`에 포함됩니다. 출처와 이용 조건은 [데이터 및 에셋 출처](public/data/ATTRIBUTION.md)를 참조하세요.
