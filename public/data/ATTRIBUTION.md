# JASNA — 데이터 및 에셋 출처

지도: © OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright
파생 지도 데이터: geography.json / settlement.json (같은 디렉터리). ODbL로 제공.

고도: Mapzen Terrain Tiles / Tilezen, https://registry.opendata.aws/terrain-tiles/
Europe terrain data produced using Copernicus data and information funded by the European Union — EU-DEM layers.
Global SRTM / GMTED2010 terrain data courtesy of the U.S. Geological Survey.
https://github.com/tilezen/joerd/blob/master/docs/attribution.md

자연·건축 텍스처: Poly Haven, CC0, https://polyhaven.com/license
rock_face_03, gravel_floor, wood_planks, forest_floor, aerial_grass_rock, fir_tree_01 (twig / bark textures only).
https://polyhaven.com

장소·사진 참고: Kranjska Gora 관광청, Jasna Natur Resort, Moon & Honey Travel.
https://kranjska-gora.si/en/attractions/jasna-lake
https://jasnaresort.com/en/
https://www.moonhoneytravel.com
참고 사진은 게임에 포함하거나 재배포하지 않는다.

정확도: 호수·건물·길의 배치는 지도, 배경산은 약 26m 고도 샘플에 기반한다.
북쪽 리조트의 외관은 사진 기반 근사, 나머지 건물은 지도 외곽의 경계 사각형에 지역 건축 양식을 적용한 근사다.
마을·해안의 경사는 공식 DMR1 고도로 복원했다. 나무·시설·수심·미세 암벽 형태는 실측하지 않았다.
사진측량 모델이나 실측 디지털 트윈이 아니다.


지역 고도 추가: Geodetska uprava Republike Slovenije, DMR1, 서비스 조회 2026-11-04.
CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
https://geohub.gov.si/image/rest/services/TEMELJNI_RASTRI/DMR1/ImageServer
https://www.e-prostor.gov.si/en/access-to-geodetic-data/
원래 1m 지형을 재투영·약 2m 샘플로 변환했다. 원 촬영연도는 확정하지 않았다.
마을 전체 평탄화는 제거했다. 해안 접합부와 개별 건물 기초만 제한적으로 보정한다.

## 2026-11-04 추가 자료

GURS DMR1 산악 범위 약 16.1×15.6km, 약 8m 샘플, CC BY 4.0. 결측·범위 밖은 기존 Mapzen 자료 사용. GURS DOF025 정사영상에서 파생한 자갈·잔디 경계 포함(수작업 판독 근사). 출처: Geodetska uprava Republike Slovenije, https://www.e-prostor.gov.si/dostopi/javni-dostop/storitve/ . 정사영상 자체와 관광청·리조트 사진은 배포하지 않음. 촬영 시기·사진 정합은 미확인.
# 산양 동상 위치 보정 (2026-11-07)

© OpenStreetMap contributors, ODbL. 원본 node 5409616022 v11의 좌표(46.4753115, 13.7828596)를 공통 0.65 축척으로 변환했다. https://www.openstreetmap.org/node/5409616022

모델 형태 참고: Slovenia 관광청의 Zlatorog 사진 및 Kranjska Gora 관광청의 자연 암반 위 청동 산양 설명. 사진은 배포하지 않으며 모델 크기·방향은 사진 판독에 따른 근사다.

## 보행교 확인 (2026-11-08)

동상 남서쪽 해안 보행교: OpenStreetMap way 588561195 v3 (`bridge=yes`, `highway=footway`, `surface=wood`). 끝점 46.4751199, 13.7826844 및 46.4750489, 13.7826915. 목재 표면과 지도 중심선을 반영했으며 폭·판재 두께·접합부는 추정이다.
https://www.openstreetmap.org/way/588561195

두 호수 사이 연결교: 기존 지도 way 432833101의 끝점을 기준으로 모델·보행 판정을 통일했다. 별도로 겹쳐 생성하던 근사 다리는 제거했다. 높이와 난간 치수는 추정이다.
https://www.openstreetmap.org/way/432833101
