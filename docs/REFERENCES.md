# 야스나 호수: 참고 자료와 정확도

현재 변경 사항은 [사진 기준 교정 기록](REPRODUCTION-REVIEW.md)을 우선 참조한다. 아래 초기 구현 설명 중 단일 수면·건물 주변 평탄화·산악 고도 범위는 이번 작업에서 변경되었다.

추가 근거: [GURS 정사영상 목록](https://podatki.gov.si/dataset/ortofoto), [공식 WMS 안내](https://www.e-prostor.gov.si/dostopi/javni-dostop/storitve/). `SI.GURS.ZPDZ:DOF025`의 EPSG:4326 범위 13.782,46.4725,13.7852,46.476를 2026-11-04 조회했다. 촬영연도는 미상이다. 이미지 자체는 배포하지 않으며 수작업 판독 경계·요청 URL·해시는 `src/world/shore-zones.json`에 보관한다. 산악 고도 추가 범위·결측·파일 해시는 `docs/mountain-data-audit.json`에 기록했다.

조사일: 2026-11-03~04. 게임은 실측 디지털 트윈이 아닌, 실제 장소를 바탕으로 만든 로컬 3D 탐험판이다.

## 장소와 사진

- [Kranjska Gora 관광청 — Lake Jasna](https://kranjska-gora.si/en/attractions/jasna-lake)
- [같은 관광청의 슬로베니아어 설명](https://kranjska-gora.si/znamenitosti/jezero-jasna)

두 개의 연결된 인공 호수, 약 2.2ha, Velika/Mala Pišnica 합류부, 산책로와 부두, 두 번째 호수의 전망대, 자연 암석 위 청동 산양을 확인했다. 배경에 보이는 산은 Razor와 Prisank/Prisojnik이다.

직접 열어 검토한 공식 사진:

- [Tomo Jeseničnik, 북쪽 호숫가에서 본 여름 풍경](https://kranjska-gora.si/wp-content/uploads/2020/08/F010464-jezero_jasna_tomo_jesenicnik_78-photo-l-1-1920x1281.jpg): 중앙의 석회암 능선, 좌우 숲 능선, 밝은 자갈길, 청록색 수면과 반사.
- [Aleš Krivec, 가을 풍경](https://kranjska-gora.si/wp-content/uploads/2020/08/Jasna-Lake-photo-Ales-Krivec-2-1024x650.jpg): 근경 물결, 투명한 얕은 물, 겹친 산 능선과 부두 배치.
- [Bor Benet](https://kranjska-gora.si/wp-content/uploads/2020/08/Jasna-Lake-photo-Bor-Benet-1-1024x683.jpg)
- [Jošt Gantar / slovenia.info](https://kranjska-gora.si/wp-content/uploads/2020/08/Jasna-Lake-photo-Jost-Gantar-source-slovenia.info-2-1024x682.jpg)
- [KRAJI의 현장 사진·지명 목록](https://kraji.eu/slovenija/jezero_jasna/eng): 북쪽/남쪽 호수, 연결부의 다리, 부두와 산양 조형물 위치 관계를 대조했다.

추가로 직접 검토한 호숫가 건물 사진:

- [Jasna Natur Resort 공식 사이트](https://jasnaresort.com/en/), [리노베이션 안내](https://jasnaresort.com/en/poletje/prenova/): 북쪽 리조트의 외관·테라스·목재 시설.
- [Moon & Honey Travel의 Jasna Chalet 정면 사진](https://www.moonhoneytravel.com/wp-content/uploads/2023/05/moonhoneytravel_Jasna-Chalet-Resort_Lake-Jasna-1.jpg): 큰 전면 박공 두 개, 작은 지붕창, 회색 지붕, 목재 상부, 흰 벽, 발코니와 파라솔을 확인했다.
- [리조트 공식 호수 전망 사진](https://jasnaresort.com/wp-content/uploads/2025/06/Jasna-razgled.jpg): 호수에서 남쪽을 보는 산 실루엣, 숲 비탈과 해안 구성을 대조했다.
- [공식 수면 사진](https://jasnaresort.com/wp-content/uploads/2026/03/4-1024x576.jpeg): 얕은 물의 자갈 바닥과 빛무늬를 참고했다.

이 사진들은 시각적 참고 자료이며, 재배포 허가를 추정하지 않았다. 사진 파일은 게임에 포함하거나 배경으로 사용하지 않았다.

## 지도 데이터

- [OpenStreetMap way 36736687](https://www.openstreetmap.org/way/36736687)
- [조회한 지도 범위](https://api.openstreetmap.org/api/0.6/map?bbox=13.781,46.472,13.787,46.477)
- 저작자: © OpenStreetMap contributors. [ODbL 1.0](https://www.openstreetmap.org/copyright).
- 변환 데이터: `src/world/geography.json`, `src/world/settlement.json`. 원본 OSM way ID와 태그를 보존한다. 이 파생 지도 데이터는 ODbL에 따라 제공한다.
- 투영 기준: 경도 13.78365, 위도 46.4745. x는 동쪽, z는 남쪽. 경도 1도=76,600m, 위도 1도=111,200m의 국지 근사 후 **0.65배 축척**. 수심은 실측하지 않았다.

건물 외곽 123개와 길 66개를 추출했다. 이 중 지붕 표식 1개와 별도 제작한 전망대 1개를 제외한 121동을 렌더링한다. 건물 위치와 방향은 실제 외곽의 최소 면적 경계 사각형에서 얻었으며 불규칙한 실제 평면을 단순화한다. 창문·층수·지붕·재료는 OSM 태그가 없는 경우 절차적으로 근사했다.

호수 물 표면, 이동 충돌, 미니맵이 같은 외곽 데이터를 쓴다. 원본 지도는 두 호수를 연결된 단일 다각형으로 표현한다. 절개된 중앙 해안과 좁은 물길로 두 수면이 구분된다. 주변 수로는 지도 중심선을 이용하되 폭과 물높이는 연출값이다.

## 실제 산악 고도

- [Mapzen Terrain Tiles / AWS Open Data](https://registry.opendata.aws/terrain-tiles/), [제공자별 출처·귀속 안내](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- Terrarium z=12, x=2203..2206, y=1448..1451. `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png`.
- 이 위도에서 원본 타일 샘플 간격은 약 26m다. 지형 그리드 641×705에 보간하고 1m 정밀도의 uint16로 저장했다. 그리드의 촘촘함이 원본 측량 정확도를 높이는 것은 아니다.
- 파일: `public/assets/jasna-dem.bin`, 영역·축척·기준고도: `src/world/dem.json`. 재생성: `python3 scripts/prepare-geography.py <원본 OSM XML> <Terrarium 타일 디렉터리>` (Pillow 필요).
- 지역 자료 귀속: **Europe terrain data produced using Copernicus data and information funded by the European Union — EU-DEM layers.** Global SRTM / GMTED2010 terrain data courtesy of the **U.S. Geological Survey**. Mapzen / Tilezen distribution.
- 초기 버전은 해안·마을을 평탄화했으나 아래 지형 우선 교정에서 제거했다. 암벽의 미세 요철, 색, 식생 경계는 시각적 연출이다. 개별 절벽·나무의 실측 모델이나 항공사진 텍스처가 아니다.

## 게임에 포함된 외부 에셋

모두 Poly Haven의 **CC0** 텍스처를 로컬에 저장해 사용한다. 실행 중 외부 텍스처 서버 호출 없음.

| 에셋 | 출처 / 저작자 | 포함 파일 |
| --- | --- | --- |
| Rock Face 03 | [Poly Haven](https://polyhaven.com/a/rock_face_03), Dario Barresi / Rico Cilliers | `public/assets/rock-diff.jpg`, `rock-normal.jpg` |
| Gravel Floor | [Poly Haven](https://polyhaven.com/a/gravel_floor) | `public/assets/gravel-diff.jpg`, `gravel-normal.jpg` |
| Wood Planks | [Poly Haven](https://polyhaven.com/a/wood_planks) | `wood-diff.jpg`, `wood-normal.jpg` |
| Forest Floor | [Poly Haven](https://polyhaven.com/a/forest_floor) | `forest-diff.jpg`, `forest-normal.jpg` |
| Aerial Grass Rock | [Poly Haven](https://polyhaven.com/a/aerial_grass_rock) | `grass-diff.jpg` |
| Fir Tree 01 — twig / bark textures only | [Poly Haven](https://polyhaven.com/a/fir_tree_01) | `fir-twig-diff.jpg`, `fir-twig-alpha.png`, `bark-diff.jpg` |

다운로드는 Poly Haven 공개 API 메타데이터가 제공한 `dl.polyhaven.org/file/ph-assets/...`의 1k 텍스처 URL을 사용했다. Powered by Poly Haven. [CC0 안내](https://polyhaven.com/license).

나머지 아바타, 낚싯대, 부두, 벤치, 전망대, 산양 근사 조형물, 풀, 나뭇잎 실루엣, 물 법선과 하늘은 이 프로젝트 코드에서 생성한다. 외부 3D 모델 및 실제 어종 이미지를 사용하지 않는다. UI는 시스템 글꼴을 사용한다. Three.js와 그 Water 구현의 MIT 라이선스는 패키지에 포함되어 있다.

## 정확도와 남은 근사

- **지도에 근거**: 호수 외곽과 연결부, 수로 중심선, 주변 건물 위치·방향·대략적인 크기, 도로 중심선과 전망대 위치.
- **공개 고도에 근거**: Razor·Prisank를 포함한 주변 산의 지형과 위치 관계. 지형의 분해능과 국지 투영에 따른 오차가 있다.
- **사진 기반 외관 근사**: 북쪽 Jasna Resort의 박공·지붕창·목재 발코니·테라스. 다른 주택은 지도 위치에 지역 건축 양식을 적용한 모델이며 각 실재 주택을 정밀 복제한 것이 아니다.
- **실측하지 않음**: 개별 나무 위치·수종, 부두·벤치·조형물 치수, 수심·계절별 수색, 도로 폭, 집의 내부. 건물별 기초와 수면 접합부에는 제한적인 보정이 남아 있다.
- 산양은 직접 만든 단순 근사이며 원작 조각의 정밀 복제가 아니다. 전망대 계단·건물 내부 탐색은 구현하지 않았다.
- 멀리 있는 나무는 공간별로 묶어 카메라 방향으로 회전하는 알파 카드, 가까운 나무는 3D 가지와 잎 카드다. 근접·측면에서 단순화가 보일 수 있다. CC0 Fir Tree의 가지·껍질 텍스처만 사용하며 해당 외부 3D 모델은 포함하지 않는다.
- 실제 현지 낚시 규정·어종 생태 시뮬레이션은 구현 범위가 아니다. 현재 포획물은 임시 토큰이다.
- 데스크톱 Chromium과 모바일 터치 에뮬레이션으로 검증했으며 실제 모바일 기기/Safari는 별도 검증하지 않았다.

## 지형 우선 교정 — 2026-11-04

기존의 해안·마을 수백 미터 평탄화는 제거했다. 배경산의 임의 사인파 변위도 제거했다.

새 지역 지형: **Geodetska uprava Republike Slovenije (GURS), DMR1**, 서비스 상태 조회 2026-11-04. 개별 타일의 원 촬영연도는 서비스 메타데이터에 명시되지 않아 확정하지 않았다.
- 공식 원시 고도 서비스: https://geohub.gov.si/image/rest/services/TEMELJNI_RASTRI/DMR1/ImageServer
- 이용 조건: https://www.e-prostor.gov.si/en/access-to-geodetic-data/ — **CC BY 4.0**, https://creativecommons.org/licenses/by/4.0/
- 실제 데이터 내보내기 범위: 경도 13.77365–13.79365, 위도 46.4645–46.4845. EPSG:4326으로 서비스가 재투영한 Float32 GeoTIFF 1532×2224. 원 서비스의 1m 지형을 약 2m 샘플로 변환해 로컬 저장했다. `scripts/prepare-local-terrain.py`가 변환을 재현한다.
- `public/assets/jasna-local-dem.bin`, `src/world/local-dem.json`: 절대고도와 픽셀 중심 좌표를 보존. 지역 자료 가장자리 45 게임 단위에서 기존 약 26m 배경 DEM과 연결한다. 고도 기준은 832m, 수평·수직 모두 0.65배.
- 검증점 예: 마을 산책길 (x=36,z=-113)은 약 857m, 북쪽 시작점 (18,-60)은 약 833m다. 이전의 같은 높이에서 실제 고저차를 복원했다.
- 해안 메시를 세분화하고, 길의 중심선뿐 아니라 양쪽 가장자리도 지형에 맞췄다. 벤치·풀·돌·전망대·산양과 하천의 높이도 같은 지형을 따른다.

**남은 보정과 한계:** 두 호수는 여전히 하나의 수평 수면으로 표현한다. 수면과 지도 해안의 접합을 위해 해안에서 1.2–6 게임 단위만 보간하며 이는 실측 수위·수심이 아니다. 건물 바닥과 땅의 관통을 막기 위해 개별 건물 외곽과 1.5 단위 주변만 수평 기초로 보정했다. 이 기초·옹벽 형상은 실측 재현이 아니다. 산 전체는 아직 기존 약 26m 자료이며, 1m 자료의 적용 범위는 호수 주변 약 1.5×2.2km다. 숲의 밀도·외관 작업은 이번 교정의 우선순위에서 제외했다.

## 도로 겹침·각짐 교정

일반 도로, 테두리, 중앙선, 산책길은 같은 지형 표면의 재질에 통합했다. 이전의 높이가 조금씩 다른 겹친 도로 면은 제거했다. 교차로는 네트워크 전체를 합성한 뒤 표시하므로 내부 테두리·삼각형 틈이 생기지 않는다. 지도 중심선은 centripetal Catmull–Rom으로 보간하고 원래 선형 보간 위치에서 벗어나는 거리를 최대 0.65 게임 단위(약 1m)로 제한했다. 원본 노드와 공유 교차점은 유지한다. 지면과 분리된 입체 교량만 별도 면으로 남긴다. 원경 나무의 평면 이미지 표현은 이번 수정 대상이 아니다.
