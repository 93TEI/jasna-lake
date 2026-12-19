# Jasna Lake — Lake Jasna, Kranjska Gora, Slovenia 3D Multiplayer Browser Game

**Jasna Lake**는 슬로베니아 율리안 알프스(Julian Alps) 크란스카고라(Kranjska Gora) 지역의 실제 명소인 **야스나 호수(Jezero Jasna / Lake Jasna)**를 배경으로 한, 브라우저에서 실행되는 3D 멀티플레이어 산책·낚시 게임입니다. 최대 30명이 같은 호수에 동시 접속해 함께 걷고 낚시할 수 있습니다. 닉네임만으로 공용 호수에 입장하며, 초대 링크로 같은 호수를 공유합니다. 계정·텍스트 채팅은 없으며 도감과 포획 기록은 각 브라우저에 저장됩니다. 닉네임과 임시 접속 토큰은 인증 수단이 아닙니다.

## 배경이 된 장소 (어느 나라, 어느 도시, 어떤 지형인가)

- **국가/지역**: 슬로베니아(Slovenia), 율리안 알프스(Julian Alps) 산악 지역.
- **도시/마을**: 크란스카고라(Kranjska Gora) — 슬로베니아 북서부 고산 리조트 타운.
- **실제 장소**: [야스나 호수(Lake Jasna / Jezero Jasna)](https://kranjska-gora.si/en/attractions/jasna-lake) — Velika Pišnica와 Mala Pišnica 두 하천이 합류하는 지점에 만들어진, 서로 연결된 두 개의 인공 호수(약 2.2ha). 산책로, 부두, 전망대, 자연 암반 위에 세워진 청동 산양(Zlatorog 모티프) 조형물이 있습니다.
- **주변 지형**: 호수 배경으로 보이는 주요 산은 **Razor**와 **Prisank(Prisojnik)** — 율리안 알프스를 대표하는 석회암 봉우리입니다. 게임 내 지형은 호수 주변 약 1.5×2.2km 구간을 1m 공식 고도 데이터로, 그 외곽 산악 지역은 약 26m 해상도 공개 고도 데이터로 재현했습니다.
- **마을 구조**: 호수 주변 실제 건물 123개 외곽(길 66개 포함)을 OpenStreetMap에서 추출해 배치했으며, 그중 121동을 렌더링합니다. 북쪽 호숫가의 **Jasna Natur Resort** 건물은 공식 사진을 참고해 박공·지붕창·목재 발코니 등 외관을 근사했고, 나머지 주택은 지도상 위치·방향에 지역 건축 양식을 적용한 근사 모델입니다.

이 게임은 실측 디지털 트윈이나 사진측량 모델이 아니라, **실제 지형·지도 데이터를 기반으로 재구성한 로컬 3D 탐험판**입니다.

## 사용한 참고 자료와 데이터 출처

- **지도**: [OpenStreetMap](https://www.openstreetmap.org/way/36736687) (way 36736687 등), © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright) — 호수 외곽, 건물, 도로 중심선 추출.
- **고도(배경 산악)**: [Mapzen Terrain Tiles / Tilezen](https://registry.opendata.aws/terrain-tiles/) (Terrarium 포맷, AWS Open Data) — 유럽은 Copernicus EU-DEM, 그 외는 USGS SRTM/GMTED2010 기반, 약 26m 해상도.
- **고도(호수 인근 정밀 지형)**: 슬로베니아 국가 지적측량청 **Geodetska uprava Republike Slovenije (GURS) DMR1** 공식 1m 고도 래스터 서비스, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) — 호수 주변은 약 2m 샘플로 변환해 사용.
- **정사영상(해안선 판독 보조)**: GURS DOF025 정사영상 메타데이터([podatki.gov.si](https://podatki.gov.si/dataset/ortofoto)) — 자갈·잔디 경계 수작업 판독에만 참고, 이미지 자체는 배포하지 않음.
- **현장 사진 참고**: [Kranjska Gora 관광청](https://kranjska-gora.si/en/attractions/jasna-lake), [Jasna Natur Resort](https://jasnaresort.com/en/), [Moon & Honey Travel](https://www.moonhoneytravel.com), [KRAJI](https://kraji.eu/slovenija/jezero_jasna/eng) — 건물 외관·호수 구조 확인용 시각 참고 자료(재배포하지 않음).
- **텍스처 에셋**: [Poly Haven](https://polyhaven.com/) CC0 텍스처(암반, 자갈, 목재, 숲 바닥, 잔디, 전나무 껍질) — 전부 로컬 저장, 런타임에 외부 서버 호출 없음.
- 세부 조사 과정과 좌표·해시 기록은 [`docs/REFERENCES.md`](docs/REFERENCES.md)와 [`public/data/ATTRIBUTION.md`](public/data/ATTRIBUTION.md)에 전부 공개되어 있습니다.

## 기술 스택과 구현 방식

- **클라이언트**: [Three.js](https://threejs.org/) 기반 3D 렌더링, [TypeScript](https://www.typescriptlang.org/), [Vite](https://vitejs.dev/) 번들러. 외부 3D 모델이나 AI 생성 이미지 없이 지형·건물·나무·아바타·물 표면을 전부 코드로 절차적 생성합니다.
- **멀티플레이어 서버**: [Node.js](https://nodejs.org/) + [`ws`](https://github.com/websockets/ws) WebSocket 서버(`server/`), 단일 인스턴스로 호수·세션 상태를 메모리에서 관리. 연결 해제 시 30초 자리 예약, 재접속 시 진행 상황과 미확인 포획 복구.
- **지형 파이프라인**: OSM XML과 Terrarium/DMR1 고도 타일을 Python 스크립트(`scripts/prepare-geography.py`, `scripts/prepare-local-terrain.py`)로 전처리해 `public/assets/*.bin` 고도 그리드와 `src/world/*.json` 지도 데이터로 변환.
- **테스트**: [Vitest](https://vitest.dev/) 단위 테스트, [Playwright](https://playwright.dev/) 기반 다중 브라우저 자동화 테스트(`scripts/*.mjs`)로 실제 WebSocket 연결 31개, 모바일/데스크톱 렌더링, 부하(30명×초당 10회 이동), 아바타 인스턴스 렌더링, 지도 프레임 성능을 검증.
- **배포**: [Render](https://render.com/) Blueprint(`render.yaml`)로 단일 Free Web Service에 빌드·배포, `/health` 상태 확인 엔드포인트 제공.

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

`npm run test:multiplayer`는 개발 서버와 실시간 서버가 실행 중일 때 31개 실제 WebSocket 연결과 독립 데스크톱·모바일 브라우저를 검사합니다. Chrome 실행 파일은 `PLAYWRIGHT_CHROMIUM_EXECUTABLE`로 지정합니다. `npm run test:load`는 30명 × 초당 10회 이동 부하를, `npm run test:remote`는 원격 모델과 신화 효과의 수명·자원 정리를 검사합니다. `npm run test:avatars`는 같은 자세의 30명 아바타를 개별 렌더링과 인스턴스 렌더링으로 비교하여 화면 품질·그리기 호출 수·반복 퇴장 후 GPU 자원 해제를 검사합니다. 기존 혼자 플레이 브라우저 검사는 `npm run test:browser`입니다. `npm run test:map -- after`는 같은 해상도의 지도 시점별 프레임 시간과 그림자 캐시 픽셀 동일성을 검사합니다(`--mobile`은 모바일 화면 크기 에뮬레이션). 이미지와 검사 보고서는 Git에서 제외된 `docs/`에만 저장합니다.

## Render 배포

저장소의 `render.yaml`을 Render Blueprint로 연결하면 Free Web Service 하나가 생성됩니다. 빌드는 `npm ci --include=dev && npm run build`, 실행은 `npm start`, 상태 확인은 `/health`입니다. Render 계정에서 GitHub 저장소와 배포할 브랜치를 연결하세요. 비밀 키는 필요하지 않습니다. 향후 키를 추가하면 호스팅 환경변수에만 저장하세요.

[Render 무료 서비스 안내](https://render.com/docs/free)에 따라 수신 트래픽이 15분 없으면 서비스가 중지되고 다음 요청 때 약 1분 준비할 수 있습니다. 무료 월 사용량 제한을 넘는 무제한 운영은 보장하지 않습니다. HTTPS 공개 주소에서 두 실제 기기가 같은 초대 링크로 만나는 최종 검증은 배포 후 수행해야 합니다.

## 조작과 자료

WASD/방향키 또는 터치 조이스틱으로 이동, 드래그로 시점 회전, F 또는 낚시 버튼으로 낚시합니다. 물고기·물건·신화 보물 총 30종을 수집합니다. 플레이어는 서로 통과하며 인사와 발견 자랑을 공유합니다.

지도·고도·텍스처는 `public/`에 포함됩니다. [데이터 및 에셋 출처](public/data/ATTRIBUTION.md)를 참조하세요.
