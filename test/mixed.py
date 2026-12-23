from harness import *
import subprocess
exec(open('test/multi.py').read().split("def drain")[0].split("import urllib.request")[1])
px=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy');PX={'server':px,'bypass':'127.0.0.1'}
def tapin(g,name,ans,pin):found(g,name,ans,pin);g.click('[data-a=settle]');until(g,"A.scr=='story'",20,'settle '+name);g.click('[data-a=lobby]')
code=None
with sync_playwright() as p:
    bs=[]
    try:
        for kind in ['chromium','webkit','firefox']:
            bs.append(p.chromium.launch(args=ARGS,proxy=PX) if kind=='chromium' else getattr(p,kind).launch(proxy=PX))
        A0=phone(bs[0],name='chrome',manual=False,q='{live:64,fin:256,pol:192}');A0.click('[data-a=make]');A0.fill('#pw','Mixed');A0.click('[data-v=days]');A0.click('#mk .btn');until(A0,"A.scr=='birth'",20);code=A0.evaluate('A.code');G=[A0]
        for b,n in((bs[1],'safari'),(bs[2],'firefox')):G.append(phone(b,name=n,manual=False,url=URL+'#'+code,q='{live:64,fin:256,pol:192}'))
        gl=[g.evaluate("!!A.G") for g in G];print('webgl',gl)
        for g in G:
            if g.evaluate("!!A.G"):
                until(g,"!!A.pl||A.scr=='found'",90,'planet');g.evaluate("document.querySelector('[data-a=skip]')&&document.querySelector('[data-a=skip]').click()");until(g,"A.scr=='found'",60,'found')
        G=[g for g in G if g.evaluate("!!A.G")]
        for i,g in enumerate(G):tapin(g,['Chris','Vere','Heather'][i],[[1,1,1,0],[0,3,0,1],[2,2,1,3]][i],'1234')
        until(G[0],f"document.querySelectorAll('.who').length=={len(G)}",20);G[0].click('[data-a=start]')
        for g in G:until(g,"A.scr=='play'&&!!A.S",90,'start')
        print('maps',[g.evaluate("A.map.key+' '+W.planetKey(A.pl)+' '+A.S.type.length+' realms'") for g in G]);print('bells',G[0].evaluate("Object.values(A.D.meta.bells).map(b=>new Date(b).toString().slice(0,21)).join(' | ')"))
        BOT="(k)=>{const o=W.bot(A.map,A.S,A.me,A.S.t*7+k);A.change(P=>{P.mu=o.mu;P.sw=o.sw;P.o=o.o});return A.sealUp()}"
        for i,g in enumerate(G):g.evaluate(BOT,i)
        for g in G:until(g,"A.S.t==2",30,'turn 1')
        t=time.time();until(G[0],"!!A.rep",10);until(G[0],"!A.rep",90,'replay plays itself');print('replay ran by itself in',round(time.time()-t),'s');G[1].screenshot(path='/tmp/x1.png')
        # nobody looks for a day: four bells go by
        now=G[0].evaluate("W.net.now()");bells=[now-9e6,now-8e6,now-7e6,now-6e6,now-5e6]+[now+i*36e5 for i in range(1,8)]
        subprocess.run(['curl','-s','-X','PUT',f'{DB}{code}/meta/bells.json','-d',json.dumps(bells)],capture_output=True)
        for g in G:until(g,"A.S.t==6",60,'catch up')
        s={g.evaluate("JSON.stringify(A.S)") for g in G};print('after four missed bells: turn',G[0].evaluate("A.S.t"),'agree',len(s)==1,'missed',G[0].evaluate("A.S.miss.join()"));print('clock says',G[0].inner_text('.t2 span'))
        for g in G:g.evaluate("A.rep&&A.act.skiprep()")
        G[-1].wait_for_timeout(1500);G[1].screenshot(path='/tmp/x2.png');G[-1].screenshot(path='/tmp/x3.png');print('ERRORS',[g.errs for g in G])
    finally:
        if code:print('tidy',rest(code,'','DELETE'))
        for b in bs:b.close()
os.system('cd /tmp && ffmpeg -loglevel error -y -i x1.png -i x2.png -i x3.png -filter_complex hstack=inputs=3 X.png')
