// Comprueba la búsqueda contra TODAS las combinaciones posibles de n almacenes.
const {Worker,isMainThread,workerData,parentPort}=require('worker_threads'),path=require('path'),fs=require('fs');
const D=process.env.D||path.join(__dirname,'../docs/donde-pongo-el-almacen');const M=require(D+'/motor.js'),S=require(D+'/supuestos.js');
const r=M.lee(require('zlib').gunzipSync(fs.readFileSync(D+'/red.bin.gz')));const cols=r.cand.map(c=>M.columna(r,M.arbol(r,c)));const id=n=>r.mun.nombre.indexOf(n);
const or=['València','Barcelona','Algeciras'].map(n=>cols.find(c=>c.mun===id(n)));
function caso([s,plazo,n,sv]){const P={...S.parte(s),plazo,preparacion:plazo===12?8:14,servicio:sv},d=M.demanda(r,P);
 let prev=[],b;for(let p=1;p<=n;p++){b=M.mejorCon(r,P,cols,or,d,p,null,prev);prev=b.S}
 const BIG=1e9,m=M.matriz(r,P,cols,or,d,0),J=m.J,N=m.n,lim=M.limite(P),I=[];for(let i=0;i<r.M;i++)if(d[i])I.push(i);
 // K: coste con marca de fuera de plazo; primero llegar a tiempo, luego lo más barato
 const K=Array.from({length:J},(_,j)=>{const a=new Float64Array(N);for(let q=0;q<N;q++)a[q]=m.C[q*J+j]+(cols[j].h[I[q]]<=lim?0:BIG);return a});
 const pob=I.map(i=>r.mun.pob[i]),tp=pob.reduce((a,b)=>a+b),W=Float64Array.from(pob);let best=Infinity,bS=null,cuenta=0;
 const rec=(ini,k,A,S)=>{ if(k===1){for(let j=ini;j<J;j++){const B=K[j];let c=0,f=0;for(let q=0;q<N;q++){const a=A[q],x=B[q];const v=a<x?a:x;if(v>=BIG){f+=W[q];c+=v-BIG}else c+=v}cuenta++;if(f<=tp*(1-P.servicio)&&c<best){best=c;bS=[...S,j]}}return}
  for(let j=ini;j<=J-k;j++){const B=K[j],X=new Float64Array(N);for(let q=0;q<N;q++)X[q]=A[q]<B[q]?A[q]:B[q];rec(j+1,k-1,X,[...S,j])}};
 rec(0,n,new Float64Array(N).fill(Infinity),[]);
 if(!bS)return [s,plazo+' h',n,sv,cuenta,'ninguna cumple',b.ok?'ERROR':'de acuerdo'];
 const e=M.evalua(r,P,bS.map(j=>cols[j]),or,d).total;return [s,plazo+' h',n,sv,cuenta,bS.map(j=>r.mun.nombre[cols[j].mun]).join(', '),b.S.map(j=>r.mun.nombre[cols[j].mun]).join(', '),b.ok,((b.e.total/e-1)*100).toFixed(3)+' %'];}
if(isMainThread){const L=[];const nmax=+process.argv[2]||3;for(let n=nmax;n>=(+process.argv[3]||1);n--)for(const s in S.SECTORES)for(const p of [24,12])L.push([s,p,n,.95]);if(nmax<4)for(const s in S.SECTORES)for(const q of [[2,.6],[3,.8],[3,.7]])L.push([s,12,...q]);;for(let w=0;w<4;w++){const W=new Worker(__filename);const sig=()=>{const c=L.shift();c?W.postMessage(c):W.terminate()};W.on('message',x=>{console.log(x.join(' | '));sig()});W.on('error',e=>console.log(e));sig()}}
else parentPort.on('message',c=>parentPort.postMessage(caso(c)));
