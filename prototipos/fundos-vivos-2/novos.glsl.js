// Segunda leva de fundos (protótipo). Mesmo formato de src/components/rx/fundos/motor.js.
const FB = `float fb(vec2 q){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(q);q=rot(.6)*q*2.03+7.3;a*=.5;}return s/.94;}
`;
export const NOVOS = [
{ id:'tinta', nome:'Tinta', move:'Tinta solta na água: abre em fumaça, se enrola e some.', papel:['F7F8FF',1], cor:FB+`
vec3 cor(vec2 u,vec2 p,vec2 px){float t=T*.055;vec2 q=p*1.35+vec2(.3,0.);
 vec2 a=vec2(fb(q+vec2(t,-t*.6)),fb(q+vec2(5.2,1.3-t)));
 vec2 b=vec2(fb(q+2.6*a*(.5+.5*M)+vec2(1.7,9.2+t*1.2)),fb(q+2.6*a+vec2(8.3-t,2.8)));
 float f=fb(q+2.4*b);
 vec3 c=hx(4.,5.,22.);
 c=mix(c,hx(36.,40.,190.),S(.26,.5,f));
 c=mix(c,hx(20.,170.,210.),S(.42,.62,b.x)*S(.28,.52,f));
 c=mix(c,hx(214.,40.,150.),S(.42,.6,a.y+.3*(b.y-.5))*S(.3,.54,f)*.95);
 c=mix(c,hx(250.,170.,190.),S(.54,.74,f)*.7);
 return c*(.45+.85*S(.24,.6,f));}`},

{ id:'piscina', nome:'Piscina', move:'A malha de luz no fundo da água treme e se refaz.', papel:['F3FBFF',1], cor:`
float rede(vec2 q,float t){vec2 w=vec2(ns(q*.7+t*.5),ns(q*.7+vec2(9.,-t*.4)))*1.5;
 float a=ns(q+w+vec2(t,0.)),b=ns(q*1.07-w.yx+vec2(3.7,-t*.8));return abs(a-b);}
vec3 cor(vec2 u,vec2 p,vec2 px){float t=T*.22*M+3.;vec2 q=p*3.1;q.y*=1.25;
 float a=rede(q,t),b=rede(rot(1.1)*q*1.25+13.,t*1.15);
 float l=.8*exp(-a*15.)+.65*exp(-b*17.)+.9*exp(-(a+b)*9.);
 vec3 f=mix(hx(0.,112.,190.),hx(2.,34.,104.),S(-.1,1.,u.y+.25*(u.x-.5)));
 f=mix(f,hx(0.,150.,170.),.6*g(u,vec2(.2,.1)+.1*vai(.2,.26,0.),vec2(.5,.4)));
 l=min(1.,l*(.62+.3*(1.-u.y)));X=B<0.?0.:.75*S(.35,1.,l);return mix(f*(.62+.3*ns(q*.5+t*.3)),hx(70.,200.,255.),l);}`},

{ id:'vagalumes', nome:'Vagalumes', move:'Pontos de luz acendem, vagam e se apagam sobre a mata com neblina.', papel:['F6FBF2',1], cor:`
float morro(float x,float k,float a){return a*(ns(vec2(x*k,k*3.1))-.5)+a*.35*(ns(vec2(x*k*3.7,k))-.5)+a*.1*ns(vec2(x*k*17.,k));}
float vag(vec2 q,float cel,float t,float s){vec2 i=floor(q/cel);float v=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 j=i+vec2(float(x),float(y));float n=h1(j+s);if(n<.6){
  vec2 o=(j+.5)*cel+cel*.42*vec2(sin(t*(.5+n)+n*40.),cos(t*(.4+.7*n)+n*70.));float b=pow(.5+.5*sin(t*(.6+n*1.1)+n*50.),3.);float r=length(q-o)/cel;v+=b*(exp(-r*r*900.)*1.6+exp(-r*17.)*.55);}}return v;}
vec3 cor(vec2 u,vec2 p,vec2 px){float t=T*M*.8+2.;float x=p.x;
 vec3 c=mix(hx(5.,26.,44.),hx(20.,98.,84.),S(0.,.72,u.y));
 c=mix(c,hx(96.,150.,84.),.55*g(u,vec2(.66,.52),vec2(.55,.2)));
 float n1=ns(vec2(x*2.+T*.05*M,u.y*5.)),d1=u.y-(.52+morro(x+3.,1.7,.2)),d2=u.y-(.68+morro(x+9.,2.3,.24)),d3=u.y-(.86+morro(x+17.,2.9,.24));
 c=mix(c,hx(10.,70.,66.),S(0.,.006,d1));c=mix(c,hx(40.,128.,104.),S(0.,.006,d1)*S(.02,.2,d1)*.6*n1);
 c=mix(c,hx(5.,42.,44.),S(0.,.005,d2));c=mix(c,hx(24.,96.,82.),S(0.,.005,d2)*S(.02,.2,d2)*.6*n1);
 c=mix(c,hx(1.,14.,18.),S(0.,.005,d3));
 float v=vag(p,.34,t,3.)+.7*vag(p*1.7+4.,.34,t*.9,11.)*S(.2,.5,u.y);
 X=S(.5,1.2,v)*(B<0.?.45:1.);return c+v*(B<0.?hx(255.,150.,0.):hx(255.,214.,70.));}`},

{ id:'luar', nome:'Luar', move:'O reflexo da lua cintila na água e as ondas chegam devagar.', papel:['F6F8FF',1], cor:`
vec3 cor(vec2 u,vec2 p,vec2 px){float hz=.4,lx=.5*R.x/min(R.x,R.y)*.36;
 vec3 ceu=mix(hx(8.,10.,44.),hx(70.,52.,150.),S(0.,hz,u.y));ceu=mix(ceu,hx(214.,120.,170.),.6*exp(-pow((u.y-hz)/.09,2.)));
 vec2 l=p-vec2(lx,(-.5+.19)*R.y/min(R.x,R.y));float r=length(l);
 ceu+=hx(150.,130.,230.)*.5*exp(-r/.17);float lu=S(.072,.069,r);ceu=mix(ceu,hx(250.,236.,255.)*(.8+.2*ns(l*24.)),lu);X=.9*lu;
 float nu=ns(vec2(p.x*1.6+T*.03*M,u.y*13.));ceu=mix(ceu,hx(52.,40.,120.),.6*S(.5,.85,nu)*S(.02,.2,u.y));
 float y=max(u.y-hz,1e-4),z=.2/(y+.05);float t=T*.5*M;
 float o=ns(vec2((p.x-lx)*z*3.+t*.25,z*16.+t))*.55+ns(vec2((p.x-lx)*z*7.-t*.3,z*34.+t*1.6))*.45;
 vec3 mar=mix(hx(80.,56.,150.),hx(5.,10.,48.),S(0.,.34,y));mar=mix(mar,hx(34.,60.,150.),.75*S(.48,.8,o)*S(.6,.05,y));
 float larg=.05+.34*y;float cam=exp(-pow((p.x-lx)/larg,2.));
 mar+=hx(236.,176.,255.)*cam*S(.5-.16*cam,.72,o)*(1.15-.9*y)+hx(110.,70.,160.)*.35*exp(-pow((p.x-lx)/(larg*3.),2.))*S(.4,.8,o);
 if(u.y>hz)X=.35*cam*S(.5,.75,o);return mix(ceu,mar,S(-.0012,.0012,u.y-hz));}`},

{ id:'cordas', nome:'Cordas', move:'Dezenas de fios de luz vibram juntos, como as cordas de um instrumento.', papel:['FAF8FF',1.15], cor:`
vec3 cor(vec2 u,vec2 p,vec2 px){float t=T*.42*M+1.;vec3 c=mix(hx(5.,4.,24.),hx(16.,6.,40.),u.y);float fi=1.3/(min(R.x,R.y)/D);
 vec2 q=R.x>R.y?p:vec2(p.y,-p.x);q=rot(.16)*q;float L=.5*max(R.x,R.y)/min(R.x,R.y);float s=q.x/L;
 float no=.25+.75*pow(abs(sin(s*1.5+t*.23+.7)),1.4);
 for(int i=0;i<26;i++){float k=float(i)/25.;float f=k*2.1;
  float y=(k-.5)*.62*no+.17*sin(s*2.6+t*.8+f)*M+.07*sin(s*5.3-t*1.1+f*1.7);
  float e=.0026;float d=abs(q.y-y);float br=.35+.65*pow(.5+.5*sin(s*3.1-t*1.3+k*5.),2.);
  vec3 h=mix(mix(hx(40.,90.,255.),hx(170.,50.,255.),S(0.,.5,k)),hx(255.,70.,120.),S(.45,1.,k));
  c+=h*br*(exp(-d*d/(fi*fi*1.1))*.95+exp(-d/.02)*.075);}
 return c;}`},

{ id:'relevo', nome:'Relevo', move:'Curvas de nível de um mapa que respira: montes sobem e viram vales.', papel:['FBFAF4',1], cor:`
float alt(vec2 q,float t){return .62*ns(q+vec2(t,t*.4))+.28*ns(rot(.8)*q*2.1-vec2(t*.7,3.))+.1*ns(q*4.3+t*.5);}
vec3 cor(vec2 u,vec2 p,vec2 px){float t=T*.055*M+4.;vec2 q=p*1.9+3.;float h=alt(q,t),e=.012;
 vec2 n=vec2(alt(q+vec2(e,0.),t)-h,alt(q+vec2(0.,e),t)-h)/e;
 vec3 c=mix(hx(4.,30.,40.),hx(10.,92.,98.),S(.22,.5,h));c=mix(c,hx(212.,120.,60.),S(.5,.68,h));c=mix(c,hx(250.,196.,140.),S(.68,.86,h));
 float f=h*24.,w=fwidth(f)+1e-4;float de=floor(f);c*=.7+.3*fract(de*.5+.25)+.12*dot(n,vec2(-.6,-.7));
 float d=abs(fract(f+.5)-.5)/w;float mestra=step(abs(mod(floor(f+.5),4.)),.5);
 float li_=S(1.1+.7*mestra,.2,d)*(.5+.45*mestra)*S(.9,.35,w);
 return mix(c,B<0.?hx(20.,110.,150.):hx(236.,214.,170.),li_*(B<0.?.95:.62));}`},

{ id:'pontos', nome:'Pontos', move:'Uma grade de pontos incha e encolhe quando a onda passa.', papel:['F8F8FF',1.1], cor:`
vec3 cor(vec2 u,vec2 p,vec2 px){float pa=17.*D;vec2 i=floor(px/pa),f=(px-(i+.5)*pa)/pa;vec2 c0=((i+.5)*pa-.5*R)/min(R.x,R.y);float t=T*.55*M;
 vec2 a=c0-vec2(-.42,.3)-.12*vai(.2,.26,0.),b=c0-vec2(.5,-.28)-.12*vai(.24,.18,2.);
 float o=.5+.5*sin(length(a)*9.-t*1.7),o2=.5+.5*sin(length(b)*7.-t*1.25+1.);float v=.55*o*exp(-length(a)*.9)+.6*o2*exp(-length(b)*.8);
 v+=.22*ns(c0*3.+t*.2);float r=.05+.44*S(.1,.95,v);
 vec2 w=c0+.5;vec3 k=mix(hx(40.,80.,255.),hx(150.,50.,255.),S(.0,.8,w.x+.2*sin(t*.3)));k=mix(k,hx(255.,60.,130.),S(.45,1.15,w.x*.6+w.y*.6));k=mix(k,hx(30.,200.,230.),.9*S(.6,.0,length(w-vec2(-.1,1.))));
 float m=S(r+.6/pa*1.3,r-.6/pa*1.3,length(f));vec3 fu=mix(hx(6.,5.,26.),hx(14.,6.,36.),u.y)+k*.05*v;
 return mix(fu,k*(.45+.9*v),m);}`},

{ id:'nuvens', nome:'Nuvens', move:'Nuvens de fim de tarde atravessam o céu em camadas.', papel:['FFF9F6',.95], cor:FB+`
float nuv(vec2 q,float t){q+=.5*vec2(fb(q*.9+t),fb(q*.9+vec2(5.,-t)))-.25;return fb(q);}
vec3 cor(vec2 u,vec2 p,vec2 px){float t=T*.022*M;
 vec3 c=mix(hx(10.,12.,64.),hx(60.,24.,120.),S(0.,.55,u.y));c=mix(c,hx(190.,46.,90.),S(.45,.9,u.y));c=mix(c,hx(250.,120.,50.),S(.82,1.08,u.y));
 for(int i=0;i<2;i++){float k=float(i);vec2 q=vec2(p.x*(1.25-.35*k)+t*(1.+1.5*k)+k*4.7,p.y*(2.5-.6*k)+k*3.1);
  float d=nuv(q,t),d2=nuv(q+vec2(.02,.17),t);float a=S(.44,.66,d+.1*(u.y-.4));float lu=S(-.03,.16,d-d2);
  vec3 so=mix(hx(18.,14.,70.),hx(70.,18.,80.),u.y),cl=mix(hx(170.,110.,235.),hx(255.,130.,90.),S(.1,.8,u.y));
  c=mix(c,mix(so,cl,lu),a*(.85-.1*k));}
 return c;}`},

{ id:'vitral', nome:'Vitral', move:'As peças de vidro mudam de forma e a luz passeia por trás delas.', papel:['FBFAFF',1], cor:`
vec2 pt(vec2 i){float a=h1(i),b=h1(i+7.7);return i+.5+.36*vec2(sin(T*.28*M+a*6.3),cos(T*.24*M+b*6.3));}
vec3 cor(vec2 u,vec2 p,vec2 px){vec2 q=rot(.3)*p*3.1+8.;vec2 i=floor(q),bi=i;float m=9.;vec2 br=vec2(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 j=i+vec2(float(x),float(y)),r=pt(j)-q;float d=dot(r,r);if(d<m){m=d;br=r;bi=j;}}
 float e=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 j=bi+vec2(float(x),float(y));vec2 r=pt(j)-q;if(dot(br-r,br-r)>1e-4)e=min(e,dot(.5*(br+r),normalize(r-br)));}
 float n=h1(bi+3.3);vec2 w=vec2(n,h1(bi+1.9));
 vec3 k=n<.24?hx(24.,60.,220.):n<.44?hx(110.,30.,210.):n<.62?hx(214.,30.,120.):n<.78?hx(240.,90.,30.):n<.9?hx(10.,150.,170.):hx(246.,180.,60.);
 vec2 lz=vec2(.36*sin(T*.2*M),.3*cos(T*.16*M));float l=.3+.95*exp(-dot(p-lz,p-lz)*3.2);
 float vd=.82+.18*ns(q*vec2(2.,9.)+w*30.)+.22*dot(br,vec2(-.6,.7));
 vec3 c=k*l*vd+k*.22*exp(-e/.05)*l;float ch=S(.02,.034,e);
 return mix(hx(4.,3.,12.),c,ch);}`},

{ id:'petalas', nome:'Pétalas', move:'Pétalas caem girando, umas perto e desfocadas, outras longe.', papel:['FFF7FA',1], cor:`
vec4 pet(vec2 q,float cel,float t,float bl,float s){q.y-=t;q.x+=.12*sin(q.y*2.2+t*1.4+s);vec2 i=floor(q/cel);vec4 o=vec4(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 j=i+vec2(float(x),float(y));float n=h1(j+s);if(n>.42)continue;
  vec2 d=(q-(j+.5+.6*(vec2(h1(j+s+2.),h1(j+s+5.))-.5))*cel)/cel;float a=n*30.+T*M*(.5+n*1.6);d=rot(a)*d;
  float gi=.35+.65*abs(cos(T*M*(.6+n)+n*20.));d.y/=gi;float r=.17+.1*h1(j+s+9.);
  float lar=r*.62*(1.-.35*d.x/r);float e=length(vec2(d.x/r,d.y/lar))-1.+.22*exp(-pow(d.y/lar/.22,2.))*S(.4,1.,d.x/r);
  float m=S(bl,-bl,e);vec3 k=mix(hx(255.,150.,190.),hx(226.,50.,120.),S(-.8,.9,d.x/r))*(.72+.35*gi)+hx(60.,20.,30.)*exp(-pow(d.y/lar/.1,2.))*S(.9,-.6,d.x/r);
  o=mix(o,vec4(k,1.),m);}return o;}
vec3 cor(vec2 u,vec2 p,vec2 px){float t=T*.055*M;vec2 v=dobra(u,.2,3.);vec3 c=mix(hx(30.,10.,58.),hx(74.,14.,70.),v.y);
 c=mix(c,hx(150.,40.,120.),.8*g(v,vec2(.8,.12)+.08*vai(.2,.3,0.),vec2(.5,.34)));c=mix(c,hx(60.,40.,150.),.8*g(v,vec2(.05,.9)+.08*vai(.24,.2,2.),vec2(.5,.36)));
 vec4 a=pet(p*1.+2.,.2,t*.8,.16,1.);c=mix(c,a.rgb*.62,a.a*.8);a=pet(p+7.,.36,t*1.35,.07,21.);c=mix(c,a.rgb,a.a);a=pet(p+15.,.85,t*2.4,.5,44.);c=mix(c,a.rgb*.85,a.a*.6);
 return c;}`},
];
