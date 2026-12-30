// Cópia do motor do app só para o protótipo, com os fundos novos no lugar dos atuais.
import { NOVOS as FUNDOS } from './novos.glsl.js';
// Desenho dos fundos em movimento. Sem dependências: um desenho WebGL por fundo, com versão escura e clara.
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
const CLARO = Object.fromEntries(FUNDOS.map((f) => [f.id, f.papel]));
const papel = (id) => { const [h, k] = CLARO[id] || ['F6F9FF', 1]; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).concat(k); };

// vidro canelado: devolve x deslocado dentro da canaleta e a fração (0..1) da canaleta
const CANELA = `
vec2 canela(float x,float larg,float forca){float k=x/larg,f=fract(k);
 return vec2((floor(k)+.5)*larg+(f-.5)*larg*forca,f);}
`;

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
