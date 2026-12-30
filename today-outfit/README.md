# 오늘 뭐 입지?

## 게임 바로 하기

- [▶ 뿔테의 옷장](https://ppqwpe.github.io/meoooow/today-outfit/glasses/)
- [▶ 은테의 옷장](https://ppqwpe.github.io/meoooow/today-outfit/puffer/)
- [▶ 단발의 옷장](https://ppqwpe.github.io/meoooow/today-outfit/bob/)
- [셋이 같이 입혀 보기](https://ppqwpe.github.io/meoooow/today-outfit/)
- [▶ 오늘 뭐 하지? 동네 생활](https://ppqwpe.github.io/meoooow/today-outfit/town/)

PS1풍 도트 로우폴리 옷 입히기 게임. 캐릭터에게 옷장에서 상의, 겉옷, 하의, 신발, 모자, 안경, 소품을 고르고 색과 머리색을 바꾼다.

## 모델링 인수인계

- [뿔테 캐릭터](handover/1_glasses/)
- [은테 캐릭터](handover/2_puffer/)
- [단발 캐릭터](handover/3_bob/)

## 실행

`index.html`을 브라우저로 연다. 설치나 빌드는 필요 없다. 도트 글꼴(Galmuri)만 인터넷에서 받아 오며, 연결이 없으면 시스템 글꼴로 나온다.

"찰칵"(사진 저장) 버튼은 claude.ai 아티팩트에서만 보인다. 저장한 코디는 쓰던 브라우저에만 남는다.

## 파일

| 파일 | 내용 |
| --- | --- |
| `index.html` | 화면 구성과 스타일 |
| `glasses/`, `puffer/`, `bob/` | 캐릭터별 게임 화면. `../game.js`와 `../data.js`를 함께 쓴다 |
| `game.js` | 옷 목록과 색, 포즈, WebGL 렌더러, 옷장 UI |
| `data.js` | 메시와 팔레트 텍스처. `tools/items.py`가 만든다 |
| `town/` | 동네 생활 게임. `town.js`가 지도, 텍스처, 사람들의 행동을 전부 만든다 |
| `tools/items.py` | 옷, 소품, 방 모델링 |
| `tools/to_blender.py` | `data.js`를 캐릭터별 옷장 `.blend`로 바꾼다. `bpy` 필요 |
| `tools/char.py` | 캐릭터 머리와 몸 모델링. 단발 캐릭터는 머리만 여기서 만들고 다리는 `items.py`의 `CLEG`에 있다. 캐릭터 단독 렌더에는 Blender 5.3의 `bpy`가 필요하다 |

## 옷 추가

1. `tools/items.py`의 `TOPS`, `OUTER`, `BOTTOMS`, `SHOES`, `HATS`, `EYES`, `PROPS` 중 하나에 항목을 넣는다.
2. `python tools/items.py`로 `data.js`를 다시 만든다. numpy와 Pillow가 필요하다.
3. `game.js`의 `CAT`에 같은 id로 이름과 기본 색을 넣고, 캐릭터별 게임에도 보이게 하려면 `CLOSET`에 id를 추가한다. 모자, 안경, 헤드폰은 세 머리에 맞춰 자동으로 세 벌 만들어진다.

실제 인물을 참고해 만든 캐릭터다. 다른 작품이나 상업용으로 쓰려면 저장소 주인에게 먼저 묻는다.

## 셀카 모드와 휴대폰 화면

- 화면 오른쪽 위 `셀카`를 누르면 카메라가 열립니다. 표정 6, 구도 6, 배경 7, 필터 6, 스티커 7가지에 한 장과 네컷을 고를 수 있습니다.
- 휴대폰에서는 페이지가 스크롤되지 않고 한 화면에 들어옵니다. 추천 코디와 저장한 코디는 `코디` 탭에 있습니다.
- 표정 그림은 `tools/char.py`의 `paint_face`, 구도와 배경은 `game.js`의 `SHOTS`, `BGS`에서 고칩니다.
- `index.html`을 고친 뒤 `python3 tools/pages.py`를 돌리면 `glasses/`, `puffer/`, `bob/` 페이지가 다시 만들어집니다.

## 오늘 뭐 하지? (동네 생활 게임)

`town/`. 내방역과 양재역 두 동네를 쿼터뷰로 내려다보며 사는 게임. 옷장 게임의 캐릭터와 입혀 둔 코디가 그대로 나온다.

- 땅을 누르면 걸어가고, 이름표를 누르면 할 일이 뜬다. 사람을 누르면 말을 건다.
- 포만, 에너지, 재미, 친구, 청결 다섯 가지 욕구가 시간에 따라 줄어든다. "자유의지"를 켜 두면 가만히 있을 때 알아서 필요한 일을 찾아 한다.
- 지하철 입구나 "서울 지도" 버튼으로 서울 어디든 간다. 양재역 회사에서 일하면 돈을 번다. 집 옷장에서 옷을 갈아입는다.
- Q, E 또는 "돌리기"로 화면을 돌리고, 휠이나 두 손가락으로 확대한다. 스페이스는 멈춤.
- 지도는 실제 동네를 줄여서 옮긴 것이라 거리와 배치는 실제와 다르다. 가게 이름은 지어낸 것이다.

### 참고한 방식

코드를 가져오지는 않았고 방식만 따랐다.

- 욕구 기반 선택(유틸리티 AI)과 "스마트 오브젝트": 심즈의 방식. 장소가 "여기서 이걸 하면 무엇이 얼마나 찬다"를 광고하고, 사람은 부족한 욕구일수록 크게 쳐서 점수가 가장 높은 일을 고른다. `town.js`의 `ACT`와 `choose`.
- PS1 화면: [godot-psx-style-demo](https://github.com/MenacingMecha/godot-psx-style-demo), [tipsy](https://github.com/nkanaev/tipsy)가 정리한 요소 가운데 낮은 해상도, 정점 스냅, 필터 없는 텍스처, 15비트 색과 디더링을 쓴다.
- 엔진 없이 캔버스만으로 만드는 타일 시뮬레이션 구성: [IsoCity](https://github.com/amjith/isocity) 계열. 여기서는 타일 지도, A* 길찾기, 신호에 맞춰 서는 차와 보행자.

### 서울 전체 지도와 실제 지도 동네

- "서울 지도" 버튼(또는 M)을 누르면 서울 25개 구, 한강, 산, 지하철 노선과 역이 나온다. 역을 누르면 지하철로, 땅을 누르면 택시로 그곳에 간다.
- 도착한 동네는 그 지점 주변 360 x 280 m의 OpenStreetMap 데이터(도로, 건물, 가게, 공원, 횡단보도, 지하철 출구)를 그 자리에서 받아 만든다. 타일 하나가 2.5 m다. 받은 지도는 브라우저에 다섯 곳까지 저장한다.
- 지도를 받지 못하면(오프라인, 서버 혼잡) 임시로 지어낸 동네가 나오고 화면에 그렇게 표시된다. 가게 정보가 없는 동네에는 편의점, 카페, 식당 같은 기본 가게를 빈 건물에 채워 넣는다.
- 내방역과 양재역은 손으로 만든 동네를 그대로 쓴다. 집과 회사가 여기 있다.
- `?probe=위도,경도`를 주소 뒤에 붙이면 3D 없이 그 지점의 지도가 어떻게 타일로 바뀌는지 글자로 보여 준다.

데이터 출처

- 구 경계: 통계청 센서스용 행정구역경계(2013), [southkorea/seoul-maps](https://github.com/southkorea/seoul-maps)
- 지하철 역과 노선: © OpenStreetMap contributors, ODbL 1.0, [korea-mcp](https://github.com/Leegwangwoon/korea-mcp)의 `data/subway.json`에서 서울 안의 역만 추림
- 동네 지도: © OpenStreetMap contributors, ODbL 1.0, Overpass API로 실행 중에 받음
- `python tools/seoul.py topo.json subway.json`으로 `town/seoul.js`를 다시 만든다. 한강은 강북과 강남 구가 맞닿은 경계선을 이어 만든 것이고, 산과 랜드마크 위치는 대략 넣었다.

### 동네 추가

`town.js`의 `DEFS`에 항목을 하나 더 넣는다. `ew`, `ns`로 큰길 두 개를 정하고 `make` 안에서 `bld`(건물), `bench`, `cart`, `subway`, `tree`, `fill`(바닥)로 채운다. 지하철 메뉴에는 자동으로 뜬다.
