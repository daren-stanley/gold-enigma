# glance: top of picture; sticks: crop 1100x850 scaled to 800
def pill(x,y,t,c,sub='',a='m'):
    tr={'m':'-50%','l':'0','r':'-100%'}[a]
    return f'<div class=p style="left:{x}px;top:{y}px;transform:translate({tr},-50%);border-color:{c}"><b>{t}</b>{"<i>"+sub+"</i>" if sub else ""}</div>'
L=[];P=[]
def call(x,y,tx,ty,t,c,sub='',a='m'):
    L.append(f'<line x1={x} y1={y} x2={tx} y2={ty} stroke="#14151b" stroke-width=9 /><line x1={x} y1={y} x2={tx} y2={ty} stroke="{c}" stroke-width=5 /><circle cx={x} cy={y} r=11 fill="{c}" stroke="#14151b" stroke-width=3 />'); P.append(pill(tx,ty,t,c,sub,a))
H,G,R='#6fd3ff','#ffc14a','#ff6a52'
oy=0; cut=60
g=lambda x,y:(x,y-cut)
call(*g(560,400),560,52,'Weapons',G); call(*g(800,400),800,52,'Map',G); call(*g(1049,400),1049,52,'Damage',G)
call(*g(341,560),150,300,'Loading lever',R,'fast reload'); call(*g(1250,578),1450,300,'Power lever',R,'start mission')
call(*g(800,636),1060,770,'Hunt dial',R); call(*g(800,722),560,790,'Eject',R,'pull and hold')
call(*g(75,720),130,860,'Legs',H); call(*g(1525,720),1400,860,'Gun',H,'point it, the arms follow')
Y=960; S=0.8
def s(side,x,y): return ((x-300)*S+(0 if side=='L' else 800),(y-40)*S+Y)
call(*s('L',681,448),160,Y+130,'Stick',H,'walk · click: stride'); call(*s('L',862,395),660,Y+190,'Y',H,'radar ping'); call(*s('L',850,510),660,Y+400,'X',H,'floodlights'); call(*s('L',795,700),170,Y+600,'Grip',H,'squeeze to hold on'); call(*s('L',786,226),420,Y+48,'Trigger',H,'lock, then missiles')
call(*s('R',907,448),1430,Y+130,'Stick',H,'turn faster · click: zoom'); call(*s('R',738,393),950,Y+190,'B',H,'single / burst'); call(*s('R',748,510),950,Y+400,'A',H,'slow reload'); call(*s('R',812,700),1430,Y+600,'Grip',H,'squeeze to hold on'); call(*s('R',812,224),1130,Y+48,'Trigger',H,'half: steady · full: fire')
key=''.join(f'<span><u style="background:{c}"></u><b>{a}</b> {b}</span>' for a,b,c in(('HOLD','fight',H),('GLANCE','look down, A/B and X/Y work that screen',G),('REACH','let go and grab',R)))
html=f'''<meta charset=utf8><style>body{{margin:0;width:1600px;background:#14151b;font-family:Inter,"Open Sans",sans-serif;position:relative}}.im{{position:absolute;overflow:hidden}}.im img{{position:absolute}}
.p{{position:absolute;background:#14151bee;color:#fff;border:4px solid;border-radius:14px;padding:7px 16px;font-size:32px;line-height:1.12;text-align:center;white-space:nowrap}}.p i{{display:block;font-style:normal;font-size:25px;color:#d5d8e2}}
.k{{position:absolute;top:1640px;left:0;width:1600px;height:80px;display:flex;justify-content:center;gap:46px;align-items:center;color:#fff;font-size:29px}}.k u{{display:inline-block;width:26px;height:26px;border-radius:7px;margin-right:12px;vertical-align:-4px}}svg{{position:absolute;left:0;top:0}}</style>
<div class=im style="left:0;top:0;width:1600px;height:940px"><img src=glance.png style="top:-{cut}px"></div>
<div class=im style="left:0;top:{Y}px;width:796px;height:680px"><img src=stickL.png style="width:{1600*S}px;left:{-300*S}px;top:{-40*S}px"></div>
<div class=im style="left:804px;top:{Y}px;width:796px;height:680px"><img src=stickR.png style="width:{1600*S}px;left:{-300*S-4}px;top:{-40*S}px"></div>
<svg width=1600 height=1720>{"".join(L)}</svg>{"".join(P)}<div class=k>{key}</div>'''
open('sheet.html','w').write(html)
