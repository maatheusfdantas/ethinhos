// Desenho dos fundos em movimento. Sem dependências: um desenho WebGL por fundo, com versão escura e clara.
import { NOVOS } from './novos';

// Coordenadas: u = 0..1 com y para baixo; p = centrado, com proporção correta (lado menor = 1).
const COMUM = `
precision highp float;
uniform vec2 R; uniform float T, M, D, B; uniform vec4 K;
#define S(a,b,x) smoothstep(a,b,x)
float X=0.; // ponto de luz (estrela): pode passar um pouco do teto
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float g(vec2 u,vec2 c,vec2 r){vec2 d=(u-c)/r;return exp(-dot(d,d));}
float gr(vec2 u,vec2 c,vec2 r,float a){vec2 d=rot(a)*(u-c)/r;return exp(-dot(d,d));}
vec2 vai(float a,float b,float f){return M*vec2(sin(T*a+f),cos(T*b+f*1.7));}
vec2 dobra(vec2 u,float q,float f){return u+M*q*vec2(ns(u*2.1+vec2(T*.13,f))-.5,ns(u*2.1+vec2(f+7.,-T*.11))-.5);}
// em tela larga, recorta a altura em vez de achatar as manchas
vec2 cob(vec2 u){float k=mix(1.,.6,S(1.,1.7,R.x/R.y));return vec2(u.x,.52+(u.y-.52)*k);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 hx(float r,float g_,float b){return vec3(r,g_,b)/255.;}
`;
// Leitura garantida em todos os pontos: B > 0 é o teto de claridade no tema escuro; B < 0 é o piso no tema claro.
// No claro, o que era escuro vira quase branco e o que era cor vira pastel da mesma cor. K = cor do papel e força da cor.
const FIM = `
vec3 li(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 sr(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 lab(vec3 c){vec3 q=pow(max(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),0.),vec3(1./3.));
 return vec3(dot(q,vec3(.2105,.7936,-.0041)),dot(q,vec3(1.978,-2.4286,.4506)),dot(q,vec3(.0259,.7828,-.8087)));}
vec3 rgb(vec3 l){vec3 q=vec3(l.x+.3963*l.y+.2158*l.z,l.x-.1056*l.y-.0639*l.z,l.x-.0895*l.y-1.2915*l.z);q=q*q*q;
 return vec3(dot(q,vec3(4.0767,-3.3077,.231)),dot(q,vec3(-1.2685,2.6098,-.3413)),dot(q,vec3(-.0042,-.7034,1.7076)));}
// ao escurecer, o amarelo puxa para o laranja e a água para o azul: sem isso os brilhos ficavam esverdeados
vec3 escuro(vec3 c){c=li(c);float m=max(c.r,max(c.g,c.b))+1e-4,k=S(.02,.4,lum(c));c=mix(c,pow(c/m,vec3(1.3))*m,k);
 float q=S(0.,.25,(c.r-c.b)/m);c.g*=1.-.42*k*q;c.b*=1.+.3*k*(1.-q);
 float y=lum(c)+1e-5,b=B*(1.+3.*X);return sr(c*b*(1.-exp(-y/b))/y);}
vec3 claro(vec3 c){vec3 l=lab(li(c));float ch=length(l.yz);vec2 d=l.yz/(ch+1e-4);float a=1.-exp(-ch*7.*K.w*S(.12,.72,l.x));
 vec3 papel=lab(li(K.rgb));vec3 r=li(clamp(sr(rgb(vec3(mix(papel.x,.83-.2*X,a)+(l.x-.45)*.05,mix(papel.yz,d*.135,a)))),0.,1.));
 float y=lum(r),p=-B*(1.-.65*X);y=y<p?(p-y)/(1.-y):0.;return sr(mix(r,vec3(1.),y));}
void main(){vec2 fc=gl_FragCoord.xy;vec2 u=fc/R;u.y=1.-u.y;vec2 p=(u-.5)*R/min(R.x,R.y);
 vec3 c=clamp(cor(u,p,vec2(fc.x,R.y-fc.y)),0.,1.);
 c=B>0.?escuro(c):claro(c); c+=(h1(fc*.731+3.1)+h1(fc*.517+9.7)-1.)/255.*1.4;
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;

export const TETO = 0.05, PISO = 0.7;
// papel e força da cor de cada fundo no tema claro (sem linha própria: papel frio, força 1)
const CLARO = {
  veludo: ['FBF6FF', 1], poente: ['FFF7F6', .9], cosmos: ['F8F6FF', 1], lava: ['FFFAF3', .9], gotas: ['F7F7FE', 1.2],
  fita: ['FFF9F4', .9], termico: ['F6F8FF', 1], persiana: ['FFF9F6', 1], orbita: ['FAF8FF', 1]
};
const papel = (id) => { const [h, k] = PORID[id].papel || CLARO[id] || ['F6F9FF', 1]; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).concat(k); };

// vidro canelado: devolve x deslocado dentro da canaleta e a fração (0..1) da canaleta
const CANELA = `
vec2 canela(float x,float larg,float forca){float k=x/larg,f=fract(k);
 return vec2((floor(k)+.5)*larg+(f-.5)*larg*forca,f);}
`;

const FUNDOS = [
{ id:'mare', cor:`
vec3 cor(vec2 u,vec2 p,vec2 px){vec2 v=dobra(u,.34,1.);
 vec3 c=hx(63.,150.,245.);
 c=mix(c,hx(92.,255.,240.),.98*min(1.,1.25*g(v,vec2(.04,.26)+vec2(.22,.16)*vai(.31,.24,0.),vec2(.5,.46))));
 c=mix(c,hx(98.,42.,255.),min(1.,1.3*g(v,vec2(1.,.2)+vec2(.2,.17)*vai(.27,.33,2.),vec2(.5,.42))));
 c=mix(c,hx(18.,45.,112.),min(1.,1.1*g(v,vec2(.92,.82)+vec2(.2,.1)*vai(.23,.29,4.),vec2(.62,.4))));
 c=mix(c,hx(3.,3.,20.),min(1.,1.15*g(v,vec2(1.02,.93)+vec2(.2,.1)*vai(.23,.29,4.),vec2(.46,.32))));
 return c+(h1(px)-.5)*.05;}`},

{ id:'aurora', cor:`
vec3 cor(vec2 u,vec2 p,vec2 px){
 vec2 q=rot(.85)*(u-.5);
 float o1=M*(.09*sin(q.x*4.2+T*.55)+.05*sin(q.x*7.+T*.37+1.)),o2=M*(.09*sin(q.x*3.8-T*.47+2.)+.05*sin(q.x*6.5-T*.31));
 vec3 c=mix(hx(8.,2.,40.),hx(0.,12.,34.),S(.1,.95,u.y));
 float m=exp(-pow((q.y+.02+.5*(o1+o2))/.34,2.))*exp(-pow(q.x/.62,2.));
 c=mix(c,hx(52.,34.,205.),m*.92);
 float a=exp(-pow((q.y-.29-o1)/.23,2.))*exp(-pow((q.x-.02-.24*M*sin(T*.29))/.46,2.));
 c=mix(c,hx(30.,156.,228.),a*.97);
 c+=hx(0.,40.,30.)*exp(-pow((q.y-.4-o1)/.14,2.))*a*1.2;
 float b=exp(-pow((q.y+.3-o2)/.21,2.))*exp(-pow((q.x-.04+.26*M*sin(T*.25+1.))/.42,2.));
 c=mix(c,hx(112.,0.,222.),b*.97);
 return c;}`},

{ id:'veludo', cor:`
float pap(vec2 q){return ns(q*vec2(.32,.55))*.6+ns(q*vec2(.7,1.1)+9.)*.4;}
vec3 cor(vec2 u,vec2 p,vec2 px){vec2 v=dobra(u,.3,3.);v.y+=M*.05*sin(T*.21+u.x*3.);
 vec3 c=hx(92.,46.,178.);
 c=mix(c,hx(74.,82.,186.),g(v,vec2(.72,.3)+.12*vai(.3,.22,1.),vec2(.5,.2)));
 c=mix(c,hx(222.,74.,160.),g(v,vec2(.72,.06)+vec2(.2,.08)*vai(.26,.3,0.),vec2(.42,.17)));
 c=mix(c,hx(28.,18.,104.),g(v,vec2(1.,.5)+vec2(.14,.08)*vai(.24,.28,2.),vec2(.55,.16)));
 c=mix(c,hx(50.,10.,78.),S(.62,1.02,v.y+.12*(v.x-.4)));
 c=mix(c,hx(214.,140.,236.),.9*g(v,vec2(-.04,.3)+vec2(.05,.12)*vai(.2,.31,5.),vec2(.24,.19)));
 c=mix(c,hx(222.,30.,204.),min(1.,1.15*g(v,vec2(.06,.66)+vec2(.18,.08)*vai(.29,.25,3.),vec2(.5,.17))));
 c=mix(c,hx(42.,12.,52.),.9*g(v,vec2(1.06,.82)+.08*vai(.22,.2,6.),vec2(.5,.24)));
 vec2 q=px/D*1.5;float t=pap(q+vec2(.5,.9))-pap(q-vec2(.5,.9));
 return c*(1.+t*.13)+t*.008;}`},

{ id:'poente', cor:`
vec3 cor(vec2 u,vec2 p,vec2 px){vec2 v=dobra(cob(u),.18,5.);
 float re=1.+M*.2*sin(T*.42);vec2 s=vec2(-.02,.62)+M*vec2(.09*sin(T*.27),.09*sin(T*.21+1.));
 vec3 c=mix(hx(58.,20.,172.),hx(104.,8.,158.),S(0.,.45,v.y+.2*v.x));
 c=mix(c,hx(78.,40.,178.),S(.72,1.05,v.y));
 c=mix(c,hx(178.,0.,122.),min(1.,1.2*gr(v,s+vec2(.72,.05),vec2(.62,.27)*re,.5)));
 c=mix(c,hx(244.,20.,72.),min(1.,1.25*gr(v,s+vec2(.26,-.13),vec2(.52,.15)*re,.5)));
 c=mix(c,hx(255.,86.,66.),min(1.,1.1*gr(v,s+vec2(.18,-.1),vec2(.38,.12)*re,.45)));
 c=mix(c,hx(240.,170.,74.),g(v,s+vec2(-.02,-.2),vec2(.2,.1)*re));
 c=mix(c,hx(255.,140.,170.),.85*g(v,s+vec2(.24,-.01),vec2(.28,.09)*re));
 c=mix(c,hx(226.,66.,206.),.85*g(v,s+vec2(.36,.1),vec2(.36,.11)*re));
 c=mix(c,hx(204.,184.,255.),g(v,s+vec2(-.05,.05),vec2(.22,.11)*re));
 c=mix(c,hx(52.,8.,196.),min(1.,1.1*g(v,vec2(-.02,.98)+.08*vai(.2,.24,2.),vec2(.42,.22))));
 return c;}`},

{ id:'cosmos', cor:`
vec3 est(vec2 q,float cel,float den,float bril){vec2 i=floor(q/cel),f=q-(i+.5)*cel;float n=h1(i+.37);
 if(n>den)return vec3(0.);
 vec2 d=f-(vec2(h1(i+3.1),h1(i+8.7))-.5)*cel*.55;float r=length(d);
 float tam=.45+1.1*pow(h1(i+5.5),4.);float tw=mix(1.,.5+.5*sin(T*(.8+2.4*h1(i+1.9))+n*90.),.75*min(M,1.));
 vec3 k=mix(vec3(1.),h1(i+2.2)>.5?hx(255.,160.,190.):hx(170.,170.,255.),.5);
 float b=exp(-r*r/(tam*tam))+.16*exp(-r/(tam*2.6));
 if(h1(i+6.6)>.86){float l=7.*(.6+.4*tw);b+=.9*exp(-abs(d.x)*2.2)*exp(-abs(d.y)/l*2.)+.9*exp(-abs(d.y)*2.2)*exp(-abs(d.x)/l*2.);}
 return k*b*tw*bril;}
vec3 cor(vec2 u,vec2 p,vec2 px){vec2 v=dobra(u,.2,8.);
 vec3 c=mix(hx(18.,9.,34.),hx(14.,9.,36.),u.y);
 c=mix(c,hx(50.,16.,156.),g(v,vec2(-.02,.14)+.08*vai(.23,.29,1.),vec2(.27,.13)));
 c=mix(c,hx(186.,38.,78.),g(v,vec2(.62,.1)+vec2(.16,.06)*vai(.25,.2,0.),vec2(.32,.17)));
 c=mix(c,hx(244.,140.,122.),g(v,vec2(.58,-.02)+vec2(.16,.04)*vai(.25,.2,0.),vec2(.34,.08)));
 c=mix(c,hx(40.,66.,116.),g(v,vec2(.92,1.05)+.06*vai(.2,.26,3.),vec2(.5,.17)));
 c=mix(c,hx(190.,36.,74.),g(v,vec2(.24,.76)+vec2(.12,.05)*vai(.22,.27,4.),vec2(.32,.18)));
 c=mix(c,hx(226.,56.,34.),g(v,vec2(-.02,.96)+.05*vai(.3,.2,2.),vec2(.26,.16)));
 c=mix(c,hx(250.,178.,104.),g(v,vec2(.3,.98)+vec2(.1,.04)*vai(.22,.27,4.),vec2(.21,.15)));
 vec2 q=px/D;
 vec3 e=est(q+vec2(T*1.2*M,T*.5*M),46.,.42,.5)+est(q+vec2(T*2.6*M,T*1.1*M)+400.,92.,.5,.85)+est(q+vec2(T*4.6*M,T*2.*M)+900.,190.,.5,1.1);
 float ci=floor(T/9.),ft=fract(T/9.)*9.;vec2 a=vec2(.25+.7*h1(vec2(ci,1.)),.08+.35*h1(vec2(ci,2.)))*R/D;
 vec2 dir=normalize(vec2(-1.,.52));vec2 w=q-(a+dir*ft*520.);float al=dot(w,-dir),pe=abs(dot(w,vec2(dir.y,-dir.x)));
 e+=min(M,1.)*S(1.1,.2,ft)*S(0.,.12,ft)*step(0.,al)*exp(-al/70.)*exp(-pe*pe*.9)*vec3(1.,.92,.95);
 X=S(.05,.5,lum(e));return B<0.?mix(c,hx(120.,70.,255.),min(1.,1.4*lum(e))):c+e;}`},

{ id:'lava', cor:`
vec3 cal(float h){vec3 c=hx(2.,0.,0.);c=mix(c,hx(46.,2.,0.),S(.02,.2,h));c=mix(c,hx(168.,36.,0.),S(.12,.44,h));
 c=mix(c,hx(255.,122.,0.),S(.3,.62,h));c=mix(c,hx(255.,192.,104.),S(.6,.88,h));return mix(c,hx(246.,246.,220.),S(.84,1.1,h));}
vec3 cor(vec2 u,vec2 p,vec2 px){float t=T*.34;
 vec2 q=p*vec2(1.3,1.1)+vec2(.2,.1);
 q+=.34*vec2(sin(q.y*2.7+t*.9+.6),cos(q.x*2.4-t*.7+.4))*(.4+.6*M);
 q+=.22*vec2(sin(q.y*4.1-t*1.1+2.1),cos(q.x*3.7+t*.8+1.2))*(.4+.6*M);
 float a=sin(q.x*2.3+t*.5)*cos(q.y*1.9-t*.4);
 float h=.4+.5*a+.17*sin((q.x+q.y)*3.1-t*.6);
 h-=.55*S(.42,.95,u.y+.06*M*sin(u.x*5.+t));h+=.12*(1.-u.x);
 return cal(clamp(h+.1*S(.2,.6,h),0.,1.));}`},

{ id:'gotas', cor:`
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float bola(vec2 p,vec2 c,float r){return length(p-c)-r;}
float cap(vec2 p,vec2 a,vec2 b,float r){vec2 v=b-a,w=p-a;return length(w-v*clamp(dot(w,v)/dot(v,v),0.,1.))-r;}
float cena(vec2 p){vec2 L=.5*R/min(R.x,R.y);float t=T*.4;
 float d=bola(p,vec2(-L.x-.08+.05*M*sin(t*.7),-.18*L.y+.09*M*sin(t*.5)),.52);
 d=sm(d,bola(p,vec2(-L.x-.05,-L.y*.95),.3+.03*M*sin(t)),.42);
 d=sm(d,bola(p,vec2(L.x+.02+.05*M*sin(t*.6+2.),-.2*L.y+.1*M*cos(t*.55)),.3),.2);
 d=sm(d,cap(p,vec2(.02+.2*M*sin(t*.62),-L.y+.25+.09*M*sin(t*.8+1.)),vec2(.2+.2*M*sin(t*.62+.4),-L.y+.27+.1*M*sin(t*.7+2.4)),.115),.2);
 d=sm(d,bola(p,vec2(.33*L.x/.5*.9+.14*M*sin(t*.9),.2*L.y+.16*M*sin(t*.66+1.)),.09),.22);
 d=sm(d,bola(p,vec2(.1+.14*M*sin(t*.45),L.y-.1+.05*M*cos(t*.6)),.34),.2);
 d=sm(d,bola(p,vec2(-.42*L.x/.5+.05*M*cos(t*.5),L.y+.06),.3),.3);
 return d;}
vec3 cor(vec2 u,vec2 p,vec2 px){float d=cena(p);vec2 e=vec2(.04,0.);
 vec2 n=vec2(cena(p+e)-cena(p-e),cena(p+e.yx)-cena(p-e.yx))/.08;
 float a=.75+M*.9*sin(T*.17)+p.y*.9;float l=dot(n,vec2(cos(a),sin(a)));
 float q=S(-.15,.75,l),f=S(.25,-.75,l);float i=max(-d,0.);
 vec3 dentro=hx(5.,3.,34.);
 dentro+=q*(hx(140.,0.,14.)*exp(-i/.08)+hx(235.,24.,0.)*exp(-i/.036)+hx(60.,150.,0.)*exp(-i/.012)+hx(40.,120.,60.)*exp(-i/.004));
 dentro+=f*(hx(62.,72.,150.)*exp(-i/.07)+hx(60.,90.,110.)*exp(-i/.012));
 dentro+=(1.-q)*(1.-f)*hx(120.,56.,120.)*exp(-i/.045);
 vec3 fora=hx(3.,2.,20.)+q*hx(120.,20.,10.)*exp(-max(d,0.)/.03)*.35;
 float px1=1.2/min(R.x,R.y);
 return mix(dentro,fora,S(-px1,px1,d));}`},

{ id:'fita', cor:`
float bE(float y,float t){return -.23+M*.03*sin(t*.5)+.24*sin(y*3.3+t)+.07*sin(y*5.9-t*.6+1.);}
float bD(float y,float t){return .27+.25*sin(y*3.1+t+.75)+.08*sin(y*5.2-t*.5+2.4);}
vec3 cor(vec2 u,vec2 p,vec2 px){float t=T*.36*M+.6;
 vec2 q=R.x>R.y?vec2(-p.y,p.x*.82):p; q=rot(.32)*q;
 float e=.01;
 float a=bE(q.y,t),b=bD(q.y,t);
 float da=(q.x-a)/sqrt(1.+pow((bE(q.y+e,t)-a)/e,2.)),db=(b-q.x)/sqrt(1.+pow((bD(q.y+e,t)-b)/e,2.));
 float d=min(da,db),s=da/max(da+db,1e-3);float i=max(d,0.);
 vec3 seda=mix(hx(120.,14.,0.),hx(206.,70.,24.),S(.0,.6,.5+.5*sin(s*3.6+q.y*2.6+t*.8)));
 seda=mix(seda,hx(248.,186.,140.),.85*pow(.5+.5*sin(s*4.4-q.y*3.2-t*.7+1.2),3.));
 seda=mix(seda,hx(96.,6.,0.),.6*pow(.5+.5*sin(s*5.2+q.y*2.1+t*.5+3.4),3.));
 seda+=hx(255.,120.,40.)*.5*exp(-i/.03)+hx(255.,214.,170.)*.75*exp(-i/.006);
 float o=max(-d,0.);
 vec3 fora=hx(20.,4.,1.)+hx(214.,66.,6.)*.6*exp(-o/.03)+hx(90.,22.,2.)*.8*exp(-o/.13);
 float a1=1.4/min(R.x,R.y);
 return mix(fora,seda,S(-a1,a1,d))+(h1(px)-.5)*.022;}`},

{ id:'dunas', cor:`
vec3 mapa(vec2 v){
 vec3 c=hx(30.,96.,178.);
 c=mix(c,hx(98.,216.,240.),g(v,vec2(.16,.22)+.1*vai(.24,.3,1.),vec2(.3,.13)));
 c=mix(c,hx(104.,220.,242.),min(1.,1.15*g(v,vec2(.98,.22)+vec2(.08,.1)*vai(.2,.26,4.),vec2(.34,.2))));
 c=mix(c,hx(246.,150.,104.),gr(v,vec2(.46,.05)+vec2(.12,.04)*vai(.26,.2,2.),vec2(.3,.09),-.8));
 c=mix(c,hx(176.,206.,244.),g(v,vec2(.72,.92)+.07*vai(.2,.3,3.),vec2(.5,.12)));
 c=mix(c,hx(252.,176.,140.),g(v,vec2(.95,.72)+.06*vai(.23,.2,0.),vec2(.42,.17)));
 c=mix(c,hx(248.,106.,34.),min(1.,1.2*g(v,vec2(.92,.5)+vec2(.12,.07)*vai(.25,.29,0.),vec2(.4,.12))));
 c=mix(c,hx(190.,26.,34.),g(v,vec2(.52,.58)+vec2(.1,.06)*vai(.21,.27,5.),vec2(.2,.1)));
 c=mix(c,hx(246.,126.,136.),.8*g(v,vec2(.72,.76)+.06*vai(.2,.24,1.),vec2(.2,.08)));
 float f=dot(v-vec2(.42,.36),normalize(vec2(.72,.62)))+M*.07*sin(T*.3);
 c=mix(c,hx(2.,8.,40.),.96*exp(-pow(f/.15,2.))*S(1.05,.6,v.y));
 c=mix(c,hx(2.,8.,34.),.9*g(v,vec2(-.02,.72)+.05*vai(.2,.3,2.),vec2(.34,.24)));
 return c;}
vec3 cor(vec2 u,vec2 p,vec2 px){
 vec2 o=p-vec2(.5*R.x/min(R.x,R.y)+.3,-.3);float ond=.05*M*sin(p.x*5.+T*.6)+.04*M*sin(p.y*6.-T*.45);
 float fi=length(o*vec2(1.,1.25))+ond+.05*sin(p.x*2.6+p.y*3.4+T*.2*M);
 float esp=max(.0165,6./(min(R.x,R.y)/D));float k=fi/esp,f=fract(k);
 float on=S(.32,.62,ns(p*2.3+vec2(T*.07*M,3.)));
 float aa=fwidth(k);float liso=S(.7,.25,aa);
 vec2 v=dobra(u,.2,2.);v+=normalize(o+1e-4)*(f-.5)*.075*on*liso;
 vec3 c=mapa(v);
 float br=(S(0.,.16,f)*S(1.,.5,f)-.42);
 return c*(1.+.34*br*on*liso)+.05*br*on*liso;}`},

{ id:'orbita', cor:`
vec3 cor(vec2 u,vec2 p,vec2 px){
 float prop=R.x>R.y?1.25:1.;vec2 q=rot(-.5+.3*M*sin(T*.19))*(p-vec2(.1,-.12*R.y/min(R.x,R.y)+.04*M*sin(T*.3)))/prop;
 q.x*=1.+.16*M*sin(T*.23);
 vec2 k=q/vec2(.3,.62);float r=length(k),an=atan(k.y,k.x);
 float w=.05*M*sin(an*2.+T*.5)+.035*M*sin(an*3.-T*.4);r+=w;
 float corre=an-T*.42*M;
 float l1=.5+.5*cos(corre-3.),l2=.5+.5*cos(an+T*.31*M-2.6),larg=.55+.75*(.5+.5*cos(corre-2.4));
 vec3 c=hx(3.,1.,10.)+hx(30.,10.,66.)*g(p,vec2(-.5,0.),vec2(.4,.5))*.8;
 float dn=S(1.08,.55,r);
 c+=dn*(hx(18.,0.,178.)*(.45+.55*g(q,vec2(.08,.02)+.06*vai(.3,.4,0.),vec2(.26,.4)))+hx(150.,0.,70.)*.8*g(q,vec2(-.22,-.05),vec2(.11,.34)));
 #define F(c0,s) exp(-pow((r-(c0))/(s),2.))
 float f1=pow(l1,1.8),f2=pow(l2,2.);
 c+=hx(10.,92.,235.)*F(1.44+.08*larg,.1*larg)*(.05+.95*f1);
 c+=hx(120.,16.,150.)*F(1.3+.02*larg,.1*larg)*(.08+.5*f1);
 c+=hx(255.,34.,20.)*F(1.17,.085*larg)*(.02+1.15*f1);
 c+=hx(150.,90.,50.)*F(1.19,.05*larg)*pow(l1,7.);
 c+=hx(190.,20.,110.)*F(1.08,.05*larg)*.6*f1;
 c+=hx(20.,96.,150.)*F(1.03+.03*l2,.03+.05*l2)*(.1+.6*f2);
 c+=hx(90.,180.,230.)*F(.99,.014)*pow(l2,5.)*.8;
 c+=hx(40.,8.,80.)*exp(-abs(r-1.3)/.45)*.3;
 return 1.-exp(-c*1.45);}`},

{ id:'cristal', cor:CANELA+`
vec3 luz(vec2 v){float t=T*.45;
 float cx=.5+M*.1*sin(t*.6);float ar=.37+1.25*pow(abs(v.x-cx),2.2)+M*(.05*sin(v.x*7.+t)+.03*sin(v.x*12.-t*1.3));
 float d=v.y-ar;vec3 c=mix(hx(1.,8.,34.),hx(2.,20.,66.),S(1.,.3,v.y));
 float up=exp(-pow(min(d,0.)/.5,2.))*exp(-pow(max(d,0.)/.15,2.));
 float m=.72+.28*sin(v.x*5.-t*.9);
 c=mix(c,hx(0.,92.,240.),up*S(.02,.36,v.x)*S(1.25,.7,v.x)*.95);
 float n=exp(-pow((d+.02)/.12,2.));c=mix(c,hx(24.,196.,240.),n*m*S(0.,.22,v.x)*S(1.05,.7,v.x));
 c=mix(c,hx(0.,222.,255.),.9*g(v,vec2(cx-.01,.29+M*.04*sin(t*.8)),vec2(.13,.15)));
 c=mix(c,hx(0.,84.,255.),.8*g(v,vec2(.88+M*.06*sin(t*.7),.6),vec2(.17,.14)));
 c=mix(c,hx(1.,12.,30.),.92*g(v,vec2(cx-.05,.64+M*.05*sin(t*.5)),vec2(.17,.13)));
 return mix(c,hx(1.,12.,42.),S(.68,.95,v.y));}
vec3 cor(vec2 u,vec2 p,vec2 px){float lg=.031*max(R.x,R.y)/R.x;vec2 k=canela(u.x,lg,2.6);float f=k.y;
 vec3 c=luz(vec2(k.x,u.y+(f-.5)*.075));
 float s=S(0.,.1,f)*(1.-.42*S(.45,1.,f));c*=.62+.5*s;
 c+=c*.5*exp(-pow((f-.12)/.07,2.));
 return c+(h1(px)-.5)*.016;}`},

{ id:'termico', cor:`
vec3 tm(float h){vec3 c=hx(2.,5.,18.);c=mix(c,hx(8.,52.,196.),S(.04,.27,h));c=mix(c,hx(40.,92.,226.),S(.26,.38,h));
 c=mix(c,hx(168.,170.,196.),S(.38,.475,h));c=mix(c,hx(240.,160.,84.),S(.465,.56,h));c=mix(c,hx(226.,82.,30.),S(.56,.7,h));
 c=mix(c,hx(150.,24.,8.),S(.72,.88,h));return mix(c,hx(40.,2.,4.),S(.86,1.,h));}
vec3 cor(vec2 u,vec2 p,vec2 px){vec2 v=dobra(cob(u),.24,4.);
 float h=.04+.5*S(-.02,.62,v.y)+.42*S(.66,1.04,v.y);
 h-=.32*g(v,vec2(.78,.16)+vec2(.14,.06)*vai(.24,.3,0.),vec2(.3,.15));
 h-=.26*g(v,vec2(.36,.47)+vec2(.14,.06)*vai(.28,.22,2.),vec2(.22,.1));
 h+=.3*g(v,vec2(.76,.56)+vec2(.16,.08)*vai(.26,.32,4.),vec2(.19,.1));
 h+=.18*g(v,vec2(.28,.68)+vec2(.12,.07)*vai(.3,.23,1.),vec2(.15,.13));
 h-=.19*g(v,vec2(.66,.77)+vec2(.14,.04)*vai(.22,.28,5.),vec2(.34,.055));
 h+=.05*g(v,vec2(0.,.52),vec2(.14,.14));
 vec3 c=tm(clamp(h,0.,1.));
 float per=max(6.,.0075*R.y/D);float l=.5+.5*sin((px.x+px.y)/D/per*6.2832*.7071);
 return c*(.8+.3*l)+.018*l;}`},

{ id:'persiana', cor:CANELA+`
vec3 luz(vec2 v){float t=T*.42;vec3 c=hx(1.,1.,6.);
 vec2 m=M*vec2(.09*sin(t*.6),.06*sin(t*.47+1.));
 float bo=.98-1.02*v.y+.36*v.y*v.y+.1*sin(v.y*4.2+t*.7)*M;
 float q=S(bo+.16,bo-.12,v.x+m.x)*S(.82,.4,v.y+m.y+.12*sin(v.x*4.+t*.5)*M);
 vec3 fogo=mix(hx(196.,20.,14.),hx(236.,150.,84.),g(v,vec2(.16,.17)+m,vec2(.36,.17)));
 fogo=mix(fogo,hx(226.,82.,40.),.7*g(v,vec2(.36,.24)+m,vec2(.3,.2)));
 fogo=mix(fogo,hx(130.,8.,6.),S(.3,.62,v.y));
 c=mix(c,fogo,q);
 c=mix(c,hx(24.,30.,92.),.9*g(v,vec2(.96,.1)-m,vec2(.24,.22)));
 c=mix(c,hx(78.,28.,96.),.85*g(v,vec2(-.02,.55)+m*.6,vec2(.2,.07)));
 c=mix(c,hx(178.,0.,128.),min(1.,1.15*g(v,vec2(.12,.92)+vec2(m.y,m.x*.5),vec2(.28,.18))));
 c=mix(c,hx(200.,20.,40.),.8*g(v,vec2(-.04,.86),vec2(.09,.2)));
 float az=S(.0,.3,v.y-(.62+.38*(1.-S(.35,.75,v.x+m.x*1.3))+.5*pow(max(v.x-.62,0.),1.4)*1.5));
 return mix(c,hx(84.,112.,140.),az*.95*S(.42,.6,v.x+m.x));}
vec3 cor(vec2 u,vec2 p,vec2 px){float lg=.0245*max(R.x,R.y)/R.x;vec2 k=canela(u.x,lg,1.5);float f=k.y;
 vec3 c=luz(vec2(k.x+(f-.5)*.02,u.y+(.5-f)*.27));
 c*=.5+.62*S(0.,.55,f)*S(1.08,.8,f);
 c+=c*.28*exp(-pow((f-.72)/.13,2.));
 return c+(h1(px)-.5)*.014;}`},
  ...NOVOS,
];

const PORID=Object.fromEntries(FUNDOS.map((f)=>[f.id,f]));
export const DESENHADOS=Object.keys(PORID);
const VERT='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

// Um motor desenha qualquer fundo no próprio canvas; os programas só são montados quando usados.
export class Motor{
  constructor(canvas,fixo=false){this.cv=canvas;this.fixo=fixo;this.prog=new Map();this.inicia();
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.gl=null});
    canvas.addEventListener('webglcontextrestored',()=>{this.prog.clear();this.inicia()});}
  inicia(){const o={alpha:false,antialias:false,depth:false,powerPreference:'low-power',preserveDrawingBuffer:true};
    const gl=this.gl=this.cv.getContext('webgl',o);if(!gl)return;
    this.der=gl.getExtension('OES_standard_derivatives');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);}
  monta(f){const gl=this.gl,p=gl.createProgram();
    const s=(tipo,txt)=>{const x=gl.createShader(tipo);gl.shaderSource(x,txt);gl.compileShader(x);
      if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error(f.id,gl.getShaderInfoLog(x));gl.attachShader(p,x)};
    s(gl.VERTEX_SHADER,VERT);s(gl.FRAGMENT_SHADER,'#extension GL_OES_standard_derivatives : enable\n'+COMUM+f.cor+FIM);
    gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
    const r={p,ok:gl.getProgramParameter(p,gl.LINK_STATUS)};for(const n of ['R','T','M','D','B','K'])r[n]=gl.getUniformLocation(p,n);this.prog.set(f.id,r);return r;}
  // w,h em pixels reais; mov = quanto se mexe; dens = pixels reais por pixel de tela
  desenha(id,w,h,{t=0,mov=1,claro=false,dens=1}={}){const gl=this.gl,f=PORID[id];if(!gl||!f)return false;
    if(this.fixo){if(this.cv.width!==w)this.cv.width=w;if(this.cv.height!==h)this.cv.height=h}
    else{if(this.cv.width<w)this.cv.width=w;if(this.cv.height<h)this.cv.height=h}
    const r=this.prog.get(id)||this.monta(f);if(!r.ok)return false;gl.viewport(0,0,w,h);gl.useProgram(r.p);
    gl.uniform2f(r.R,w,h);gl.uniform1f(r.T,t);gl.uniform1f(r.M,mov);gl.uniform1f(r.D,dens);gl.uniform1f(r.B,claro?-PISO:TETO);gl.uniform4fv(r.K,papel(id));
    gl.drawArrays(gl.TRIANGLES,0,3);return true;}
  solta(){this.gl?.getExtension('WEBGL_lose_context')?.loseContext();this.gl=null;}
}
