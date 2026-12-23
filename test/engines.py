import http.server,threading,os
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
out={}
with sync_playwright() as p:
    for n in ['chromium','firefox','webkit']:
        try:
            b=getattr(p,n).launch();g=b.new_page();g.goto(f'http://127.0.0.1:{srv.server_address[1]}/test/engines.html')
            for w in ['chepelin','chris','lily','yardley manor','scarborough','x']:
                r=g.evaluate('w=>go(w)',w);out.setdefault(w,[]).append(r.split(' |')[0]);print(n,r)
            b.close()
        except Exception as e: print(n,'FAILED',str(e)[:300])
print('ALL SAME' if all(len(set(v))==1 for v in out.values()) else 'DIFFERENT',[len(v) for v in out.values()])
