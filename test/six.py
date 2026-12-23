from harness import *
import subprocess
exec(open('test/multi.py').read().split("def drain")[0].split("import urllib.request")[1])
import sys as _s
K=int(_s.argv[1]) if len(_s.argv)>1 else 6
NM=['Ann','Bob','Cat','Dan','Eve','<i>Flo','Gil','Hal','Ivy']
code=None
with sync_playwright() as p:
    b=browser(p,net=True)
    try:
        g=phone(b,name='h',q='{live:64,fin:256,pol:256}');g.click('[data-a=make]');g.fill('#pw','Six & "Sons" <b>');g.click('#mk .btn');grow(g);code=g.evaluate('A.code');P=[g]+[phone(b,name=str(i),url=URL+'#'+code,q='{live:64,fin:256,pol:256}') for i in range(1,K+1)]
        for i,g in enumerate(P):
            if i:grow(g)
            if i==K:print('latecomer sees:',g.inner_text('#page')[:60].replace('\n',' | '));break
            found(g,NM[i],[i%4,(i+1)%4,(i*2)%4,(i*3)%4]);g.click('[data-a=settle]');until(g,"A.scr=='story'",15);g.click('[data-a=lobby]')
            if i==1:
                h=phone(b,name='dup',url=URL+'#'+code,q='{live:64,fin:256,pol:256}');grow(h);h.fill('#fn','ann');h.click('#fd button');h.wait_for_timeout(200);print('same name twice:',h.inner_text('#toast'));h.context.close()
        P=P[:K];until(P[0],"document.querySelectorAll('.who').length==%d"%K+"",15);P[0].screenshot(path='/tmp/y1.png');P[0].click('[data-a=start]')
        for g in P:until(g,"A.scr=='play'&&!!A.S",90,'start')
        BOT="(k)=>{const o=W.bot(A.map,A.S,A.me,A.S.t*7+k);A.change(P=>{P.mu=o.mu;P.sw=o.sw;P.o=o.o});return A.sealUp()}"
        for t in range(1,7):
            for i,g in enumerate(P):
                until(g,f"A.S.t=={t}",25)
                for _ in range(50):
                    if not g.evaluate("!!A.rep"):break
                    if i==0 and t==5 and g.evaluate("!!(A.rep.e&&A.rep.big)"):shot(g,'y2',14)
                    g.evaluate("A.nextStep()")
            for i,g in enumerate(P):g.evaluate(BOT,i)
            for g in P:until(g,f"A.S.t=={t+1}",25,'resolve')
            assert len({g.evaluate("JSON.stringify(A.S)") for g in P})==1
        # the host hands an absent player to the computer, and she takes it back
        if K>4:P[0].evaluate("A.act.takeover('4')");until(P[4],"A.S.bot[4]==1",10);P[4].evaluate("A.act.giveback('4')");until(P[0],"A.S.bot[4]==0",10);print('hand over and back ok')
        g=P[0]
        for _ in range(50):
            if not g.evaluate("!!A.rep"):break
            g.evaluate("A.nextStep()")
        g.evaluate("A.choose(A.S.own.indexOf(0))");shot(g,'y3',30);g.click('[data-a=domarch]');shot(g,'y4',30);print(K,'agree to turn',g.evaluate('A.S.t'),[x.errs for x in P])
    finally:
        if code:print('tidy',rest(code,'','DELETE'))
        b.close()
os.system('cd /tmp && ffmpeg -loglevel error -y -i y1.png -i y2.png -i y3.png -i y4.png -filter_complex hstack=inputs=4 Y.png')
