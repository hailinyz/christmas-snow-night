/* 新的粒子：1 照片粒子（烟花、爱心、星环、照片互相变化）  2 每个场景自己的粒子 */
window.FX3 = o => {
const { HEAD, LIB, CAM } = o;
const INV = `vec3 inv(vec3 c){ c=pow(c,vec3(2.2)); float m=max(max(c.r,c.g),max(c.b,.001)); c*=(m>.42?.42+(1.-exp(-(m-.42)*2.2))*.30:m)/m; vec3 a=2.51-2.43*c,b=.03-.59*c; return (-b+sqrt(b*b+.56*c*a))/(2.*a); }`;
/* ---------- 照片粒子 ---------- 形状：0 升空 1 炸开 2 照片 3 爱心 4 星环 5 散成金粉 6 小光球 7 五角星 */
const PS_V = HEAD + LIB + CAM + `uniform sampler2D uTa,uTb; uniform ivec2 uGa,uGb; uniform vec2 uSa,uSb; uniform int uFa,uFb,uN; uniform float uDen,uK3,uAgeA,uAgeB,uBig,uMir,uRel,uFade; uniform vec3 uO,uX,uY,uZ,uCa,uCb,uSt; out vec3 vC; out vec4 vS;
${INV}
struct Q { vec3 p; vec3 c; float op; float s; };
vec3 heart3(float a,float b,float c){ float t=a*TAU, r=pow(b,.42); vec2 h=vec2(16.*pow(sin(t),3.),13.*cos(t)-5.*cos(2.*t)-2.*cos(3.*t)-cos(4.*t))/17.; float z=(c*2.-1.)*sqrt(max(0.,1.-r*r))*.42; return vec3(h*r*.98+vec2(0,.08),z); }
Q form(int f,int id,sampler2D tx,ivec2 g,vec2 sz,float age){ Q q; float a=H(id,0u),b=H(id,1u),c=H(id,2u),d=H(id,3u),e=H(id,4u); float B=uBig, z=b*2.-1.,m=sqrt(max(0.,1.-z*z)),an=a*TAU; vec3 dir=vec3(cos(an)*m,sin(an)*m,z); float tw=.55+.45*sin(uTime*(3.+7.*c)+a*70.); q.op=0.; q.s=.011+.012*c*c; vec3 two=mix(uCa,uCb,smoothstep(.3,.7,d));
  if(f==2){ int n=g.x*g.y; if(id>=n){ float u=float(id-n)/float(max(1,uN-n)); if(e<.62){ float w=fract(u*37.+uTime*.018)*4.; int s=int(w); float v=fract(w); vec2 k=s==0?vec2(v,0.):s==1?vec2(1.,v):s==2?vec2(1.-v,1.):vec2(0.,1.-v); k=(k-.5)*(1.035+.07*b*b*b); q.p=vec3(k.x*sz.x,-k.y*sz.y,(c-.5)*.08*B); float run=pow(.5+.5*cos((w/4.-uTime*.16)*TAU*2.),10.); q.c=mix(uCa,vec3(1.,.86,.52),.55)*(.45+.6*tw+2.4*run); q.s=.010+.013*c*c; }
      else { float R=length(sz)*(.60+.16*b*b), w=an+uTime*(.35-.12*b); vec3 k=vec3(cos(w)*R,sin(w)*R*.34,sin(w)*R*.55); k.xy*=rot(e>.82?.5:-.42); q.p=k; float fr=1.-smoothstep(.54,.72,max(abs(k.x)/sz.x,abs(k.y)/sz.y)); q.c=mix(two,vec3(1.,.95,.85),.35)*(.5+1.3*tw)*(1.-fr); } return q; }
    vec2 uv=(vec2(id%g.x,id/g.x)+.5)/vec2(g); vec4 x=textureLod(tx,uv,0.); vec2 k=uv-.5; float l=dot(x.rgb,vec3(.3,.59,.11)); float wv=sin(k.x*8.-uTime*1.6)*cos(k.y*6.+uTime*1.1); q.p=vec3(k.x*sz.x,-k.y*sz.y,((l-.45)*.34*uRel+wv*.03)*B-k.x*k.x*.22*B*uRel); q.c=inv(x.rgb); float sh=exp(-pow((k.x+k.y*.35-fract(uTime*.13)*2.4+1.2)*9.,2.)); q.c*=1.+.5*sh; q.c+=vec3(1.,.92,.75)*pow(max(0.,sin(uTime*(2.+c*3.)+a*60.)),26.)*.18; q.op=x.a<.35?0.:1.; if(x.a<.35) q.c=vec3(0); q.s=sz.x/float(g.x)*.82; return q; }
  if(f==0){ float lag=pow(a,1.4), t=clamp(age*.95-lag*.30,0.,1.), r=1.-pow(1.-t,2.1); float w=lag*22.+b*TAU*.12+floor(c*2.)*3.1416; q.p=vec3(cos(w)*.10*lag,(r-1.)*(B+4.4),sin(w)*.10*lag)+vec3(b-.5,c-.5,d-.5)*(.02+.30*lag*lag); q.c=mix(vec3(1.,.95,.8),uCa,lag)*(1.-lag)*.9*step(.0,age-lag*.28)*step(a,.45); q.s=.016*(1.5-lag); }
  else if(f==1){ float ex=1.-exp(-3.2*age), sh=c<.55?1.:c<.8?.62:.16+.42*fract(c*41.); q.p=dir*B*1.55*ex*sh*(.94+.12*e)-vec3(0,.10*age*age*B,0); q.c=(c<.55?uCa:c<.8?uCb:vec3(1.,.9,.7))*(.34+2.2*exp(-age*3.6))*tw*(c<.8?1.:.45); }
  else if(f==3){ vec3 h=heart3(a,b,c); float be=1.+.06*pow(max(0.,sin(uTime*5.4)),6.); h.xz*=rot(sin(uTime*.7)*.5); q.p=h*B*1.02*be; q.c=mix(vec3(1.,.06,.16),vec3(1.,.42,.50),pow(b,3.)*.8+.2*d)*(.24+.9*pow(b,5.)+.6*tw*e*e); if(e>.965) q.c=vec3(1.,.82,.5)*2.*tw; }
  else if(f==4){ if(e<.30){ q.p=dir*B*.40*pow(c,.45); q.c=mix(uCa,vec3(1.,.95,.85),.35)*(.10+.32*tw*tw); } else { float R=B*(.62+1.05*pow(c,.8)), w=an+uTime*(1.5-.7*c); vec3 k=vec3(cos(w)*R,(d-.5)*(d-.5)*(d-.5)*.6*B,sin(w)*R); k.yz*=rot(-.42); k.xy*=rot(.28); q.p=k; q.c=mix(uCa,uCb,c)*(.32+1.1*tw*tw); } }
  else if(f==7){ float w=a*TAU, k=abs(mod(w,TAU/5.)-TAU/10.)/(TAU/10.); float R=mix(.44,1.12,pow(k,1.25))*pow(b,.5); q.p=vec3(sin(w+3.1416)*R,-cos(w+3.1416)*R,(c-.5)*.5*(1.-pow(b,.5)))*B; q.p.xz*=rot(sin(uTime*.7)*.55); q.c=mix(vec3(1.,.62,.18),vec3(1.,.93,.70),b*b)*(.25+.9*tw*pow(b,3.)+.35*tw); }
  else if(f==6){ q.p=uSt+dir*B*.10*(.8+.4*c); q.c=mix(uCa,vec3(1.,.9,.7),c)*.5; }
  else { float r=clamp(age*.55-d*.25,0.,1.); q.p=dir*vec3(1.6,1.1,1.6)*B*(.55+1.1*r)+vec3(sin(age*1.6+a*9.)*.14,(.55*r-1.1*r*r)*B,0); q.c=mix(vec3(1.,.74,.34),two,.4)*tw*1.3*(1.-smoothstep(.45,1.,r)); }
  if(f==3||f==4||f==7) q.c*=(f==4?.17:.30)*uDen; else if(f==1||f==5) q.c*=.62*uDen; else if(f==6) q.c*=.03*uDen; return q; }
void main(){ int id=gl_VertexID; float c=H(id,2u),d=H(id,5u),e=H(id,6u); Q A=form(uFa,id,uTa,uGa,uSa,uAgeA),B=form(uFb,id,uTb,uGb,uSb,uAgeB); float far=clamp(length(B.p.xy)/(uBig*1.9),0.,1.), dl=.55*(.6*far+.4*d), k=smoothstep(dl,dl+.45,uK3), h=k*(1.-k)*4.;
  vec3 p=mix(A.p,B.p,k); if(uFb!=1&&uFa!=0){ p.xy*=rot(h*(1.6+.9*c)*(e<.5?1.:.75)); p.xz*=rot(h*.9); p*=1.+h*(.10+.35*c); p.z+=h*(e-.35)*uBig*1.1; }
  p=uO+uX*p.x+uY*p.y+uZ*p.z; vec3 col=mix(A.c,B.c,k); float op=mix(A.op,B.op,smoothstep(.0,1.,A.op>B.op?min(1.,k*3.):max(0.,k*3.-2.))); float sz=mix(A.s,B.s,k); col*=1.+h*.25; if(op<.5&&max(A.op,B.op)>.5) col*=mix(.13,1.,op*2.)*mix(1.,1.-.6*h,step(op,.25));
  float al=uFade; if(uMir<50.){ if(p.y<uMir) al=0.; p.y=2.*uMir-p.y; p.x+=sin(p.y*9.+uTime*1.5+c*3.)*.03; al*=.26; op=0.; }
  vec4 cp=proj(view(p)); gl_Position=cp; float s=sz*uF/cp.w*uPx, w=op>.5?2.:3.2; vC=col*al; vS=vec4(op*al,op,0.,0.); gl_PointSize=clamp(s*w,1.5,46.); if(s*w<1.5) vC*=s*w/1.5; if(al<.004||cp.w<.5||dot(vC,vec3(1))<.002&&op<.01) gl_Position=vec4(2,2,2,1); }`;
/* ---------- 场景粒子 ---------- 0 树 1 冰湖 2 小屋 3 水晶球 4 星河 5 爱心 6 玫瑰 7 雪花 8 名字 */
const MG_V = HEAD + LIB + CAM + `uniform int uMode; uniform float uShow,uIn,uBt,uGainM,uIce; uniform vec3 uAt; out vec3 vC; out vec4 vS; flat out int vK;
const vec3 GOLD=vec3(1.,.70,.30), ICEC=vec3(.52,.80,1.), ROSE=vec3(1.,.16,.26);
vec2 hp(float t){ return vec2(16.*pow(sin(t),3.),13.*cos(t)-5.*cos(2.*t)-2.*cos(3.*t)-cos(4.*t))/17.; }
void main(){ int id=gl_VertexID; float a=H(id,0u),b=H(id,1u),c=H(id,2u),d=H(id,3u),e=H(id,4u),f=H(id,5u),g=H(id,6u); float t=uTime, in1=1.-exp(-uIn*1.3), tw=.5+.5*sin(t*(1.6+4.*f)+g*80.), tk=pow(tw,6.); vec3 p=vec3(0),col=GOLD; float lum=1.,sz=.010+.012*f*f; int K=0; float spin=g*TAU+t*(f-.5)*2.; float cov=0.;
  vec3 J=vec3(H(id,7u),fract(a*57.3),fract(b*91.7))-.5;
  // 萤火：很多场景共用
  #define FLY(C,R0,R1,Y0,Y1) { float r=mix(R0,R1,sqrt(b)), w=c*TAU+sin(t*.17+d*9.)*.6; p=(C)+vec3(cos(w)*r,mix(Y0,Y1,d),sin(w)*r)+vec3(sin(t*.6+a*40.),sin(t*.8+b*50.),cos(t*.5+c*60.))*.28; lum=.25+2.6*tk; sz=.013+.016*f*f; }
  if(uMode==0){
    if(a<.62){ float k=floor(b*2.), v=(floor(fract(b*2.)*9.)+.5)/9.-.5, u=fract(c+t*.012), hd=fract(u-t*.085+k*.5), w=k*3.1416+u*TAU*1.75-t*.22, tr=sin(u*9.+t*.5+k*2.), R=coneR(u*.97)*1.13+.34+v*.20*tr, wd=(.34-.20*u)*(.55+.45*sin(u*6.+k)); p=vec3(cos(w)*R,-2.10+u*5.30+v*wd+.05*sin(u*22.+t*.8+v*5.),sin(w)*R)+J*(.010+.10*pow(e,9.)); float q=pow(1.-hd,9.); lum=(.085+1.05*q+.55*tk*step(.7,f))*sin(u*3.1416); col=mix(GOLD,k<1.?vec3(1.,.93,.82):vec3(1.,.80,.62),.35+.5*q); sz=.0062+.0045*f+.004*q; }
    else if(a<.68){ float T=fract(c+t*.055), w=d*TAU+T*2.2+t*.05, r=(.10+.92*T)*(.35+.65*sqrt(e)); p=vec3(cos(w)*r,3.10-T*2.3-.25*T*T,sin(w)*r)+vec3(sin(t*.7+b*40.),0.,cos(t*.6+b*30.))*.06; col=mix(vec3(1.,.94,.78),GOLD,T); lum=(.10+1.9*tk)*(1.-T)*smoothstep(0.,.10,T); sz=.006+.006*f; }
    else if(a<.86){ FLY(vec3(0),2.7,7.5,-2.1,2.6) col=e<.6?GOLD:e<.8?vec3(1.,.45,.4):vec3(.5,1.,.7); }
    else { float r=2.7+4.6*fract(c+t*.045), w=b*TAU; p=vec3(cos(w)*r,-2.30+.05*f,sin(w)*r); lum=(.25+2.4*tk)*smoothstep(7.3,5.,r)*smoothstep(2.7,3.3,r); col=mix(ICEC,GOLD,step(.6,d)); if(f>.72) K=4; }
  } else if(uMode==1){
    if(a<.42){ float x=(b-.5)*34., v=pow(c,1.6); float fold=sin(x*.42+t*.16)*1.3+sin(x*.95-t*.11)*.7; p=vec3(x,4.4+sin(x*.25+t*.1)*.6+v*5.2,-15.+fold+J.z*.25); float ray=pow(.5+.5*sin(x*3.1+sin(t*.35+x*.6)*2.),2.); lum=(.12+.85*ray)*pow(1.-v,1.5)*smoothstep(17.,11.,abs(x))*(.55+.45*tw); col=mix(vec3(.16,1.,.56),vec3(.62,.28,1.),smoothstep(.12,.75,v)); sz=.030+.030*f; }
    else if(a<.50){ float k=floor(b*2.), u=c, w=k*3.1416+u*TAU*1.5-t*1.3, R=.55+1.05*(1.-u)*(.8+.2*sin(t+k)); p=uAt+vec3(cos(w)*R,.08+u*2.5,sin(w)*R)+J*(.12+.34*u); lum=(.05+1.7*tk)*sin(min(1.,u*1.15)*3.1416)*1.3; col=mix(ICEC,vec3(1.,.72,.84),step(.55,d)); if(f>.75) K=e<.5?1:4; if(K==1) sz=.05+.04*e; }
    else { p=vec3((b-.5)*17.,uIce+.03+.55*pow(d,3.),-4.5+(c-.5)*13.)+vec3(sin(t*.3+a*50.)*.4,0.,0.); lum=(.16+2.8*tk)*smoothstep(8.5,6.,abs(p.x)); col=mix(ICEC,vec3(1.,.86,.62),step(.72,e)); if(f>.8) K=4; }
  } else if(uMode==2){
    if(a<.03){ float T=fract(c+t*(.10+.08*f)); p=vec3((b-.5)*1.1,-2.0,-2.75)+vec3(sin(T*7.+d*20.)*.5*T+(d-.5)*3.6*T*T,T*3.7,T*T*3.4*e); col=mix(vec3(1.,.66,.22),vec3(1.,.22,.05),T); lum=2.6*pow(1.-T,1.4)*(.35+.65*tw)*smoothstep(0.,.05,T); sz=.007+.008*f; }
    else if(a<.062){ float k=floor(b*3.), T=fract(c+t*(.16+.05*f)); vec3 o=k<1.?vec3(.0,-1.50,.95):k<2.?vec3(-2.38,-.95,.66):vec3(-1.62,-.90,.36); p=o+vec3(sin(T*6.+d*6.+t*.5)*.05*(1.+T),T*.62,(d-.5)*.05); K=5; sz=.05+.10*T; lum=.013*sin(T*3.1416)*(1.-T*.5); col=vec3(1.,.90,.78); }
    else if(a<.69){ gl_Position=vec4(2,2,2,1); return; }
    else if(a<.75){ p=vec3((b-.5)*8.4,-2.2+4.4*d,-3.2+5.2*c)+vec3(sin(t*.22+a*60.),sin(t*.17+b*50.),cos(t*.2+c*40.))*.4; lum=.05+.55*tk; col=vec3(1.,.74,.40); sz=.007+.008*f*f; }
    else { float u=fract(c+t*.05), w=u*TAU*3.+floor(b*2.)*3.1416-t*.8, R=1.75*(1.-u)+.16; p=uAt+vec3(cos(w)*R,-1.5+u*3.5,sin(w)*R)+J*.07; lum=(.3+2.4*pow(fract(u-t*.2),8.)+1.4*tk)*sin(u*3.1416); col=mix(GOLD,vec3(1.,.95,.85),d); if(f>.86) K=4; }
  } else if(uMode==3){
    if(a<.66){ float k=floor(b*3.), w=c*TAU, hd=fract(c-t*(.10+.02*k)+k*.37); float R=2.85+.22*k; vec3 q=vec3(cos(w)*R,0.,sin(w)*R); q.yz*=rot(.42+.5*k); q.xz*=rot(k*1.15+t*.06); p=q+vec3(0,.25,0)+J*(.03+.24*hd*hd); float h=pow(1.-hd,6.); lum=.035+.16*h+.55*tk; col=k<1.?mix(GOLD,vec3(1),h*.6):k<2.?mix(ICEC,vec3(1),h*.6):mix(vec3(1.,.42,.55),vec3(1.,.9,.85),h*.6); sz*=.9+.8*h; if(f>.9) K=4; }
    else FLY(vec3(0),3.,7.,-2.,2.8)
  } else if(uMode==4){
    float un=1.-exp(-uIn*.95), wind=(1.-un)*5.5; 
    if(a<.86){ float r=1.55+9.6*pow(b,.74), arm=floor(c*4.), wd=(fract(c*37.)+fract(c*91.)+fract(c*173.)-1.5), main=mod(arm,2.)<.5?1.:.72; float w=arm*TAU/4.+log(r+.4)*2.35+wd*(1.15/(.55+r*.30))*main; if(d>.90) w=d*977.; r*=un; vec3 q=vec3(cos(w-wind)*r,J.x*J.y*(1.5+r*.35)+(J.z)*.10*r*exp(-r*.5),sin(w-wind)*r); q.xz*=rot(t*.060); q.yz*=rot(-.62); q.xy*=rot(.24); p=q+vec3(0,.2,0);
      float n=b, h2=step(.90,fract(c*211.))*smoothstep(.12,.3,n); vec3 core=vec3(1.,.80,.52), mid=mix(vec3(.42,.66,1.),vec3(.80,.60,1.),smoothstep(.3,.75,fract(e*7.))), outc=mix(vec3(.36,.38,1.),vec3(1.,.34,.72),smoothstep(.45,.9,e)); col=mix(core,mid,smoothstep(.02,.30,n)); col=mix(col,outc,smoothstep(.35,.95,n)); if(h2>.5) col=mix(vec3(1.,.26,.46),vec3(1.,.62,.72),f); lum=(.34+2.6*pow(f,8.)*(.4+.6*tw)+.5*exp(-n*9.))*mix(1.,.42,step(.90,d)); lum*=1.+1.6*exp(-pow((n-fract(uIn*.22)*1.3)*9.,2.)); sz=.0088*(.7+.9*f); if(g>.990){ K=4; sz=.055+.05*f; lum=1.5*(.4+.6*tw); } else if(g<.010){ sz=.62+.5*f; lum=.016; col=mix(col,vec3(.55,.32,1.),.4); K=5; } }
    else if(a<.95){ float r=7.+12.*b, z=c*2.-1., m=sqrt(1.-z*z), w=d*TAU+t*.008; p=vec3(cos(w)*m*r,z*r*.7,sin(w)*m*r); col=mix(vec3(.75,.86,1.),vec3(1.,.82,.62),step(.6,e)); lum=.2+2.6*tk; sz=.016+.02*f*f; if(f>.93) K=4; }
    else { float k=floor(b*7.), T=fract(t*.085+k*.137+floor(k*.5)*.21), q=pow(c,1.6); float s=T*24.-12.-q*3.2*0.; vec3 dr=normalize(vec3(cos(k*2.4),-.42-.1*k*.3,sin(k*1.7)*.5)), o=vec3(sin(k*3.1)*3.,3.2+cos(k*5.)*1.6,-3.5+cos(k*2.2)*2.5); p=o+dr*(s-q*3.4)+J*(.02+.12*q); lum=3.4*pow(1.-q,2.)*sin(T*3.1416); col=mix(vec3(1.,.97,.9),k<3.?ICEC:GOLD,q); }
  } else if(uMode==5){
    float be=1.+.05*uBt;
    if(a<.46){ float k=floor(b*2.), u=fract(c+t*(k<1.?.07:-.05)), hd=fract(u-t*.16*(k<1.?1.:-1.)); vec2 h=hp(u*TAU)*2.62*be; float w=c*90.+t*2.6; p=vec3(h+vec2(0,.42),.25)+vec3(cos(w)*.20,sin(w)*.20,sin(w*.7)*.28)+J*.10; float q=pow(1.-hd,5.); lum=.16+2.8*q+1.2*tk; col=mix(ROSE,vec3(1.,.72,.62),q); if(f>.93) K=4; }
    else if(a<.485){ float T=fract(c+t*(.06+.05*f)); p=vec3((b-.5)*8.,-2.3+T*6.2,(d-.5)*4.)+vec3(sin(t*.9+c*30.)*.35,0,0); K=2; sz=.05+.075*f*f; lum=.85*sin(T*3.1416)*(.6+.4*uBt); col=mix(ROSE,vec3(1.,.45,.60),e); spin=sin(t+g*20.)*.4; }
    else if(a<.503){ float T=fract(c+t*(.045+.03*f)); p=vec3((b-.5)*9.,4.2-T*6.6,(d-.5)*5.)+vec3(sin(t*.8+c*40.)*.6,0,cos(t*.7+d*30.)*.4); K=3; sz=.045+.05*f; col=mix(vec3(.55,.01,.05),vec3(1.,.16,.24),e); lum=1.; cov=1.; }
    else { FLY(vec3(0),2.6,7.,-2.1,2.8) col=mix(GOLD,vec3(1.,.5,.55),step(.5,e)); }
  } else if(uMode==6){
    if(a<.44){ float k=floor(b*2.), u=fract(c+t*.05), hd=fract(u-t*.18+k*.5), w=k*3.1416+u*TAU*1.9-t*.6, R=1.15+1.35*sin(u*2.4); p=vec3(cos(w)*R,-2.1+u*4.6,sin(w)*R)+J*(.05+.24*hd*hd); float q=pow(1.-hd,6.); lum=(.14+3.2*q+1.1*tk)*sin(u*3.1416); col=mix(GOLD,k<1.?vec3(1.,.95,.85):vec3(1.,.42,.50),.6*(1.-q)); }
    else if(a<.456){ float T=fract(c+t*(.05+.04*f)); float w=b*TAU+T*2.6, r=.5+3.6*sqrt(d)*(.4+T*.8); p=vec3(cos(w)*r,3.2-T*5.6,sin(w)*r)+vec3(sin(t+c*40.)*.3,sin(t*1.7+d*30.)*.1,0.); K=3; sz=.05+.055*f; col=mix(vec3(.50,.005,.04),vec3(1.,.13,.20),e); lum=1.; cov=1.; }
    else { FLY(vec3(0),2.2,6.5,-2.1,2.6) col=mix(GOLD,vec3(1.,.55,.55),step(.6,e)); }
  } else if(uMode==7){
    if(a<.52){ float u=c, w=u*TAU+t*.5, hd=fract(u*2.-t*.22), v=b*TAU+t*2.2+u*20.; float R=2.10+cos(v)*(.42+.12*sin(t+u*9.)); p=vec3(cos(w)*R,.28+sin(w)*R,sin(v)*.42)+J*.06; float q=pow(1.-hd,6.); lum=.14+2.6*q+1.3*tk; col=mix(ICEC,vec3(1.),q*.7); if(f>.97) K=4; }
    else if(a<.54){ float T=fract(c+t*(.055+.04*f)), w=b*TAU+T*1.8, r=(.15+3.8*T)*(.5+.5*d); p=vec3(cos(w)*r,.3+sin(w)*r*.85,.2+T*4.2*e); K=1; sz=.05+.10*f*f; lum=1.05*smoothstep(0.,.15,T)*(1.-T); col=mix(ICEC,vec3(1.),.45); }
    else { FLY(vec3(0),2.6,7.,-2.1,3.) col=mix(ICEC,vec3(.95,.97,1.),e); }
  } else {
    if(a<.46){ float T=fract(c+t*(.05+.06*f)); p=vec3((b-.5)*9.4,3.6-T*5.8,.6*(d-.5)*2.)+vec3(sin(t*.7+c*30.)*.12,0,0); lum=(.12+2.8*tk)*sin(T*3.1416); col=mix(GOLD,vec3(1.,.95,.82),e); if(f>.82) K=4; }
    else if(a<.74){ float k=floor(b*2.), u=fract(c+k*.5), hd=fract(u-t*.11), w=u*TAU; p=vec3(cos(w)*(5.1+.2*k),.35+sin(w)*(2.5+.15*k)*.95,sin(w*2.+k*2.+t*.4)*.8)+J*(.04+.26*hd*hd); float q=pow(1.-hd,7.); lum=.08+3.4*q+.7*tk; col=mix(k<1.?GOLD:vec3(1.,.40,.46),vec3(1.,.96,.88),q); }
    else FLY(vec3(0),3.,7.5,-2.1,3.)
  }
  // 换场景时：从中心一圈圈散开
  if(uMode!=4&&uMode!=1){ float w=clamp(uIn*1.1-.7*H(id,7u),0.,1.); w=w*w*(3.-2.*w); vec3 q=p-vec3(0,.2,0); q.xz*=rot((1.-w)*2.2); p=vec3(0,.2,0)+q*(.25+.75*w); lum*=w*(1.+2.2*(1.-w)); cov*=w; }
  lum*=uShow*uGainM; vec4 cp=proj(view(p)); gl_Position=cp; float s=sz*uF/cp.w*uPx; float mul=K==0||K==5?3.:2.; float ps=s*mul; vK=K; vC=col*lum; vS=vec4(cos(spin),sin(spin),cov*uShow,abs(cos(t*(1.+f)+g*30.)));
  float fz=abs(cp.w-uFocus), co=min(fz*.0006*uAper*max(0.,fz-3.),.02)*uPx; if(K==0&&co>.5){ float n2=ps+co; vC*=max(.12,(ps*ps)/(n2*n2)); ps=n2; }
  gl_PointSize=clamp(ps,1.5,K==5?420.:90.); if(ps<1.5) vC*=ps/1.5; if(cp.w<1.2) { vC*=smoothstep(.6,1.2,cp.w); } if((lum<.004)||cp.w<.6) gl_Position=vec4(2,2,2,1); }`;
const MG_F = HEAD + `in vec3 vC; in vec4 vS; flat in int vK; out vec4 o; float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
void main(){ vec2 p=gl_PointCoord*2.-1.; float d=dot(p,p); if(d>1.) discard; float a;
  if(vK==0){ a=exp(-d*3.6)*(1.-d)*1.5; o=vec4(vC*a,0.); return; }
  if(vK==5){ a=(1.-d); a*=a; o=vec4(vC*a,0.); return; }
  if(vK==4){ a=exp(-d*30.)*1.8+.12*exp(-d*6.)+.6*exp(-abs(p.x)*24.)*exp(-abs(p.y)*4.)+.6*exp(-abs(p.y)*24.)*exp(-abs(p.x)*4.); o=vec4(vC*a*(1.-d),0.); return; }
  p=mat2(vS.x,-vS.y,vS.y,vS.x)*p;
  if(vK==3){ p.x/=max(.22,vS.w); vec2 q=p*1.25; float r=length(q*vec2(1.,.82)+vec2(0,-.05)), nt=smoothstep(.16,.0,length(q-vec2(0,.86))); a=smoothstep(.88,.78,r)*(1.-nt); float sh=.55+.6*smoothstep(-.8,.7,q.y+q.x*.35)+.25*exp(-pow((q.x-.2)*4.,2.)); a*=vS.z; o=vec4(vC*sh*a,a); return; }
  if(vK==2){ vec2 q=vec2(p.x,-p.y)*1.5; q.y+=.12; float h=q.x*q.x+pow(q.y-.62*sqrt(abs(q.x)+.02),2.)-.62; a=smoothstep(.10,-.10,h)*(.5+.5*smoothstep(-.1,-.7,h))+smoothstep(.16,0.,length(q-vec2(-.38,.60)))*.6+exp(-d*3.)*.12*(1.-d); o=vec4(vC*a,0.); return; }
  float l0=length(p),an=atan(p.y,p.x); an=abs(mod(an+.5236,1.0472)-.5236); vec2 q=vec2(cos(an),sin(an))*l0; float l=min(seg(q,vec2(0),vec2(.86,0)),min(seg(q,vec2(.34,0),vec2(.50,.26)),seg(q,vec2(.58,0),vec2(.72,.21)))); a=smoothstep(.075,.015,l)+exp(-d*4.)*.10*(1.-d); o=vec4(vC*a,0.); }`;
return { PS_V, MG_V, MG_F, COUNT: [20000, 20000, 9000, 16000, 96000, 14000, 12000, 13000, 15000] };
};
