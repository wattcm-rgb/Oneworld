from harness import *
with sync_playwright() as p:
    b=browser(p);g=phone(b);shot(g,'s1');g.click('[data-a=solo]');g.fill('#pw','The Scarborough Lot');g.click('#mk .btn');grow(g);shot(g,'s2')
    found(g,'Tom',[2,2,1],solo=True);shot(g,'s3');g.click('[data-v="3:3"]');shot(g,'s4');g.click('[data-a=settle]')
    for _ in range(200):
        g.wait_for_timeout(250)
        if g.evaluate("A.scr=='play'&&!!A.S"):break
    g.wait_for_timeout(400);g.evaluate("A.act.shut()");shot(g,'s5',40)
    J="()=>A.S.own.findIndex((o,r)=>o===A.me)"
    r=g.evaluate(J);g.evaluate('r=>A.choose(r)',r);shot(g,'s6',30)
    g.click('[data-a=muster]');g.click('[data-a=mqadd]');g.click('[data-a=domarch]');shot(g,'s7',30);g.click('.chip >> nth=0');shot(g,'s8',30);g.click('[data-a=march]');shot(g,'s9',30)
    g.click('[data-a=trade]');g.wait_for_timeout(400);g.screenshot(path='/tmp/t1.png');g.click('#close');g.click('[data-a=realms]');g.wait_for_timeout(400);g.screenshot(path='/tmp/t2.png');g.click('ul.ls button >> nth=1');g.wait_for_timeout(600);g.screenshot(path='/tmp/t3.png');g.click('#close')
    g.click('#seal');g.wait_for_timeout(2500);k=0
    print('rep',g.evaluate("[!!A.rep,A.S.t]"))
    while g.evaluate("!!A.rep") and k<30:
        k+=1;g.wait_for_timeout(300)
        if k in(2,3,4):shot(g,f't{k+2}',25)
        g.wait_for_timeout(1300);g.click('[data-a=next]')
    shot(g,'t7',30);print(g.evaluate("[A.S.t,A.S.own.join(),A.plan]"),g.errs)
    os.system("cd /tmp && ffmpeg -loglevel error -y -i s1.png -i s2.png -i s3.png -i s4.png -i s5.png -filter_complex hstack=inputs=5 S1.png; ffmpeg -loglevel error -y -i s6.png -i s7.png -i s8.png -i s9.png -i t1.png -filter_complex hstack=inputs=5 S2.png; ffmpeg -loglevel error -y -i t2.png -i t3.png -i t4.png -i t5.png -i t7.png -filter_complex hstack=inputs=5 S3.png")
    # play the rest with the computer choosing, watching every replay to the end
    for t in range(12):
        if g.evaluate("A.S.over&&!A.rep"):break
        g.evaluate("()=>{const o=W.bot(A.map,A.S,A.me,A.S.t*7+1);A.change(P=>{P.mu=o.mu;P.sw=o.sw;P.o=o.o});A.sealUp()}");g.wait_for_timeout(1900);n=0
        while g.evaluate("!!A.rep") and n<40:
            n+=1;step(g,2)
            if t==3 and g.evaluate("!!(A.rep&&A.rep.score)"):shot(g,'u1',20)
            g.evaluate("A.nextStep()")
    g.wait_for_timeout(400);shot(g,'u2',30);print('end',g.evaluate("[A.scr,A.S.t,JSON.stringify(A.S.over),A.S.pts.join()]"),g.errs)
    g.click('[data-a=look]');g.click('[data-a=story]');g.wait_for_timeout(500);g.screenshot(path='/tmp/u3.png');g.click('#close');g.click('#nav [data-a=rules]');g.wait_for_timeout(500);g.screenshot(path='/tmp/u4.png');g.click('#close');g.click('[data-a=menu]');g.wait_for_timeout(400);g.screenshot(path='/tmp/u5.png')
    os.system("cd /tmp && ffmpeg -loglevel error -y -i u1.png -i u2.png -i u3.png -i u4.png -i u5.png -filter_complex hstack=inputs=5 S4.png");b.close()
