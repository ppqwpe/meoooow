"""index.html -> glasses/index.html and puffer/index.html. Run after every change to index.html."""
import os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); h=open(os.path.join(R,'index.html'),encoding='utf-8').read()
PAGES=[('glasses','a','뿔테의 옷장','뿔테 안경 캐릭터 한 명을 위한 옷장. 셔츠, 니트, 롱코트, 유니폼, 잠옷을 입혀 본다.',{}),
 ('puffer','b','은테의 옷장','은테 안경 캐릭터 한 명을 위한 옷장. 숏패딩, 롱패딩, 몬스터 티, 배기 바지를 입혀 본다.',{'--butter:#ffd978':'--butter:#ffc27a','--pink:#ff9fb6':'--pink:#1f9294','--cherry:#d8323f':'--cherry:#c9501a','name="theme-color" content="#ff9fb6"':'name="theme-color" content="#1f9294"'})]
for d,w,t,desc,swap in PAGES:
    x=h; sub={'<html lang="ko">':f'<html lang="ko" data-who="{w}">','<title>오늘 뭐 입지? 옷장 게임</title>':f'<title>{t}</title>','<h1 class="sign">오늘 뭐 입지?</h1>':f'<h1 class="sign">{t}</h1>','src="data.js':'src="../data.js','src="game.js':'src="../game.js',**swap}
    for a,b in sub.items():
        assert a in x,a; x=x.replace(a,b)
    i=x.index('name="claude:search" content="')+len('name="claude:search" content="'); x=x[:i]+f'PS1풍 도트 로우폴리 3D 옷 입히기 게임. {desc} 색과 머리색, 포즈를 바꾸고 코디를 저장한다. 표정과 필터를 고르는 셀카 모드와 네컷 사진이 있다.'+x[x.index('">',i):]
    os.makedirs(os.path.join(R,d),exist_ok=True); open(os.path.join(R,d,'index.html'),'w',encoding='utf-8').write(x)
