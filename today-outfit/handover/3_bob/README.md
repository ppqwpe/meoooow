# 단발 캐릭터 인수인계

| 파일 | 내용 |
| --- | --- |
| `wardrobe.blend` | 머리, 몸, 뼈대, 옷 전부. 옷은 오브젝트로 나뉘어 있고 눈 아이콘으로 켜고 끈다 |
| `turnaround.png` | 앞, 반측면, 옆, 뒤 |
| `face_views.png` | 기본 얼굴과 셀카 표정 5가지 |
| `outfits.png` | 추천 코디 |

## 특징

- 초코색 단발. 끝이 뾰족한 가닥을 아래층, 중간층, 앞머리, 정수리 네 겹으로 쌓았다. 정수리에 지그재그 윤기가 한 줄 있다.
- 짧고 갸름한 얼굴, 큰 갈색 눈, 작은 코, 분홍 볼. 다른 두 캐릭터보다 키가 작고 머리가 크다.
- 기본 옷: 크림 니트 목도리, 검정 숏패딩, 흰 티, 와이드 청바지.

## 고치는 곳

- 얼굴: `tools/char.py`의 `face_c`
- 머리 가닥: `tools/char.py`의 `lock3` 호출. 각도, 높이, 너비로 한 가닥씩 놓는다
- 비율: `game.js`의 `BUILD.c`. `wardrobe.blend`에는 이 비율이 들어 있지 않으니 뼈대 오브젝트에 크기 X 0.84, Y 0.88, Z 0.86을 준다
- 고친 뒤 `python tools/items.py`, 이어서 `python tools/to_blender.py c out.blend`
