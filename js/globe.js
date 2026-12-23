// Draws the world. Terrain, borders and clouds are baked into cube maps; one full-screen pass does the rest.
(function (root) {
const W = root.W;
const NOISE = `
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec3 p){return vec3(pcg(uvec3(p+ivec3(32768)))&0xffffu)/32767.5-1.;}
float gn(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
#define G(a) dot(h3(i+ivec3 a),f-vec3 a)
return mix(mix(mix(G((0,0,0)),G((1,0,0)),u.x),mix(G((0,1,0)),G((1,1,0)),u.x),u.y),mix(mix(G((0,0,1)),G((1,0,1)),u.x),mix(G((0,1,1)),G((1,1,1)),u.x),u.y),u.z);}
float fbm(vec3 p,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*gn(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp samplerCube;precision highp sampler2D;
`;
const FACE = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]];

const VS_H = HEAD + `layout(location=0)in vec3 p;layout(location=1)in float h0;layout(location=2)in float h1;layout(location=3)in vec2 tm;uniform mat3 F;uniform float mixT,sea;out vec3 d;out vec3 a;
void main(){d=p;a=vec3(mix(h0,h1,mixT)-sea,tm);vec3 c=vec3(dot(p,F[0]),dot(p,F[1]),dot(p,F[2]));gl_Position=vec4(c.x,c.y,0.,c.z);}`;
const FS_H = HEAD + NOISE + `in vec3 d;in vec3 a;uniform float detail;layout(location=0)out vec4 o;
void main(){vec3 p=normalize(d);float h=a.x;float hill=smoothstep(.15,2.2,h);
float n=fbm(p*19.+gn(p*9.)*.7,6);float r=0.,w=1.,am=.5;vec3 q=p*34.;for(int i=0;i<4;i++){float v=1.-abs(gn(q));v*=v;r+=v*am*w;w=clamp(v*1.5,0.,1.);am*=.5;q=q*2.1+3.;}
float co=1.-smoothstep(.0,.5,abs(a.x));n+=co*(fbm(p*74.+n*2.,5)*.75+gn(p*33.)*.22);h+=detail*(n*(.46+.42*hill)+(r-.42)*hill*1.25);if(a.x>.09&&h<.012)h=mix(h,.012,smoothstep(.09,.3,a.x));
o=vec4(h,a.y+n*2.5-(h-a.x)*4.,a.z+n*.12,n);}`;
const VS_Q = HEAD + `out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(u,0,1);}`;
const FS_C = HEAD + NOISE + `in vec2 u;uniform mat3 F;uniform samplerCube H;uniform float eps,heat,life,ice;uniform vec3 la,lb;layout(location=0)out vec4 col;layout(location=1)out vec4 nor;
void main(){vec3 d=normalize(F[0]*u.x+F[1]*u.y+F[2]);vec4 t=texture(H,d);float h=t.x,T=t.y,m=t.z,n=t.w;
vec3 ax=normalize(cross(abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0),d)),ay=cross(d,ax);
float hx=max(texture(H,normalize(d+ax*eps)).x,0.)-max(texture(H,normalize(d-ax*eps)).x,0.),hy=max(texture(H,normalize(d+ay*eps)).x,0.)-max(texture(H,normalize(d-ay*eps)).x,0.);
vec2 g=vec2(hx,hy)/(2.*eps)*.0105;float sl=length(g);vec3 N=normalize(d-ax*g.x-ay*g.y);
vec3 c;float spec=0.;
if(h<=0.){float z=-h;c=mix(vec3(.032,.145,.17),vec3(.012,.075,.135),smoothstep(0.,.55,z));c=mix(c,vec3(.004,.022,.055),smoothstep(.35,3.6,z));c=mix(c,vec3(.08,.22,.20),(1.-smoothstep(0.,.1,z))*.3*smoothstep(5.,20.,T));spec=1.;N=d;
 float fi=smoothstep(-7.,-11.,T+n*9.)*ice;float cr=smoothstep(.0,.05,abs(gn(d*40.)));c=mix(c,vec3(.68,.76,.82)*(.8+.2*cr),fi);spec*=1.-fi;}
else{vec3 sand=mix(vec3(.60,.44,.26),vec3(.52,.32,.17),smoothstep(-.2,.3,gn(d*7.)));sand=mix(vec3(.38,.33,.26),sand,smoothstep(8.,20.,T));
 vec3 dry=mix(sand,lb,smoothstep(.13,.34,m)*life);vec3 lush=mix(lb,la,smoothstep(.28,.62,m));vec3 v=mix(dry,lush,smoothstep(.2,.4,m)*life);v=mix(v,la*.55,smoothstep(.62,1.,m)*life*.75);
 v=mix(v,mix(la*vec3(.7,.75,1.)*.75,vec3(.16,.17,.15),.25),smoothstep(9.,3.,T)*smoothstep(.22,.4,m)*life);
 vec3 tun=mix(vec3(.27,.25,.20),lb*.7,.35*life);v=mix(v,tun,smoothstep(3.,-3.,T));v=mix(v,vec3(.30,.26,.22),(1.-life)*.75);
 vec3 rock=mix(vec3(.25,.21,.18),vec3(.36,.32,.29),smoothstep(-.3,.3,n));v=mix(v,rock,smoothstep(1.5,3.1,h+n*.7)*.85);v=mix(v,rock*.8,smoothstep(.35,.9,sl)*.6);v*=1.+n*.35;
 v=mix(v,vec3(.55,.48,.35),(1.-smoothstep(0.,.045,h))*.55*smoothstep(4.,14.,T));
 float sn=smoothstep(-3.,-9.,T+n*7.-sl*3.);v=mix(v,vec3(.80,.85,.90)*(.92+n*.3),sn*mix(.0,1.,ice));spec=sn*.12;c=v;}
float em=0.;if(heat>0.){vec3 q=d*3.2+vec3(gn(d*6.),gn(d*6.+9.),gn(d*6.+4.))*.55;float cr=pow(1.-abs(gn(q))*1.25,mix(16.,7.,heat)),cr2=pow(1.-abs(gn(q*2.7+5.))*1.2,mix(20.,9.,heat))*.75;float pl=smoothstep(.05,.5,fbm(d*2.4+3.,4))*heat*heat;em=clamp((max(cr,0.)+max(cr2,0.))*heat*.95+pl*.7+heat*heat*.10,0.,1.);c=mix(c,vec3(.035,.025,.022)*(1.+n),min(1.,heat*1.6));spec*=1.-min(1.,heat*2.);N=normalize(mix(N,d,heat*.5));}
col=vec4(sqrt(c),spec);nor=vec4(N*.5+.5,em);}`;
const VS_R = HEAD + `layout(location=0)in vec3 p;layout(location=1)in float a;uniform mat3 F;out float v;void main(){v=a;vec3 c=vec3(dot(p,F[0]),dot(p,F[1]),dot(p,F[2]));gl_Position=vec4(c.x,c.y,0.,c.z);}`;
const FS_R = HEAD + `in float v;layout(location=0)out vec4 o;layout(location=1)out vec4 q;void main(){o=vec4(sqrt(vec3(.022,.080,.125)),v*.9);q=vec4(0);}`;
const VS_P = HEAD + `layout(location=0)in vec3 p;layout(location=1)in uvec4 id;uniform mat3 F;flat out uvec3 I;out vec3 b;out vec3 d;void main(){I=id.xyz;int k=gl_VertexID%3;b=vec3(k==0,k==1,k==2);d=p;vec3 c=vec3(dot(p,F[0]),dot(p,F[1]),dot(p,F[2]));gl_Position=vec4(c.x,c.y,0.,c.z);}`;
const FS_P = HEAD + NOISE + `flat in uvec3 I;in vec3 b;in vec3 d;uniform sampler2D C,D;layout(location=0)out vec4 o;layout(location=1)out vec4 q;
vec4 f(sampler2D s,uint i){return texelFetch(s,ivec2(int(i&255u),int(i>>8u)),0);}
void main(){vec3 p=normalize(d);vec3 n=vec3(gn(p*46.),gn(p*46.+19.),gn(p*46.+41.))*.8+vec3(gn(p*150.),gn(p*150.+9.),gn(p*150.+4.))*.22;vec4 A=f(C,I.x),B=f(C,I.y),E=f(C,I.z),a=f(D,I.x),e=f(D,I.y),g=f(D,I.z);
vec3 w=b+n-vec3(a.y<.5,e.y<.5,g.y<.5)*2.;o=w.x>w.y&&w.x>w.z?A:w.y>w.z?B:E;vec4 z=w.x>w.y&&w.x>w.z?a:w.y>w.z?e:g;q=vec4(dot(b,vec3(a.x,e.x,g.x)),z.z,z.w,1);}`;
const FS_K = HEAD + NOISE + `in vec2 u;uniform mat3 F;uniform float sd;layout(location=0)out vec4 o;
void main(){vec3 d=normalize(F[0]*u.x+F[1]*u.y+F[2]);vec3 s=d+sd;vec3 w=vec3(fbm(s*2.2,4),fbm(s*2.2+11.,4),fbm(s*2.2+23.,4));vec3 q=s*vec3(2.6,4.6,2.6)+w*2.1;float a=fbm(q,7);float lat=abs(d.y);
float belt=.10*exp(-pow(lat/.13,2.))-.13*exp(-pow((lat-.44)/.14,2.))+.11*exp(-pow((lat-.8)/.2,2.));float c=smoothstep(.02,.34,a+belt+.02);float wi=fbm(s*vec3(9.,17.,9.)+w*5.,5);c=clamp(c+smoothstep(.12,.4,wi)*.22,0.,1.);float e=fbm(q*2.7+w*3.,5);o=vec4(c*(.75+.5*e+.12),smoothstep(-.02,.3,fbm(s*3.7+w*3.,6)+belt*.6),0,1);}`;
const FS_M = HEAD + NOISE + `in vec2 u;out vec4 O;
uniform samplerCube Cc,Cn,Cp,Cd,Ck;uniform sampler2D RT;uniform vec3 eye,sun,sunc,sky,ringN;uniform mat3 cam;uniform vec2 asp,off;uniform float tanf,time,pol,ringA,ringB,cloud,light,hot,zoom,bord,dim;uniform vec4 mo[3];uniform vec4 mc[3];uniform int mn;uniform vec3 lamp;
float sph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;return h<0.?-1.:-b-sqrt(h);}
vec3 stars(vec3 d){vec3 c=vec3(0);for(int k=0;k<2;k++){float s=k==0?70.:150.;vec3 p=d*s;ivec3 i=ivec3(floor(p));vec3 r=h3(i+k*77);vec3 q=fract(p)-.5-r*.32;float m=length(q);float b=pow(max(0.,r.x*.5+.5),k==0?14.:9.);c+=mix(vec3(.7,.82,1.),vec3(1.,.86,.68),r.y*.5+.5)*b*smoothstep(.13,.0,m)*(k==0?1.5:.6);}
 float mw=exp(-pow(dot(d,normalize(vec3(.3,.8,.5)))*3.2,2.));float f=max(0.,fbm(d*4.,5)+.16);return c*(.6+mw)+vec3(.055,.06,.085)*mw*f*1.1;}
vec4 ring(vec3 p){float r=length(p);if(r<ringA||r>ringB)return vec4(0);return texture(RT,vec2((r-ringA)/(ringB-ringA),.5));}
void main(){vec2 uv=u*asp+off;vec3 rd=normalize(cam*vec3(uv*tanf,-1.));vec3 c=stars(rd)*(1.-dim);float sd=dot(rd,sun);c+=sunc*(pow(max(sd,0.),900.)*3.+pow(max(sd,0.),40.)*.10)*(1.-dim);
 float t=sph(eye,rd,1.);float tn=1e9;
 // moons
 for(int i=0;i<mn;i++){float q=sph(eye-mo[i].xyz,rd,mo[i].w);if(q>0.&&(t<0.||q<t)&&q<tn){tn=q;vec3 p=(eye+rd*q-mo[i].xyz)/mo[i].w;float cr=fbm(p*3.+float(i)*9.,5);float c2=smoothstep(.1,.0,abs(length(fract(p*2.3)-.5)-.33))*.12;vec3 n=normalize(p+vec3(gn(p*9.),gn(p*9.+5.),gn(p*9.+8.))*.22);float l=max(dot(n,sun),0.);vec3 mp=eye+rd*q;float b=dot(mp,sun);if(b<0.&&length(mp-b*sun)<1.)l=0.;c=mc[i].rgb*(.55+cr*.9-c2)*l*1.25*sunc+mc[i].rgb*.006;}}
 if(t>0.){vec3 p=eye+rd*t,n=normalize(p);vec4 a=texture(Cc,n);vec3 al=a.rgb*a.rgb;vec4 nn=texture(Cn,n);vec3 N=normalize(nn.xyz*2.-1.);float water=a.a>.6?1.:0.;
  if(zoom>0.){float z=gn(n*420.)*.6+gn(n*900.)*.4;al*=1.+z*.45*zoom*(1.-water);}
  if(pol>0.){vec4 q=texture(Cp,n);float land=1.-smoothstep(.45,.65,a.a);vec3 ax=normalize(cross(vec3(0,1,0),n)),ay=cross(n,ax);float e=.0036*bord;vec4 q1=texture(Cp,n+ax*e),q2=texture(Cp,n-ax*e),q3=texture(Cp,n+ay*e),q4=texture(Cp,n-ay*e);
   float dl=dot(al,vec3(.3,.6,.1));vec3 pc=q.rgb*q.rgb;vec3 tint=pc*(.42+dl*2.6);al=mix(al,tint,pol*q.a*land*.74);
   float ed=clamp((distance(q1,q2)+distance(q3,q4))*1.7,0.,1.)*land*pol*max(q.a,max(q1.a,q2.a));al=mix(al,pc*.16+.004,ed*.8);vec4 g0=texture(Cd,n),g1=texture(Cd,n+ax*e),g2=texture(Cd,n-ax*e),g3=texture(Cd,n+ay*e),g4=texture(Cd,n-ay*e);float rg=clamp((abs(g1.g-g2.g)+abs(g3.g-g4.g))*7.,0.,1.)*land*pol*step(.02,g0.g);al=mix(al,vec3(.9,.92,.88)*(.10+dl*.5),rg*.42*(1.-ed));al=mix(al,vec3(1.,.90,.55)*(.55+dl*.6),smoothstep(.3,.7,g0.b)*land*pol*(.46+.16*sin(time*4.5)));}
  float mu=dot(n,sun),dif=max(dot(N,sun),0.);dif=mix(dif,max(mu,0.),.22);dif*=smoothstep(-.02,.12,mu);
  float sh=1.;if(ringB>0.){float k=-dot(p,ringN)/dot(sun,ringN);if(k>0.)sh=1.-ring(p+sun*k).a*.72;}
  float cs=cos(time*.006),ss=sin(time*.006);mat3 R1=mat3(cs,0,-ss,0,1,0,ss,0,cs);vec3 cn=R1*n;float k0=texture(Ck,cn).r,k1=texture(Ck,cn.zxy*vec3(1,-1,1)).g;float cl=clamp(k0*(.35+k1*.95),0.,1.)*cloud;float cshad=clamp(texture(Ck,R1*normalize(n+sun*.012)).r*(.35+k1*.95),0.,1.)*cloud;
  vec3 amb=sky*.035+.004;vec3 L=sunc*dif*sh*(1.-cshad*.55)*1.75;vec3 s=al*(L+amb*smoothstep(-.3,.4,mu)*2.);
  if(water>.5){vec3 hv=normalize(sun-rd);float sp=pow(max(dot(normalize(n+vec3(gn(n*300.),gn(n*300.+7.),gn(n*300.+3.))*.010),hv),0.),420.)+pow(max(dot(n,hv),0.),60.)*.09;s+=sunc*sp*.8*sh*(1.-cl)*smoothstep(0.,.15,mu);float fr=pow(1.-max(dot(n,-rd),0.),4.);s+=sky*fr*.16*max(mu+.1,0.);}
  // lamps on the dark side
  float nt=smoothstep(.10,-.14,mu);s+=al*vec3(.030,.040,.062)*nt;if(light>0.){float dv=texture(Cd,n).r;float dq=dv*dv*dv,lf=gn(n*31.)*.5+gn(n*77.)*.35;float sp=smoothstep(.62-dq*.62-lf*.45,.86-dq*.45-lf*.45,gn(n*245.)*.5+.5+gn(n*520.)*.28);float s2=dq*smoothstep(.0,.9,lf+dq*.5);s+=lamp*(sp*(.25+dq*1.3)+s2*.30+dq*.05)*nt*light*(1.-water)*(1.-cl*.75);}
  float em=nn.a;s+=(vec3(2.3,.40,.045)*em*em+vec3(1.6,1.0,.35)*pow(em,7.))*(.92+.08*sin(time*1.6+n.x*14.+n.y*9.))+vec3(.55,.035,.004)*em*.5;
  vec3 cc=vec3(.93,.95,.98)*(sunc*(max(mu,0.)*.92+smoothstep(-.12,.25,mu)*.12)*sh*1.25+amb);cc=mix(cc,cc*vec3(1.25,.72,.5),smoothstep(.28,.0,mu)*.55);s=mix(s,cc,cl*.93);
  float fr=1.-max(dot(n,-rd),0.);float at=pow(fr,3.4)*.82+.02;vec3 ac=mix(sky,vec3(1.,.42,.18),smoothstep(.32,-.06,mu)*.62);s=mix(s,ac*sunc*smoothstep(-.18,.35,mu)*1.05,at*(1.-hot*.7)*smoothstep(-.22,.1,mu));s+=vec3(1.,.25,.05)*hot*pow(fr,3.)*.6;c=s;tn=t;}
 else{float b=-dot(eye,rd);if(b>0.){vec3 q=eye+rd*b;float hgt=length(q)-1.;vec3 n=normalize(q);float mu=dot(n,sun);float g=exp(-hgt*70.)*.8+exp(-hgt*20.)*.13;vec3 ac=mix(sky,vec3(1.,.42,.18),smoothstep(.3,-.1,mu)*.6);vec3 gl=ac*sunc*g*smoothstep(-.28,.35,mu)*(1.-hot*.8)+vec3(1.,.28,.06)*hot*g*.8;c=tn<1e8?c+gl*.5:c+gl;}}
 if(ringB>0.){float k=-dot(eye,ringN)/dot(rd,ringN);if(k>0.&&k<tn){vec3 p=eye+rd*k;vec4 r=ring(p);if(r.a>0.){float b=dot(p,sun);float s=b<0.&&length(p-b*sun)<1.?.04:1.;s=mix(s,1.,b<0.?smoothstep(.98,1.03,length(p-b*sun)):1.);float ph=.55+.75*pow(max(dot(rd,sun)*.5+.5,0.),3.)+.35*abs(dot(ringN,sun));c=mix(c,r.rgb*sunc*s*ph,r.a);}}}
 c=c*.80;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h3(ivec3(gl_FragCoord.xy,int(time*60.))).x)*.006;O=vec4(c,1);}`;
const VS_L = HEAD + `layout(location=0)in vec4 p;uniform vec3 eye;uniform mat3 cam;uniform vec2 asp,off;uniform float tanf,px;uniform vec3 sun;out float v;
void main(){vec3 q=p.xyz*1.001;vec3 r=transpose(cam)*(q-eye);float vis=dot(normalize(p.xyz),normalize(eye-q));gl_Position=vec4((r.xy/tanf-off*(-r.z))/asp,0.,-r.z);v=smoothstep(.0,.25,vis)*smoothstep(.06,-.16,dot(p.xyz,sun));gl_PointSize=v>0.?px*(.4+p.w)*clamp(2.2/(-r.z),.4,3.):0.;}`;
const FS_L = HEAD + `in float v;uniform vec3 lamp;uniform float light;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float g=exp(-r*9.)*1.+exp(-r*2.6)*.16*(1.-r);o=vec4(lamp*g*v*light,0.);}`;

W.PAL = ['#d43d33', '#2f7de0', '#efb91f', '#9350d6', '#12a896', '#f07fb5', '#4aa3a0', '#b84f7d', '#8fae46', '#5a68b0', '#c98f6a', '#6fb3d2', '#a83e58', '#7d8f3a', '#cf6fa0', '#3d8a78', '#e0bf5a', '#7f6bc4', '#b5713a', '#58a45a', '#d65f5f', '#4a7a96', '#a6965a', '#9a4f8f', '#e08e8e', '#6a9c96'];
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
W.hsl = (h, s, l) => { h = ((h % 360) + 360) % 360; const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };

W.Globe = function (canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep }); if (!gl) return null;
  const okF = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); if (!okF) return null;
  const Q = Object.assign({ live: 384, fin: 1024, pol: 640 }, opt.q);
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const pH = prog(VS_H, FS_H), pC = prog(VS_Q, FS_C), pR = prog(VS_R, FS_R), pP = prog(VS_P, FS_P), pK = prog(VS_Q, FS_K), pM = prog(VS_Q, FS_M), pL = prog(VS_L, FS_L);
  const F = FACE.map(f => new Float32Array(f.flat())), fbo = gl.createFramebuffer(), empty = gl.createVertexArray();
  const cube = (n, fmt, ty, ifm, mip, near) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); const lv = mip ? Math.floor(Math.log2(n)) + 1 : 1; gl.texStorage2D(gl.TEXTURE_CUBE_MAP, lv, ifm, n, n); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, w, gl.CLAMP_TO_EDGE); return { t, n, mip }; };
  let cH, cC, cN, curN = 0; const cP = cube(Q.pol, 0, 0, gl.RGBA8), cD = cube(Q.pol, 0, 0, gl.RGBA8), cK = cube(512, 0, 0, gl.RGBA8, true);
  const size = n => { if (n === curN) return; for (const c of [cH, cC, cN]) if (c) gl.deleteTexture(c.t); curN = n; const m = n === Q.fin; cH = cube(n, 0, 0, gl.RGBA16F); cC = cube(n, 0, 0, gl.RGBA8, m); cN = cube(n, 0, 0, gl.RGBA8, m); };
  const target = (texs, f) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); texs.forEach((c, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, c.t, 0)); if (texs.length < 2) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_CUBE_MAP_POSITIVE_X, null, 0); gl.drawBuffers(texs.map((c, i) => gl.COLOR_ATTACHMENT0 + i)); gl.viewport(0, 0, texs[0].n, texs[0].n); };
  const tex = (u, i, t, ty = gl.TEXTURE_CUBE_MAP) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(ty, t); gl.uniform1i(u, i); };
  const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  const T2 = (w, h, d, f = gl.NEAREST) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };

  const G = { gl, cam: { lon: 0, lat: .25, d: 3.4, tl: null }, off: [0, 0], time: 0, pol: 0, polT: 0, cloud: 0, cloudT: 0, light: 0, lamp: [1, .55, .2], hot: 1, night: 0, nightT: 0, moons: [], P: null, scale: 1, dim: 0, sunLon: -.75, bord: 1 };
  // default ring texture and leaf colours so that something can be drawn before a word is given
  let ringT = T2(1, 1, new Uint8Array(4)), sunc = [1, .96, .9], sky = [.32, .55, .95], la = [.05, .16, .05], lb = [.3, .3, .12];
  const mesh = (S, h0, h1, tm) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const m = { v, n: S.tri.length }; const at = (i, d, n) => { const b = buf(d); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); return b; }; at(0, S.pos, 3); m.h0 = at(1, h0, 1); m.h1 = at(2, h1, 1); m.tm = at(3, tm, 2); buf(S.tri, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return m; };
  let m6 = null, m7 = null, rv = null, pm = null, S6 = null;
  const flat = new Float32Array(0);

  G.setSphere = S => { S6 = S; const z = new Float32Array(S.N).fill(-2), tm = new Float32Array(S.N * 2); for (let i = 0; i < S.N; i++) { tm[i * 2] = 30 - 47 * Math.pow(Math.abs(S.pos[i * 3 + 1]), 2.1); tm[i * 2 + 1] = .5; } m6 = mesh(S, z, z, tm); m6.hot = 1; };
  G.setParams = P => {
    G.P = P; sunc = W.STAR[P.star].c; sky = [[.30, .54, .98], [.30, .52, .95], [.36, .5, .86], [.27, .55, 1]][P.star]; la = W.LEAF[P.leaf].a; lb = W.LEAF[P.leaf].b;
    if (P.ring) { const d = new Uint8Array(512 * 4), n = W.Noise(P.seed ^ 5), warm = P.ring.t; for (let i = 0; i < 512; i++) { const x = i / 511, e = W.smooth(0, .04, x) * (1 - W.smooth(.95, 1, x)); let a = .5 + n(x * 9, 1, 1) * .6 + n(x * 38, 2, 2) * .35 + n(x * 120, 3, 3) * .2; for (const g of [.33 + P.ring.h * .3, .72]) a *= W.smooth(.008, .022, Math.abs(x - g)); a = W.clamp(a, 0, 1) * e * .92; const b = 175 + n(x * 30, 5, 5) * 60; d[i * 4] = b * (.98 + warm * .1); d[i * 4 + 1] = b * (.92 + warm * .02); d[i * 4 + 2] = b * (.98 - warm * .22); d[i * 4 + 3] = a * 255; } ringT = T2(512, 1, d, gl.LINEAR); }
    const a = P.ring ? P.ring.h * 6.28 : 0, ti = .16 + (P.ring ? P.ring.t * .3 : 0); G.ringN = [Math.sin(ti) * Math.cos(a), Math.cos(ti), Math.sin(ti) * Math.sin(a)];
    G.moons = P.moon.map(m => ({ m, c: [m.tone * (.95 + .1 * m.hue), m.tone * .93, m.tone * (1 - .22 * m.hue)] }));
    // clouds
    gl.useProgram(pK.p); gl.bindVertexArray(empty); gl.uniform1f(pK.u.sd, (P.seed % 97) * .7); for (let f = 0; f < 6; f++) { target([cK], f); gl.uniformMatrix3fv(pK.u.F, false, F[f]); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.bindTexture(gl.TEXTURE_CUBE_MAP, cK.t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
  };
  G.setHeights = (a, b) => { for (const [k, d] of [['h0', a], ['h1', b]]) { gl.bindBuffer(gl.ARRAY_BUFFER, m6[k]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); } };
  // o: {mix, sea, heat, life, ice, detail, res, final}
  G.bake = o => {
    const m = o.final ? m7 : m6, fin = !!o.final; size(fin ? Q.fin : Q.live); gl.disable(gl.BLEND);
    gl.useProgram(pH.p); gl.bindVertexArray(m.v); gl.uniform1f(pH.u.mixT, o.mix || 0); gl.uniform1f(pH.u.sea, o.sea || 0); gl.uniform1f(pH.u.detail, o.detail === undefined ? 1 : o.detail);
    for (let f = 0; f < 6; f++) { target([cH], f); gl.uniformMatrix3fv(pH.u.F, false, F[f]); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
    gl.useProgram(pC.p); gl.bindVertexArray(empty); tex(pC.u.H, 0, cH.t); gl.uniform1f(pC.u.eps, fin ? .0021 : .005); gl.uniform1f(pC.u.heat, o.heat || 0); gl.uniform1f(pC.u.life, o.life === undefined ? 1 : o.life); gl.uniform1f(pC.u.ice, o.ice === undefined ? 1 : o.ice); gl.uniform3fv(pC.u.la, la); gl.uniform3fv(pC.u.lb, lb);
    for (let f = 0; f < 6; f++) { target([cC, cN], f); gl.uniformMatrix3fv(pC.u.F, false, F[f]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    if (fin && rv) { gl.useProgram(pR.p); gl.bindVertexArray(rv.v); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); for (let f = 0; f < 6; f++) { target([cC], f); gl.uniformMatrix3fv(pR.u.F, false, F[f]); gl.drawArrays(gl.TRIANGLES, 0, rv.n); } gl.disable(gl.BLEND); }
    if (fin) for (const c of [cC, cN]) { gl.bindTexture(gl.TEXTURE_CUBE_MAP, c.t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); G.ready = true;
  };
  G.setFinal = (S7, h, t, m, flow, riv, S, land) => {
    const tm = new Float32Array(S7.N * 2); for (let i = 0; i < S7.N; i++) { tm[i * 2] = t[i]; tm[i * 2 + 1] = m[i]; } m7 = mesh(S7, h, h, tm);
    // rivers as thin curved ribbons from midpoint to midpoint
    const to = new Map(); for (let k = 0; k < riv.length; k += 2) to.set(riv[k], riv[k + 1]); const V = [], P = S7.pos, g = (i, o) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], from = new Set(riv.filter((x, i) => i % 2));
    const jit = i => { const p = g(i), r = new W.Rng(i), k = .0022; return [p[0] + r.g() * k, p[1] + r.g() * k, p[2] + r.g() * k]; };
    const seg = (a, c, b, w0, w1, al) => { let L = null; for (let s = 0; s <= 4; s++) { const u = s / 4, q = 1 - u, p = [0, 1, 2].map(j => q * q * a[j] + 2 * q * u * c[j] + u * u * b[j]), d = [0, 1, 2].map(j => 2 * q * (c[j] - a[j]) + 2 * u * (b[j] - c[j])); let n = [p[1] * d[2] - p[2] * d[1], p[2] * d[0] - p[0] * d[2], p[0] * d[1] - p[1] * d[0]]; const l = Math.hypot(...n) || 1, w = (w0 + (w1 - w0) * u) / l; const A = [0, 1, 2].map(j => p[j] + n[j] * w), B = [0, 1, 2].map(j => p[j] - n[j] * w); if (L) V.push(...L[0], al, ...L[1], al, ...A, al, ...L[1], al, ...B, al, ...A, al); L = [A, B]; } };
    const wd = f => .00055 + Math.min(.0021, Math.sqrt(f) * .000055), don = new Map(); for (let k = 0; k < riv.length; k += 2) { if (!don.has(riv[k + 1])) don.set(riv[k + 1], []); don.get(riv[k + 1]).push(riv[k]); }
    for (let k = 0; k < riv.length; k += 2) { const i = riv[k], r = riv[k + 1], c = jit(i), out = mid(c, jit(r)), al = Math.min(1, .42 + flow[i] / 260), ds = don.get(i); if (ds) for (const d of ds) seg(mid(jit(d), c), c, out, wd(flow[d]), wd(flow[i]), al); else seg(c, mid(c, out), out, .0002, wd(flow[i]), al * .7); if (h[r] <= 0) seg(out, mid(out, jit(r)), mid(out, jit(r)), wd(flow[i]), wd(flow[i]) * .8, al); }
    rv = { v: gl.createVertexArray(), n: V.length / 4 }; gl.bindVertexArray(rv.v); buf(new Float32Array(V)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
    // political mesh: each corner knows its three cells
    const T = []; for (let i = 0; i < S.tri.length; i += 3) if (land[S.tri[i]] || land[S.tri[i + 1]] || land[S.tri[i + 2]]) T.push(S.tri[i], S.tri[i + 1], S.tri[i + 2]); const pb = new Float32Array(T.length * 3), ib = new Uint32Array(T.length * 4); for (let i = 0; i < T.length; i++) { const c = T[i], b = i - i % 3; pb[i * 3] = S.pos[c * 3]; pb[i * 3 + 1] = S.pos[c * 3 + 1]; pb[i * 3 + 2] = S.pos[c * 3 + 2]; ib[i * 4] = T[b]; ib[i * 4 + 1] = T[b + 1]; ib[i * 4 + 2] = T[b + 2]; }
    pm = { v: gl.createVertexArray(), n: T.length }; gl.bindVertexArray(pm.v); buf(pb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); buf(ib); gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 4, gl.UNSIGNED_INT, 0, 0); gl.bindVertexArray(null);
    const th = Math.ceil(S.N / 256); pm.h = th; pm.c = new Uint8Array(256 * th * 4); pm.d = new Uint8Array(256 * th * 4); for (let i = 0; i < S.N; i++) pm.d[i * 4 + 1] = land[i] ? 255 : 0; pm.ct = T2(256, th, pm.c); pm.dt = T2(256, th, pm.d); pm.face = 6;
  };
  // paint(cellIndexArray, rgb per land cell, alpha, dev)
  G.paint = (cells, fn) => { if (!pm) return; const c = pm.c, d = pm.d; for (let k = 0; k < cells.length; k++) { const i = cells[k] * 4; fn(k, c, i, d); } gl.bindTexture(gl.TEXTURE_2D, pm.ct); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, pm.h, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.bindTexture(gl.TEXTURE_2D, pm.dt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, pm.h, gl.RGBA, gl.UNSIGNED_BYTE, d); pm.face = 0; };
  const polStep = k => { gl.disable(gl.BLEND); while (pm && pm.face < 6 && k-- > 0) { const f = pm.face++; target([cP, cD], f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pP.p); gl.bindVertexArray(pm.v); gl.uniformMatrix3fv(pP.u.F, false, F[f]); tex(pP.u.C, 0, pm.ct, gl.TEXTURE_2D); tex(pP.u.D, 1, pm.dt, gl.TEXTURE_2D); gl.drawArrays(gl.TRIANGLES, 0, pm.n); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  G.polNow = () => polStep(6);
  // city lamps
  const lb0 = gl.createBuffer(), lv = gl.createVertexArray(); let ln = 0; gl.bindVertexArray(lv); gl.bindBuffer(gl.ARRAY_BUFFER, lb0); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  G.lamps = a => { ln = a.length / 4; gl.bindBuffer(gl.ARRAY_BUFFER, lb0); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.DYNAMIC_DRAW); };

  const view = { eye: [0, 0, 3], cam: new Float32Array(9), asp: [1, 1], tanf: .36, w: 1, h: 1 }; G.view = view;
  G.resize = (w, h, dpr) => { view.w = w; view.h = h; view.dpr = dpr; const s = dpr * G.scale; canvas.width = Math.round(w * s); canvas.height = Math.round(h * s); const m = Math.min(w, h * .86); view.asp = [w / m, h / m]; };
  const updateCam = () => { const c = G.cam, cl = Math.cos(c.lat), e = [cl * Math.sin(c.lon) * c.d, Math.sin(c.lat) * c.d, cl * Math.cos(c.lon) * c.d]; view.eye = e; const z = e.map(x => x / c.d), x = [Math.cos(c.lon), 0, -Math.sin(c.lon)], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; view.cam.set([...x, ...y, ...z]); };
  G.updateCam = updateCam;
  G.project = (x, y, z) => { const e = view.eye, c = view.cam, a = x - e[0], b = y - e[1], d = z - e[2], X = c[0] * a + c[1] * b + c[2] * d, Y = c[3] * a + c[4] * b + c[5] * d, Z = -(c[6] * a + c[7] * b + c[8] * d), n = Math.hypot(a, b, d); const vis = -(x * a + y * b + z * d) / n; return { x: ((X / Z / view.tanf - G.off[0]) / view.asp[0] * .5 + .5) * view.w, y: (.5 - (Y / Z / view.tanf - G.off[1]) / view.asp[1] * .5) * view.h, v: vis }; };
  G.pick = (px, py) => { const u = ((px / view.w) * 2 - 1) * view.asp[0] + G.off[0], v = (1 - (py / view.h) * 2) * view.asp[1] + G.off[1], c = view.cam, t = view.tanf; let d = [0, 1, 2].map(i => c[i] * u * t + c[3 + i] * v * t - c[6 + i]); const l = Math.hypot(...d); d = d.map(x => x / l); const e = view.eye, b = e[0] * d[0] + e[1] * d[1] + e[2] * d[2], h = b * b - (e[0] ** 2 + e[1] ** 2 + e[2] ** 2) + 1; if (h < 0) return null; const k = -b - Math.sqrt(h); return e.map((x, i) => x + d[i] * k); };
  G.moonPos = i => { const m = G.moons[i].m, a = m.a + G.time * .05 / m.d; return [Math.cos(a) * m.d, Math.sin(a * 1.0 + 1) * Math.sin(m.i) * m.d, Math.sin(a) * m.d]; };
  G.draw = dt => {
    G.time += dt; updateCam(); const e = v => 1 - Math.exp(-dt * v); G.pol += (G.polT - G.pol) * e(5); G.cloud += (G.cloudT - G.cloud) * e(1.5); G.night += (G.nightT - G.night) * e(2.4);
    if (pm && pm.face < 6) polStep(opt.fast ? 6 : 2); if (!G.ready) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
    // the sun follows the viewer, so there is always daylight to look at unless they ask for night
    const sl = G.cam.lon + G.sunLon + G.night * 2.75, sy = .28 * (1 - G.night * .6), sh = Math.sqrt(1 - sy * sy); G.sun = [Math.sin(sl) * sh, sy, Math.cos(sl) * sh];
    const u = pM.u; gl.useProgram(pM.p); gl.bindVertexArray(empty); tex(u.Cc, 0, cC.t); tex(u.Cn, 1, cN.t); tex(u.Cp, 2, cP.t); tex(u.Cd, 3, cD.t); tex(u.Ck, 4, cK.t); tex(u.RT, 5, ringT, gl.TEXTURE_2D);
    gl.uniform3fv(u.eye, view.eye); gl.uniformMatrix3fv(u.cam, false, view.cam); gl.uniform2fv(u.asp, view.asp); gl.uniform2fv(u.off, G.off); gl.uniform1f(u.tanf, view.tanf); gl.uniform1f(u.time, G.time); gl.uniform3fv(u.sun, G.sun); gl.uniform3fv(u.sunc, sunc); gl.uniform3fv(u.sky, sky);
    gl.uniform1f(u.pol, G.pol); gl.uniform1f(u.bord, W.clamp(G.cam.d * .42 - .25, .35, 1.25)); gl.uniform1f(u.cloud, G.cloud); gl.uniform1f(u.light, G.light); gl.uniform3fv(u.lamp, G.lamp); gl.uniform1f(u.hot, G.hot); gl.uniform1f(u.dim, G.dim); gl.uniform1f(u.zoom, W.smooth(2.6, 1.5, G.cam.d) * .8);
    const R = G.P && G.P.ring; gl.uniform1f(u.ringA, R ? R.a : 0); gl.uniform1f(u.ringB, R ? R.b * G.ringIn : 0); gl.uniform3fv(u.ringN, G.ringN || [0, 1, 0]);
    const mo = new Float32Array(12), mc = new Float32Array(12); G.moons.forEach((m, i) => { const p = G.moonPos(i); mo.set([...p, m.m.r], i * 4); mc.set([...m.c, 0], i * 4); }); gl.uniform4fv(u.mo, mo); gl.uniform4fv(u.mc, mc); gl.uniform1i(u.mn, G.moonsOn ? G.moons.length : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (ln && G.light > 0 && G.night > .02) { const l = pL.u; gl.useProgram(pL.p); gl.bindVertexArray(lv); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform3fv(l.eye, view.eye); gl.uniformMatrix3fv(l.cam, false, view.cam); gl.uniform2fv(l.asp, view.asp); gl.uniform2fv(l.off, G.off); gl.uniform1f(l.tanf, view.tanf); gl.uniform1f(l.px, 13 * view.dpr * G.scale); gl.uniform3fv(l.sun, G.sun); gl.uniform3fv(l.lamp, G.lamp); gl.uniform1f(l.light, Math.min(1.2, G.light)); gl.drawArrays(gl.POINTS, 0, ln); }
  };
  G.ringIn = 0; G.lighter = () => { if (Q.live > 256) { Q.live = 256; return true; } return false; }; return G;
};
W.hex = hex;
})(typeof self !== 'undefined' ? self : globalThis);
