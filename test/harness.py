import http.server,threading,os,time,sys,json
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.abspath(__file__))+'/..'
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=ROOT,**k)
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html'
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors']
def browser(p,net=False):
    px=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    return p.chromium.launch(args=ARGS,proxy={'server':px,'bypass':'127.0.0.1'} if net and px else None)
def phone(b,w=390,h=800,name='',manual=True,url=None,q='{live:96,fin:512,pol:512}'):
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=True,ignore_https_errors=True);g=c.new_page();g.errs=[]
    g.on('pageerror',lambda e:(g.errs.append(str(e)),print('PAGEERR',name,str(e)[:400])));g.on('console',lambda m:m.type=='error' and 'GL Driver' not in m.text and print('CONSOLE',name,m.text[:300]))
    g.add_init_script(("self.__manual=true;" if manual else "")+"self.__opt={keep:1,fast:1,q:%s};"%q);g.goto(url or URL);g.wait_for_timeout(400);return g
# stand-in for the animation loop: cheap steps without drawing, then one real frame
STEP="(n)=>{const G=A.G,d=G.draw,b=G.bake;G.draw=()=>{G.pol=G.polT;G.cloud=G.cloudT};for(let i=0;i<n;i++){G.bake=o=>o.final?b(o):0;A.step(.1,1)}G.draw=d;G.bake=b;A.step(.02,2)}"
def step(g,n=10):g.evaluate(STEP,n)
def shot(g,n,k=14):
    step(g,k);g.wait_for_timeout(250);g.screenshot(path=f'/tmp/{n}.png')
def grow(g,t=240):
    for _ in range(t):
        s=g.evaluate("[A.scr,!!A.pl,A.live]")
        if s[0]=='birth' and g.query_selector('[data-a=skip]') and s[1]:g.click('[data-a=skip]')
        step(g,4)
        if g.evaluate("A.live&&A.scr!='birth'&&(A.scr!='wait'||/full/.test(document.getElementById('page').innerText))"):return
        g.wait_for_timeout(200)
    raise Exception('did not grow '+str(s))
def found(g,name,ans,pin='1234',solo=False):
    g.fill('#fn',name);g.click('#fd button')
    for i,a in enumerate(ans):g.click(f'[data-v="{i}:{a}"]')
    if not solo:g.fill('#pin',pin)
