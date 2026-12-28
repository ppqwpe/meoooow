# 오늘 뭐 입지?

## 게임 바로 하기

- [▶ 뿔테의 옷장](https://ppqwpe.github.io/meoooow/today-outfit/glasses/)
- [▶ 은테의 옷장](https://ppqwpe.github.io/meoooow/today-outfit/puffer/)
- [▶ 단발의 옷장](https://ppqwpe.github.io/meoooow/today-outfit/bob/)
- [셋이 같이 입혀 보기](https://ppqwpe.github.io/meoooow/today-outfit/)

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
