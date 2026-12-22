// Узнавание карты по лицевой стороне: точки рисунка (FAST + BRIEF), совмещение и сверка по участкам. Всё на устройстве.
window.CardMatch=(()=>{
const CW=300,MAXP=280,Q=20000;
const rnd=(s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296)(7),gs=()=>{let t=0;for(let i=0;i<6;i++)t+=rnd();return(t-3)*7.5};
const cl=v=>Math.max(-13,Math.min(13,Math.round(v))),PAIR=[];for(let i=0;i<256;i++)PAIR.push([cl(gs()),cl(gs()),cl(gs()),cl(gs())]);
const ROT=[];for(let a=0;a<32;a++){const c=Math.cos(a*Math.PI/16),s=Math.sin(a*Math.PI/16);ROT.push(Int8Array.from(PAIR.flatMap(([x,y,u,v])=>[Math.round(x*c-y*s),Math.round(x*s+y*c),Math.round(u*c-v*s),Math.round(u*s+v*c)])))}
const RING=[[0,-3],[1,-3],[2,-2],[3,-1],[3,0],[3,1],[2,2],[1,3],[0,3],[-1,3],[-2,2],[-3,1],[-3,0],[-3,-1],[-2,-2],[-1,-3]];
async function gray(src,width,box){
  let im;if(typeof src==='string'){im=new Image();im.src=src;await im.decode()}else im=await createImageBitmap(src);
  const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,w=Math.max(40,Math.round(box?width/box[2]:width)),h=Math.round(H*w/W),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,h);im.close?.();
  const d=g.getImageData(0,0,w,h).data,a=new Float32Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;return{a,w,h}}
const half=(I,k)=>{const w=Math.round(I.w*k),h=Math.round(I.h*k),a=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)a[y*w+x]=at(I,(x+.5)/k-.5,(y+.5)/k-.5);return{a,w,h}};
function at(I,x,y){x=Math.max(0,Math.min(I.w-1.001,x));y=Math.max(0,Math.min(I.h-1.001,y));const X=x|0,Y=y|0,f=x-X,g=y-Y,i=Y*I.w+X;return(I.a[i]*(1-f)+I.a[i+1]*f)*(1-g)+(I.a[i+I.w]*(1-f)+I.a[i+I.w+1]*f)*g}
function blur(I){let p=I.a,{w,h}=I;for(let n=0;n<2;n++)for(const s of[1,w]){const q=new Float32Array(p);for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=y*w+x;q[i]=(p[i-2*s]+p[i-s]+p[i]+p[i+s]+p[i+2*s])/5}p=q}return{a:p,w,h}}
function points(I,box,want){
  const{a,w,h}=I,x0=Math.max(17,box[0]*w|0),x1=Math.min(w-17,(box[0]+box[2])*w),y0=Math.max(17,box[1]*h|0),y1=Math.min(h-17,(box[1]+box[3])*h),off=RING.map(([x,y])=>y*w+x),S=new Float32Array(w*h),out=[];
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*w+x,v=a[i],t=9;let m=0,hi=0,lo=0;for(let k=0;k<4;k++){const d=a[i+off[k*4]]-v;if(d>t)hi++;else if(d<-t)lo++}if(hi<2&&lo<2)continue;
    let rh=0,rl=0,ok=0;for(let k=0;k<25;k++){const d=a[i+off[k&15]]-v;rh=d>t?rh+1:0;rl=d<-t?rl+1:0;if(rh>=9||rl>=9){ok=1;break}}if(!ok)continue;for(let k=0;k<16;k++)m+=Math.max(0,Math.abs(a[i+off[k]]-v)-t);S[i]=m}
  const cell=Math.max(14,(x1-x0)/9),B={};for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*w+x,s=S[i];if(!s)continue;let mx=1;for(let v=-2;v<3&&mx;v++)for(let u=-2;u<3;u++)if(S[i+v*w+u]>s){mx=0;break}if(mx)(B[((y-y0)/cell|0)*64+((x-x0)/cell|0)]??=[]).push([x,y,s])}
  const L=Object.values(B).map(b=>b.sort((p,q)=>q[2]-p[2]));for(let r=0;out.length<want&&r<40;r++){let any=0;for(const b of L)if(b[r]&&out.length<want){out.push(b[r]);any=1}if(!any)break}return out}
function describe(I,box){ // I: серое изображение всего кадра
  const out=[];for(const[k,n]of[[1,130],[.72,90],[.5,60]]){const J=k===1?I:half(I,k),B=blur(J),{a,w}=B;
    for(const[x,y]of points(J,box,n)){const c=y*w+x;let mx=0,my=0;for(let v=-9;v<10;v++)for(let u=-9;u<10;u++)if(u*u+v*v<82){const g=a[c+v*w+u];mx+=u*g;my+=v*g}
      const R=ROT[Math.round(Math.atan2(my,mx)/(Math.PI/16))+32&31],D=new Uint32Array(8);if(x<19||y<19||x>w-20||y>B.h-20)continue;for(let i=0;i<256;i++){const j=i*4;if(a[c+R[j+1]*w+R[j]]<a[c+R[j+3]*w+R[j+2]])D[i>>5]|=1<<(i&31)}
      out.push({x:x/k/I.w,y:y/k/I.w,D})}}
  return out.slice(0,MAXP)}
function pack(P){const u=new Uint8Array(P.length*36),v=new DataView(u.buffer);P.forEach((p,i)=>{v.setUint16(i*36,Math.min(65535,p.x*Q));v.setUint16(i*36+2,Math.min(65535,p.y*Q));for(let k=0;k<8;k++)v.setUint32(i*36+4+k*4,p.D[k])});let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)}
function unpack(s){const b=atob(s),n=b.length/36|0,u=new Uint8Array(n*36);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);const v=new DataView(u.buffer);return Array.from({length:n},(_,i)=>({x:v.getUint16(i*36)/Q,y:v.getUint16(i*36+2)/Q,D:Uint32Array.from({length:8},(_,k)=>v.getUint32(i*36+4+k*4))}))}
const pc=v=>{v-=v>>>1&0x55555555;v=(v&0x33333333)+(v>>>2&0x33333333);return Math.imul(v+(v>>>4)&0x0f0f0f0f,0x01010101)>>>24};
function pairs(A,B){const out=[];for(const p of A){let b=99,s=99,t=null;for(const q of B){let d=0;for(let k=0;k<8&&d<s;k++)d+=pc(p.D[k]^q.D[k]);if(d<b){s=b;b=d;t=q}else if(d<s)s=d}if(b<66&&b<s*.84)out.push([p,t])}return out}
// подобие по двум точкам, потом аффинное уточнение
function fit(M,cw){const tol=.035*cw;let best=[];const n=M.length;if(n<8)return null;let seed=1;const R=()=>(seed=Math.imul(seed,48271)%2147483647,(seed&0x7fffffff)%n);
  for(let i=0;i<260;i++){const[a,A]=M[R()],[b,B]=M[R()],dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;if(l<.03*cw*cw)continue;const X=B.x-A.x,Y=B.y-A.y,c=(X*dx+Y*dy)/l,s=(Y*dx-X*dy)/l,z=Math.hypot(c,s);if(z<.3||z>3.3)continue;const tx=A.x-c*a.x+s*a.y,ty=A.y-s*a.x-c*a.y,I=M.filter(([p,q])=>Math.hypot(c*p.x-s*p.y+tx-q.x,s*p.x+c*p.y+ty-q.y)<tol);if(I.length>best.length)best=I}
  if(best.length<8)return null;let T=null;for(let k=0;k<3;k++){T=affine(best);if(!T)return null;const I=M.filter(([p,q])=>Math.hypot(T[0]*p.x+T[1]*p.y+T[2]-q.x,T[3]*p.x+T[4]*p.y+T[5]-q.y)<tol*.8);if(I.length<8)break;best=I}
  return{n:new Set(best.map(m=>m[1])).size,T}}
function affine(I){let a=0,b=0,c=0,d=0,e=0,n=I.length,u=[0,0,0],v=[0,0,0];for(const[p,q]of I){a+=p.x*p.x;b+=p.x*p.y;c+=p.x;d+=p.y*p.y;e+=p.y;u[0]+=p.x*q.x;u[1]+=p.y*q.x;u[2]+=q.x;v[0]+=p.x*q.y;v[1]+=p.y*q.y;v[2]+=q.y}
  const D=a*(d*n-e*e)-b*(b*n-e*c)+c*(b*e-d*c);if(Math.abs(D)<1e-9)return null;const S=r=>[(r[0]*(d*n-e*e)-b*(r[1]*n-e*r[2])+c*(r[1]*e-d*r[2]))/D,(a*(r[1]*n-e*r[2])-r[0]*(b*n-e*c)+c*(b*r[2]-r[1]*c))/D,(a*(d*r[2]-r[1]*e)-b*(b*r[2]-r[1]*c)+r[0]*(b*e-d*c))/D];return[...S(u),...S(v)]}
// доля участков сохранённой карты, совпавших с новой; mid: только середина, где сам игрок
function verify(q,s,T,box){ // T: из новой в сохранённую (координаты в долях ширины)
  const D=T[0]*T[4]-T[1]*T[3];if(Math.abs(D)<1e-4)return{all:0,mid:0};const inv=[T[4]/D,-T[1]/D,-T[3]/D,T[0]/D],N=8,GX=9,GY=12,R=[-.022,-.011,0,.011,.022],r={a:0,an:0,m:0,mn:0},X0=box[0],Y0=box[1]*s.h/s.w,BW=box[2],BH=box[3]*s.h/s.w;
  for(let gy=0;gy<GY;gy++)for(let gx=0;gx<GX;gx++){const A=new Float32Array(N*N),P=[];let m=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+BW*(gx+(i+.5)/N)/GX,y=Y0+BH*(gy+(j+.5)/N)/GY;P.push([x,y]);m+=A[j*N+i]=at(s,x*s.w,y*s.w)}m/=N*N;let va=0;for(let i=0;i<A.length;i++){A[i]-=m;va+=A[i]*A[i]}if(va/(N*N)<45)continue;
    let best=-1;for(const oy of R)for(const ox of R){let mb=0;const C=new Float32Array(N*N);for(let i=0;i<P.length;i++){const x=P[i][0]+ox*BW-T[2],y=P[i][1]+oy*BW-T[5];mb+=C[i]=at(q,(inv[0]*x+inv[1]*y)*q.w,(inv[2]*x+inv[3]*y)*q.w)}mb/=N*N;let vb=0,ab=0;for(let i=0;i<C.length;i++){const c=C[i]-mb;vb+=c*c;ab+=c*A[i]}const z=ab/Math.sqrt(va*vb+1e-3);if(z>best)best=z}
    const ok=best>.72?1:0;r.an++;r.a+=ok;if(gx>1&&gx<GX-2&&gy>1&&gy<GY-4){r.mn++;r.m+=ok}}
  return{all:r.an?r.a/r.an:0,mid:r.mn>5?r.m/r.mn:0}}
async function print(src,box=[0,0,1,1]){return pack(describe(await gray(src,CW,box),box))}
const cache=new Map();
async function find(src,box,cards){ // cards: {id,fp,fb,thumb}
  const I=await gray(src,CW,box),P=describe(I,box),L=[];let n=0;
  for(const c of cards){let F=cache.get(c.fp);if(!F){F=unpack(c.fp);if(cache.size<3000)cache.set(c.fp,F)}const M=pairs(P,F),f=fit(M,box[2]);if(f)L.push({c,...f});if(++n%40===0)await new Promise(r=>setTimeout(r))}
  L.sort((a,b)=>b.n-a.n);const q=await gray(src,130,box),out=[];for(const m of L.slice(0,6)){const s=await gray(m.c.thumb,130,m.c.fb),v=verify(q,s,m.T,m.c.fb);out.push({id:m.c.id,n:m.n,...v})}
  return out.sort((a,b)=>b.mid+b.all-a.mid-a.all)}
return{print,find}})();
