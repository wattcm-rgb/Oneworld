from harness import *
import urllib.request
DB='https://traitors-859ce-default-rtdb.europe-west1.firebasedatabase.app/games/oneworld-'
def rest(code,path='',method='GET'):
    import subprocess
    return subprocess.run(['curl','-s','-m','20','-X',method,f'{DB}{code}{path}.json'],capture_output=True,text=True).stdout
def until(g,js,t=30,why=''):
    e=time.time()+t
    while time.time()<e:
        if g.evaluate(js):return True
        g.wait_for_timeout(150)
    raise Exception('timeout '+why+' '+js+' scr='+str(g.evaluate("[A.scr,A.S&&A.S.t,!!A.rep,document.getElementById('page').innerText.slice(0,200)]")))
def drain(g):
    for _ in range(60):
        if not g.evaluate("!!A.rep"):return
        g.evaluate("()=>{A.G.pol=1;A.nextStep()}");g.wait_for_timeout(20)
BOT="(k)=>{const o=W.bot(A.map,A.S,A.me,A.S.t*7+k);A.change(P=>{P.mu=o.mu;P.sw=o.sw;P.o=o.o});return A.sealUp()}"
code=None
with sync_playwright() as p:
    b=browser(p,net=True);T0=time.time();names=['Chris','Tom','Jamie','Lily'];ans=[[1,1,1,0],[3,3,3,1],[1,0,2,3],[2,2,0,2]];P=[]
    try:
        g=phone(b,name='Chris');step(g,2);g.click('[data-a=make]');g.fill('#pw','Test Party');g.click('#mk .btn');grow(g);code=g.evaluate('A.code');print('made',code,round(time.time()-T0),'s');P=[g]
        for n in names[1:]:P.append(phone(b,name=n,url=URL+'#'+code))
        for i,(g,n) in enumerate(zip(P,names)):
            if i:grow(g)
            found(g,n,ans[i],pin=str(1111*(i+1)));g.click('[data-a=settle]');until(g,"A.scr=='story'",15,'settle');
            if i==1:shot(g,'m1',4)
            g.click('[data-a=lobby]')
        until(P[0],"document.querySelectorAll('.who').length==4",15,'lobby');shot(P[0],'m2',4);P[0].click('[data-a=start]')
        for g in P:until(g,"A.scr=='play'&&!!A.S",60,'start');g.wait_for_timeout(400);g.evaluate('A.act.shut()')
        print('started',[g.evaluate("[A.me,A.map.key,W.planetKey(A.pl)]") for g in P])
        # a trade between two people
        g=P[1];g.click('[data-a=trade]');g.click('#body [data-a=trp][data-v="2"]');g.click('[data-v="g:0:1"]');g.click('[data-v="r:2:1"]');g.click('[data-a=offer]');until(P[2],"document.querySelector('#nav i')!==null",10,'offer badge');P[2].click('#nav [data-a=trade]');P[2].wait_for_timeout(400);P[2].screenshot(path='/tmp/m3.png');before=P[2].evaluate("A.S.goods.map(x=>x.join()).join(' ')");P[2].click('[data-a=yes]');until(P[1],"(A.J.deals||[]).length==1",10,'deal');print('trade',before,'->',P[1].evaluate("A.S.goods.map(x=>x.join()).join(' ')"))
        # and a pact
        P[0].evaluate("A.act.pact('3')");until(P[3],"document.querySelector('#nav i')!==null",10,'pact badge');P[3].evaluate("A.act.trade()");P[3].click('[data-a=yes]');until(P[0],"A.S.pact.length==1",10,'pact');print('pact ok')
        for g in P:g.evaluate("document.getElementById('close').click()")
        # sealed orders are not readable at a glance
        P[0].evaluate(BOT,0);until(P[1],"!!(A.D.orders&&A.D.orders[1]&&A.D.orders[1][0])",10,'seal');print('sealed looks like',P[1].evaluate("A.D.orders[1][0]")[:40]);shot(P[0],'m4',10)
        P[0].click('[data-a=unseal]');until(P[1],"!(A.D.orders&&A.D.orders[1]&&A.D.orders[1][0])",10,'unseal')
        for t in range(1,13):
            if P[0].evaluate("!!A.S.over"):break
            quiet=2 if t in(5,6) else None
            js=[i for i in range(4) if i!=quiet]
            for i in js:
                until(P[i],f"A.S.t=={t}",20,f'turn {t} phone {i}');drain(P[i])
            for i in js:P[i].evaluate(BOT,i)   # everybody seals within a moment of each other
            if quiet is not None:
                P[0].wait_for_timeout(1500);assert P[0].evaluate('A.S.t')==t,'moved on without Jamie'
                import json as J
                for g in P[:2]:g.evaluate("()=>{A.J.at-=700e3}")  # pretend ten minutes have gone by
            if t==3: # Tom's phone dies mid game and he comes back on another with his PIN
                until(P[0],"A.S.t==4",25,'t3');P[1].context.close();n=phone(b,name='Tom2',url=URL+'#'+code)
                grow(n);until(n,"A.scr=='play'&&!!A.S",40,'spectate');assert n.evaluate('A.me')==-1;drain(n);n.click('[data-a=again]');n.click('text=/Tom/ >> visible=true');n.fill('#pn','0000');n.click('#pf .btn');n.wait_for_timeout(200);assert n.evaluate('A.me')==-1;n.fill('#pn','2222');n.click('#pf .btn');until(n,"A.me==1",10,'claim');until(n,"A.scr=='play'",5,'back in play');P[1]=n;print('Tom is back on a new phone')
            for i in range(4):until(P[i],f"A.S.t=={t+1}",25,f'resolve {t} phone {i}')
            s={g.evaluate("JSON.stringify(A.S)") for g in P};assert len(s)==1,'phones disagree'
            if t==4:
                for _ in range(30):
                    if P[0].evaluate("!!(A.rep&&A.rep.score)"):shot(P[0],'m5',12);break
                    P[0].evaluate("A.nextStep()")
            print('turn',t,'ok',P[0].evaluate("A.S.type.map((x,p)=>W.count(A.S,p)).join()"),'missed',P[0].evaluate("A.S.miss.join()"))
        for g in P:drain(g);
        for g in P:until(g,"A.scr=='end'",10,'end')
        shot(P[2],'m6',20);print('ended',P[0].evaluate("[JSON.stringify(A.S.over),A.S.pts.join()]"));P[3].reload();P[3].wait_for_timeout(500);t=time.time();grow(P[3]);until(P[3],"A.scr=='end'",20,'reload');print('reload took',round(time.time()-t,1),'s');P[0].click('[data-a=look]');P[0].evaluate("A.act.story()");P[0].wait_for_timeout(400);P[0].screenshot(path='/tmp/m7.png')
        print('stored',len(rest(code)),'bytes');print('ERRORS',[g.errs for g in P],round(time.time()-T0),'s')
        os.system('cd /tmp && ffmpeg -loglevel error -y -i m1.png -i m2.png -i m3.png -i m4.png -filter_complex hstack=inputs=4 M1.png; ffmpeg -loglevel error -y -i m5.png -i m6.png -i m7.png -filter_complex hstack=inputs=3 M2.png')
    finally:
        if code:print('tidy up',rest(code,'','DELETE'))
        b.close()
