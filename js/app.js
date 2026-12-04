(function(G){
const CTS=G.CTS=G.CTS||{};
const te=new TextEncoder(), td=new TextDecoder('utf-8');
const utf8=s=>te.encode(s), unutf8=u=>td.decode(u);
function concat(list){let n=0;for(const a of list)n+=a.length;const o=new Uint8Array(n);let p=0;for(const a of list){o.set(a,p);p+=a.length}return o}
/* CRC32 */
const CRC_T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u8){let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=CRC_T[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
/* inflate (raw) */
const LBASE=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LEXT=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
const DBASE=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DEXT=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
function buildHuff(lengths){const count=new Uint16Array(16),offs=new Uint16Array(16),symbols=new Uint16Array(lengths.length);for(const l of lengths)count[l]++;count[0]=0;for(let i=1;i<16;i++)offs[i]=offs[i-1]+count[i-1];for(let i=0;i<lengths.length;i++)if(lengths[i])symbols[offs[lengths[i]]++]=i;return{count,symbols}}
function inflateRaw(src){
  let pos=0,bitbuf=0,bitcnt=0,out=new Uint8Array(Math.max(1024,src.length*4)),op=0;
  const need=n=>{if(op+n>out.length){const o=new Uint8Array(Math.max(out.length*2,op+n));o.set(out);out=o}};
  const bits=n=>{while(bitcnt<n){if(pos>=src.length)throw new Error('inflate: fin inesperado');bitbuf|=src[pos++]<<bitcnt;bitcnt+=8}const v=bitbuf&((1<<n)-1);bitbuf>>>=n;bitcnt-=n;return v};
  const decode=h=>{let code=0,first=0,index=0;for(let len=1;len<16;len++){code|=bits(1);const c=h.count[len];if(code-c<first)return h.symbols[index+(code-first)];index+=c;first+=c;first<<=1;code<<=1}throw new Error('inflate: código inválido')};
  let fixedL=null,fixedD=null;
  const fixed=()=>{if(!fixedL){const l=new Uint8Array(288);for(let i=0;i<144;i++)l[i]=8;for(let i=144;i<256;i++)l[i]=9;for(let i=256;i<280;i++)l[i]=7;for(let i=280;i<288;i++)l[i]=8;fixedL=buildHuff(l);fixedD=buildHuff(new Uint8Array(30).fill(5))}};
  let last;
  do{
    last=bits(1);const type=bits(2);
    if(type===0){bitbuf=0;bitcnt=0;const len=src[pos]|(src[pos+1]<<8);pos+=4;need(len);out.set(src.subarray(pos,pos+len),op);op+=len;pos+=len}
    else if(type===1||type===2){
      let hl,hd;
      if(type===1){fixed();hl=fixedL;hd=fixedD}
      else{const nlen=bits(5)+257,ndist=bits(5)+1,ncode=bits(4)+4,order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],lens=new Uint8Array(19);for(let i=0;i<ncode;i++)lens[order[i]]=bits(3);const hc=buildHuff(lens),ll=new Uint8Array(nlen+ndist);let i=0;while(i<nlen+ndist){const s=decode(hc);if(s<16)ll[i++]=s;else{let rep,v=0;if(s===16){v=ll[i-1];rep=3+bits(2)}else if(s===17)rep=3+bits(3);else rep=11+bits(7);while(rep--)ll[i++]=v}}hl=buildHuff(ll.subarray(0,nlen));hd=buildHuff(ll.subarray(nlen))}
      for(;;){const s=decode(hl);if(s<256){need(1);out[op++]=s}else if(s===256)break;else{const si=s-257,len=LBASE[si]+bits(LEXT[si]),ds=decode(hd),dist=DBASE[ds]+bits(DEXT[ds]);need(len);for(let k=0;k<len;k++){out[op]=out[op-dist];op++}}}
    }else throw new Error('inflate: bloque inválido');
  }while(!last);
  return out.slice(0,op);
}
function storedDeflate(u8){const parts=[];let p=0;if(!u8.length){return new Uint8Array([1,0,0,255,255])}while(p<u8.length){const n=Math.min(65535,u8.length-p),fin=p+n>=u8.length?1:0,h=new Uint8Array(5);h[0]=fin;h[1]=n&255;h[2]=n>>8;h[3]=(~n)&255;h[4]=((~n)>>8)&255;parts.push(h,u8.subarray(p,p+n));p+=n}return concat(parts)}
async function deflateRaw(u8){
  if(typeof CompressionStream!=='undefined'){try{const cs=new CompressionStream('deflate-raw');const w=cs.writable.getWriter();w.write(u8);w.close();const buf=await new Response(cs.readable).arrayBuffer();return new Uint8Array(buf)}catch(e){}}
  return storedDeflate(u8);
}
async function gzip(u8){const d=await deflateRaw(u8),h=new Uint8Array([0x1f,0x8b,8,0,0,0,0,0,0,0xff]),t=new Uint8Array(8),dv=new DataView(t.buffer);dv.setUint32(0,crc32(u8),true);dv.setUint32(4,u8.length>>>0,true);return concat([h,d,t])}
function gunzip(u8){if(u8[0]!==0x1f||u8[1]!==0x8b)throw new Error('no es gzip');const flg=u8[3];let p=10;if(flg&4){p+=2+(u8[p]|(u8[p+1]<<8))}if(flg&8){while(u8[p++]);}if(flg&16){while(u8[p++]);}if(flg&2)p+=2;return inflateRaw(u8.subarray(p,u8.length-8))}
/* ZIP */
function zipRead(u8){
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);let e=-1;
  for(let i=u8.length-22;i>=Math.max(0,u8.length-70000);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('zip inválido (sin directorio central)');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const out=[];
  for(let k=0;k<n;k++){
    if(dv.getUint32(p,true)!==0x02014b50)throw new Error('zip dañado');
    const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lho=dv.getUint32(p+42,true);
    const name=unutf8(u8.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
    const lnl=dv.getUint16(lho+26,true),lxl=dv.getUint16(lho+28,true),ds=lho+30+lnl+lxl;
    let data=new Uint8Array(0);
    if(!name.endsWith('/')){const raw=u8.subarray(ds,ds+csize);data=method===0?raw.slice():inflateRaw(raw)}
    out.push({name,data,dir:name.endsWith('/')});
  }
  return out;
}
G.CTSZipRead=zipRead;
async function zipWrite(entries,compress=true){
  /* Copia la estructura de los .zip que crea el propio juego: sistema Unix (0x033F), permisos,
     fecha/hora reales (MS-DOS) y marca de tiempo NTFS en el directorio central. */
  const locals=[],cdir=[];let off=0;
  const now=new Date(),ft=BigInt(now.getTime()+11644473600000)*10000n;
  const dosT=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
  const dosD=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
  for(const en of entries){
    const nm=utf8(en.name);let data=en.data||new Uint8Array(0),method=0,body=data;
    const fl=nm.every(b=>b>=32&&b<127)?0:0x0800;
    if(compress&&!en.dir&&data.length>64){const d=await deflateRaw(data);if(d.length<data.length){body=d;method=8}}
    const crc=en.dir?0:crc32(data);const ver=(en.dir||method===8)?20:10;
    const lh=new Uint8Array(30+nm.length),dv=new DataView(lh.buffer);
    dv.setUint32(0,0x04034b50,true);dv.setUint16(4,ver,true);dv.setUint16(6,fl,true);dv.setUint16(8,method,true);dv.setUint16(10,dosT,true);dv.setUint16(12,dosD,true);dv.setUint32(14,crc,true);dv.setUint32(18,body.length,true);dv.setUint32(22,data.length,true);dv.setUint16(26,nm.length,true);lh.set(nm,30);
    const ex=new Uint8Array(36),xv=new DataView(ex.buffer);xv.setUint16(0,0x000a,true);xv.setUint16(2,32,true);xv.setUint16(8,1,true);xv.setUint16(10,24,true);xv.setBigUint64(12,ft,true);xv.setBigUint64(20,ft,true);xv.setBigUint64(28,ft,true);
    const cd=new Uint8Array(46+nm.length+36),cv=new DataView(cd.buffer);
    cv.setUint32(0,0x02014b50,true);cv.setUint16(4,0x033F,true);cv.setUint16(6,ver,true);cv.setUint16(8,fl,true);cv.setUint16(10,method,true);cv.setUint16(12,dosT,true);cv.setUint16(14,dosD,true);cv.setUint32(16,crc,true);cv.setUint32(20,body.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,nm.length,true);cv.setUint16(30,36,true);cv.setUint32(38,en.dir?0x45F88010:0x81B08020,true);cv.setUint32(42,off,true);cd.set(nm,46);cd.set(ex,46+nm.length);
    locals.push(lh,body);cdir.push(cd);off+=lh.length+body.length;
  }
  const cds=concat(cdir),end=new Uint8Array(22),ev=new DataView(end.buffer);
  ev.setUint32(0,0x06054b50,true);ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);ev.setUint32(12,cds.length,true);ev.setUint32(16,off,true);
  return concat([...locals,cds,end]);
}
/* protobuf */
function rvint(b,i){let r=0n,s=0n,n=0;while(true){const c=b[i++];r|=BigInt(c&0x7f)<<s;s+=7n;if(!(c&0x80))break;if(++n>10)throw new Error('varint largo')}return[r<=BigInt(Number.MAX_SAFE_INTEGER)?Number(r):r,i]}
function vint(n){let x=BigInt(n);if(x<0n)x+=1n<<64n;const o=[];do{let c=Number(x&0x7fn);x>>=7n;if(x>0n)c|=0x80;o.push(c)}while(x>0n);return Uint8Array.from(o)}
function ld(f,b){return concat([vint((f<<3)|2),vint(b.length),b])}
function vi(f,n){return concat([vint(f<<3),vint(n)])}
function fields(b){const out=[];let i=0;while(i<b.length){const s=i;let k;[k,i]=rvint(b,i);const f=Number(BigInt(k)>>3n),w=Number(BigInt(k)&7n);let pl;
  if(w===0){let v;[v,i]=rvint(b,i);pl=v}else if(w===2){let l;[l,i]=rvint(b,i);pl=b.subarray(i,i+l);i+=l}else if(w===5){pl=b.subarray(i,i+4);i+=4}else if(w===1){pl=b.subarray(i,i+8);i+=8}else throw new Error('wire type '+w);
  out.push({f,w,raw:b.subarray(s,i),pl})}return out}
/* grafo binario ([t,v]) */
const FIX={7:12,6:8,10:1,11:2};
function parseGraph(b){
  let p=0;const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);
  const rl=()=>{let n=0,s=0;for(;;){const c=b[p++];n|=(c&0x7f)<<s;s+=7;if(!(c&0x80))return n}};
  const rs=n=>{const v=unutf8(b.subarray(p,p+n));p+=n;return v};
  const val=()=>{const t=b[p++];
    switch(t){
      case 1:{const v=dv.getInt32(p,true);p+=4;return['i',v]}
      case 2:{const n=rl();return['s',rs(n)]}
      case 3:return['b',b[p++]];
      case 4:{const v=dv.getFloat32(p,true);p+=4;return['f',v]}
      case 5:{const v=dv.getBigInt64(p,true);p+=8;return['l',v]}
      case 6:{const v=[dv.getFloat32(p,true),dv.getFloat32(p+4,true)];p+=8;return['x6',v]}
      case 7:{const v=[dv.getFloat32(p,true),dv.getFloat32(p+4,true),dv.getFloat32(p+8,true)];p+=12;return['x7',v]}
      case 10:return['x10',b[p++]];
      case 11:{const v=dv.getInt16(p,true);p+=2;return['x11',v]}
      case 8:{const n=dv.getInt32(p,true);p+=4;const a=[];for(let i=0;i<n;i++)a.push(val());return['a',a]}
      case 9:{const n=dv.getInt32(p,true);p+=4;const o=[];for(let i=0;i<n;i++){const kl=rl();const k=rs(kl);o.push([k,val()])}return['o',o]}
      default:throw new Error('tipo de dato desconocido '+t+' en offset '+(p-1));
    }};
  const n=dv.getInt32(0,true);p=4;const top=[];for(let i=0;i<n;i++){const kl=rl();const k=rs(kl);top.push([k,val()])}return top;
}
function serGraph(top){
  const parts=[];const wl=n=>{const o=[];do{let c=n&0x7f;n>>>=7;if(n)c|=0x80;o.push(c)}while(n);return Uint8Array.from(o)};
  const i32=n=>{const u=new Uint8Array(4);new DataView(u.buffer).setInt32(0,n,true);return u};
  const f32=n=>{const u=new Uint8Array(4);new DataView(u.buffer).setFloat32(0,n,true);return u};
  const str=s=>{const u=utf8(s);return concat([wl(u.length),u])};
  const val=v=>{const[t,x]=v;
    switch(t){
      case'i':return concat([Uint8Array.of(1),i32(x)]);
      case's':return concat([Uint8Array.of(2),str(x)]);
      case'b':return Uint8Array.of(3,x?1:0);
      case'f':return concat([Uint8Array.of(4),f32(x)]);
      case'l':{const u=new Uint8Array(8);new DataView(u.buffer).setBigInt64(0,BigInt(x),true);return concat([Uint8Array.of(5),u])}
      case'x6':return concat([Uint8Array.of(6),f32(x[0]),f32(x[1])]);
      case'x7':return concat([Uint8Array.of(7),f32(x[0]),f32(x[1]),f32(x[2])]);
      case'x10':return Uint8Array.of(10,x&255);
      case'x11':{const u=new Uint8Array(2);new DataView(u.buffer).setInt16(0,x,true);return concat([Uint8Array.of(11),u])}
      case'a':return concat([Uint8Array.of(8),i32(x.length),...x.map(val)]);
      case'o':return concat([Uint8Array.of(9),i32(x.length),...x.map(([k,e])=>concat([str(k),val(e)]))]);
      default:throw new Error('tipo '+t)
    }};
  return concat([i32(top.length),...top.map(([k,e])=>concat([str(k),val(e)]))]);
}
Object.assign(CTS,{utf8,unutf8,concat,crc32,inflateRaw,deflateRaw,gzip,gunzip,zipRead,zipWrite,rvint,vint,ld,vi,fields,parseGraph,serGraph});
})(typeof window!=='undefined'?window:globalThis);

/* generado: catálogo de bloques y propiedades */
(function(G){const CTS=G.CTS=G.CTS||{};
CTS.BLOCKS={"DefFuncWithoutReturn": {"kind": "def", "ret": null, "bodies": 2, "hasValues": true, "params": [{"n": "p1", "vt": "any", "k": "obj:funcName,id,paramDefines", "alts": ["any"]}], "variadic": false, "top": true, "n": 112, "cat": "Funciones", "desc": "Fn sin retorno."}, "DefLocalVar": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "variable", "vt": "String", "k": "outvar", "alts": ["String"]}, {"n": "tipo", "vt": "String", "k": "rawstr", "alts": ["String"]}, {"n": "valor", "vt": "Int", "k": "node", "alts": ["Int", "any", "String", "ListT_Entity", "Vector3", "Float"]}], "variadic": false, "top": false, "n": 740, "cat": "Variables", "desc": "Declara una variable local: var x: Int = 0."}, "GetLocalVar": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "variable", "vt": "any", "k": "rawstr", "alts": ["any", "Int", "TweenTipsHud", "List", "String", "Float"]}], "variadic": false, "top": false, "n": 3838, "cat": "Variables", "desc": "Lee una variable local."}, "GetEntityProperty": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "entidad", "vt": "any", "k": "node", "alts": ["any", "Skeleton", "Player", "Global", "CustomHud", "HudWidget"]}, {"n": "clase", "vt": "String", "k": "rawstr", "alts": ["String"]}, {"n": "propiedad", "vt": "Property", "k": "rawstr", "alts": ["Property"]}, {"n": "p4", "vt": "Property", "k": "rawstr", "alts": ["Property"]}], "variadic": true, "top": false, "n": 218, "cat": "Entidades", "desc": "Obtiene una propiedad: get(e,\"Clase\",\"Prop\")."}, "VectorSub": {"kind": "expr", "ret": "Vector3", "bodies": -1, "hasValues": true, "params": [{"n": "a", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}, {"n": "b", "vt": "Vector3", "k": "node", "alts": ["Vector3", "any"]}], "variadic": false, "top": false, "n": 23, "cat": "Vectores", "desc": "Resta vectores."}, "VectorGetX": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "vector", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}], "variadic": false, "top": false, "n": 20, "cat": "Vectores", "desc": "X de un Vector3."}, "VectorGetY": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "vector", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}], "variadic": false, "top": false, "n": 14, "cat": "Vectores", "desc": "Y de un Vector3."}, "ConstFloatOrInt": {"kind": "expr", "ret": "Number", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "Number", "k": "rawstr", "alts": ["Number"]}], "variadic": false, "top": false, "n": 1771, "cat": "Valores", "desc": "Número literal (entero o decimal)."}, "Null": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": false, "params": [], "variadic": false, "top": false, "n": 35, "cat": "Valores", "desc": "Valor nulo (null)."}, "If": {"kind": "control", "ret": null, "bodies": 2, "hasValues": true, "params": [{"n": "condición", "vt": "Bool", "k": "node", "alts": ["Bool"]}], "variadic": false, "top": false, "n": 172, "cat": "Control", "desc": "Si (if)."}, "SetLocalVar": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "variable", "vt": "any", "k": "rawstr", "alts": ["any", "String", "Int", "Float"]}, {"n": "operador", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "valor", "vt": "Int", "k": "node", "alts": ["Int", "String", "Float", "any", "Bool", "Vector3"]}], "variadic": false, "top": false, "n": 264, "cat": "Variables", "desc": "Asigna: x = v  /  x += v."}, "Arithmetic": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "a", "vt": "Int", "k": "node", "alts": ["Int", "Float", "any"]}, {"n": "operador", "vt": "Int", "k": "rawint", "alts": ["Int"]}, {"n": "b", "vt": "Int", "k": "node", "alts": ["Int", "Float", "any"]}, {"n": "p4", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "p5", "vt": "Int", "k": "node", "alts": ["Int"]}, {"n": "p6", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "p7", "vt": "Int", "k": "node", "alts": ["Int"]}, {"n": "p8", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "p9", "vt": "Int", "k": "node", "alts": ["Int"]}, {"n": "p10", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "p11", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": true, "top": false, "n": 414, "cat": "Matemática", "desc": "Suma, resta, multiplicación, división y módulo (+ - * / %)."}, "Comparer": {"kind": "expr", "ret": "Bool", "bodies": -1, "hasValues": true, "params": [{"n": "a", "vt": "Int", "k": "node", "alts": ["Int", "any", "String", "Float", "Bool", "PlayerStateType"]}, {"n": "operador", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "b", "vt": "Int", "k": "node", "alts": ["Int", "String", "Bool", "Float", "any", "TimestampFormatStyle"]}], "variadic": false, "top": false, "n": 344, "cat": "Lógica", "desc": "Compara (< <= >= > == !=)."}, "IfElse": {"kind": "control", "ret": null, "bodies": 3, "hasValues": true, "params": [{"n": "condición", "vt": "Bool", "k": "node", "alts": ["Bool"]}], "variadic": false, "top": false, "n": 205, "cat": "Control", "desc": "Si / Si no (if / else)."}, "LogicalOperation": {"kind": "expr", "ret": "Bool", "bodies": -1, "hasValues": true, "params": [{"n": "a", "vt": "Bool", "k": "node", "alts": ["Bool"]}, {"n": "operador", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "b", "vt": "Bool", "k": "node", "alts": ["Bool"]}, {"n": "p4", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "p5", "vt": "Bool", "k": "node", "alts": ["Bool"]}, {"n": "p6", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "p7", "vt": "Bool", "k": "node", "alts": ["Bool"]}, {"n": "p8", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "p9", "vt": "Bool", "k": "node", "alts": ["Bool"]}, {"n": "p10", "vt": "Int", "k": "raw1", "alts": ["Int"]}, {"n": "p11", "vt": "Bool", "k": "node", "alts": ["Bool"]}], "variadic": true, "top": false, "n": 129, "cat": "Lógica", "desc": "Y / O (and / or)."}, "NewVector3": {"kind": "expr", "ret": "Vector3", "bodies": -1, "hasValues": true, "params": [{"n": "x", "vt": "Int", "k": "node", "alts": ["Int", "Float", "any"]}, {"n": "y", "vt": "Float", "k": "node", "alts": ["Float", "Int", "any"]}, {"n": "z", "vt": "Int", "k": "node", "alts": ["Int", "Float", "any"]}], "variadic": false, "top": false, "n": 31, "cat": "Vectores", "desc": "Crea Vector3."}, "SetEntityProperty": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "entidad", "vt": "any", "k": "node", "alts": ["any", "HudWidget", "TweenTipsHud", "HudImageWidget", "CustomHud", "SkeletonPart"]}, {"n": "clase", "vt": "String", "k": "rawstr", "alts": ["String"]}, {"n": "propiedad", "vt": "Property", "k": "rawstr", "alts": ["Property"]}, {"n": "sub", "vt": "Int", "k": "rawint", "alts": ["Int"]}, {"n": "valor", "vt": "String", "k": "node", "alts": ["String", "any", "Vector3", "Int", "Bool", "Vector2"]}], "variadic": false, "top": false, "n": 652, "cat": "Entidades", "desc": "Establece una propiedad: set(e,\"Clase\",\"Prop\",valor)."}, "Negate": {"kind": "expr", "ret": "Int", "bodies": -1, "hasValues": true, "params": [{"n": "valor", "vt": "Int", "k": "node", "alts": ["Int", "Float"]}], "variadic": false, "top": false, "n": 21, "cat": "Matemática", "desc": "Cambia el signo (-x)."}, "DefFuncWithReturn": {"kind": "def", "ret": null, "bodies": 2, "hasValues": true, "params": [{"n": "p1", "vt": "any", "k": "obj:funcName,id,returnType,paramDefines", "alts": ["any"]}], "variadic": false, "top": true, "n": 40, "cat": "Funciones", "desc": "Fn con retorno."}, "IsNil": {"kind": "expr", "ret": "Bool", "bodies": -1, "hasValues": true, "params": [{"n": "valor", "vt": "any", "k": "node", "alts": ["any", "String"]}], "variadic": false, "top": false, "n": 29, "cat": "Entidades", "desc": "¿Es nulo?"}, "ConstString": {"kind": "expr", "ret": "String", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "String", "k": "rawstr", "alts": ["String"]}], "variadic": false, "top": false, "n": 1501, "cat": "Valores", "desc": "Texto literal."}, "EmptyList": {"kind": "expr", "ret": "List", "bodies": -1, "hasValues": true, "params": [{"n": "tipo", "vt": "List", "k": "empty", "alts": ["List", "ListT_any"]}], "variadic": false, "top": false, "n": 36, "cat": "Listas", "desc": "Lista vacía."}, "ForEach": {"kind": "control", "ret": null, "bodies": 2, "hasValues": true, "params": [{"n": "variable1", "vt": "String", "k": "outvar", "alts": ["String"]}, {"n": "variable2", "vt": "String", "k": "outvar", "alts": ["String"]}, {"n": "lista", "vt": "List", "k": "node", "alts": ["List", "ListT_any", "ListT_PlayerSkillID", "ListT_Entity"]}], "variadic": false, "top": false, "n": 33, "cat": "Control", "desc": "Para cada elemento de una lista."}, "ToString": {"kind": "expr", "ret": "String", "bodies": -1, "hasValues": true, "params": [{"n": "valor", "vt": "Int", "k": "node", "alts": ["Int", "Float", "PlayerSkillID", "any"]}], "variadic": false, "top": false, "n": 20, "cat": "Texto", "desc": "Convierte a texto."}, "ArrayElementByIndex": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "lista", "vt": "List", "k": "node", "alts": ["List", "ListT_Entity", "ListT_any", "ListT_String", "any", "ListT_PlayerSkillID"]}, {"n": "índice", "vt": "Int", "k": "node", "alts": ["Int", "any"]}], "variadic": false, "top": false, "n": 392, "cat": "Listas", "desc": "Elemento por índice (desde 0)."}, "GetPlayerSkills": {"kind": "expr", "ret": "List", "bodies": -1, "hasValues": true, "params": [{"n": "jugador", "vt": "any", "k": "node", "alts": ["any"]}], "variadic": false, "top": false, "n": 4, "cat": "Jugador", "desc": "Habilidades."}, "String2Int": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String", "any"]}, {"n": "ok", "vt": "String", "k": "outvar", "alts": ["String"]}, {"n": "valor", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": false, "n": 32, "cat": "Texto", "desc": "Texto a entero (salidas: ok, valor)."}, "ListAppend": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "lista", "vt": "List", "k": "node", "alts": ["List", "ListT_any", "any"]}, {"n": "valor", "vt": "String", "k": "node", "alts": ["String", "Int", "any", "HudWidget", "Color", "Float"]}], "variadic": false, "top": false, "n": 724, "cat": "Listas", "desc": "Añade al final."}, "Not": {"kind": "expr", "ret": "Bool", "bodies": -1, "hasValues": true, "params": [{"n": "valor", "vt": "Bool", "k": "node", "alts": ["Bool", "any"]}], "variadic": false, "top": false, "n": 205, "cat": "Lógica", "desc": "Negación lógica (not)."}, "ListContains": {"kind": "expr", "ret": "Bool", "bodies": -1, "hasValues": true, "params": [{"n": "lista", "vt": "List", "k": "node", "alts": ["List", "any", "ListT_any", "ListT_String"]}, {"n": "valor", "vt": "String", "k": "node", "alts": ["String", "Int", "any", "Player"]}], "variadic": false, "top": false, "n": 27, "cat": "Listas", "desc": "¿Contiene?"}, "SetPlayerSkills": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "jugador", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "lista", "vt": "ListT_any", "k": "node", "alts": ["ListT_any", "any"]}], "variadic": false, "top": false, "n": 3, "cat": "Jugador", "desc": "Cambia habilidades."}, "StrConcat": {"kind": "expr", "ret": "String", "bodies": -1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String", "any", "Int"]}, {"n": "p2", "vt": "String", "k": "node", "alts": ["String", "Int", "any"]}, {"n": "p3", "vt": "String", "k": "node", "alts": ["String", "any", "Int"]}, {"n": "p4", "vt": "String", "k": "node", "alts": ["String", "Int", "any"]}, {"n": "p5", "vt": "String", "k": "node", "alts": ["String", "Int", "any"]}, {"n": "p6", "vt": "any", "k": "node", "alts": ["any", "Int", "String"]}, {"n": "p7", "vt": "String", "k": "node", "alts": ["String", "Int"]}], "variadic": true, "top": false, "n": 149, "cat": "Texto", "desc": "Une textos."}, "ConstVector3": {"kind": "expr", "ret": "Vector3", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "Vector3", "k": "vec3", "alts": ["Vector3"]}], "variadic": false, "top": false, "n": 83, "cat": "Valores", "desc": "Vector (x,y,z) literal: vec3(1,2,3)."}, "Round": {"kind": "expr", "ret": "Int", "bodies": -1, "hasValues": true, "params": [{"n": "valor", "vt": "Float", "k": "node", "alts": ["Float", "Int"]}], "variadic": false, "top": false, "n": 8, "cat": "Matemática", "desc": "Redondea."}, "VectorAdd": {"kind": "expr", "ret": "Vector3", "bodies": -1, "hasValues": true, "params": [{"n": "a", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}, {"n": "b", "vt": "Vector3", "k": "node", "alts": ["Vector3", "any"]}], "variadic": false, "top": false, "n": 7, "cat": "Vectores", "desc": "Suma vectores."}, "VectorDistance": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "a", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}, {"n": "b", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}], "variadic": false, "top": false, "n": 2, "cat": "Vectores", "desc": "Distancia."}, "Clamp": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "valor", "vt": "Float", "k": "node", "alts": ["Float"]}, {"n": "mín", "vt": "Int", "k": "node", "alts": ["Int"]}, {"n": "máx", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 1, "cat": "Matemática", "desc": "Limita un valor entre mín y máx."}, "VectorSetX": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "vector", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}, {"n": "x", "vt": "Int", "k": "node", "alts": ["Int", "Float"]}], "variadic": false, "top": false, "n": 6, "cat": "Vectores", "desc": "Cambia X."}, "VectorSetY": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "vector", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}, {"n": "y", "vt": "Float", "k": "node", "alts": ["Float", "Int", "any"]}], "variadic": false, "top": false, "n": 4, "cat": "Vectores", "desc": "Cambia Y."}, "ConstBool": {"kind": "expr", "ret": "Bool", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "Bool", "k": "rawbool", "alts": ["Bool"]}], "variadic": false, "top": false, "n": 235, "cat": "Valores", "desc": "Verdadero / Falso."}, "GetGlobalEntity": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": false, "params": [], "variadic": false, "top": false, "n": 3, "cat": "Entidades", "desc": "Entidad global del mapa."}, "TryGetWalletIDByEntity": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "p1", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "p2", "vt": "String", "k": "outvar", "alts": ["String"]}, {"n": "p3", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": false, "n": 2, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "CreateInternalHud": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "jugador", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "tipo", "vt": "InternalHudType", "k": "node", "alts": ["InternalHudType"]}, {"n": "hud", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": true, "n": 12, "cat": "HUD", "desc": "Crea un HUD interno del juego."}, "InternalHudType": {"kind": "expr", "ret": "InternalHudType", "bodies": -1, "hasValues": true, "params": [{"n": "tipo", "vt": "InternalHudType", "k": "rawstr", "alts": ["InternalHudType"]}], "variadic": false, "top": false, "n": 12, "cat": "HUD", "desc": "TweenTipsHud, WalletHud, …"}, "GetMoneyEntityByWallet": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "Wallet", "k": "node", "alts": ["Wallet"]}, {"n": "p2", "vt": "MoneyType", "k": "node", "alts": ["MoneyType"]}], "variadic": false, "top": false, "n": 1, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "MoneyType": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "MoneyType", "k": "rawint", "alts": ["MoneyType"]}], "variadic": false, "top": false, "n": 3, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "SetPlayerClothID": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "jugador", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "prenda", "vt": "ClothID", "k": "node", "alts": ["ClothID"]}], "variadic": false, "top": false, "n": 8, "cat": "Jugador", "desc": "Equipa una prenda."}, "GetPlayerClothIDByWardrobeType": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "jugador", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "tipo", "vt": "WardrobeType", "k": "node", "alts": ["WardrobeType"]}], "variadic": false, "top": false, "n": 8, "cat": "Jugador", "desc": "Prenda equipada por tipo."}, "WardrobeType": {"kind": "expr", "ret": "WardrobeType", "bodies": -1, "hasValues": true, "params": [{"n": "tipo", "vt": "WardrobeType", "k": "raw1", "alts": ["WardrobeType"]}], "variadic": false, "top": false, "n": 8, "cat": "Jugador", "desc": "Tipo de prenda (número)."}, "OnAwake": {"kind": "event", "ret": null, "bodies": 1, "hasValues": false, "params": [], "variadic": false, "top": true, "n": 35, "cat": "Eventos", "desc": "Al iniciar."}, "AllTeams": {"kind": "expr", "ret": "List", "bodies": -1, "hasValues": false, "params": [], "variadic": false, "top": false, "n": 2, "cat": "Jugador", "desc": "Todos los equipos."}, "SetActualAttackAbleEntity": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "p1", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "p2", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "p3", "vt": "AttackableOption", "k": "node", "alts": ["AttackableOption"]}], "variadic": false, "top": false, "n": 8, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "AttackableOption": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "AttackableOption", "k": "raw1", "alts": ["AttackableOption"]}], "variadic": false, "top": false, "n": 8, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "ListIndexOf": {"kind": "expr", "ret": "Int", "bodies": -1, "hasValues": true, "params": [{"n": "lista", "vt": "List", "k": "node", "alts": ["List", "ListT_any", "ListT_Player"]}, {"n": "valor", "vt": "String", "k": "node", "alts": ["String", "any"]}], "variadic": false, "top": false, "n": 35, "cat": "Listas", "desc": "Índice de un valor (-1 si no está)."}, "WaitForSeconds": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "milisegundos", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 77, "cat": "Control", "desc": "Espera (milisegundos)."}, "RemoveEntity": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "entidad", "vt": "any", "k": "node", "alts": ["any", "CustomHud", "Entity", "ResultBannerHud"]}], "variadic": false, "top": false, "n": 13, "cat": "Entidades", "desc": "Elimina una entidad."}, "As": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "valor", "vt": "Entity", "k": "node", "alts": ["Entity", "any", "String", "HudWidget", "List"]}, {"n": "tipo", "vt": "String", "k": "rawstr", "alts": ["String"]}], "variadic": false, "top": false, "n": 99, "cat": "Entidades", "desc": "Convierte el tipo."}, "CreateCustomHudWidget": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "tipo", "vt": "HudWidgetType", "k": "rawint", "alts": ["HudWidgetType"]}, {"n": "hud", "vt": "CustomHud", "k": "node", "alts": ["CustomHud", "any"]}, {"n": "padre", "vt": "any", "k": "node", "alts": ["any", "HudWidget"]}, {"n": "widget", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": false, "n": 17, "cat": "HUD", "desc": "Crea un widget (1 Imagen · 3 Botón · 4 Input · 6 Scroll · 11 Foto de perfil)."}, "ThisEntity": {"kind": "expr", "ret": "CustomHud", "bodies": -1, "hasValues": false, "params": [], "variadic": false, "top": false, "n": 107, "cat": "Entidades", "desc": "La entidad del script (el HUD)."}, "Vector2Sub": {"kind": "expr", "ret": "Vector2", "bodies": -1, "hasValues": true, "params": [{"n": "a", "vt": "Vector2", "k": "node", "alts": ["Vector2"]}, {"n": "b", "vt": "Vector2", "k": "node", "alts": ["Vector2"]}], "variadic": false, "top": false, "n": 11, "cat": "Vectores", "desc": "Resta Vector2."}, "NewVector2": {"kind": "expr", "ret": "Vector2", "bodies": -1, "hasValues": true, "params": [{"n": "x", "vt": "Int", "k": "node", "alts": ["Int"]}, {"n": "y", "vt": "Int", "k": "node", "alts": ["Int", "Float"]}], "variadic": false, "top": false, "n": 33, "cat": "Vectores", "desc": "Crea Vector2."}, "VectorMul": {"kind": "expr", "ret": "Vector3", "bodies": -1, "hasValues": true, "params": [{"n": "vector", "vt": "Vector3", "k": "node", "alts": ["Vector3", "any"]}, {"n": "escalar", "vt": "Int", "k": "node", "alts": ["Int", "any"]}], "variadic": false, "top": false, "n": 3, "cat": "Vectores", "desc": "Multiplica un vector."}, "StringLower": {"kind": "expr", "ret": "String", "bodies": -1, "hasValues": true, "params": [{"n": "texto", "vt": "any", "k": "node", "alts": ["any"]}], "variadic": false, "top": false, "n": 4, "cat": "Texto", "desc": "Minúsculas."}, "GetServerRegion": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": false, "params": [], "variadic": false, "top": false, "n": 4, "cat": "Tiempo", "desc": "Región del servidor."}, "GetServerTime": {"kind": "expr", "ret": "Int", "bodies": -1, "hasValues": false, "params": [], "variadic": false, "top": false, "n": 7, "cat": "Tiempo", "desc": "Hora del servidor (segundos)."}, "PrintString": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 20, "cat": "Depuración", "desc": "Escribe en el log."}, "RandomInt": {"kind": "expr", "ret": "Int", "bodies": -1, "hasValues": true, "params": [{"n": "mín", "vt": "Int", "k": "node", "alts": ["Int"]}, {"n": "máx", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 18, "cat": "Matemática", "desc": "Entero aleatorio."}, "For": {"kind": "control", "ret": null, "bodies": 2, "hasValues": true, "params": [{"n": "variable", "vt": "String", "k": "outvar", "alts": ["String"]}, {"n": "inicio", "vt": "Int", "k": "node", "alts": ["Int"]}, {"n": "fin", "vt": "Int", "k": "node", "alts": ["Int"]}, {"n": "paso", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 61, "cat": "Control", "desc": "Para: for i in range(a, b, paso)."}, "TypeIs": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "any", "k": "node", "alts": ["any", "Int"]}, {"n": "p2", "vt": "Type", "k": "node", "alts": ["Type"]}], "variadic": false, "top": false, "n": 5, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "GetType": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "Float", "k": "node", "alts": ["Float", "String", "Int"]}], "variadic": false, "top": false, "n": 5, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "PrintWarning": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 3, "cat": "Depuración", "desc": "Escribe una advertencia."}, "ArrayLength": {"kind": "expr", "ret": "Int", "bodies": -1, "hasValues": true, "params": [{"n": "lista", "vt": "List", "k": "node", "alts": ["List", "ListT_any", "ListT_Entity"]}], "variadic": false, "top": false, "n": 75, "cat": "Listas", "desc": "Cantidad de elementos."}, "CreateBasicCamera": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "p1", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": false, "n": 1, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "CreatePlayableLookAt": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "p1", "vt": "BasicCamera", "k": "node", "alts": ["BasicCamera"]}, {"n": "p2", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "p3", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}, {"n": "p4", "vt": "CoordinateType", "k": "node", "alts": ["CoordinateType"]}, {"n": "p5", "vt": "Bool", "k": "node", "alts": ["Bool"]}, {"n": "p6", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": false, "n": 1, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "CoordinateType": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "CoordinateType", "k": "raw1", "alts": ["CoordinateType"]}], "variadic": false, "top": false, "n": 1, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "SwitchNewCamera": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "p1", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "p2", "vt": "any", "k": "node", "alts": ["any", "BasicCamera"]}, {"n": "p3", "vt": "CameraTransitionType", "k": "node", "alts": ["CameraTransitionType"]}, {"n": "p4", "vt": "Int", "k": "node", "alts": ["Int", "Float"]}], "variadic": false, "top": false, "n": 3, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "CameraTransitionType": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "CameraTransitionType", "k": "raw1", "alts": ["CameraTransitionType"]}], "variadic": false, "top": false, "n": 3, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "While": {"kind": "control", "ret": null, "bodies": 2, "hasValues": true, "params": [{"n": "condición", "vt": "Bool", "k": "node", "alts": ["Bool"]}], "variadic": false, "top": false, "n": 39, "cat": "Control", "desc": "Mientras (while)."}, "ProcessCtlBreak": {"kind": "action", "ret": null, "bodies": 1, "hasValues": false, "params": [], "variadic": false, "top": false, "n": 6, "cat": "Control", "desc": "Sale del bucle (break)."}, "ReviveOnNextFrame": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "p1", "vt": "any", "k": "node", "alts": ["any"]}], "variadic": false, "top": false, "n": 1, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "PlayerStateType": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "PlayerStateType", "k": "raw1", "alts": ["PlayerStateType"]}], "variadic": false, "top": false, "n": 1, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "OnUpdate": {"kind": "event", "ret": null, "bodies": 1, "hasValues": false, "params": [], "variadic": false, "top": true, "n": 12, "cat": "Eventos", "desc": "Cada cuadro."}, "SetSkyboxEnv": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "p1", "vt": "SkyboxEnvBaseType", "k": "node", "alts": ["SkyboxEnvBaseType"]}], "variadic": false, "top": false, "n": 6, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "SkyboxEnvBaseType": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "SkyboxEnvBaseType", "k": "rawstr", "alts": ["SkyboxEnvBaseType"]}], "variadic": false, "top": false, "n": 6, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "GenderType": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "GenderType", "k": "raw1", "alts": ["GenderType"]}], "variadic": false, "top": false, "n": 2, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "StrSub": {"kind": "expr", "ret": "String", "bodies": -1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String"]}, {"n": "inicio", "vt": "Int", "k": "node", "alts": ["Int", "any"]}, {"n": "largo", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 42, "cat": "Texto", "desc": "Subcadena."}, "VectorGetZ": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "vector", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}], "variadic": false, "top": false, "n": 2, "cat": "Vectores", "desc": "Z de un Vector3."}, "ColorGet": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "r", "vt": "Int", "k": "node", "alts": ["Int", "any"]}, {"n": "g", "vt": "Int", "k": "node", "alts": ["Int", "any"]}, {"n": "b", "vt": "Int", "k": "node", "alts": ["Int", "any"]}], "variadic": false, "top": false, "n": 12, "cat": "HUD", "desc": "Color desde r,g,b."}, "AllPlayers": {"kind": "expr", "ret": "List", "bodies": -1, "hasValues": false, "params": [], "variadic": false, "top": false, "n": 1, "cat": "Jugador", "desc": "Todos los jugadores."}, "GetParent": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "entidad", "vt": "any", "k": "node", "alts": ["any", "HudWidget"]}], "variadic": false, "top": true, "n": 8, "cat": "Entidades", "desc": "Padre de un widget."}, "SetHudWidgetParent": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "padre", "vt": "HudWidget", "k": "node", "alts": ["HudWidget", "any"]}, {"n": "hijo", "vt": "any", "k": "node", "alts": ["any", "HudWidget"]}], "variadic": false, "top": false, "n": 6, "cat": "HUD", "desc": "Cambia el padre de un widget."}, "SplitString": {"kind": "expr", "ret": "List", "bodies": -1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String", "any"]}, {"n": "separador", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 45, "cat": "Texto", "desc": "Divide un texto en lista."}, "ListRemoveAt": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "lista", "vt": "ListT_any", "k": "node", "alts": ["ListT_any", "any"]}, {"n": "índice", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 5, "cat": "Listas", "desc": "Quita por índice."}, "StringJoin": {"kind": "expr", "ret": "String", "bodies": -1, "hasValues": true, "params": [{"n": "lista", "vt": "ListT_any", "k": "node", "alts": ["ListT_any", "ListT_String"]}, {"n": "separador", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 4, "cat": "Texto", "desc": "Une una lista en texto."}, "StrReplace": {"kind": "expr", "ret": "String", "bodies": -1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String", "any"]}, {"n": "buscar", "vt": "String", "k": "node", "alts": ["String", "any"]}, {"n": "reemplazo", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 74, "cat": "Texto", "desc": "Reemplaza texto."}, "String2Float": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String", "any"]}, {"n": "ok", "vt": "String", "k": "outvar", "alts": ["String"]}, {"n": "valor", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": false, "n": 5, "cat": "Texto", "desc": "Texto a decimal."}, "Floor": {"kind": "expr", "ret": "Int", "bodies": -1, "hasValues": true, "params": [{"n": "valor", "vt": "Float", "k": "node", "alts": ["Float", "Int"]}], "variadic": false, "top": false, "n": 25, "cat": "Matemática", "desc": "Redondea hacia abajo."}, "SetArrayElementByIndex": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "lista", "vt": "ListT_any", "k": "node", "alts": ["ListT_any"]}, {"n": "índice", "vt": "any", "k": "node", "alts": ["any", "Int"]}, {"n": "valor", "vt": "any", "k": "node", "alts": ["any"]}], "variadic": false, "top": false, "n": 2, "cat": "Listas", "desc": "Cambia un elemento."}, "ListReverse": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "lista", "vt": "ListT_any", "k": "node", "alts": ["ListT_any"]}], "variadic": false, "top": false, "n": 1, "cat": "Listas", "desc": "Invierte la lista."}, "CallDataFunc": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "función", "vt": "any", "k": "call", "alts": ["any"]}], "variadic": false, "top": false, "n": 357, "cat": "Funciones", "desc": "Llama a una Fn con retorno."}, "ListClear": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "lista", "vt": "List", "k": "node", "alts": ["List", "ListT_any"]}], "variadic": false, "top": false, "n": 3, "cat": "Listas", "desc": "Vacía la lista."}, "StrLen": {"kind": "expr", "ret": "Int", "bodies": -1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 5, "cat": "Texto", "desc": "Largo del texto."}, "AddTag": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "entidad", "vt": "CustomHud", "k": "node", "alts": ["CustomHud", "any"]}, {"n": "etiqueta", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 5, "cat": "Entidades", "desc": "Añade etiqueta."}, "HasTag": {"kind": "expr", "ret": "Bool", "bodies": -1, "hasValues": true, "params": [{"n": "entidad", "vt": "CustomHud", "k": "node", "alts": ["CustomHud", "any"]}, {"n": "etiqueta", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 11, "cat": "Entidades", "desc": "¿Tiene etiqueta?"}, "NotifyShowTips": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "jugador", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "texto", "vt": "String", "k": "node", "alts": ["String"]}, {"n": "color", "vt": "Color", "k": "node", "alts": ["Color"]}, {"n": "tiempo", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 12, "cat": "HUD", "desc": "Muestra un aviso."}, "ColorGetter": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "rgba", "vt": "Int", "k": "rawint", "alts": ["Int"]}], "variadic": false, "top": false, "n": 64, "cat": "HUD", "desc": "Color desde entero RRGGBBAA."}, "ListRemove": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "lista", "vt": "List", "k": "node", "alts": ["List", "any", "ListT_any"]}, {"n": "valor", "vt": "Int", "k": "node", "alts": ["Int", "any", "String"]}], "variadic": false, "top": false, "n": 8, "cat": "Listas", "desc": "Quita un elemento."}, "AddComment": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 1, "cat": "Depuración", "desc": "Comentario visual."}, "GetSelfGraphProperty": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "variable", "vt": "any", "k": "rawstr", "alts": ["any"]}], "variadic": false, "top": false, "n": 228, "cat": "Variables", "desc": "Lee una variable del grafo (@nombre)."}, "StringStrip": {"kind": "expr", "ret": "String", "bodies": -1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 10, "cat": "Texto", "desc": "Quita espacios en los extremos."}, "StrFind": {"kind": "expr", "ret": "Int", "bodies": -1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String"]}, {"n": "buscar", "vt": "String", "k": "node", "alts": ["String"]}, {"n": "desde", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 19, "cat": "Texto", "desc": "Posición de un texto dentro de otro (-1 si no está)."}, "CreateMapIconEntity": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "p1", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "p2", "vt": "IconType", "k": "node", "alts": ["IconType"]}, {"n": "p3", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": false, "n": 1, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "IconType": {"kind": "expr", "ret": "IconType", "bodies": -1, "hasValues": true, "params": [{"n": "sprite", "vt": "IconType", "k": "rawstr", "alts": ["IconType"]}], "variadic": false, "top": false, "n": 24, "cat": "HUD", "desc": "Sprite de icono (nombre o *id)."}, "Exponentiation": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "base", "vt": "Int", "k": "node", "alts": ["Int"]}, {"n": "exponente", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 6, "cat": "Matemática", "desc": "Potencia."}, "ProcessCtlReturnVoid": {"kind": "action", "ret": null, "bodies": 1, "hasValues": false, "params": [], "variadic": false, "top": false, "n": 6, "cat": "Control", "desc": "Termina la función sin valor (return)."}, "WaitForNextFrame": {"kind": "action", "ret": null, "bodies": 1, "hasValues": false, "params": [], "variadic": false, "top": false, "n": 27, "cat": "Control", "desc": "Espera al siguiente cuadro."}, "StringUpper": {"kind": "expr", "ret": "String", "bodies": -1, "hasValues": true, "params": [{"n": "texto", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 3, "cat": "Texto", "desc": "Mayúsculas."}, "TimestampFormatStyle": {"kind": "expr", "ret": "TimestampFormatStyle", "bodies": -1, "hasValues": true, "params": [{"n": "estilo", "vt": "TimestampFormatStyle", "k": "raw1", "alts": ["TimestampFormatStyle"]}], "variadic": false, "top": false, "n": 9, "cat": "Tiempo", "desc": "Estilo de fecha."}, "CallActionFunc": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "función", "vt": "any", "k": "call", "alts": ["any"]}], "variadic": false, "top": true, "n": 311, "cat": "Funciones", "desc": "Llama a una Fn sin retorno."}, "FontType": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "FontType", "k": "rawstr", "alts": ["FontType"]}], "variadic": false, "top": false, "n": 1, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "GetChildren": {"kind": "expr", "ret": "List", "bodies": -1, "hasValues": true, "params": [{"n": "entidad", "vt": "any", "k": "node", "alts": ["any", "Entity", "HudWidget"]}], "variadic": false, "top": false, "n": 101, "cat": "Entidades", "desc": "Hijos de un widget."}, "GetEntityOwner": {"kind": "expr", "ret": "Player", "bodies": -1, "hasValues": true, "params": [{"n": "entidad", "vt": "CustomHud", "k": "node", "alts": ["CustomHud", "any"]}], "variadic": false, "top": false, "n": 30, "cat": "Entidades", "desc": "Dueño (jugador) de un HUD."}, "NewWalletForEntity": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "p1", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "p2", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "p3", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": false, "n": 1, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "IncreaseMoneyForWallet": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "p1", "vt": "Wallet", "k": "node", "alts": ["Wallet"]}, {"n": "p2", "vt": "MoneyType", "k": "node", "alts": ["MoneyType"]}, {"n": "p3", "vt": "any", "k": "node", "alts": ["any"]}], "variadic": false, "top": false, "n": 2, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "CreateSoundEntityV3": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "jugador", "vt": "Player", "k": "node", "alts": ["Player", "any"]}, {"n": "audio", "vt": "any", "k": "node", "alts": ["any", "AudioType"]}, {"n": "bucle", "vt": "AnimationOverrideLoopType", "k": "node", "alts": ["AnimationOverrideLoopType"]}, {"n": "activo", "vt": "Bool", "k": "node", "alts": ["Bool"]}, {"n": "sonido", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": false, "n": 3, "cat": "Sonido y cámara", "desc": "Crea un sonido."}, "AudioType": {"kind": "expr", "ret": "AudioType", "bodies": -1, "hasValues": true, "params": [{"n": "audio", "vt": "AudioType", "k": "rawstr", "alts": ["AudioType"]}], "variadic": false, "top": false, "n": 1, "cat": "Sonido y cámara", "desc": "Sonido por nombre."}, "AnimationOverrideLoopType": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "p1", "vt": "AnimationOverrideLoopType", "k": "rawint", "alts": ["AnimationOverrideLoopType"]}], "variadic": false, "top": false, "n": 3, "cat": "Otros", "desc": "Bloque detectado en tus plantillas."}, "GetWidgetFromCustomHudByString": {"kind": "expr", "ret": "HudWidget", "bodies": -1, "hasValues": true, "params": [{"n": "jugador", "vt": "Player", "k": "node", "alts": ["Player"]}, {"n": "hud", "vt": "CustomHud", "k": "node", "alts": ["CustomHud", "any"]}, {"n": "ruta", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 10, "cat": "HUD", "desc": "Widget por ruta \"Box/…\"."}, "OnPressHudButton": {"kind": "event", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "widget", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "jugador", "vt": "any", "k": "outvar", "alts": ["any"]}], "variadic": false, "top": true, "n": 54, "cat": "Eventos", "desc": "Al pulsar un botón del HUD."}, "GetWidgetFromCustomHud": {"kind": "expr", "ret": "HudWidget", "bodies": -1, "hasValues": true, "params": [{"n": "hud", "vt": "CustomHud", "k": "node", "alts": ["CustomHud"]}, {"n": "a", "vt": "Int", "k": "rawint", "alts": ["Int"]}, {"n": "b", "vt": "Int", "k": "rawint", "alts": ["Int"]}], "variadic": false, "top": false, "n": 24, "cat": "HUD", "desc": "Widget por id."}, "RemoveTag": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "entidad", "vt": "CustomHud", "k": "node", "alts": ["CustomHud"]}, {"n": "etiqueta", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 4, "cat": "Entidades", "desc": "Quita etiqueta."}, "Vector2GetX": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "vector", "vt": "Vector2", "k": "node", "alts": ["Vector2"]}], "variadic": false, "top": false, "n": 4, "cat": "Vectores", "desc": "X de un Vector2."}, "Vector2GetY": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "vector", "vt": "Vector2", "k": "node", "alts": ["Vector2", "Vector3"]}], "variadic": false, "top": false, "n": 6, "cat": "Vectores", "desc": "Y de un Vector2."}, "CloneEntity": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "entidad", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "copia", "vt": "String", "k": "outvar", "alts": ["String"]}], "variadic": false, "top": false, "n": 14, "cat": "Entidades", "desc": "Clona una entidad (salida: copia)."}, "Vector2ToVector3": {"kind": "expr", "ret": "Vector3", "bodies": -1, "hasValues": true, "params": [{"n": "vector", "vt": "Vector2", "k": "node", "alts": ["Vector2"]}], "variadic": false, "top": false, "n": 4, "cat": "Vectores", "desc": "Vector2 a Vector3."}, "SetSelfGraphProperty": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "variable", "vt": "any", "k": "rawstr", "alts": ["any"]}, {"n": "operador", "vt": "Int", "k": "rawint", "alts": ["Int"]}, {"n": "valor", "vt": "Bool", "k": "node", "alts": ["Bool", "Int", "Float", "String", "List"]}], "variadic": false, "top": false, "n": 79, "cat": "Variables", "desc": "Asigna a variable de grafo: @x = v."}, "LerpVector3": {"kind": "expr", "ret": "Vector3", "bodies": -1, "hasValues": true, "params": [{"n": "a", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}, {"n": "b", "vt": "Vector3", "k": "node", "alts": ["Vector3"]}, {"n": "t", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 2, "cat": "Vectores", "desc": "Interpolación lineal."}, "Abs": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "valor", "vt": "Float", "k": "node", "alts": ["Float", "Int"]}], "variadic": false, "top": false, "n": 5, "cat": "Matemática", "desc": "Valor absoluto."}, "Sin": {"kind": "expr", "ret": "Float", "bodies": -1, "hasValues": true, "params": [{"n": "ángulo", "vt": "Int", "k": "node", "alts": ["Int"]}], "variadic": false, "top": false, "n": 2, "cat": "Matemática", "desc": "Seno."}, "OnReleaseHudButton": {"kind": "event", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "widget", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "jugador", "vt": "any", "k": "outvar", "alts": ["any"]}], "variadic": false, "top": true, "n": 2, "cat": "Eventos", "desc": "Al soltar un botón."}, "FilterEntities": {"kind": "expr", "ret": "List", "bodies": -1, "hasValues": true, "params": [{"n": "tipo", "vt": "TypeEnum", "k": "node", "alts": ["TypeEnum"]}, {"n": "a", "vt": "any", "k": "empty", "alts": ["any"]}, {"n": "b", "vt": "any", "k": "empty", "alts": ["any"]}], "variadic": false, "top": false, "n": 2, "cat": "Entidades", "desc": "Busca entidades por tipo (TypeEnum)."}, "TypeEnum": {"kind": "expr", "ret": "TypeEnum", "bodies": -1, "hasValues": true, "params": [{"n": "tipo", "vt": "TypeEnum", "k": "rawstr", "alts": ["TypeEnum"]}], "variadic": false, "top": false, "n": 2, "cat": "Entidades", "desc": "Tipo de entidad: \"CustomHud\"."}, "GetChildByName": {"kind": "expr", "ret": "any", "bodies": -1, "hasValues": true, "params": [{"n": "entidad", "vt": "any", "k": "node", "alts": ["any"]}, {"n": "nombre", "vt": "String", "k": "node", "alts": ["String"]}], "variadic": false, "top": false, "n": 12, "cat": "Entidades", "desc": "Hijo por nombre."}, "UserCustomEvent": {"kind": "event", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "evento", "vt": "any", "k": "node", "alts": ["any"]}], "variadic": false, "top": true, "n": 2, "cat": "Eventos", "desc": "Al recibir un evento personalizado."}, "DispatchUserCustomEvent": {"kind": "action", "ret": null, "bodies": 1, "hasValues": true, "params": [{"n": "destino", "vt": "any", "k": "empty", "alts": ["any"]}, {"n": "evento", "vt": "any", "k": "call", "alts": ["any"]}], "variadic": false, "top": true, "n": 2, "cat": "Eventos", "desc": "Envía un evento personalizado."}};
CTS.PROPS=[{"c": "BasicCamera", "p": "BasicCamera.Position", "tags": ["Vector3"], "n": 1}, {"c": "CameraConfig", "p": "CameraConfig.CameraType", "tags": ["", "any"], "n": 2}, {"c": "CameraConfig", "p": "CameraConfig.Offset", "tags": ["Vector3"], "n": 1}, {"c": "CustomHud", "p": "CustomHud.Depth", "tags": ["Int"], "n": 9}, {"c": "CustomHud", "p": "CustomHud.OpenState", "tags": ["Bool"], "n": 2}, {"c": "CustomHud", "p": "Entity.EntityName", "tags": ["", "String"], "n": 6}, {"c": "Global", "p": "Global.CHAT", "tags": [""], "n": 2}, {"c": "Global", "p": "Global.SkyboxEnv", "tags": [""], "n": 1}, {"c": "HeartbeatEffectHud", "p": "HeartbeatEffectHud.Color", "tags": ["any"], "n": 1}, {"c": "HeartbeatEffectHud", "p": "HeartbeatEffectHud.OpenState", "tags": ["Bool"], "n": 1}, {"c": "HeartbeatEffectHud", "p": "HeartbeatEffectHud.PlaySpeed", "tags": ["Float"], "n": 1}, {"c": "HudButtonWidget", "p": "Entity.EntityName", "tags": ["", "String"], "n": 3}, {"c": "HudButtonWidget", "p": "HudButtonWidget.Alpha", "tags": ["Int", "Float"], "n": 5}, {"c": "HudButtonWidget", "p": "HudButtonWidget.AnchorPosition", "tags": [""], "n": 1}, {"c": "HudButtonWidget", "p": "HudButtonWidget.Color", "tags": ["any"], "n": 2}, {"c": "HudButtonWidget", "p": "HudButtonWidget.Height", "tags": [""], "n": 1}, {"c": "HudButtonWidget", "p": "HudButtonWidget.SpriteName", "tags": ["IconType", "SpriteID"], "n": 14}, {"c": "HudButtonWidget", "p": "HudButtonWidget.Width", "tags": [""], "n": 1}, {"c": "HudButtonWidget", "p": "HudWidget.ActiveSelf", "tags": ["Bool"], "n": 10}, {"c": "HudButtonWidget", "p": "HudWidget.AnchorPosition", "tags": ["Vector3", ""], "n": 12}, {"c": "HudButtonWidget", "p": "HudWidget.Angle", "tags": ["Int"], "n": 2}, {"c": "HudButtonWidget", "p": "HudWidget.Size", "tags": ["Vector2"], "n": 1}, {"c": "HudEmptyWidget", "p": "Entity.EntityName", "tags": [""], "n": 6}, {"c": "HudEmptyWidget", "p": "HudEmptyWidget.AnchorPosition", "tags": ["Vector3", ""], "n": 4}, {"c": "HudEmptyWidget", "p": "HudWidget.ActiveSelf", "tags": ["Bool", ""], "n": 20}, {"c": "HudEmptyWidget", "p": "HudWidget.AnchorPosition", "tags": ["", "Vector3"], "n": 58}, {"c": "HudEmptyWidget", "p": "HudWidget.Angle", "tags": ["Int"], "n": 2}, {"c": "HudEmptyWidget", "p": "HudWidget.Size", "tags": [""], "n": 4}, {"c": "HudImageWidget", "p": "HudImageWidget.AnchorPosition", "tags": ["Vector3", ""], "n": 4}, {"c": "HudImageWidget", "p": "HudImageWidget.Color", "tags": ["any", "Color"], "n": 87}, {"c": "HudImageWidget", "p": "HudImageWidget.Gradient", "tags": ["Int", "any"], "n": 4}, {"c": "HudImageWidget", "p": "HudImageWidget.GradientBottom", "tags": ["any"], "n": 4}, {"c": "HudImageWidget", "p": "HudImageWidget.GradientBottomAlpha", "tags": ["Float"], "n": 4}, {"c": "HudImageWidget", "p": "HudImageWidget.GradientTop", "tags": ["any"], "n": 4}, {"c": "HudImageWidget", "p": "HudImageWidget.GradientTopAlpha", "tags": ["Float"], "n": 4}, {"c": "HudImageWidget", "p": "HudImageWidget.Height", "tags": ["", "Int"], "n": 6}, {"c": "HudImageWidget", "p": "HudImageWidget.SpriteName", "tags": ["SpriteID", "", "IconType"], "n": 14}, {"c": "HudImageWidget", "p": "HudImageWidget.Width", "tags": ["", "Int"], "n": 6}, {"c": "HudImageWidget", "p": "HudWidget.ActiveSelf", "tags": ["Bool", ""], "n": 56}, {"c": "HudImageWidget", "p": "HudWidget.AnchorPosition", "tags": ["Vector3", ""], "n": 47}, {"c": "HudImageWidget", "p": "HudWidget.Angle", "tags": ["Int"], "n": 2}, {"c": "HudImageWidget", "p": "HudWidget.Size", "tags": ["", "Vector2"], "n": 20}, {"c": "HudInputWidget", "p": "HudInputWidget.ActiveText", "tags": ["String", "", "any"], "n": 38}, {"c": "HudInputWidget", "p": "HudInputWidget.Alignment", "tags": ["Int"], "n": 7}, {"c": "HudInputWidget", "p": "HudInputWidget.AlignmentVertical", "tags": ["Int"], "n": 7}, {"c": "HudInputWidget", "p": "HudInputWidget.DefaultText", "tags": ["String"], "n": 21}, {"c": "HudInputWidget", "p": "HudInputWidget.FontSize", "tags": ["Int"], "n": 7}, {"c": "HudInputWidget", "p": "HudInputWidget.LabelColor", "tags": ["any", "Color"], "n": 9}, {"c": "HudInputWidget", "p": "HudInputWidget.MaxLength", "tags": ["Int"], "n": 7}, {"c": "HudInputWidget", "p": "HudInputWidget.NormalColor", "tags": ["any"], "n": 7}, {"c": "HudInputWidget", "p": "HudWidget.Size", "tags": ["Vector2"], "n": 7}, {"c": "HudLabelWidget", "p": "HudLabelWidget.Alignment", "tags": ["Int"], "n": 11}, {"c": "HudLabelWidget", "p": "HudLabelWidget.Color", "tags": ["Color"], "n": 2}, {"c": "HudLabelWidget", "p": "HudLabelWidget.FontType", "tags": ["any"], "n": 5}, {"c": "HudLabelWidget", "p": "HudLabelWidget.Text", "tags": ["String", "", "SpriteID"], "n": 97}, {"c": "HudLabelWidget", "p": "HudWidget.ActiveSelf", "tags": ["Bool", ""], "n": 16}, {"c": "HudLabelWidget", "p": "HudWidget.AnchorPosition", "tags": ["", "Vector3"], "n": 9}, {"c": "HudProfileInfo", "p": "HudProfileInfo.AccountID", "tags": ["any"], "n": 2}, {"c": "HudProfileInfo", "p": "HudProfileInfo.AnchorPosition", "tags": ["Vector3", "", "any"], "n": 6}, {"c": "HudProfileInfo", "p": "HudProfileInfo.Scale", "tags": ["Vector3"], "n": 2}, {"c": "HudScrollView", "p": "HudScrollView.AnchorPosition", "tags": ["Vector3"], "n": 5}, {"c": "HudScrollView", "p": "HudScrollView.CancelDragIfFits", "tags": ["Bool"], "n": 5}, {"c": "HudScrollView", "p": "HudScrollView.ContentOrigin", "tags": ["Int"], "n": 1}, {"c": "HudScrollView", "p": "HudScrollView.DragEffect", "tags": ["Int"], "n": 5}, {"c": "HudScrollView", "p": "HudScrollView.HorizontalBar", "tags": ["Int"], "n": 5}, {"c": "HudScrollView", "p": "HudScrollView.MomentumAmount", "tags": ["Int"], "n": 5}, {"c": "HudScrollView", "p": "HudScrollView.RestrictWithinPanel", "tags": ["Bool"], "n": 5}, {"c": "HudScrollView", "p": "HudScrollView.ScrollDirection", "tags": ["Int"], "n": 5}, {"c": "HudScrollView", "p": "HudScrollView.SmoothDragStart", "tags": ["Bool"], "n": 5}, {"c": "HudScrollView", "p": "HudScrollView.VerticalBar", "tags": ["Int"], "n": 5}, {"c": "HudScrollView", "p": "HudWidget.Size", "tags": ["Vector2", "Vector3"], "n": 5}, {"c": "MiniMapIcon", "p": "MiniMapIcon.FollowTarget", "tags": ["any"], "n": 1}, {"c": "MiniMapIcon", "p": "MiniMapIcon.IconPath", "tags": ["any"], "n": 1}, {"c": "MiniMapIcon", "p": "MiniMapIcon.Offset", "tags": ["Vector3"], "n": 1}, {"c": "Player", "p": "Player.AnimationControllerResUUID", "tags": ["AnimationCtrlID"], "n": 1}, {"c": "Player", "p": "Player.Bones", "tags": ["", "Property"], "n": 11}, {"c": "Player", "p": "Player.CurrentCameraConfig", "tags": ["", "any"], "n": 7}, {"c": "Player", "p": "Player.DirectPositionVec3", "tags": [""], "n": 4}, {"c": "Player", "p": "Player.HP", "tags": [""], "n": 1}, {"c": "Player", "p": "Player.HPMAX", "tags": [""], "n": 1}, {"c": "Player", "p": "Player.HostTeamEntity", "tags": [""], "n": 1}, {"c": "Player", "p": "Player.ID", "tags": ["", "SpriteID"], "n": 4}, {"c": "Player", "p": "Player.Name", "tags": ["", "String"], "n": 4}, {"c": "Player", "p": "Player.NickName", "tags": [""], "n": 3}, {"c": "Player", "p": "Player.OBB", "tags": [""], "n": 2}, {"c": "Player", "p": "Player.Sound_ID", "tags": ["", "String"], "n": 4}, {"c": "Player", "p": "Player.State", "tags": [""], "n": 1}, {"c": "Player", "p": "Player.TagsList", "tags": [""], "n": 2}, {"c": "Player", "p": "Player.UserUID", "tags": [""], "n": 5}, {"c": "PlayerHeadHud", "p": "PlayerHeadHud.BackGrColor", "tags": ["Color"], "n": 1}, {"c": "PlayerHeadHud", "p": "PlayerHeadHud.CurrentHp", "tags": ["Int"], "n": 1}, {"c": "PlayerHeadHud", "p": "PlayerHeadHud.FollowTarget", "tags": ["SkeletonPart"], "n": 1}, {"c": "PlayerHeadHud", "p": "PlayerHeadHud.Level", "tags": ["Int"], "n": 1}, {"c": "PlayerHeadHud", "p": "PlayerHeadHud.MainColor", "tags": ["Color"], "n": 1}, {"c": "PlayerHeadHud", "p": "PlayerHeadHud.Offset", "tags": ["Vector3"], "n": 1}, {"c": "PlayerHeadHud", "p": "PlayerHeadHud.PlayerName", "tags": ["String"], "n": 1}, {"c": "PlayerHeadHud", "p": "PlayerHeadHud.TotalHp", "tags": ["Int"], "n": 1}, {"c": "ResultBannerHud", "p": "ResultBannerHud.Result", "tags": ["Int"], "n": 1}, {"c": "Skeleton", "p": "Skeleton.Body", "tags": [""], "n": 1}, {"c": "Skeleton", "p": "Skeleton.Head", "tags": [""], "n": 1}, {"c": "Skeleton", "p": "Skeleton.LeftArm", "tags": [""], "n": 1}, {"c": "Skeleton", "p": "Skeleton.LeftFoot", "tags": [""], "n": 1}, {"c": "Skeleton", "p": "Skeleton.LeftHand", "tags": [""], "n": 1}, {"c": "Skeleton", "p": "Skeleton.LeftLeg", "tags": [""], "n": 1}, {"c": "Skeleton", "p": "Skeleton.RightArm", "tags": [""], "n": 1}, {"c": "Skeleton", "p": "Skeleton.RightFoot", "tags": [""], "n": 1}, {"c": "Skeleton", "p": "Skeleton.RightHand", "tags": [""], "n": 1}, {"c": "Skeleton", "p": "Skeleton.RightLeg", "tags": [""], "n": 1}, {"c": "SkeletonPart", "p": "SkeletonPart.BoneScale", "tags": ["Vector3"], "n": 11}, {"c": "SkyboxEnv", "p": "SkyboxEnv.BaseSkyEnvRes", "tags": ["any"], "n": 1}, {"c": "Team", "p": "Team.AllPlayers", "tags": [""], "n": 3}, {"c": "TextEntity", "p": "TextEntity.TextKey", "tags": ["String"], "n": 7}, {"c": "TweenTipsHud", "p": "TweenTipsHud.Description", "tags": ["String"], "n": 7}, {"c": "TweenTipsHud", "p": "TweenTipsHud.EventTipsType", "tags": ["Int"], "n": 7}, {"c": "TweenTipsHud", "p": "TweenTipsHud.LocSwitch", "tags": ["Bool"], "n": 7}, {"c": "TweenTipsHud", "p": "TweenTipsHud.Params", "tags": ["ListT_any", "any"], "n": 7}, {"c": "WalletHud", "p": "WalletHud.BindMoneyEntity", "tags": ["Money"], "n": 1}];
CTS.ENUMS={"InternalHudType": ["TweenTipsHud", "WalletHud", "ResultBannerHud", "PlayerHeadHud", "DirectionRulerHud", "HeartbeatEffectHud"], "SkyboxEnvBaseType": ["UGC_SKYENV_EVE", "UGC_SKYENV_SNOW", "UGC_SKYENV_COLORFULSKY", "UGC_SKYENV_DAY", "UGC_SKYENV_NIGHT"], "IconType": ["UI_TakePhoto_bg_Name_02", "T_34_M_WS_ICON_CIRCULAR", "T_34_M_WS_ICON_SETUP", "UI_TakePhoto_bg_Name_01", "*102000007", "T_34_M_WS_ICON_TROPHY", "T_34_M_WS_ICON_HEXAGON"], "FontType": ["UIFONT_LATIN_BOLD"], "AudioType": ["SOUND_MYSTERY_BOX_PURCHASE"], "TypeEnum": ["CustomHud"]};
})(typeof window!=="undefined"?window:globalThis);

/* ===== analizador del lenguaje (estilo Python) ===== */
(function(G){
const CTS=G.CTS=G.CTS||{};
const KW=new Set(['fn','var','if','elif','else','while','for','foreach','in','range','return','break','on','start','graphvar','and','or','not','as','true','false','null','True','False','None','dispatch','pass','disabled','extern']);
class SrcError extends Error{constructor(msg,line,col){super(msg);this.line=line||1;this.col=col||1}}
function lexLine(text,ln){
  const toks=[];let i=0;const n=text.length;
  const idStart=/[\p{L}_]/u,idPart=/[\p{L}\p{N}_]/u;
  while(i<n){
    const c=text[i];
    if(c===' '||c==='\t'){i++;continue}
    if(c==='#')break;
    const col=i+1;
    if(/[0-9]/.test(c)||(c==='.'&&/[0-9]/.test(text[i+1]||''))){
      let j=i;while(j<n&&/[0-9]/.test(text[j]))j++;let isInt=true;
      if(text[j]==='.'&&/[0-9]/.test(text[j+1]||'')){isInt=false;j++;while(j<n&&/[0-9]/.test(text[j]))j++}
      if((text[j]==='e'||text[j]==='E')&&/[0-9+-]/.test(text[j+1]||'')){isInt=false;j++;if(text[j]==='+'||text[j]==='-')j++;while(j<n&&/[0-9]/.test(text[j]))j++}
      toks.push({t:'num',v:text.slice(i,j),isInt,ln,col});i=j;continue}
    if(c==='"'||c==="'"){
      let j=i+1,s='';
      while(j<n&&text[j]!==c){if(text[j]==='\\'&&j+1<n){const e=text[j+1];s+=e==='n'?'\n':e==='t'?'\t':e;j+=2}else s+=text[j++]}
      if(j>=n)throw new SrcError('Texto sin cerrar (falta '+c+')',ln,col);
      toks.push({t:'str',v:s,ln,col});i=j+1;continue}
    if(c==='`'){const j=text.indexOf('`',i+1);if(j<0)throw new SrcError('Nombre entre `` sin cerrar',ln,col);toks.push({t:'id',v:text.slice(i+1,j),q:true,ln,col});i=j+1;continue}
    if(idStart.test(c)){let j=i+1;while(j<n&&idPart.test(text[j]))j++;const w=text.slice(i,j);toks.push({t:KW.has(w)?'kw':'id',v:w,ln,col});i=j;continue}
    const two=text.slice(i,i+2);
    if(['==','!=','<=','>=','+=','-=','*=','/=','->','**'].includes(two)){toks.push({t:'op',v:two,ln,col});i+=2;continue}
    if('+-*/%<>=()[],:.@'.includes(c)){toks.push({t:'op',v:c,ln,col});i++;continue}
    throw new SrcError('Carácter no válido: «'+c+'»',ln,col);
  }
  return toks;
}
/* líneas lógicas (paréntesis abiertos continúan en la siguiente línea) con sangría */
function logicalLines(src){
  const raw=src.replace(/\r\n?/g,'\n').split('\n');const out=[];let i=0;
  while(i<raw.length){
    let text=raw[i],ln=i+1;
    if(!text.trim()||text.trim().startsWith('#')){i++;continue}
    let indent=0;const m=/^[ \t]*/.exec(text)[0];for(const ch of m)indent+=ch==='\t'?4:1;
    let toks=lexLine(text,ln);
    const depth=ts=>{let d=0;for(const t of ts)if(t.t==='op'){if('(['.includes(t.v))d++;else if(')]'.includes(t.v))d--}return d};
    let d=depth(toks);
    while(d>0&&i+1<raw.length){i++;toks=toks.concat(lexLine(raw[i],i+1));d=depth(toks)}
    if(d>0)throw new SrcError('Paréntesis o corchete sin cerrar',ln,1);
    if(d<0)throw new SrcError('Paréntesis o corchete de más',ln,1);
    out.push({indent,toks,ln});i++;
  }
  return out;
}
class P{
  constructor(toks,ln){this.t=toks;this.p=0;this.ln=ln}
  peek(o=0){return this.t[this.p+o]}
  eof(){return this.p>=this.t.length}
  isOp(v,o=0){const x=this.peek(o);return x&&x.t==='op'&&x.v===v}
  isKw(v,o=0){const x=this.peek(o);return x&&x.t==='kw'&&x.v===v}
  err(msg,tok){tok=tok||this.peek()||this.t[this.t.length-1]||{ln:this.ln,col:1};return new SrcError(msg,tok.ln||this.ln,tok.col||1)}
  expectOp(v){if(!this.isOp(v))throw this.err('Se esperaba «'+v+'»'+(this.peek()?' pero hay «'+this.peek().v+'»':' al final de la línea'));return this.t[this.p++]}
  name(){const x=this.peek();if(!x||(x.t!=='id'&&!(x.t==='kw'&&false)))throw this.err('Se esperaba un nombre'+(x?' pero hay «'+x.v+'»':''));this.p++;return x.v}
  /* expresiones */
  expr(){let e=this.orE();if(this.isKw('as')){const tk=this.t[this.p++];const ty=this.typeName();e={k:'as',e,t:ty,ln:tk.ln}}return e}
  typeName(){const x=this.peek();if(!x||(x.t!=='id'&&x.t!=='kw'))throw this.err('Se esperaba un tipo (Int, Float, String, Bool, List, Vector3, any…)');this.p++;return x.v}
  orE(){let a=this.andE();while(this.isKw('or')){const tk=this.t[this.p++];const b=this.andE();a={k:'bin',op:'or',a,b,ln:tk.ln}}return a}
  andE(){let a=this.notE();while(this.isKw('and')){const tk=this.t[this.p++];const b=this.notE();a={k:'bin',op:'and',a,b,ln:tk.ln}}return a}
  notE(){if(this.isKw('not')){const tk=this.t[this.p++];return{k:'un',op:'not',a:this.notE(),ln:tk.ln}}return this.cmpE()}
  cmpE(){let a=this.addE();const x=this.peek();if(x&&x.t==='op'&&['==','!=','<','<=','>','>='].includes(x.v)){this.p++;const b=this.addE();a={k:'bin',op:x.v,a,b,ln:x.ln}}return a}
  addE(){let a=this.mulE();for(;;){const x=this.peek();if(x&&x.t==='op'&&(x.v==='+'||x.v==='-')){this.p++;const b=this.mulE();a={k:'bin',op:x.v,a,b,ln:x.ln}}else break}return a}
  mulE(){let a=this.unE();for(;;){const x=this.peek();if(x&&x.t==='op'&&(x.v==='*'||x.v==='/'||x.v==='%')){this.p++;const b=this.unE();a={k:'bin',op:x.v,a,b,ln:x.ln}}else break}return a}
  unE(){const x=this.peek();if(x&&x.t==='op'&&x.v==='-'){this.p++;return{k:'un',op:'-',a:this.unE(),ln:x.ln}}return this.postE()}
  postE(){let a=this.primary();for(;;){if(this.isOp('[')){const tk=this.t[this.p++];const i=this.expr();this.expectOp(']');a={k:'idx',a,i,ln:tk.ln}}else break}return a}
  args(){const out=[];if(this.isOp(')'))return out;for(;;){let nm=null;if(this.peek()&&this.peek().t==='id'&&this.isOp('=',1)&&!this.isOp('==',1)){nm=this.peek().v;this.p+=2}const e=this.expr();if(nm)e.named=nm;out.push(e);if(this.isOp(',')){this.p++;continue}break}return out}
  primary(){
    const x=this.peek();if(!x)throw this.err('Expresión incompleta');
    if(x.t==='num'){this.p++;return{k:'num',v:x.v,isInt:x.isInt,ln:x.ln}}
    if(x.t==='str'){this.p++;return{k:'str',v:x.v,ln:x.ln}}
    if(x.t==='kw'&&(x.v==='true'||x.v==='True')){this.p++;return{k:'bool',v:true,ln:x.ln}}
    if(x.t==='kw'&&(x.v==='false'||x.v==='False')){this.p++;return{k:'bool',v:false,ln:x.ln}}
    if(x.t==='kw'&&(x.v==='null'||x.v==='None')){this.p++;return{k:'null',ln:x.ln}}
    if(x.t==='op'&&x.v==='('){this.p++;const e=this.expr();this.expectOp(')');return{k:'paren',e,ln:x.ln}}
    if(x.t==='op'&&x.v==='['){this.p++;const items=[];if(!this.isOp(']')){for(;;){items.push(this.expr());if(this.isOp(',')){this.p++;continue}break}}this.expectOp(']');return{k:'list',items,ln:x.ln}}
    if(x.t==='op'&&x.v==='@'){this.p++;const nm=this.name();return{k:'gvar',name:nm,ln:x.ln}}
    if(x.t==='id'||(x.t==='kw'&&x.v==='range')){
      this.p++;
      if(this.isOp('(')){this.p++;const a=this.args();this.expectOp(')');return{k:'call',name:x.v,args:a,ln:x.ln,col:x.col}}
      return{k:'var',name:x.v,ln:x.ln,col:x.col}}
    throw this.err('Expresión no válida cerca de «'+x.v+'»',x);
  }
}
/* estructura de bloques por sangría */
function parseProgram(src){
  const errors=[];let lines;
  try{lines=logicalLines(src)}catch(e){return{errors:[{line:e.line,col:e.col,msg:e.message,level:'error'}],items:[]}}
  let pos=0;
  function err(msg,ln,col){errors.push({line:ln,col:col||1,msg,level:'error'})}
  function block(indent){
    const items=[];
    while(pos<lines.length){
      const L=lines[pos];
      if(L.indent<indent)break;
      if(L.indent>indent){err('Sangría inesperada (usa la misma sangría dentro del bloque)',L.ln,1);pos++;continue}
      pos++;
      try{const st=statement(L);if(st){if(st.needsBody){const bi=(pos<lines.length&&lines[pos].indent>indent)?lines[pos].indent:null;if(bi===null){err('Falta el bloque indentado después de «:»',L.ln,1);st.body=[]}else st.body=block(bi);delete st.needsBody}items.push(st)}}
      catch(e){if(e instanceof SrcError){err(e.message,e.line,e.col);
        // saltar el bloque hijo si lo hay
        while(pos<lines.length&&lines[pos].indent>indent)pos++}else throw e}
    }
    return items;
  }
  let L2=null;
  function statement(L){
    const p=new P(L.toks,L.ln),f=p.peek(),ln=L.ln;
    const endColon=()=>{p.expectOp(':');if(!p.eof())throw p.err('Después de «:» no puede haber más texto en la misma línea')};
    const done=()=>{if(!p.eof())throw p.err('Texto sobrante: «'+p.peek().v+'»')};
    if(f.t==='kw'){
      switch(f.v){
        case'extern':{p.p++;const w=p.peek();if(w&&w.t==='kw'&&w.v==='graphvar'){p.p++;const nm=p.name();let ty='any';if(p.isOp(':')){p.p++;ty=p.typeName()}let idv=null;if(p.peek()&&p.peek().v==='id'){p.p++;idv=p.peek().v;p.p++}done();return{k:'graphvar',name:nm,type:ty,init:null,extern:true,idv,ln}}
          if(w&&w.t==='kw'&&w.v==='fn'){p.p++;const nm=p.name();p.expectOp('(');const ps=[];if(!p.isOp(')')){for(;;){const pn=p.name();let ty='any';if(p.isOp(':')){p.p++;ty=p.typeName()}ps.push({n:pn,t:ty});if(p.isOp(',')){p.p++;continue}break}}p.expectOp(')');let ret=null;if(p.isOp('->')){p.p++;ret=p.typeName()}let idv=null;if(p.peek()&&p.peek().v==='id'){p.p++;idv=p.peek().v;p.p++}done();return{k:'fn',name:nm,params:ps,ret,extern:true,idv,ln}}
          throw p.err('Después de «extern» va «fn» o «graphvar»')}
        case'graphvar':{p.p++;const nm=p.name();let ty='any',init=null;if(p.isOp(':')){p.p++;ty=p.typeName()}if(p.isOp('=')){p.p++;init=p.expr()}done();return{k:'graphvar',name:nm,type:ty,init,ln}}
        case'fn':{p.p++;const nm=p.name();p.expectOp('(');const ps=[];if(!p.isOp(')')){for(;;){const pn=p.name();let ty='any';if(p.isOp(':')){p.p++;ty=p.typeName()}ps.push({n:pn,t:ty});if(p.isOp(',')){p.p++;continue}break}}p.expectOp(')');let ret=null;if(p.isOp('->')){p.p++;ret=p.typeName()}endColon();return{k:'fn',name:nm,params:ps,ret,ln,needsBody:true}}
        case'on':{p.p++;const ev=p.peek();if(!ev||(ev.t!=='id'&&ev.t!=='kw'))throw p.err('Se esperaba el evento: awake, update, press(...), release(...), custom(...)');p.p++;let args=[];if(p.isOp('(')){p.p++;args=p.args();p.expectOp(')')}endColon();return{k:'on',event:ev.v,args,ln,needsBody:true}}
        case'start':{p.p++;const bn=(p.peek()&&p.peek().t==='kw'&&p.peek().v==='dispatch')?(p.p++,'dispatch'):p.name();p.expectOp('(');const a=p.args();p.expectOp(')');let outs=[];if(p.isOp('->')){p.p++;for(;;){outs.push(p.name());if(p.isOp(',')){p.p++;continue}break}}endColon();return{k:'start',name:bn,args:a,outs,ln,needsBody:true}}
        case'var':{p.p++;const names=[];for(;;){const nm=p.name();let ty=null;if(p.isOp(':')){p.p++;ty=p.typeName()}names.push({n:nm,t:ty});if(p.isOp(',')){p.p++;continue}break}let init=null;if(p.isOp('=')){p.p++;init=p.expr()}done();return{k:'var',names,init,ln}}
        case'if':{p.p++;const c=p.expr();endColon();return{k:'if',cond:c,ln,needsBody:true}}
        case'elif':{p.p++;const c=p.expr();endColon();return{k:'elif',cond:c,ln,needsBody:true}}
        case'else':{p.p++;endColon();return{k:'else',ln,needsBody:true}}
        case'while':{p.p++;const c=p.expr();endColon();return{k:'while',cond:c,ln,needsBody:true}}
        case'for':{p.p++;const v=p.name();if(!p.isKw('in'))throw p.err('Se esperaba «in»');p.p++;if(!p.isKw('range'))throw p.err('El «for» usa range(inicio, fin, paso)');p.p++;p.expectOp('(');const a=p.args();p.expectOp(')');endColon();return{k:'for',v,args:a,ln,needsBody:true}}
        case'foreach':{p.p++;let vs=[];const one=()=>{const n=p.name();let t=null;if(p.isOp(':')&&p.peek(1)&&(p.peek(1).t==='id'||p.peek(1).t==='kw')&&!(p.isOp(':',1))){p.p++;t=p.typeName()}return{n,t}};if(p.isOp('(')){p.p++;for(;;){vs.push(one());if(p.isOp(',')){p.p++;continue}break}p.expectOp(')')}else vs.push(one());if(!p.isKw('in'))throw p.err('Se esperaba «in»');p.p++;const l=p.expr();endColon();return{k:'foreach',vs,list:l,ln,needsBody:true}}
        case'return':{p.p++;let e=null;if(!p.eof())e=p.expr();done();return{k:'return',e,ln}}
        case'break':{p.p++;done();return{k:'break',ln}}
        case'pass':{p.p++;done();return{k:'pass',ln}}
        case'disabled':{L2=null;p.p++;const inner=statement({toks:L.toks.slice(1),ln:L.ln});if(inner)inner.disabled=true;return inner}
        case'dispatch':{p.p++;p.expectOp('(');const a=p.args();p.expectOp(')');done();return{k:'dispatch',args:a,ln}}
        default:throw p.err('Palabra «'+f.v+'» no válida al inicio de una línea');
      }
    }
    // asignación o llamada
    let target;
    if(f.t==='op'&&f.v==='@'){p.p++;target={k:'gvar',name:p.name(),ln}}
    else if(f.t==='id'&&p.peek(1)&&p.peek(1).t==='op'&&['=','+=','-=','*=','/='].includes(p.peek(1).v)){target={k:'var',name:f.v,ln};p.p++}
    if(target){const o=p.peek();if(!o||o.t!=='op'||!['=','+=','-=','*=','/='].includes(o.v))throw p.err('Se esperaba «=» o «+=» después del nombre');p.p++;const e=p.expr();done();return{k:'assign',target,op:o.v,e,ln}}
    const e=p.expr();done();
    if(e.k!=='call')throw new SrcError('Una línea solo puede ser una llamada (Nombre(args)) o una asignación',ln,f.col);
    return{k:'callstmt',e,ln};
  }
  const items=block(lines.length?lines[0].indent:0);
  if(pos<lines.length)err('Sangría inesperada',lines[pos].ln,1);
  // unir if/elif/else
  function fuse(list){
    const out=[];
    for(const s of list){
      if(s.body)s.body=fuse(s.body);
      if(s.k==='elif'||s.k==='else'){
        const prev=out[out.length-1];
        if(!prev||prev.k!=='if'){err('«'+s.k+'» sin un «if» antes',s.ln,1);continue}
        if(prev.else){err('Ya hay un «else» en este «if»',s.ln,1);continue}
        if(s.k==='elif'){prev.elifs=prev.elifs||[];prev.elifs.push({cond:s.cond,body:s.body,ln:s.ln})}
        else prev.else=s.body;
        continue
      }
      out.push(s);
    }
    return out;
  }
  return{items:fuse(items),errors};
}
Object.assign(CTS,{parseProgram,SrcError,lexLine,KW});
})(typeof window!=='undefined'?window:globalThis);

/* ===== compilador: programa -> árbol de grafo ===== */
(function(G){
const CTS=G.CTS=G.CTS||{};
const S=s=>['s',s],I=n=>['i',n],B=b=>['b',b?1:0],Fl=n=>['f',Math.fround(n)],L=n=>['l',BigInt(n)];
const O=(...kv)=>['o',kv.map(x=>[x[0],x[1]])],A=a=>['a',a];
const val=(tag,v)=>v==null?O(['valueType',S(tag)]):O(['valueType',S(tag)],['value',v]);
function uuid(){const b=new Uint8Array(16);(G.crypto&&G.crypto.getRandomValues)?G.crypto.getRandomValues(b):b.forEach((_,i)=>b[i]=Math.random()*256);b[6]=(b[6]&0x0f)|0x40;b[8]=(b[8]&0x3f)|0x80;const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
const newId=(p='FC')=>p+'_'+uuid();
function blockDef(name){return (CTS.CUSTOM&&CTS.CUSTOM[name])||CTS.BLOCKS[name]}
function allBlockNames(){return Object.keys(Object.assign({},CTS.BLOCKS,CTS.CUSTOM||{}))}
function lev(a,b){const m=[];for(let i=0;i<=a.length;i++){m[i]=[i];}for(let j=1;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]}
function suggest(name,list){let best=null,bd=99;for(const x of list){const d=lev(name.toLowerCase(),x.toLowerCase());if(d<bd){bd=d;best=x}}return bd<=Math.max(2,Math.floor(name.length/3))?best:null}
const ALIAS={print:'PrintString',len:'ArrayLength',str:'ToString',color:'ColorGetter',rand:'RandomInt',floor:'Floor',abs:'Abs',round:'Round',clamp:'Clamp',strlen:'StrLen',find:'StrFind',replace:'StrReplace',split:'SplitString',join:'StringJoin',strip:'StringStrip',lower:'StringLower',upper:'StringUpper',append:'ListAppend',clear:'ListClear',contains:'ListContains',indexof:'ListIndexOf',isnil:'IsNil',now:'GetServerTime',this:'ThisEntity',globalent:'GetGlobalEntity',owner:'GetEntityOwner',children:'GetChildren',child:'GetChildByName',parent:'GetParent',clone:'CloneEntity',remove:'RemoveEntity',vec2:'NewVector2',sub:'StrSub'};
const NUMT=new Set(['Int','Float','Number']);
const tg=(r,d)=>r.forced?r.t:(r.t==='any'?d:r.t);
const ft=(r,d)=>r.forced?r.t:d;
function defaultInit(ty){switch(ty){case'Int':return{n:node('ConstFloatOrInt',[val('Number',S('0'))]),t:'Int'};case'Float':return{n:node('ConstFloatOrInt',[val('Number',S('0.0'))]),t:'Float'};case'String':return{n:node('ConstString',[val('String',S(''))]),t:'String'};case'Bool':return{n:node('ConstBool',[val('Bool',B(false))]),t:'Bool'};case'List':return{n:node('EmptyList',[O(['valueType',S('List')])]),t:'List'};case'Vector3':return{n:node('ConstVector3',[val('Vector3',['x7',[0,0,0]])]),t:'Vector3'};default:return{n:node('Null',null),t:'any'}}}
function node(tn,values,bodies){const kv=[['typeName',S(tn)],['id',S(newId())],['Enabled',B(1)]];if(bodies)kv.push(['bodies',A(bodies.map(b=>O(['actions',A(b)])))]);if(values)kv.push(['values',A(values)]);return O(...kv)}
function compileProgram(items,opts){
  opts=opts||{};const E=[],W=[];const enc=opts.enc||'l';
  const err=(ln,msg)=>E.push({line:ln||1,col:1,msg,level:'error'}),warn=(ln,msg)=>W.push({line:ln||1,col:1,msg,level:'warning'});
  const raw=n=>enc==='byte'&&n>=0&&n<=255?['x10',n]:L(n);
  const fns=new Map(),gvars=new Map(),gdefs=[];
  const widgetIds=opts.widgets||null;
  const names=allBlockNames();
  const propSet=new Set((CTS.PROPS||[]).map(p=>p.c+'|'+p.p));
  const classes=new Set((CTS.PROPS||[]).map(p=>p.c));
  // ---------- pasada 1: declaraciones
  for(const it of items){
    if(it.k==='graphvar'&&it.extern){gvars.set(it.name,{id:it.idv||newId(),type:it.type,name:it.name});continue}
    if(it.k==='fn'&&it.extern){fns.set(it.name,{id:it.idv||newId(),name:it.name,params:it.params.map(p=>({n:p.n,t:p.t,id:newId()})),ret:it.ret,item:it,extern:true});continue}
    if(it.k==='graphvar'){
      if(gvars.has(it.name)){err(it.ln,'Variable de grafo «'+it.name+'» repetida');continue}
      const g={id:(opts.keep&&opts.keep.gvars&&opts.keep.gvars[it.name])||newId(),type:it.type,name:it.name};gvars.set(it.name,g);
      let dv;const iv=it.init;const lit=(iv&&iv.k==='num')?iv:(iv&&iv.k==='un'&&iv.op==='-'&&iv.a.k==='num'?{v:'-'+iv.a.v,isInt:iv.a.isInt}:null);
      switch(it.type){
        case'Int':dv=val('Int',L(lit?parseInt(lit.v,10):0));break;
        case'Float':dv=val('Float',Fl(lit?parseFloat(lit.v):0));break;
        case'Bool':dv=val('Bool',B(iv&&iv.k==='bool'&&iv.v));break;
        case'String':dv=val('String',S(iv&&iv.k==='str'?iv.v:''));break;
        case'List':case'ListT_any':dv=val(it.type,O(['arrayType',S('List')],['contents',A([])]));break;
        case'Vector3':dv=val('Vector3',['x7',[0,0,0]]);break;
        default:dv=val(it.type,['b',0]);if(iv)warn(it.ln,'Valor inicial no soportado para el tipo «'+it.type+'»; se usa un valor vacío')
      }
      gdefs.push(O(['index',I(gdefs.length)],['varName',S(it.name)],['isVarNameModified',B(1)],['id',S(g.id)],['varType',S(it.type)],['defaultValue',dv]));
    }else if(it.k==='fn'){
      if(fns.has(it.name)){err(it.ln,'La Fn «'+it.name+'» está repetida');continue}
      if(blockDef(it.name))err(it.ln,'El nombre «'+it.name+'» ya es un bloque del catálogo; elige otro nombre para tu Fn');
      const pn=new Set();for(const p of it.params){if(pn.has(p.n))err(it.ln,'Parámetro «'+p.n+'» repetido en la Fn «'+it.name+'»');pn.add(p.n)}
      fns.set(it.name,{id:(opts.keep&&opts.keep.fns&&opts.keep.fns[it.name])||newId(),name:it.name,params:it.params.map(p=>({n:p.n,t:p.t,id:newId()})),ret:it.ret,item:it});
    }
  }
  // ---------- ámbitos
  let scopes=[];
  const push=()=>scopes.push(new Map()),pop=()=>scopes.pop();
  const lookup=n=>{for(let i=scopes.length-1;i>=0;i--)if(scopes[i].has(n))return scopes[i].get(n);return null};
  const declare=(n,t)=>{const v={id:newId(),t:t||'any',n};scopes[scopes.length-1].set(n,v);return v};
  const pick=(t,alts,vt)=>(t&&t!=='any'&&alts&&alts.includes(t))?t:(t==='any'&&alts&&alts.includes('any'))?'any':vt;
  const outvarObj=(v)=>O(['varName',S(v.n)],['isVarNameModified',B(0)],['id',S(v.id)],['varType',S(v.t)]);
  let fnCtx=null,loopDepth=0;
  const dummy=()=>({n:node('Null',null),t:'any'});
  const unwrap=r=>r;
  // ---------- expresiones
  function ex(e){
    switch(e.k){
      case'num':return{n:node('ConstFloatOrInt',[val('Number',S(e.v))]),t:e.isInt?'Int':'Float',lit:e};
      case'str':return{n:node('ConstString',[val('String',S(e.v))]),t:'String',lit:e};
      case'bool':return{n:node('ConstBool',[val('Bool',B(e.v))]),t:'Bool'};
      case'null':return{n:node('Null',null),t:'any'};
      case'paren':{const r=ex(e.e);return{...r,paren:true}}
      case'as':{const r=ex(e.e);return{...r,t:e.t,forced:true}}
      case'list':{if(e.items.length)err(e.ln,'Las listas con elementos no existen como bloque: crea una lista vacía [] y usa ListAppend');return defaultInit('List')}
      case'var':{if(e.name==='_')return{n:null,t:'any',empty:true};const v=lookup(e.name);if(!v){const g=gvars.has(e.name)?' (si es una variable de grafo escribe @'+e.name+')':'';const sg=suggest(e.name,[...scopes.flatMap(s=>[...s.keys()])]);err(e.ln,'La variable «'+e.name+'» no está definida'+g+(sg?'. ¿Quisiste decir «'+sg+'»?':''));return dummy()}return{n:node('GetLocalVar',[val('any',S(v.id))]),t:v.t}}
      case'gvar':{const g=gvars.get(e.name);if(!g){err(e.ln,'La variable de grafo «@'+e.name+'» no está declarada (usa: graphvar '+e.name+': Tipo = valor)');return dummy()}return{n:node('GetSelfGraphProperty',[val('any',S(g.id))]),t:g.type}}
      case'idx':{const a=ex(e.a),i=ex(e.i);return{n:node('ArrayElementByIndex',[val(ft(a,'List'),a.n),val(ft(i,'Int'),i.n)]),t:'any'}}
      case'un':{
        if(e.op==='not'){const a=ex(e.a);return{n:node('Not',[val(ft(a,'Bool'),a.n)]),t:'Bool'}}
        if(e.a.k==='num')return ex({k:'num',v:'-'+e.a.v,isInt:e.a.isInt,ln:e.ln});
        const a=ex(e.a);return{n:node('Negate',[val(NUMT.has(a.t)?a.t:'Int',a.n)]),t:NUMT.has(a.t)?a.t:'Int'}}
      case'bin':return bin(e);
      case'call':return callExpr(e);
    }
    err(e.ln,'Expresión no soportada');return dummy();
  }
  function bin(e){
    const ops={'-':2,'*':3,'/':4,'%':5},cm={'<':1,'<=':2,'>=':3,'>':4,'==':5,'!=':6};
    if(e.op==='and'||e.op==='or'){
      const code=e.op==='and'?7:8,parts=[];
      const flat=x=>{if(x.k==='bin'&&x.op===e.op)return[...flat(x.a),...flat(x.b)];return[x]};
      for(const x of flat(e)){const r=ex(x);if(r.t!=='Bool'&&r.t!=='any')warn(x.ln||e.ln,'«'+e.op+'» espera valores Bool');parts.push(r)}
      const vs=[];parts.forEach((p,i)=>{if(i)vs.push(val('Int',raw(code)));vs.push(val(ft(p,'Bool'),p.n))});
      return{n:node('LogicalOperation',vs),t:'Bool'};
    }
    if(e.op in cm){const a=ex(e.a),b=ex(e.b);
      if((a.t==='String')!==(b.t==='String')&&a.t!=='any'&&b.t!=='any')warn(e.ln,'Comparas '+a.t+' con '+b.t);
      return{n:node('Comparer',[val(a.t,a.n),val('Int',raw(cm[e.op])),val(b.t,b.n)]),t:'Bool'}}
    const a=ex(e.a),b=ex(e.b);
    if(e.op==='+'&&(a.t==='String'||b.t==='String')){
      const parts=(a.concat&&!a.paren)?[...a.concat,b]:[a,b];
      return{n:node('StrConcat',parts.map(p=>val(tg(p,'String'),p.n))),t:'String',concat:parts};
    }
    const code=e.op==='+'?1:ops[e.op];
    if(a.t==='String'||b.t==='String')err(e.ln,'No se puede usar «'+e.op+'» con texto (solo + une textos)');
    const t=(a.t==='Float'||b.t==='Float')?'Float':'Int';
    return{n:node('Arithmetic',[val(tg(a,t),a.n),val('Int',raw(code)),val(tg(b,t),b.n)]),t};
  }
  function litStr(a,ln,what){if(a&&a.k==='str')return a.v;err(ln,what+' debe ser un texto entre comillas');return''}
  function checkProp(ln,cls,prop){
    if(cls&&!classes.has(cls))warn(ln,'Clase «'+cls+'» no vista en tus plantillas');
    else if(cls&&prop&&!propSet.has(cls+'|'+prop)){const sg=suggest(prop,[...propSet].filter(x=>x.startsWith(cls+'|')).map(x=>x.split('|')[1]));warn(ln,'Propiedad «'+prop+'» no vista para «'+cls+'»'+(sg?' (¿«'+sg+'»?)':'')+'. Puede ser válida si existe en el juego.')}
  }
  function callExpr(e){
    let name=e.name;const a=e.args;
    if(name==='get'||name==='GetEntityProperty'){
      if(a.length<3||a.length>4){err(e.ln,'get(entidad, "Clase", "Propiedad") necesita 3 argumentos');return dummy()}
      const ent=ex(a[0]),cls=litStr(a[1],e.ln,'La clase'),pr=litStr(a[2],e.ln,'La propiedad');checkProp(e.ln,cls,pr);
      const vs=[val('any',ent.n),val('String',S(cls)),val('Property',S(pr))];if(a.length===4)vs.push(val('Property',S(litStr(a[3],e.ln,'La propiedad'))));
      const pi=(CTS.PROPS||[]).find(p=>p.c===cls&&p.p===pr);
      return{n:node('GetEntityProperty',vs),t:(pi&&pi.tags&&pi.tags[0]!=='any'&&pi.tags[0])||'any'};
    }
    if(name==='vec3'||name==='Vector3'){
      if(a.length!==3){err(e.ln,'vec3(x, y, z)');return dummy()}
      if(a.every(x=>x.k==='num'||(x.k==='un'&&x.op==='-'&&x.a.k==='num'))){const nums=a.map(x=>x.k==='num'?parseFloat(x.v):-parseFloat(x.a.v));return{n:node('ConstVector3',[val('Vector3',['x7',nums.map(Math.fround)])]),t:'Vector3'}}
      const r=a.map(ex);return{n:node('NewVector3',r.map(x=>val(tg(x,'Float'),x.n))),t:'Vector3'}}
    if(name==='ref'){
      if(a.length!==2||a[1].k!=='str'){err(e.ln,'ref(variable, "Tipo")');return dummy()}
      const inner=a[0];let r;
      if(inner.k==='var'||inner.k==='gvar'){r=ex(inner);const sid=r.n[1].find(x=>x[0]==='values')[1][1][0][1].find(x=>x[0]==='value')[1];const tn=inner.k==='var'?'GetLocalVar':'GetSelfGraphProperty';return{n:node(tn,[val(a[1].v,sid)]),t:r.t}}
      err(e.ln,'ref() solo acepta una variable');return dummy()}
    if(name==='EmptyList'){const vt=a[0]&&a[0].k==='str'?a[0].v:'List';return{n:node('EmptyList',[O(['valueType',S(vt)])]),t:'List'}}
    if(name==='vec2'){if(a.length!==2){err(e.ln,'vec2(x, y)');return dummy()}const r=a.map(ex);return{n:node('NewVector2',r.map(x=>val(tg(x,'Float'),x.n))),t:'Vector2'}}
    if(fns.has(name)){
      const f=fns.get(name);
      if(!f.ret){err(e.ln,'La Fn «'+name+'» no devuelve valor: llámala como instrucción, no dentro de una expresión');return dummy()}
      return{n:node('CallDataFunc',[val('any',callObj(f,a,e))]),t:f.ret};
    }
    if(ALIAS[name]&&!blockDef(name))name=ALIAS[name];
    const d=blockDef(name);
    if(!d){const sg=suggest(name,[...fns.keys(),...names,...Object.keys(ALIAS)]);err(e.ln,'«'+name+'» no es una Fn tuya ni un bloque conocido'+(sg?'. ¿Quisiste decir «'+sg+'»?':''));a.forEach(ex);return dummy()}
    if(d.kind!=='expr'){err(e.ln,'«'+name+'» es una instrucción (no devuelve valor); úsala en su propia línea');return dummy()}
    return generic(name,d,a,e,[]);
  }
  function callObj(f,args,e){
    if(args.length!==f.params.length)err(e.ln,'La Fn «'+f.name+'» recibe '+f.params.length+' argumento(s) y le pasas '+args.length);
    const as=args.map(x=>{const r=ex(x);return val(r.t,r.n)});
    return O(['id',S(f.id)],['isAsync',B(0)],['args',A(as)]);
  }
  /* bloque genérico del catálogo */
  function generic(name,d,args,e,outv){
    const vs=[];let ai=0,oi=0;const ps=d.params||[];
    const need=ps.filter(p=>!['outvar','empty'].includes(p.k)).length;
    const got=args.length;
    if(d.variadic?got<Math.min(need,1):got!==need){err(e.ln,'«'+name+'» espera '+need+' argumento(s) ('+ps.filter(p=>!['outvar','empty'].includes(p.k)).map(p=>p.n).join(', ')+') y recibe '+got)}
    for(const p of ps){
      if(p.k==='outvar'){const v=outv[oi++];vs.push(val(p.vt,v?outvarObj(v):O(['varName',S('_')],['isVarNameModified',B(0)],['id',S(newId())],['varType',S('any')])));continue}
      if(p.k==='empty'){vs.push(O(['valueType',S(p.vt)]));continue}
      const a=args[ai++];if(!a){continue}
      if(p.k==='node'){const r=ex(a);vs.push(val(r.forced?r.t:pick(r.t,p.alts,p.vt),r.n))}
      else if(p.k==='rawstr'){vs.push(val(p.vt,S(litStr(a,e.ln,'El parámetro «'+p.n+'»'))))}
      else if(p.k==='rawint'||p.k==='raw1'||p.k==='rawint32'){const isOpPos=(name==='Arithmetic'||name==='Comparer'||name==='LogicalOperation')&&ps.indexOf(p)%2===1;let nv=a.k==='num'?parseInt(a.v,10):(a.k==='un'&&a.a.k==='num'?-parseInt(a.a.v,10):NaN);if(Number.isNaN(nv)){err(e.ln,'El parámetro «'+p.n+'» debe ser un número fijo');nv=0}vs.push(val(p.vt,(p.k==='raw1'||isOpPos)?raw(nv):(enc==='byte'?(nv>=0&&nv<=255?['x10',nv]:(nv>=-32768&&nv<=32767?['x11',nv]:L(nv))):L(nv))))}
      else if(p.k==='rawbool'){vs.push(val(p.vt,B(a.k==='bool'&&a.v)))}
      else if(p.k==='vec3'){const r=callExpr({k:'call',name:'vec3',args:a.k==='call'?a.args:[a],ln:e.ln});vs.push(val(p.vt,r.n[1].find(x=>x[0]==='values')[1][1][0][1].find(x=>x[0]==='value')[1]))}
      else{err(e.ln,'El bloque «'+name+'» tiene un parámetro especial; usa su forma dedicada');}
    }
    if(d.variadic&&args.length>ai){for(;ai<args.length;ai++){const r=ex(args[ai]);vs.push(val(tg(r,'String'),r.n))}}
    const bodies=d.bodies===-1?null:Array.from({length:d.bodies},()=>[]);
    return{n:node(name,d.hasValues===false&&!vs.length?null:vs,bodies),t:d.ret||'any'};
  }
  // ---------- instrucciones
  function body(stmts,newScope=true){
    if(newScope)push();const out=[];
    for(const s of stmts){try{const r=stmt(s);if(r)out.push(r)}catch(x){if(x&&x.line)err(x.line,x.message);else throw x}}
    if(newScope)pop();return out;
  }
  function setEn(n,v){return['o',n[1].map(([k,e])=>k==='Enabled'?[k,B(v)]:[k,e])]}
  function stmt(s){const r=stmt0(s);return(s.disabled&&r&&r[0]==='o')?setEn(r,0):r}
  function stmt0(s){
    switch(s.k){
      case'pass':return null;
      case'var':return varStmt(s);
      case'assign':return assign(s);
      case'if':return ifStmt(s);
      case'while':{const c=ex(s.cond);loopDepth++;const b=body(s.body);loopDepth--;return node('While',[val(ft(c,'Bool'),c.n)],[b,[]])}
      case'for':{
        if(s.args.length<2||s.args.length>3){err(s.ln,'range(inicio, fin) o range(inicio, fin, paso)');return null}
        const a=ex(s.args[0]),b=ex(s.args[1]),st=s.args[2]?ex(s.args[2]):{n:node('ConstFloatOrInt',[val('Number',S('1'))]),t:'Int'};
        push();const v=declare(s.v,'any');loopDepth++;const bd=body(s.body,false);loopDepth--;pop();
        return node('For',[val('String',outvarObj(v)),val(ft(a,'Int'),a.n),val(ft(b,'Int'),b.n),val(ft(st,'Int'),st.n)],[bd,[]]);}
      case'foreach':{
        const l=ex(s.list);push();const v1=declare(s.vs[0].n,s.vs[0].t||'any'),v2=declare(s.vs[1]?s.vs[1].n:'_índice',(s.vs[1]&&s.vs[1].t)||'any');loopDepth++;const bd=body(s.body,false);loopDepth--;pop();
        return node('ForEach',[val('String',outvarObj(v1)),val('String',outvarObj(v2)),val(ft(l,'List'),l.n)],[bd,[]]);}
      case'callstmt':return callStmt(s);
      case'break':if(!loopDepth)err(s.ln,'«break» solo se puede usar dentro de while / for');return node('ProcessCtlBreak',null,[[]]);
      case'return':{
        if(s.e){err(s.ln,fnCtx&&fnCtx.ret?'«return valor» solo puede ir al final de la Fn (la última línea)':'Esta Fn no tiene retorno: usa «return» sin valor o agrega «-> Tipo»');return null}
        if(fnCtx&&fnCtx.ret)err(s.ln,'La Fn tiene retorno: debe terminar con «return valor»');
        return node('ProcessCtlReturnVoid',null,[[]]);}
      case'dispatch':return dispatchStmt(s);
      case'fn':case'on':case'graphvar':case'start':err(s.ln,'«'+s.k+'» solo puede ir al nivel principal (sin sangría)');return null;
    }
    err(s.ln,'Instrucción no soportada');return null;
  }
  function varStmt(s){
    if(s.init&&s.init.k==='call'){
      let nm=s.init.name;if(ALIAS[nm]&&!blockDef(nm))nm=ALIAS[nm];const d=!fns.has(nm)&&blockDef(nm);
      if(d&&d.kind!=='expr'){
        const outs=(d.params||[]).filter(p=>p.k==='outvar');
        if(outs.length!==s.names.length)err(s.ln,'«'+nm+'» devuelve '+outs.length+' variable(s) de salida y declaras '+s.names.length);
        const args=s.init.args.map(x=>x);const vs=s.names.map((n,i)=>({id:newId(),t:n.t||(outs[i]&&outs[i].vt&&outs[i].vt!=='String'?outs[i].vt:'any'),n:n.n}));
        const r=generic(nm,d,args,s.init,vs);vs.forEach(v=>scopes[scopes.length-1].set(v.n,v));return r.n}
    }
    if(s.names.length!==1){err(s.ln,'Solo los bloques con variables de salida pueden declarar varias variables (var a, b = Bloque(...))');return null}
    const n=s.names[0];let init=s.init?ex(s.init):null;let ty=n.t||(init&&init.t!=='any'?init.t:'any');
    if(init&&init.empty)init={n:null,t:ty};
    if(init&&n.t&&init.t&&init.t!=='any'&&n.t!=='any'&&n.t!==init.t&&!(NUMT.has(n.t)&&NUMT.has(init.t)))warn(s.ln,'«'+n.n+'» es '+n.t+' pero le asignas un valor '+init.t);
    if(init&&s.init&&s.init.k==='list'&&!s.init.items.length&&/^List/.test(ty)&&ty!=='List')init={n:node('EmptyList',[O(['valueType',S(ty)])]),t:'List'};
    const v=declare(n.n,ty);
    return node('DefLocalVar',[val('String',O(['varName',S(n.n)],['isVarNameModified',B(1)],['id',S(v.id)],['varType',S(ty)])),val('String',S(ty)),val(init?(init.forced?init.t:(ty!=='any'?ty:init.t)):ty,init?init.n:null)],[[]]);
  }
  function assign(s){
    const isG=s.target.k==='gvar';const t=isG?gvars.get(s.target.name):lookup(s.target.name);
    if(!t){err(s.ln,(isG?'La variable de grafo «@':'La variable «')+s.target.name+'» no está definida');ex(s.e);return null}
    const ty=isG?t.type:t.t;let rhs,op=0;
    if(s.op==='='){rhs=ex(s.e)}
    else if(s.op==='+='){ if(ty==='String'){rhs=bin({k:'bin',op:'+',a:s.target,b:s.e,ln:s.ln})} else{rhs=ex(s.e);op=1} }
    else if(s.op==='-='&&ty!=='String'){rhs=ex(s.e);op=2}
    else{const o=s.op[0];rhs=bin({k:'bin',op:o,a:s.target,b:s.e,ln:s.ln})}
    if(ty!=='any'&&rhs.t!=='any'&&ty!==rhs.t&&!(NUMT.has(ty)&&NUMT.has(rhs.t)))warn(s.ln,'«'+s.target.name+'» es '+ty+' pero le asignas '+rhs.t);
    return node(isG?'SetSelfGraphProperty':'SetLocalVar',[val('any',S(t.id)),val('Int',raw(op)),val(rhs.forced?rhs.t:(ty==='any'?rhs.t:ty),rhs.n)],[[]]);
  }
  function ifStmt(s){
    const c=ex(s.cond),th=body(s.body);
    let els=null;
    if(s.elifs&&s.elifs.length){
      const mk=(i)=>{const el=s.elifs[i];const cc=ex(el.cond),bb=body(el.body);let rest=null;if(i+1<s.elifs.length)rest=[mk(i+1)];else if(s.else)rest=body(s.else);
        return rest?node('IfElse',[val(ft(cc,'Bool'),cc.n)],[bb,rest,[]]):node('If',[val(ft(cc,'Bool'),cc.n)],[bb,[]])};
      els=[mk(0)];
    }else if(s.else)els=body(s.else);
    return els?node('IfElse',[val(ft(c,'Bool'),c.n)],[th,els,[]]):node('If',[val(ft(c,'Bool'),c.n)],[th,[]]);
  }
  function callStmt(s){
    const e=s.e;let name=e.name;const a=e.args;
    if(name==='wait'){if(a.length!==1){err(s.ln,'wait(milisegundos)');return null}const r=ex(a[0]);return node('WaitForSeconds',[val(ft(r,'Int'),r.n)],[[]])}
    if(name==='wait_frame'){if(a.length){err(s.ln,'wait_frame() no recibe argumentos')}return node('WaitForNextFrame',null,[[]])}
    if(name==='set'||name==='SetEntityProperty'){
      if(a.length<4||a.length>5){err(s.ln,'set(entidad, "Clase", "Propiedad", valor)');return null}
      const ent=ex(a[0]),cls=litStr(a[1],s.ln,'La clase'),pr=litStr(a[2],s.ln,'La propiedad');checkProp(s.ln,cls,pr);const v=ex(a[3]);
      const sub=a[4]&&a[4].k==='num'?parseInt(a[4].v,10):0;
      return node('SetEntityProperty',[val('any',ent.n),val('String',S(cls)),val('Property',S(pr)),val('Int',raw(sub)),val(tg(v,'String'),v.n)],[[]]);
    }
    if(fns.has(name)){const f=fns.get(name);if(f.ret){err(s.ln,'La Fn «'+name+'» devuelve valor: guarda el resultado, p. ej. x = '+name+'(...)');return null}return node('CallActionFunc',[val('any',callObj(f,a,e))],[[]])}
    if(ALIAS[name]&&!blockDef(name))name=ALIAS[name];
    const d=blockDef(name);
    if(!d){const sg=suggest(name,[...fns.keys(),...names,...Object.keys(ALIAS)]);err(s.ln,'«'+name+'» no es una Fn tuya ni un bloque conocido'+(sg?'. ¿Quisiste decir «'+sg+'»?':''));a.forEach(ex);return null}
    if(d.kind==='expr'){err(s.ln,'«'+name+'» devuelve un valor; guárdalo o úsalo dentro de una expresión');return null}
    if(d.kind==='event'||d.kind==='def'){err(s.ln,'«'+name+'» solo va al nivel principal (on … / fn …)');return null}
    if((d.params||[]).some(p=>p.k==='outvar'))err(s.ln,'«'+name+'» tiene variables de salida: escribe var x: Tipo = '+name+'(…)');
    if(d.kind==='control'){err(s.ln,'«'+name+'» tiene su propia forma (if / while / for / foreach)');return null}
    return generic(name,d,a,e,[]).n;
  }
  function dispatchStmt(s){
    const a=s.args;if(!a.length||a[0].k!=='str'){err(s.ln,'dispatch("uid-del-evento", arg1, arg2, …)');return null}
    const args=a.slice(1).map(x=>{const r=ex(x);return val('any',r.n)});
    return node('DispatchUserCustomEvent',[O(['valueType',S('any')]),val('any',O(['eventSource',S('UserCustomEvent')],['eventUid',S(a[0].v)],['args',A(args)]))],[[]]);
  }
  // ---------- pasada 2: nodos de nivel superior
  const contents=[];let nf=0,ne=0;
  const posf=(col)=>[['positionX',Fl(col==='fn'?-1400:300)],['positionY',Fl((col==='fn'?nf++:ne++)*700)]];
  function top(nodeObj,col){return O(...posf(col),...nodeObj[1])}
  for(const it of items){
    try{
    if(it.k==='graphvar'||(it.k==='fn'&&it.extern))continue;
    if(it.k==='fn'){
      const f=fns.get(it.name);if(!f||f.item!==it||f.extern)continue;
      scopes=[new Map()];fnCtx=f;loopDepth=0;
      for(const p of f.params)scopes[0].set(p.n,{id:p.id,t:p.t,n:p.n});
      let st=it.body.slice(),retExpr=null;
      if(f.ret){const last=st[st.length-1];if(last&&last.k==='return'&&last.e){retExpr=last.e;st.pop()}else err(it.ln,'La Fn «'+it.name+'» tiene retorno ('+f.ret+') y debe terminar con «return valor»')}
      const acts=body(st,false);let rn=null;if(retExpr){rn=ex(retExpr);if(rn.t!=='any'&&f.ret!=='any'&&rn.t!==f.ret&&!(NUMT.has(rn.t)&&NUMT.has(f.ret)))warn(retExpr.ln||it.ln,'La Fn devuelve '+f.ret+' pero retornas '+rn.t)}
      const pd=A(f.params.map(p=>O(['varName',S(p.n)],['isVarNameModified',B(0)],['id',S(p.id)],['varType',S(p.t)])));
      const d=[['funcName',S(f.name)],['id',S(f.id)]];if(f.ret)d.push(['returnType',S(f.ret)]);d.push(['paramDefines',pd]);
      const b1=O(['actions',A([])],...(rn?[['values',A([val(f.ret,rn.n)])]]:[]));
      contents.push(top(O(['typeName',S(f.ret?'DefFuncWithReturn':'DefFuncWithoutReturn')],['id',S(newId())],['Enabled',B(1)],['bodies',A([O(['actions',A(acts)]),b1])],['values',A([val('any',O(...d))])]),'fn'));
      fnCtx=null;
    }else if(it.k==='on'){
      scopes=[new Map()];loopDepth=0;fnCtx=null;
      const ev=it.event;
      if(ev==='awake'||ev==='update'){const acts=body(it.body);contents.push(top(node(ev==='awake'?'OnAwake':'OnUpdate',null,[acts]),'ev'))}
      else if(ev==='press'||ev==='release'){
        const a=it.args;let wid=null;
        if(a[0]&&a[0].k==='num')wid=parseInt(a[0].v,10);
        else if(a[0]&&a[0].k==='str'){if(widgetIds&&a[0].v in widgetIds)wid=widgetIds[a[0].v];else{wid=0;if(widgetIds)err(it.ln,'El widget «'+a[0].v+'» no existe en la interfaz (HUD)');else warn(it.ln,'Sin interfaz HUD cargada: se usa el id 0 para «'+a[0].v+'». Usa un número para el id real.')}}
        else err(it.ln,'on '+ev+'("Ruta/Del/Widget", jugador)  o  on '+ev+'(idNumérico, jugador)');
        const pv=a[1]&&a[1].k==='var'?a[1].name:'Jugador desencadenante';const v={id:newId(),t:'Player',n:pv};
        const tn=ev==='press'?'OnPressHudButton':'OnReleaseHudButton';
        const acts=(scopes[0].set(pv,v),body(it.body));
        contents.push(top(O(['typeName',S(tn)],['id',S(newId())],['Enabled',B(1)],['bodies',A([O(['actions',A(acts)])])],['values',A([val('any',O(['graphId',S(opts.graphId||'')],['widgetId',I(wid||0)],['typeName',S(tn)])),val('any',O(['varName',S(pv)],['isVarNameModified',B(0)],['id',S(v.id)],['varType',S('Player')]))])]),'ev'));
      }else if(ev==='custom'){
        const a=it.args;if(!a[0]||a[0].k!=='str'){err(it.ln,'on custom("uid-del-evento", param1, param2, …)');continue}
        const ps=a.slice(1).map(x=>({n:x.k==='var'?x.name:'param',t:'any',id:newId()}));ps.forEach(p=>scopes[0].set(p.n,{id:p.id,t:'any',n:p.n}));
        const acts=body(it.body);
        contents.push(top(O(['typeName',S('UserCustomEvent')],['id',S(newId())],['Enabled',B(1)],['bodies',A([O(['actions',A(acts)])])],['values',A([val('any',O(['typeName',S('UserCustomEvent')],['eventUid',S(a[0].v)],['eventSource',S('UserCustomEvent')],['paramDefines',A(ps.map(p=>O(['varName',S(p.n)],['isVarNameModified',B(0)],['id',S(p.id)],['varType',S('any')])))]))])]),'ev'));
      }else err(it.ln,'Evento «'+ev+'» desconocido. Usa: awake, update, press(...), release(...), custom(...)');
    }else if(it.k==='start'){
      scopes=[new Map()];loopDepth=0;fnCtx=null;
      if(fns.has(it.name)){const f=fns.get(it.name);contents.push(top(node('CallActionFunc',[val('any',callObj(f,it.args,it))],[[]]),'ev'));continue}
      if(it.name==='dispatch'){const dn=dispatchStmt({args:it.args,ln:it.ln});if(dn)contents.push(top(dn,'ev'));continue}
      const d=blockDef(it.name);if(!d){err(it.ln,'Bloque «'+it.name+'» desconocido');continue}
      const ovs=[];{const ops=(d.params||[]).filter(q=>q.k==='outvar');(it.outs||[]).forEach((nm,i)=>{const q=ops[i];const v={id:newId(),t:q?q.vt:'any',n:nm};scopes[0].set(nm,v);ovs.push(v)})}const r=generic(it.name,d,it.args,it,ovs);const acts=body(it.body);
      const nd=r.n[1].map(([k,v])=>k==='bodies'?[k,A([O(['actions',A(acts)]),...v[1].slice(1)])]:[k,v]);
      contents.push(top(['o',nd],'ev'));
    }else if(it.k!=='graphvar'){err(it.ln,'Instrucciones sueltas no están permitidas: ponlas dentro de una Fn o de un evento (on awake: …)')}
    }catch(x){if(x&&x.line)err(x.line,x.message);else throw x}
  }
  if(!contents.length&&!E.length)warn(1,'La plantilla está vacía: agrega al menos una Fn o un evento');
  return{contents,gdefs,errors:E,warnings:W,fns,gvars};
}
Object.assign(CTS,{compileProgram,newId,uuid,blockDef,allBlockNames,suggest,node,val,S,I,B,Fl,L,O,A});
})(typeof window!=='undefined'?window:globalThis);

/* ===== descompilador: árbol de grafo -> programa ===== */
(function(G){
const CTS=G.CTS=G.CTS||{};
const D=v=>{const o={};for(const [k,e] of v[1])o[k]=e;return o};
const KWS=()=>CTS.KW;
const NUMT=new Set(['Int','Float','Number']);
const pick=(t,alts,vt)=>(t&&t!=='any'&&alts&&alts.includes(t))?t:(t==='any'&&alts&&alts.includes('any'))?'any':vt;
function idn(n){return(/^[\p{L}_][\p{L}\p{N}_]*$/u.test(n)&&!KWS().has(n))?n:'`'+n.replace(/`/g,"'")+'`'}
function qs(s){return'"'+s.replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,'\\n').replace(/\t/g,'\\t')+'"'}
function decompileGraph(graph,opts){
  opts=opts||{};const warnings=[],unknown=new Set();
  const gd=D(graph);const contents=gd.contents?gd.contents[1]:[];
  const BL=n=>CTS.blockDef(n);
  const widgetPath=opts.widgetPath||null;
  // ---- tablas globales
  const gvars=new Map(),fns=new Map(),extG=new Map(),extF=new Map();
  for(const vd of (gd.graphVarDefines?gd.graphVarDefines[1]:[])){const d=D(vd);gvars.set(d.id[1],{name:d.varName[1],type:d.varType[1],def:d})}
  for(const n of contents){const d=D(n);if(d.typeName[1].startsWith('DefFunc')){const fd=D(D(d.values[1][0]).value);fns.set(fd.id[1],{name:fd.funcName[1],ret:fd.returnType?fd.returnType[1]:null,params:fd.paramDefines[1].map(p=>D(p))})}}
  // ---- contexto por función/evento
  let names,used,types;
  const reset=()=>{names=new Map();used=new Map();types=new Map()};
  let alias=new Set();
  function nameOf(id,base,type){
    if(names.has(id))return names.get(id);
    let n=base;
    if(alias.has(id)){let k=1;while(used.has(n)){k++;n=base+' ('+k+')'}}
    used.set(n,id);names.set(id,n);if(type)types.set(id,type);return n;
  }
  /* ids que necesitan alias: se usan después de que otra variable con su mismo nombre fue declarada */
  function findAlias(root){
    const cur=new Map(),nm=new Map(),need=new Set();
    const def=(id,name)=>{nm.set(id,name);cur.set(name,id)};
    const use=id=>{const name=nm.get(id);if(name!==undefined&&cur.get(name)!==id)need.add(id)};
    function w(v){
      if(v[0]==='a'){for(const e of v[1])w(e);return}
      if(v[0]!=='o')return;
      const d=D(v),tn=d.typeName&&d.typeName[1];
      if(tn==='GetLocalVar'){use(D(d.values[1][0]).value[1]);return}
      if(tn==='SetLocalVar'){use(D(d.values[1][0]).value[1]);for(const x of d.values[1].slice(1))if(D(x).value)w(D(x).value);return}
      if(tn==='DefLocalVar'){const vs=d.values[1].map(D);if(vs[2]&&vs[2].value)w(vs[2].value);const vd=D(vs[0].value);def(vd.id[1],vd.varName[1]);return}
      if(tn&&tn.startsWith('DefFunc')){const fd=D(D(d.values[1][0]).value);for(const p of fd.paramDefines[1]){const pd=D(p);def(pd.id[1],pd.varName[1])}for(const b of d.bodies[1])w(b);return}
      if(d.varName&&d.id&&d.varType&&d.id[0]==='s'){def(d.id[1],d.varName[1]);return}
      if(d.values&&d.bodies){for(const x of d.values[1]){const xv=D(x).value;if(xv)w(xv)}for(const b of d.bodies[1])w(b);return}
      for(const[k,e]of v[1])w(e);
    }
    w(root);return need;
  }
  function collect(v){ // registra todas las definiciones de variables dentro del nodo
    if(v[0]==='o'){const d=D(v);if(d.varName&&d.id&&d.varType&&d.id[0]==='s'&&d.varName[0]==='s')nameOf(d.id[1],d.varName[1],d.varType[1]);for(const[k,e]of v[1])collect(e)}
    else if(v[0]==='a')for(const e of v[1])collect(e);
  }
  const varName=id=>names.has(id)?names.get(id):(()=>{warnings.push('Variable con id desconocido '+id);return'_desconocida'})();
  // ---- tipos
  function litType(t){return/[.eE]/.test(t)?'Float':'Int'}
  function typeOf(n){
    if(!n||n[0]!=='o')return'any';const d=D(n);const tn=d.typeName&&d.typeName[1];if(!tn)return'any';
    const vs=d.values?d.values[1].map(D):[];const vv=i=>vs[i]&&vs[i].value;
    switch(tn){
      case'ConstFloatOrInt':return litType(vv(0)[1]);case'ConstString':return'String';case'ConstBool':return'Bool';case'ConstVector3':return'Vector3';case'Null':return'any';
      case'GetLocalVar':return types.get(vv(0)[1])||'any';
      case'GetSelfGraphProperty':return(gvars.get(vv(0)[1])||{}).type||'any';
      case'Comparer':case'Not':case'LogicalOperation':return'Bool';
      case'StrConcat':return'String';
      case'Negate':{const t=typeOf(vv(0));return NUMT.has(t)?t:'Int'}
      case'Arithmetic':{if(vs.length!==3)return'any';const a=typeOf(vv(0)),b=typeOf(vv(2));return(a==='Float'||b==='Float')?'Float':'Int'}
      case'CallDataFunc':{const f=fns.get(D(vv(0)).id[1]);return f&&f.ret||'any'}
      case'GetEntityProperty':{const cls=vv(1)[1],pr=vv(2)[1];const pi=(CTS.PROPS||[]).find(p=>p.c===cls&&p.p===pr);return(pi&&pi.tags&&pi.tags[0]!=='any'&&pi.tags[0])||'any'}
      case'NewVector3':return'Vector3';case'NewVector2':return'Vector2';
      default:{const d2=BL(tn);return d2&&d2.kind==='expr'&&d2.ret||'any'}
    }
  }
  const opVal=v=>v[0]==='l'?Number(v[1]):(v[0]==='x10'||v[0]==='x11'||v[0]==='i')?v[1]:0;
  // ---- expresiones
  function tag(w){return D(w).valueType[1]}
  function annot(s,w,predicted){const a=tag(w);return a===predicted?s:'('+s+' as '+a+')'}
  function wrapp(s){
    let depth=0,q=null;
    for(let i=0;i<s.length;i++){const c=s[i];
      if(q){if(c==='\\'&&q!=='`')i++;else if(c===q)q=null;continue}
      if(c==='"'||c==='`'||c==="'"){q=c;continue}
      if('(['.includes(c))depth++;else if(')]'.includes(c))depth--;
      else if(c===' '&&depth===0)return'('+s+')';
    }
    return s;
  }
  function argx(w,p){const v=D(w).value;if(v===undefined)return annot('_',w,p&&p.vt||'any');return annot(rx(v),w,pick(typeOf(v),p&&p.alts,p&&p.vt||'any'))}
  function rx(n){
    if(!n)return'_';
    if(n[0]!=='o')return'/*?*/';const d=D(n);const tn=d.typeName&&d.typeName[1];if(!tn){return'/*objeto*/'}
    const ws=d.values?d.values[1]:[];const vs=ws.map(D);
    const val=i=>vs[i].value;
    switch(tn){
      case'ConstFloatOrInt':return val(0)[1];
      case'ConstString':return qs(val(0)[1]);
      case'ConstBool':return val(0)[1]?'true':'false';
      case'Null':return'null';
      case'EmptyList':{const vt=ws[0]&&D(ws[0]).valueType?D(ws[0]).valueType[1]:'List';return vt==='List'?'[]':'EmptyList('+qs(vt)+')'}
      case'ConstVector3':{const v=val(0)[1];return'vec3('+v.map(x=>String(Math.round(x*1e6)/1e6)).join(', ')+')'}
      case'GetLocalVar':{const nm=idn(varName(val(0)[1]));const it=vs[0].valueType&&vs[0].valueType[1];return it&&it!=='any'?'ref('+nm+', '+qs(it)+')':nm}
      case'GetSelfGraphProperty':{const g=gvars.get(val(0)[1])||extGv(val(0)[1]);const nm='@'+idn(g.name);const it=vs[0].valueType&&vs[0].valueType[1];return it&&it!=='any'?'ref('+nm+', '+qs(it)+')':nm}
      case'Not':return'not '+wrapp(argx(ws[0],{vt:'Bool',alts:['Bool']}));
      case'Arithmetic':case'Comparer':case'LogicalOperation':{
        const isL=tn==='LogicalOperation';
        if(vs.length===3){
          const op=opVal(val(1)),sym=tn==='Arithmetic'?{1:'+',2:'-',3:'*',4:'/',5:'%'}[op]:tn==='Comparer'?{1:'<',2:'<=',3:'>=',4:'>',5:'==',6:'!='}[op]:{7:'and',8:'or'}[op];
          if(sym){
            let at=typeOf(val(0)),bt=typeOf(val(2)),pa,pb;
            if(tn==='Arithmetic'){const t=(at==='Float'||bt==='Float')?'Float':'Int';pa=at==='any'?t:at;pb=bt==='any'?t:bt}
            else if(tn==='Comparer'){pa=at;pb=bt}else{pa='Bool';pb='Bool'}
            const A=annot(wrapp(rx(val(0))),ws[0],pa),Bx=annot(wrapp(rx(val(2))),ws[2],pb);
            if(tag(ws[1])!=='Int')warnings.push('Tipo de operador distinto de Int en '+tn);
            return A+' '+sym+' '+Bx}
        }
        return tn+'('+vs.map((x,i)=>{const v=x.value;return v&&v[0]==='o'?rx(v):(v?String(opVal(v)):'')}).join(', ')+')'}
      case'StrConcat':{const ts=vs.map(x=>typeOf(x.value));const parts=vs.map((x,i)=>annot(wrapp(rx(x.value)),ws[i],ts[i]==='any'?'String':ts[i]));if(!ts.some(t=>t==='String')||parts.length<2||vs.some(x=>!x.value))return'StrConcat('+vs.map((x,i)=>x.value?annot(rx(x.value),ws[i],ts[i]==='any'?'String':ts[i]):'_').join(', ')+')';return parts.join(' + ')}
      case'Negate':return'Negate('+argx(ws[0],{vt:'Int',alts:['Int','Float']})+')';
      case'ArrayElementByIndex':return wrapp(argx(ws[0],{vt:'List',alts:['List']}))+'['+argx(ws[1],{vt:'Int',alts:['Int']})+']';
      case'CallDataFunc':{const c=D(val(0));const f=fns.get(c.id[1])||extFn(c.id[1],c.args[1].length,'any');return idn(f.name)+'('+c.args[1].map(a=>annot(rx(D(a).value),a,typeOf(D(a).value))).join(', ')+')'}
      case'GetEntityProperty':return'get('+[0,1,2,3].filter(i=>vs[i]).map((i)=>i===0?annot(rx(val(0)),ws[0],'any'):qs(val(i)[1])).join(', ')+')';
      case'NewVector3':case'NewVector2':return(tn==='NewVector3'?'vec3(':'vec2(')+vs.map((x,i)=>{const t=typeOf(x.value);return annot(rx(x.value),ws[i],t==='any'?'Float':t)}).join(', ')+')';
      default:return genericCall(tn,d,ws,vs);
    }
  }
  function extGv(id){if(!extG.has(id))extG.set(id,{name:'_externa'+(extG.size+1),type:'any',id});return extG.get(id)}
  function extFn(id,argc,ret){if(!extF.has(id))extF.set(id,{name:'_fn_externa'+(extF.size+1),argc,ret,id});return extF.get(id)}
  function genericCall(tn,d,ws,vs){
    const def=BL(tn);if(!def){unknown.add(tn);return tn+'(/*bloque desconocido*/)'}
    const args=[];const ps=def.params||[];
    vs.forEach((x,i)=>{const p=ps[Math.min(i,ps.length-1)];if(!p)return;
      if(p.k==='outvar'||p.k==='empty')return;
      const v=x.value;if(v===undefined){if(p.k==='node')args.push('_');return}
      if(p.k==='node'||(p.k==='call'||String(p.k).startsWith('obj'))){args.push(v[0]==='o'?argx(ws[i],p):'/*?*/')}
      else if(p.k==='rawstr')args.push(qs(v[1]));
      else if(p.k==='rawbool')args.push(v[1]?'true':'false');
      else if(p.k==='vec3')args.push('vec3('+v[1].join(', ')+')');
      else args.push(String(opVal(v)));
    });
    return tn+'('+args.join(', ')+')';
  }
  // ---- instrucciones
  const out=[];
  const emit=(ind,s)=>out.push('    '.repeat(ind)+s);
  function body(acts,ind){let n=0;for(const a of acts){stmt(a,ind);n++}if(!n)emit(ind,'pass')}
  function bodyOf(d,i){const b=d.bodies&&d.bodies[1][i];return b?D(b).actions[1]:[]}
  function stmt(a,ind){
    const d0=D(a);if(d0.Enabled&&!d0.Enabled[1]){const before=out.length;stmt1(a,ind);if(out.length>before)out[before]=out[before].replace(/^(\s*)/,'$1disabled ');return}
    stmt1(a,ind)}
  function stmt1(a,ind){
    const d=D(a);const tn=d.typeName[1];const ws=d.values?d.values[1]:[];const vs=ws.map(D);const val=i=>vs[i].value;
    switch(tn){
      case'DefLocalVar':{
        const vd=D(val(0));const ty=vd.varType[1];const init=vs[2]?val(2):undefined;
        if(init===undefined){emit(ind,'var '+idn(varName(vd.id[1]))+': '+ty+(vs[2]&&vs[2].valueType&&vs[2].valueType[1]!==ty?' = (_ as '+vs[2].valueType[1]+')':''));return}
        const t=typeOf(init);const pred=ty!=='any'?ty:t;
        emit(ind,'var '+idn(varName(vd.id[1]))+': '+ty+' = '+annot(rx(init),ws[2],pred));return}
      case'SetLocalVar':case'SetSelfGraphProperty':{
        const id=val(0)[1];const isG=tn==='SetSelfGraphProperty';const g=isG?gvars.get(id):null;const nm=isG?'@'+idn(g?g.name:'_desconocida'):idn(varName(id));const ty=isG?(g&&g.type):types.get(id)||'any';
        const op=opVal(val(1));const init=val(2);const t=typeOf(init);const pred=ty==='any'?t:ty;
        if(op>2)warnings.push('Operador de asignación '+op+' no soportado: se escribió como «=»');
        emit(ind,nm+(op===1?' += ':op===2?' -= ':' = ')+annot(rx(init),ws[2],pred));return}
      case'If':emit(ind,'if '+argx(ws[0],{vt:'Bool',alts:['Bool']})+':');body(bodyOf(d,0),ind+1);return;
      case'IfElse':emit(ind,'if '+argx(ws[0],{vt:'Bool',alts:['Bool']})+':');body(bodyOf(d,0),ind+1);emit(ind,'else:');body(bodyOf(d,1),ind+1);return;
      case'While':emit(ind,'while '+argx(ws[0],{vt:'Bool',alts:['Bool']})+':');body(bodyOf(d,0),ind+1);return;
      case'For':{const v=D(val(0));emit(ind,'for '+idn(varName(v.id[1]))+' in range('+[1,2,3].map(i=>argx(ws[i],{vt:'Int',alts:['Int']})).join(', ')+'):');body(bodyOf(d,0),ind+1);return}
      case'ForEach':{const v1=D(val(0)),v2=D(val(1));emit(ind,'foreach ('+idn(varName(v1.id[1]))+': '+v1.varType[1]+', '+idn(varName(v2.id[1]))+': '+v2.varType[1]+') in '+argx(ws[2],{vt:'List',alts:['List']})+':');body(bodyOf(d,0),ind+1);return}
      case'CallActionFunc':{const c=D(val(0));const f=fns.get(c.id[1])||extFn(c.id[1],c.args[1].length,null);emit(ind,idn(f.name)+'('+c.args[1].map(x=>annot(rx(D(x).value),x,typeOf(D(x).value))).join(', ')+')');return}
      case'SetEntityProperty':{
        const v=val(4);const t=typeOf(v);const sub=opVal(val(3));
        emit(ind,'set('+[annot(rx(val(0)),ws[0],'any'),qs(val(1)[1]),qs(val(2)[1]),annot(rx(v),ws[4],t==='any'?'String':t)].join(', ')+(sub?', '+sub:'')+')');return}
      case'WaitForSeconds':emit(ind,'wait('+argx(ws[0],{vt:'Int',alts:['Int']})+')');return;
      case'WaitForNextFrame':emit(ind,'wait_frame()');return;
      case'ProcessCtlBreak':emit(ind,'break');return;
      case'ProcessCtlReturnVoid':emit(ind,'return');return;
      case'DispatchUserCustomEvent':{const e=D(val(1));emit(ind,'dispatch('+[qs(e.eventUid[1]),...e.args[1].map(x=>{const v=D(x).value;return v?rx(v):'null'})].join(', ')+')');return}
    }
    const def=BL(tn);
    if(!def){unknown.add(tn);emit(ind,'# bloque desconocido: '+tn);return}
    const outs=(def.params||[]).map((p,i)=>({p,i})).filter(x=>x.p.k==='outvar');
    const call=genericCall(tn,d,ws,vs);
    if(outs.length){emit(ind,'var '+outs.map(o=>{const v=D(vs[o.i].value);return idn(varName(v.id[1]))+': '+v.varType[1]}).join(', ')+' = '+call)}
    else emit(ind,call);
    if(def.kind==='control'||(def.bodies>1)){const bs=d.bodies[1];emit(ind,'# (bloque con cuerpos: '+tn+')')}
  }
  // ---- salida
  const lines=[];
  const flush=()=>{lines.push(...out);out.length=0};
  for(const vd of gvars.values()){
    const d=vd.def;const dv=D(d.defaultValue);const v=dv.value;let lit='';
    if(v&&v[0]==='l')lit=' = '+v[1].toString();else if(v&&v[0]==='i')lit=' = '+v[1];else if(v&&v[0]==='f')lit=' = '+String(Math.round(v[1]*1e6)/1e6);else if(v&&v[0]==='b')lit=' = '+(v[1]?'true':'false');else if(v&&v[0]==='s')lit=' = '+qs(v[1]);
    else if(v&&v[0]==='o'&&!(v[1].find(x=>x[0]==='contents')&&v[1].find(x=>x[0]==='contents')[1][1].length))warnings.push('Valor inicial de @'+vd.name+' no soportado');
    lines.push('graphvar '+idn(vd.name)+': '+vd.type+lit);
  }
  if(gvars.size)lines.push('');
  for(const n of contents){
    const d=D(n);const tn=d.typeName[1];reset();alias=findAlias(n);collect(n);
    const vals=d.values?d.values[1].map(D):[];
    if(tn.startsWith('DefFunc')){
      const fd=D(vals[0].value);const f=fns.get(fd.id[1]);
      f.params.forEach(p=>nameOf(p.id[1],p.varName[1],p.varType[1]));
      emit(0,'fn '+idn(f.name)+'('+f.params.map(p=>idn(varName(p.id[1]))+': '+p.varType[1]).join(', ')+')'+(f.ret?' -> '+f.ret:'')+':');
      const b0=bodyOf(d,0);body(b0,1);
      if(f.ret){const b1=D(d.bodies[1][1]);const rv=b1.values?D(b1.values[1][0]):null;if(rv&&rv.value){const rvt=typeOf(rv.value);emit(1,'return '+annot(rx(rv.value),b1.values[1][0],f.ret!=='any'?f.ret:rvt))}else emit(1,'return null')}
    }else if(tn==='OnAwake'||tn==='OnUpdate'){emit(0,'on '+(tn==='OnAwake'?'awake':'update')+':');body(bodyOf(d,0),1)}
    else if(tn==='OnPressHudButton'||tn==='OnReleaseHudButton'){
      const e=D(vals[0].value);const pv=D(vals[1].value);let w=e.widgetId?String(e.widgetId[1]):'0';
      if(widgetPath&&widgetPath[e.widgetId[1]])w=qs(widgetPath[e.widgetId[1]]);
      emit(0,'on '+(tn==='OnPressHudButton'?'press':'release')+'('+w+', '+idn(varName(pv.id[1]))+'):');body(bodyOf(d,0),1)}
    else if(tn==='UserCustomEvent'){
      const e=D(vals[0].value);emit(0,'on custom('+[qs(e.eventUid[1]),...e.paramDefines[1].map(p=>idn(varName(D(p).id[1])))].join(', ')+'):');body(bodyOf(d,0),1)}
    else{
      if(tn==='CallActionFunc'){const c=D(vals[0].value);const f=fns.get(c.id[1])||extFn(c.id[1],c.args[1].length,null);emit(0,'start '+idn(f.name)+'('+c.args[1].map(x=>annot(rx(D(x).value),x,typeOf(D(x).value))).join(', ')+'):');body([],1)}
      else if(tn==='DispatchUserCustomEvent'){const e=D(vals[1].value);emit(0,'start dispatch('+[qs(e.eventUid[1]),...e.args[1].map(x=>{const v=D(x).value;return v?rx(v):'null'})].join(', ')+'):');body([],1)}
      else{const def=BL(tn);if(!def){unknown.add(tn);emit(0,'# bloque superior desconocido: '+tn)}
      else{const outs=[];{const ps0=def.params||[];vals.forEach((x,i)=>{const p=ps0[Math.min(i,ps0.length-1)];if(p&&p.k==='outvar'&&x.value&&x.value[0]==='o'&&D(x.value).id)outs.push(idn(varName(D(x.value).id[1])))})}emit(0,'start '+genericCall(tn,d,d.values?d.values[1]:[],vals)+(outs.length?' -> '+outs.join(', '):'')+':');body(bodyOf(d,0),1)}}
    }
    flush();lines.push('');
  }
  const ext=[];for(const g of extG.values())ext.push('extern graphvar '+idn(g.name)+': '+g.type+' id '+qs(g.id));for(const f of extF.values())ext.push('extern fn '+idn(f.name)+'('+Array.from({length:f.argc},(_,i)=>'p'+(i+1)+': any').join(', ')+')'+(f.ret?' -> '+f.ret:'')+' id '+qs(f.id));
  const text=(ext.length?ext.join('\n')+'\n\n':'')+lines.join('\n');
  return{text:text.replace(/\n+$/,'\n'),warnings,unknown:[...unknown],gvarCount:gvars.size,externs:ext.length};
}
CTS.decompileGraph=decompileGraph;
})(typeof window!=='undefined'?window:globalThis);

/* ===== HUD: widgets <-> bytes, y armado de plantillas ===== */
(function(G){
const CTS=G.CTS=G.CTS||{};
const {ld,vi,vint,fields,concat,utf8,unutf8,rvint}=CTS;
const F32=x=>{const u=new Uint8Array(4);new DataView(u.buffer).setFloat32(0,x,true);return u};
const TAG5=f=>vint((f<<3)|5);
function vec2(x,y){const p=[];if(x!==0)p.push(TAG5(1),F32(x));if(y!==0)p.push(TAG5(2),F32(y));return concat(p)}
function vec2f(a,b){return concat([TAG5(1),F32(a),TAG5(2),F32(b)])}
const SCALE=concat([TAG5(1),F32(1),TAG5(2),F32(1),TAG5(3),F32(1)]);
const FFFF=0xffffffffffffffffn;
function colorToBig(s){ // '#RRGGBB' | '#RRGGBBAA' | 'FFFFFF01' -> uint64 firmado-extendido
  s=String(s).replace('#','');if(s.length===6)s+='FF';if(!/^[0-9a-fA-F]{8}$/.test(s))throw new Error('color inválido «'+s+'» (usa #RRGGBB o #RRGGBBAA)');
  const c=parseInt(s,16)>>>0;return c<0x80000000?BigInt(c):(0xffffffff00000000n|BigInt(c));
}
function bigToColor(b){const x=BigInt.asUintN(32,BigInt(b));return '#'+x.toString(16).toUpperCase().padStart(8,'0')}
const half=vec2f(.5,.5);
function rect(w,h,depth,color){return concat([vi(1,Math.round(w)),vi(2,Math.round(h)),vi(3,depth),vi(4,1),vi(5,1),vi(6,color),ld(7,half),ld(8,half),ld(9,vec2f(w,h)),ld(10,half)])}
const ALIGN={left:1,center:2,right:3};const ALIGN_R={1:'left',2:'center',3:'right'};
function imagePayload(w){return ld(7,concat([ld(1,rect(w.w,w.h,w.depth,w.cb)),ld(2,utf8(w.sprite)),vi(4,1),vi(5,1),vi(6,1),vi(7,1),vi(8,1),vi(10,4),TAG5(11),F32(1),vi(14,FFFF),vi(15,18446744072412639999n)]))}
function labelPayload(w){return ld(6,concat([ld(1,rect(w.w,w.h,w.depth,w.cb)),ld(2,utf8(w.text)),vi(3,w.font),...(w.align?[vi(4,w.align)]:[]),...(w.extra7?[vi(7,1)]:[])]))}
function buttonPayload(w){return ld(8,concat([ld(1,rect(w.w,w.h,w.depth,w.cb)),ld(2,utf8(w.sprite)),vi(3,w.c3),vi(4,1),vi(5,w.c5),vi(6,w.c6),vi(8,30),vi(9,22),vi(10,11),vi(11,20)]))}
function containerPayload(w){return ld(5,rect(w.w,w.h,w.depth,w.cb))}
const KINDS={container:0,image:1,label:2,button:3};
function transform(x,y){const p=vec2(x,y);return ld(3,concat([ld(1,concat([ld(1,p),ld(2,new Uint8Array(0)),ld(3,SCALE)])),ld(2,p)]))}
function header(w){
  const pay=w.kind==='image'?imagePayload(w):w.kind==='label'?labelPayload(w):w.kind==='button'?buttonPayload(w):containerPayload(w);
  return concat([vi(1,w.id),vi(2,1),transform(w.x,w.y),...(KINDS[w.kind]?[vi(4,KINDS[w.kind])]:[]),pay,ld(11,utf8(w.name))]);
}
function encodeNode(w){return concat([ld(1,w.rawhdr?w.rawhdr:header(w)),ld(2,utf8(w.name)),...w.kids.map(k=>ld(3,encodeNode(k)))])}
function defaults(w){
  w.x=w.x||0;w.y=w.y||0;
  if(w.w==null)w.w=100;if(w.h==null)w.h=100;
  w.color=w.color||(w.kind==='container'?'FFFFFFFF':w.kind==='button'?'FFFFFF01':'FFFFFFFF');
  w.cb=w.kind==='container'?FFFF:colorToBig(w.color);
  if(w.kind==='image'&&!w.sprite)w.sprite='T_34_M_WS_ICON_SQUARE';
  if(w.kind==='label'){if(w.text==null)w.text='';if(!w.font)w.font=20;if(w.align==null)w.align=2}
  if(w.kind==='button'){if(!w.sprite)w.sprite='UGC_Btn_02_Big_Normal';const cv=(v,d)=>v==null?d:(typeof v==='bigint'?v:BigInt('0x'+v));w.c3=cv(w.c3,0xFFFFFFFF808080FFn);w.c5=cv(w.c5,0xFFFFFFFFFFFFFF01n);w.c6=cv(w.c6,0xFFFFFFFFB7A37BFFn)}
}
/* asigna ids (preorden+1) y profundidad (preorden+3); devuelve lista plana */
function layout(roots,startId){
  roots=Array.isArray(roots)?roots:[roots];const flat=[];
  const walk=(n,path)=>{n.path=path.concat([n.name]);n.idx=flat.length;flat.push(n);for(const k of n.kids)walk(k,n.path)};
  roots.forEach(r=>walk(r,[]));
  let mx=0;for(const n of flat)if(n.id!=null)mx=Math.max(mx,n.id);
  let next=Math.max(mx,(startId||1)-1)+1;
  flat.forEach((n,i)=>{if(n.id==null)n.id=next++;if(n.depth==null)n.depth=i+3;defaults(n)});
  return flat;
}
function encodeTree(roots,meta){
  roots=Array.isArray(roots)?roots:[roots];
  const flat=layout(roots);
  const hudid=meta.hudId||2,W=meta.width||1048,H=meta.height||590;
  const hdr=concat([vi(1,W),vi(2,H),vi(3,hudid),ld(4,concat([ld(1,new Uint8Array(0)),ld(2,new Uint8Array(0)),ld(3,SCALE)]))]);
  const nxt=Math.max(meta.nextId||0,Math.max(...flat.map(n=>n.id))+1);
  return{bytes:ld(12,ld(1,concat([ld(1,hdr),...roots.map(r=>ld(2,encodeNode(r))),ld(3,utf8(meta.treeName||meta.name||'HUD')),vi(4,hudid),vi(5,nxt)]))),flat,nxt};
}
/* ---------- DSL de widgets ---------- */
function splitTokens(s){return s.match(/\w+=(?:"(?:[^"\\]|\\.)*"|`[^`]*`|\S+)|"(?:[^"\\]|\\.)*"|`[^`]*`|\S+/g)||[]}
const unq=t=>t[0]==='"'?t.slice(1,-1).replace(/\\n/g,'\n').replace(/\\"/g,'"').replace(/\\\\/g,'\\'):t[0]==='`'?t.slice(1,-1):t;
const qq=s=>'"'+String(s).replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,'\\n')+'"';
function parseWidgets(src){
  const errors=[],meta={name:'HUD',hudId:2,width:1048,height:590};const roots=[];const stack=[];
  const lines=src.replace(/\r\n?/g,'\n').split('\n');
  lines.forEach((raw,i)=>{
    const ln=i+1,t=raw.trim();if(!t||t[0]==='#')return;
    const indent=/^[ \t]*/.exec(raw)[0].replace(/\t/g,'    ').length;
    const tok=splitTokens(t.replace(/\s+#.*$/,''));const kind=tok[0];
    if(kind==='hud'){for(const a of tok.slice(1)){const m=/^(\w+)=(.*)$/.exec(a);if(!m){errors.push({line:ln,col:1,msg:'En «hud» usa clave=valor',level:'error'});continue}
        if(m[1]==='name')meta.name=unq(m[2]);else if(m[1]==='id')meta.hudId=parseInt(m[2],10);else if(m[1]==='size'){const[w,h]=m[2].split('x').map(Number);meta.width=w;meta.height=h}else if(m[1]==='treename')meta.treeName=unq(m[2]);else errors.push({line:ln,col:1,msg:'Atributo de hud desconocido: «'+m[1]+'»',level:'warning'})}return}
    if(!(kind in KINDS)){errors.push({line:ln,col:1,msg:'Tipo de widget desconocido «'+kind+'». Usa: container, image, label, button',level:'error'});return}
    if(tok.length<2){errors.push({line:ln,col:1,msg:'Falta el nombre del widget: '+kind+' Nombre …',level:'error'});return}
    const w={kind,name:unq(tok[1]),kids:[],ln};
    for(const a of tok.slice(2)){
      const m=/^(\w+)=(.*)$/.exec(a);if(!m){errors.push({line:ln,col:1,msg:'Atributo mal escrito «'+a+'» (usa clave=valor)',level:'error'});continue}
      const k=m[1],v=m[2];
      try{
        if(k==='pos'||k==='size'){const p=v.split(',').map(Number);if(p.length!==2||p.some(Number.isNaN))throw new Error(k+' debe ser dos números separados por coma: '+k+'=10,20');if(k==='pos'){w.x=p[0];w.y=p[1]}else{w.w=p[0];w.h=p[1]}}
        else if(k==='color'){colorToBig(v);w.color=v.replace('#','')}
        else if(k==='sprite')w.sprite=unq(v);
        else if(k==='text')w.text=unq(v);
        else if(k==='font'){w.font=parseInt(v,10);if(Number.isNaN(w.font))throw new Error('font debe ser un número')}
        else if(k==='align'){if(!(v in ALIGN))throw new Error('align: left, center o right');w.align=ALIGN[v]}
        else if(k==='extra7')w.extra7=v==='1'||v==='true';
        else if(k==='c3'||k==='c5'||k==='c6'){if(!/^[0-9a-fA-F]{1,16}$/.test(v))throw new Error(k+' debe ser hexadecimal');w[k]=v}
        else if(k==='id'){w.id=parseInt(v,10);if(Number.isNaN(w.id))throw new Error('id debe ser un número')}
        else if(k==='depth'){w.depth=parseInt(v,10)}
        else if(k==='raw')w.rawhdr=Uint8Array.from(v.match(/../g).map(h=>parseInt(h,16)));
        else errors.push({line:ln,col:1,msg:'Atributo «'+k+'» desconocido para '+kind,level:'warning'});
      }catch(e){errors.push({line:ln,col:1,msg:e.message,level:'error'})}
    }
    if(kind!=='label'&&(w.text!=null||w.font!=null))errors.push({line:ln,col:1,msg:'text/font solo se usan en label',level:'warning'});
    while(stack.length&&stack[stack.length-1].indent>=indent)stack.pop();
    if(!stack.length){roots.push(w)}
    else{const par=stack[stack.length-1].w;if(par.kind!=='container'&&par.kind!=='button'){errors.push({line:ln,col:1,msg:'«'+par.name+'» ('+par.kind+') no puede tener hijos; usa container',level:'warning'})}par.kids.push(w)}
    stack.push({indent,w});
  });
  if(!roots.length&&!errors.length)errors.push({line:1,col:1,msg:'No hay widgets: empieza con «container Box pos=0,0 size=100,100»',level:'error'});
  if(roots.length){const seen=new Map(),ids=new Map();const chk=(n,path)=>{const p=path+'/'+n.name;if(seen.has(p))errors.push({line:n.ln,col:1,msg:'Ruta repetida «'+p+'» (dos hermanos con el mismo nombre)',level:'warning'});seen.set(p,1);if(n.id!=null){if(ids.has(n.id))errors.push({line:n.ln,col:1,msg:'Id '+n.id+' repetido (también en la línea '+ids.get(n.id)+')',level:'error'});ids.set(n.id,n.ln)}for(const k of n.kids)chk(k,p)};
    roots.forEach(r=>chk(r,''))}
  return{root:roots[0],roots,meta,errors};
}
const f1=x=>{if(x===0||!isFinite(x))return String(x);const t=Math.fround(x);for(let p=1;p<=9;p++){const s=t.toPrecision(p);if(Math.fround(parseFloat(s))===t){return String(parseFloat(s))}}return String(t)};
function widgetsToText(roots,meta){roots=Array.isArray(roots)?roots:[roots];
  const lines=['hud name='+qq(meta.name||'HUD')+' id='+(meta.hudId||2)+' size='+(meta.width||1048)+'x'+(meta.height||590)+(meta.treeName&&meta.treeName!==meta.name?' treename='+qq(meta.treeName):'')];
  const w=(n,ind)=>{
    const a=[n.kind,/^[\w]+$/.test(n.name)?n.name:qq(n.name),'pos='+f1(n.x)+','+f1(n.y),'size='+f1(n.w)+','+f1(n.h)];
    if(n.id!=null)a.push('id='+n.id);if(n.depth!=null&&n.keepDepth)a.push('depth='+n.depth);
    if(n.kind!=='container')a.push('color=#'+n.color);
    if(n.kind==='image'||n.kind==='button')if(n.sprite)a.push('sprite='+(/^[\w*.\-]+$/.test(n.sprite)?n.sprite:qq(n.sprite)));
    if(n.kind==='label'){a.push('text='+qq(n.text));a.push('font='+n.font);if(n.align!=null)a.push('align='+ALIGN_R[n.align]);if(n.extra7)a.push('extra7=1')}
    if(n.kind==='button'){if(n.c3Hex)a.push('c3='+n.c3Hex);if(n.c5Hex)a.push('c5='+n.c5Hex);if(n.c6Hex)a.push('c6='+n.c6Hex)}
    if(n.rawhdr)a.push('raw='+[...n.rawhdr].map(b=>b.toString(16).padStart(2,'0')).join(''));
    lines.push('    '.repeat(ind)+a.join(' '));for(const k of n.kids)w(k,ind+1);
  };roots.forEach(r=>w(r,0));
  return lines.join('\n')+'\n';
}
/* ---------- lectura del árbol (campo 12) ---------- */
function f32at(u8){return new DataView(u8.buffer,u8.byteOffset,u8.byteLength).getFloat32(0,true)}
function readVec2(b){let x=0,y=0;if(b&&b.length)for(const f of fields(b)){if(f.f===1)x=f32at(f.pl);if(f.f===2)y=f32at(f.pl)}return[x,y]}
function decodeNode(b){
  let hdr=null,name='',kids=[];for(const f of fields(b)){if(f.f===1)hdr=f.pl;else if(f.f===2)name=unutf8(f.pl);else if(f.f===3)kids.push(f.pl)}
  const h={};for(const f of fields(hdr))h[f.f]=f.pl;
  const kind=({0:'container',1:'image',2:'label',3:'button'})[h[4]||0];
  const tr=fields(h[3]);const pos=readVec2(fields(tr.find(x=>x.f===1).pl).find(x=>x.f===1).pl);
  const key={container:5,image:7,label:6,button:8}[kind];const pp=h[key];
  const pf=kind==='container'?fields(pp):fields(fields(pp).find(x=>x.f===1).pl);const rc={};for(const f of pf)rc[f.f]=f.pl;
  const size=readVec2(rc[9]);const w={kind,name,x:pos[0],y:pos[1],w:size[0],h:size[1],kids:[],color:kind==='container'?'FFFFFFFF':bigToColor(rc[6]).slice(1),id:h[1],depth:rc[3],keepDepth:true};
  if(kind!=='container'){const pay={};for(const f of fields(pp))pay[f.f]=f.pl;
    if(kind==='image')w.sprite=unutf8(pay[2]);
    if(kind==='label'){w.text=unutf8(pay[2]);w.font=Number(pay[3]);w.align=pay[4]!=null?Number(pay[4]):null;w.extra7=pay[7]!=null}
    if(kind==='button'){w.sprite=unutf8(pay[2]);const hx=v=>BigInt(v).toString(16).toUpperCase();w.c3Hex=hx(pay[3]);w.c5Hex=hx(pay[5]);w.c6Hex=hx(pay[6]);w.c3=w.c3Hex;w.c5=w.c5Hex;w.c6=w.c6Hex}}
  // si la reconstrucción no es idéntica, conservar la cabecera original
  const test=Object.assign({},w);defaults(test);
  const re=header(Object.assign(test,{id:w.id,depth:w.depth}));
  if(re.length!==hdr.length||re.some((v,i)=>v!==hdr[i]))w.rawhdr=hdr;
  for(const k of kids)w.kids.push(decodeNode(k));
  return w;
}
function decodeTree(f12){
  const tree=fields(fields(f12)[0].pl);const t={};for(const f of tree)t[f.f]=f.pl;
  const hdr={};for(const f of fields(t[1]))hdr[f.f]=f.pl;
  const roots=tree.filter(f=>f.f===2).map(f=>decodeNode(f.pl));
  return{root:roots[0],roots,meta:{name:'',treeName:unutf8(t[3]),hudId:Number(t[4]),width:Number(hdr[1]),height:Number(hdr[2]),nextId:Number(t[5])}};
}
/* ---------- plantillas ---------- */
const NEG1=Uint8Array.from([0x08,0x8f,0xd4,0xfe,0xff,0xff,0xff,0xff,0xff,0xff,0x01]),NEG2=Uint8Array.from([0x08,0x8e,0xd4,0xfe,0xff,0xff,0xff,0xff,0xff,0xff,0x01]);
async function buildTemplateData(o){
  // o: {kind:'script'|'hud', guid,name,desc,cover(Uint8Array),graphTop(array),treeBytes,hudId,nxt,nblocks,nwidgets,graphId}
  const graphBytes=CTS.serGraph(o.graphTop);const gz=await CTS.gzip(graphBytes);
  const wrap=ld(5,concat([ld(1,gz),vi(2,5)]));
  if(o.kind==='script'){
    return concat([ld(1,utf8(o.guid)),ld(2,utf8(o.name)),ld(3,o.cover),wrap,ld(13,utf8(o.desc||'')),ld(14,vi(3,o.nblocks)),vi(15,3)]);
  }
  const binding=concat([ld(1,utf8('HudID-'+o.hudId)),ld(2,utf8('CustomHud')),ld(3,utf8(o.graphId)),ld(4,concat([NEG1,ld(2,vi(5,o.hudId))])),ld(4,concat([NEG2,ld(2,vi(5,o.nxt))])),ld(9,Uint8Array.from([0x16,0x0a,0xa4,0x01]))]);
  return concat([ld(1,utf8(o.guid)),ld(2,utf8(o.name)),ld(3,o.cover),ld(4,binding),wrap,o.treeBytes,ld(14,vi(4,o.nwidgets)),vi(15,2)]);
}
function countTypeNames(v){let n=0;(function w(x){if(x[0]==='o'){for(const[k,e]of x[1]){if(k==='typeName'&&e[0]==='s')n++;w(e)}}else if(x[0]==='a')x[1].forEach(w)})(v);return n}
async function zipTemplate(kind,guid,templateData,cover){
  const root=kind==='hud'?'HudTemplate/':'BlockTemplate/';
  const ents=[];if(root)ents.push({name:root,dir:true});
  ents.push({name:root+guid+'/',dir:true},{name:root+guid+'/Cover.bytes',data:cover},{name:root+guid+'/TemplateData.bytes',data:templateData});
  return CTS.zipWrite(ents,true);
}
function readTemplates(zipBytes){
  const ents=CTS.zipRead(zipBytes);const out=[];
  for(const e of ents){
    if(!e.name.endsWith('TemplateData.bytes'))continue;
    const base=e.name.slice(0,-'TemplateData.bytes'.length);const cov=ents.find(x=>x.name===base+'Cover.bytes');
    const f={};for(const x of fields(e.data))f[x.f]=x;
    const kind=(f[4]&&f[12])?'hud':'script';
    const gz=fields(f[5].pl).find(x=>x.f===1).pl;
    out.push({kind,guid:unutf8(f[1].pl),name:f[2]?unutf8(f[2].pl):'',desc:f[13]?unutf8(f[13].pl):'',cover:cov?cov.data:f[3].pl,graphBytes:CTS.gunzip(gz),f12:f[12]?f[12].pl:null,f4:f[4]?f[4].pl:null});
  }
  return out;
}
Object.assign(CTS,{parseWidgets,widgetsToText,encodeTree,decodeTree,layout,buildTemplateData,zipTemplate,readTemplates,countTypeNames,colorToBig,bigToColor,KINDS});
})(typeof window!=='undefined'?window:globalThis);

/* ===== catálogo ampliado (block_script_feeding.bytes + tus mapas) ===== */
(function(G){const CTS=G.CTS;const N={"OnMatchStart":{"kind":"event","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnRoundStart":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"outvar","alts":["Int"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnRoundEnd":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"outvar","alts":["Int"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPhaseStart":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Phase","k":"outvar","alts":["Phase"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPhaseEnd":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Phase","k":"outvar","alts":["Phase"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnUserQuit":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPlayerDead":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPlayerAssist":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]},{"n":"p2","vt":"Player","k":"outvar","alts":["Player"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPlayerDamage":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]},{"n":"p2","vt":"Player","k":"outvar","alts":["Player"]},{"n":"p3","vt":"DamageType","k":"outvar","alts":["DamageType"]},{"n":"p4","vt":"Int","k":"outvar","alts":["Int"]},{"n":"p5","vt":"HitBodyPart","k":"outvar","alts":["HitBodyPart"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnTeamACE":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Team","k":"outvar","alts":["Team"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPlayerDisconnect":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPlayerReconnect":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnClientCameraRayCast":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]},{"n":"p2","vt":"Bool","k":"outvar","alts":["Bool"]},{"n":"p3","vt":"Vector3","k":"outvar","alts":["Vector3"]},{"n":"p4","vt":"Vector3","k":"outvar","alts":["Vector3"]},{"n":"p5","vt":"Vector3","k":"outvar","alts":["Vector3"]},{"n":"p6","vt":"Entity","k":"outvar","alts":["Entity"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnFixedUpdate":{"kind":"event","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnGamePause":{"kind":"event","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnUserQuitOrUserMacthEnd":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnReceiveDebugCommand":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"DebugCommandType","k":"outvar","alts":["DebugCommandType"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnObserverJoin":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Observer","k":"outvar","alts":["Observer"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"IsSubClassOf":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DeleteEntity":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetActive":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetReplicationDataSmoothly":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"rawstr","alts":["String"]},{"n":"p3","vt":"Property","k":"rawstr","alts":["Property"]},{"n":"p4","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetParent":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ClearAllChildren":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetChildByIndex":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DirtyWordFilter":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"String","k":"node","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AddBot":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DeleteBot":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PrintError":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"HasComponent":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetTypeName":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AllObservers":{"kind":"expr","ret":"any","bodies":-1,"hasValues":false,"params":[],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"FindStraightPath":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]},{"n":"p4","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateLevelObject":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"DynamicCreateItemID","k":"node","alts":["DynamicCreateItemID"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DynamicCreateItemID":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"DynamicCreateItemID","k":"rawint","alts":["DynamicCreateItemID"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AllLevelObjs":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"LevelObjType","k":"rawstr","alts":["LevelObjType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"RefreshSpawnableEntity":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"EntityGetter":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"LevelObject","k":"rawstr","alts":["LevelObject"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetInTheVehicle":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"SeatType","k":"node","alts":["SeatType"]},{"n":"p4","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SeatType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"SeatType","k":"rawint","alts":["SeatType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"StartParachute":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]},{"n":"p3","vt":"any","k":"node","alts":["any"]},{"n":"p4","vt":"any","k":"node","alts":["any"]},{"n":"p5","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateAirDropEntity":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AddItemToCharacter":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"ItemGoodsIDType","k":"node","alts":["ItemGoodsIDType"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ItemGoodsIDType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"ItemGoodsIDType","k":"rawint","alts":["ItemGoodsIDType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlayerRemoveItem":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DisablePickupItem":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ClearInventory":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetPlayerBagItemCount":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DestroyEquipmentBySlot":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"EquipSlotType","k":"node","alts":["EquipSlotType"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"EquipSlotType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"EquipSlotType","k":"rawint","alts":["EquipSlotType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SwitchWeaponBySlot":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ToggleSpecialItemState":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"SpecialItemGoodsIDType","k":"node","alts":["SpecialItemGoodsIDType"]},{"n":"p3","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p4","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SpecialItemGoodsIDType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"SpecialItemGoodsIDType","k":"rawint","alts":["SpecialItemGoodsIDType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetPlayerItems":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AddAttachmentsToPlayer":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"SwitchWeaponEquipSlot","k":"node","alts":["SwitchWeaponEquipSlot"]},{"n":"p3","vt":"ItemGoodsIDType","k":"node","alts":["ItemGoodsIDType"]},{"n":"p4","vt":"String","k":"outvar","alts":["String"]},{"n":"p5","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SwitchWeaponEquipSlot":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"SwitchWeaponEquipSlot","k":"rawint","alts":["SwitchWeaponEquipSlot"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetPlayerEquipments":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"EquipmentSlot","k":"node","alts":["EquipmentSlot"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]},{"n":"p4","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"EquipmentSlot":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"EquipmentSlot","k":"rawint","alts":["EquipmentSlot"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DropItemEntity":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"RemoveResidualItems":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AddPickUpAtPosition":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"ItemGoodsIDType","k":"node","alts":["ItemGoodsIDType"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DisableDropItem":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateCustomHud":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"rawint","alts":["Int"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"EntityTakeDamage":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"DamageType","k":"node","alts":["DamageType"]},{"n":"p4","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DamageType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"DamageType","k":"rawint","alts":["DamageType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ResetPlayable":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlayPlayable":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PausePlayable":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreatePlayableTrajectory":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p4","vt":"Int","k":"node","alts":["Int"]},{"n":"p5","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p6","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreatePlayablePosFollow":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p4","vt":"CoordinateType","k":"node","alts":["CoordinateType"]},{"n":"p5","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p6","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CurveEvaluate":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetResultFromCurve":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"any","k":"node","alts":["any"]},{"n":"p4","vt":"any","k":"node","alts":["any"]},{"n":"p5","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateEffectEntityV2":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"any","k":"node","alts":["any"]},{"n":"p4","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p5","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateAlongPathMotion":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"any","k":"node","alts":["any"]},{"n":"p4","vt":"Int","k":"node","alts":["Int"]},{"n":"p5","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p6","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p7","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"NotifyPlaySoundV2":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"EnableDefaultAI":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AIAttackEntity":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PatrolTo":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p4","vt":"PatrolStyleType","k":"node","alts":["PatrolStyleType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PatrolStyleType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PatrolStyleType","k":"rawint","alts":["PatrolStyleType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PatrolAlong":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"PatrolType","k":"node","alts":["PatrolType"]},{"n":"p4","vt":"PatrolStyleType","k":"node","alts":["PatrolStyleType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PatrolType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PatrolType","k":"rawint","alts":["PatrolType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateZombie":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"AIType","k":"node","alts":["AIType"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p5","vt":"ActionType","k":"node","alts":["ActionType"]},{"n":"p6","vt":"any","k":"node","alts":["any"]},{"n":"p7","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AIType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"AIType","k":"rawint","alts":["AIType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ActionType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"ActionType","k":"rawint","alts":["ActionType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetBlackBoard":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"node","alts":["String"]},{"n":"p3","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetBlackBoard":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"node","alts":["String"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetBTreeNodeParam":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"node","alts":["String"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ClearAllPropertyFactor":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ModifyFormulaProperty":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"rawstr","alts":["String"]},{"n":"p3","vt":"Property","k":"rawstr","alts":["Property"]},{"n":"p4","vt":"PropertyModifyType","k":"node","alts":["PropertyModifyType"]},{"n":"p5","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PropertyModifyType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PropertyModifyType","k":"rawint","alts":["PropertyModifyType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetFormulaProperty":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"rawstr","alts":["String"]},{"n":"p3","vt":"Property","k":"rawstr","alts":["Property"]},{"n":"p4","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ClearSingleFormulaProperty":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"rawstr","alts":["String"]},{"n":"p3","vt":"Property","k":"rawstr","alts":["Property"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"MutePlayerVoice":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"MutePlayerQuickChat":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetFreeChatChannel":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"FreeChatChannel","k":"node","alts":["FreeChatChannel"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"FreeChatChannel":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"FreeChatChannel","k":"rawint","alts":["FreeChatChannel"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetChatChannel":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"JoinChatChannel":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"LeaveChatChannel":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"UploadMatchResult":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"any","k":"node","alts":["any"]},{"n":"p4","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"IsChatChannelEmpty":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnDestroy":{"kind":"event","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnEnable":{"kind":"event","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnDisable":{"kind":"event","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnChangeTeam":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Team","k":"outvar","alts":["Team"]},{"n":"p2","vt":"Team","k":"outvar","alts":["Team"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPlayerOutOfSync":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]},{"n":"p2","vt":"Bool","k":"outvar","alts":["Bool"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PauseGame":{"kind":"action","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ResumeGame":{"kind":"action","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OpenSafeZone":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"Int","k":"node","alts":["Int"]},{"n":"p5","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CloseSafeZone":{"kind":"action","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"MoveSafeZone":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"Int","k":"node","alts":["Int"]},{"n":"p5","vt":"Int","k":"node","alts":["Int"]},{"n":"p6","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetServerTimestampMs":{"kind":"expr","ret":"any","bodies":-1,"hasValues":false,"params":[],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlayerAddHP":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"TeleportPlayerPositionAndForward":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetMatchCanMove":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetPlayerBehaviorStatus":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"PlayerBehaviorType","k":"node","alts":["PlayerBehaviorType"]},{"n":"p3","vt":"PlayerBehaviorStatus","k":"node","alts":["PlayerBehaviorStatus"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlayerBehaviorType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PlayerBehaviorType","k":"rawint","alts":["PlayerBehaviorType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlayerBehaviorStatus":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PlayerBehaviorStatus","k":"rawint","alts":["PlayerBehaviorStatus"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlayerSetForward":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"HitFlyPlayer":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"Int","k":"node","alts":["Int"]},{"n":"p5","vt":"Int","k":"node","alts":["Int"]},{"n":"p6","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetPlayerHubSwitch":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"PlayerHudSwitchType","k":"node","alts":["PlayerHudSwitchType"]},{"n":"p3","vt":"CommonHudSwitchValue","k":"node","alts":["CommonHudSwitchValue"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlayerHudSwitchType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PlayerHudSwitchType","k":"rawint","alts":["PlayerHudSwitchType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CommonHudSwitchValue":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"CommonHudSwitchValue","k":"rawint","alts":["CommonHudSwitchValue"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetRandomSpawnPosVec3":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetPlayerFallingDamage":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetOutTheVehicle":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"QuitFameOnNextFrame":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetPetSkill":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ResetPetSkill":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SwitchPetSkill":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"PetSkillID","k":"node","alts":["PetSkillID"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PetSkillID":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PetSkillID","k":"rawint","alts":["PetSkillID"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ProcessCtlContinue":{"kind":"action","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetAttackableTeam":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetTeammateNearPosVec3":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetActualAttackAbleEntity":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"JoinTeam":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"EliminateOnNextFrame":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"JoinNewTeam":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"outvar","alts":["String"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"IsEntityInsideSphere":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"IsEntityInsideCylinder":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"Int","k":"node","alts":["Int"]},{"n":"p5","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"IsEntityInsideBox":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"Int","k":"node","alts":["Int"]},{"n":"p5","vt":"Int","k":"node","alts":["Int"]},{"n":"p6","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"IsEntityInsideSector":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"Int","k":"node","alts":["Int"]},{"n":"p5","vt":"Int","k":"node","alts":["Int"]},{"n":"p6","vt":"Int","k":"node","alts":["Int"]},{"n":"p7","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SingleRaycast":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"any","k":"node","alts":["any"]},{"n":"p5","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p6","vt":"String","k":"outvar","alts":["String"]},{"n":"p7","vt":"String","k":"outvar","alts":["String"]},{"n":"p8","vt":"String","k":"outvar","alts":["String"]},{"n":"p9","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"MultiRaycast":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"any","k":"node","alts":["any"]},{"n":"p5","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p6","vt":"String","k":"outvar","alts":["String"]},{"n":"p7","vt":"String","k":"outvar","alts":["String"]},{"n":"p8","vt":"String","k":"outvar","alts":["String"]},{"n":"p9","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"BoxCast":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p4","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p5","vt":"Int","k":"node","alts":["Int"]},{"n":"p6","vt":"any","k":"node","alts":["any"]},{"n":"p7","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p8","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SphereCast":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p4","vt":"Int","k":"node","alts":["Int"]},{"n":"p5","vt":"any","k":"node","alts":["any"]},{"n":"p6","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p7","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CapsuleCast":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]},{"n":"p3","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p4","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p5","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p6","vt":"Int","k":"node","alts":["Int"]},{"n":"p7","vt":"any","k":"node","alts":["any"]},{"n":"p8","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p9","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"BoxOverlap":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p4","vt":"any","k":"node","alts":["any"]},{"n":"p5","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p6","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SphereOverlap":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"any","k":"node","alts":["any"]},{"n":"p4","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p5","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CapsuleOverlap":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]},{"n":"p3","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p4","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p5","vt":"any","k":"node","alts":["any"]},{"n":"p6","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p7","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SingleCapsuleCast":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]},{"n":"p3","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p4","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p5","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p6","vt":"Int","k":"node","alts":["Int"]},{"n":"p7","vt":"any","k":"node","alts":["any"]},{"n":"p8","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p9","vt":"String","k":"outvar","alts":["String"]},{"n":"p10","vt":"String","k":"outvar","alts":["String"]},{"n":"p11","vt":"String","k":"outvar","alts":["String"]},{"n":"p12","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetCurrentNewCamera":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetFSMNextPhase":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"EndCurrentPhase":{"kind":"action","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DecreaseMoneyForWallet":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"MoneyType","k":"node","alts":["MoneyType"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"TransferMoneyForWallet":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"MoneyType","k":"node","alts":["MoneyType"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]},{"n":"p4","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetMoneyCountByWallet":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"MoneyType","k":"node","alts":["MoneyType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetAllShops":{"kind":"expr","ret":"any","bodies":-1,"hasValues":false,"params":[],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateShop":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateShopShelf":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AddItemToShopItem":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateMapBitEntity":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"NotifyPlayEmote":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"EmoteType","k":"node","alts":["EmoteType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"EmoteType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"EmoteType","k":"rawstr","alts":["EmoteType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"NotifyPauseAnimation":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ClothType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"ClothType","k":"rawint","alts":["ClothType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ReSetPlayerClothes":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetPlayerWeaponSkinIDByWeaponID":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"ItemGoodsIDType","k":"node","alts":["ItemGoodsIDType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ReSetPlayerWeaponSkinByWeaponID":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"ItemGoodsIDType","k":"node","alts":["ItemGoodsIDType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"RemovePlayerClothIDByWardrobeType":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"RemovePlayerWeaponSkinByWeaponID":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"ItemGoodsIDType","k":"node","alts":["ItemGoodsIDType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ResetVehicleSkin":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"RemoveVehicleSkin":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetPlayerWeaponSkinID":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"WeaponSkinType","k":"node","alts":["WeaponSkinType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"WeaponSkinType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"WeaponSkinType","k":"rawint","alts":["WeaponSkinType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetBagSkinID":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"BagSkinType","k":"node","alts":["BagSkinType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"BagSkinType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"BagSkinType","k":"rawint","alts":["BagSkinType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetBagSkinID":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ResetBagSkinID":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"RemoveBagSkinID":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlotID":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PlotID","k":"rawstr","alts":["PlotID"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"NotifyStartPlot":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"RestoreMorphTarget":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"MorphTargetLevelObject":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetMorphObjectByPlayer":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AddVelocity":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ChangeCustomizeClothes":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"CustomizeClothesType","k":"node","alts":["CustomizeClothesType"]},{"n":"p3","vt":"any","k":"node","alts":["any"]},{"n":"p4","vt":"any","k":"node","alts":["any"]},{"n":"p5","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CustomizeClothesType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"CustomizeClothesType","k":"rawint","alts":["CustomizeClothesType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ClearCustomizeClothes":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetFootballPosition":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CopyTargetLevelObject":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SetDistanceVolumes":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ReadCSVCellByNameFromServer":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"String","k":"node","alts":["String"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"String","k":"node","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ReadCSVRowByKeyFromServer":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"String","k":"node","alts":["String"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CSVColumnNameToInt":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"String","k":"node","alts":["String"]},{"n":"p2","vt":"String","k":"node","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"BezierGetter":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"ListT_Float","k":"node","alts":["ListT_Float"]},{"n":"p2","vt":"String","k":"rawstr","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"RandomFloat":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Sqrt":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"VectorDot":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"VectorCross":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"VectorNormalize":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"VectorSize":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"VectorAngel":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector3Projection":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"SlerpVector3":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector2Add":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector2Scale":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector2Dot":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector2Distance":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector2Reflect":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector3Reflect":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"RotateVector":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Max":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Min":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Lerp":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Log":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Ceil":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Cos":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Tan":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Asin":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Acos":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Atan":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Atan2":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"QuaternionAngle":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"QuaternionDot":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"QuaternionInverse":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"QuaternionFromToRotation":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"QuaternionRotateTowards":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ListAppendRange":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ListLastIndexOf":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ListClone":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ListInsert":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]},{"n":"p3","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ListShuffle":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ListIsEqual":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ListFindMax":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"outvar","alts":["String"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ListFindMin":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"String","k":"outvar","alts":["String"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateRandomSeed":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Next":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]},{"n":"p3","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"VectorSetZ":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector2SetX":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector2SetY":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"StringFindAt":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"String","k":"node","alts":["String"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"FormatStr":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"String","k":"node","alts":["String"]},{"n":"p2","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"IntToFloat":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector3ToVector2":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"EularAngleToVector3":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"TimestampMsToLocalString":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]},{"n":"p2","vt":"TimestampFormatStyle","k":"node","alts":["TimestampFormatStyle"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector3ToEulerAngles":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"BitwiseListToInt":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"any","k":"node","alts":["any"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"BitwiseIntToList":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"StringToBigFloat":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"String","k":"node","alts":["String"]},{"n":"p2","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p3","vt":"Bool","k":"node","alts":["Bool"]},{"n":"p4","vt":"Bool","k":"node","alts":["Bool"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ScoreType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"ScoreType","k":"rawint","alts":["ScoreType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"EffectType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"EffectType","k":"rawstr","alts":["EffectType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"InventoryType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"InventoryType","k":"rawint","alts":["InventoryType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlayerReviveSourceType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PlayerReviveSourceType","k":"rawint","alts":["PlayerReviveSourceType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AimAssistType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"AimAssistType","k":"rawint","alts":["AimAssistType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"BuffType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"BuffType","k":"rawint","alts":["BuffType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"LootWeaponType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"LootWeaponType","k":"rawint","alts":["LootWeaponType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"TextureType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"TextureType","k":"rawstr","alts":["TextureType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PresentEffectTexType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PresentEffectTexType","k":"rawstr","alts":["PresentEffectTexType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"LootAmmoType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"LootAmmoType","k":"rawint","alts":["LootAmmoType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"LootArmorType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"LootArmorType","k":"rawint","alts":["LootArmorType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"LootProjectileType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"LootProjectileType","k":"rawint","alts":["LootProjectileType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"LootSightType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"LootSightType","k":"rawint","alts":["LootSightType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"MoveObjectMotionType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"MoveObjectMotionType","k":"rawint","alts":["MoveObjectMotionType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"TweenStyle":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"TweenStyle","k":"rawint","alts":["TweenStyle"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"MatchResultType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"MatchResultType","k":"rawint","alts":["MatchResultType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"MinisentryAttackRangeType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"MinisentryAttackRangeType","k":"rawint","alts":["MinisentryAttackRangeType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"LootSoccerType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"LootSoccerType","k":"rawint","alts":["LootSoccerType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"HitBodyPart":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"HitBodyPart","k":"rawint","alts":["HitBodyPart"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"FillDir":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"FillDir","k":"rawint","alts":["FillDir"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"FillType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"FillType","k":"rawint","alts":["FillType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlayerPhysXPoseType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PlayerPhysXPoseType","k":"rawint","alts":["PlayerPhysXPoseType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"KnockDownStateType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"KnockDownStateType","k":"rawint","alts":["KnockDownStateType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"FireType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"FireType","k":"rawint","alts":["FireType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"LayoutSortType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"LayoutSortType","k":"rawint","alts":["LayoutSortType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ErrorCode":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"ErrorCode","k":"rawint","alts":["ErrorCode"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CameraViewingAngleRestrictionType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"CameraViewingAngleRestrictionType","k":"rawint","alts":["CameraViewingAngleRestrictionType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"VehicleSkinType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"VehicleSkinType","k":"rawint","alts":["VehicleSkinType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"FogModeType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"FogModeType","k":"rawint","alts":["FogModeType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"RigidbodyConstrainType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"RigidbodyConstrainType","k":"rawint","alts":["RigidbodyConstrainType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DynamicPhaseIndex":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"rawint","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ForceType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"ForceType","k":"rawint","alts":["ForceType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"UseEndReason":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"UseEndReason","k":"rawint","alts":["UseEndReason"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"UnEquipReason":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"UnEquipReason","k":"rawint","alts":["UnEquipReason"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ResidualItemsType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"ResidualItemsType","k":"rawint","alts":["ResidualItemsType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"FilterType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"FilterType","k":"rawint","alts":["FilterType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"ScrollDirection":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"ScrollDirection","k":"rawint","alts":["ScrollDirection"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"AdditionalWardrobeOutfitSortType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"AdditionalWardrobeOutfitSortType","k":"rawint","alts":["AdditionalWardrobeOutfitSortType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"PlayerSkillID":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"PlayerSkillID","k":"rawint","alts":["PlayerSkillID"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"DebugCommandType":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"DebugCommandType","k":"rawint","alts":["DebugCommandType"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPlayerKill":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]},{"n":"p2","vt":"Player","k":"outvar","alts":["Player"]},{"n":"p3","vt":"DamageType","k":"outvar","alts":["DamageType"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPlayerRevive":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]},{"n":"p2","vt":"PlayerReviveSourceType","k":"outvar","alts":["PlayerReviveSourceType"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnKill":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Entity","k":"outvar","alts":["Entity"]},{"n":"p2","vt":"HitBodyPart","k":"outvar","alts":["HitBodyPart"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnDamaged":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Entity","k":"outvar","alts":["Entity"]},{"n":"p2","vt":"DamageType","k":"outvar","alts":["DamageType"]},{"n":"p3","vt":"HitBodyPart","k":"outvar","alts":["HitBodyPart"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnHurt":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Entity","k":"outvar","alts":["Entity"]},{"n":"p2","vt":"DamageType","k":"outvar","alts":["DamageType"]},{"n":"p3","vt":"Int","k":"outvar","alts":["Int"]},{"n":"p4","vt":"HitBodyPart","k":"outvar","alts":["HitBodyPart"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnRelease":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Player","k":"outvar","alts":["Player"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"CreateCustomHudClient":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"rawint","alts":["Int"]},{"n":"p2","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetLocalAimDirection":{"kind":"expr","ret":"any","bodies":-1,"hasValues":false,"params":[],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"VectorSetXClient":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"VectorSetYClient":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Float","k":"node","alts":["Float"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"VectorSetZClient":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Int","k":"node","alts":["Int"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPlayerAimEntity":{"kind":"event","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"AimableEntity","k":"outvar","alts":["AimableEntity"]}],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"OnPlayerFire":{"kind":"event","ret":null,"bodies":1,"hasValues":false,"params":[],"variadic":false,"top":true,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"GetTouchInfo":{"kind":"action","ret":null,"bodies":1,"hasValues":true,"params":[{"n":"p1","vt":"Int","k":"node","alts":["Int"]},{"n":"p2","vt":"String","k":"outvar","alts":["String"]},{"n":"p3","vt":"String","k":"outvar","alts":["String"]},{"n":"p4","vt":"String","k":"outvar","alts":["String"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."},"Vector2SetXClient":{"kind":"expr","ret":"any","bodies":-1,"hasValues":true,"params":[{"n":"p1","vt":"Vector3","k":"node","alts":["Vector3"]},{"n":"p2","vt":"Float","k":"node","alts":["Float"]}],"variadic":false,"top":false,"n":1,"cat":"Craftland","desc":"Bloque de Craftland (aprendido de block_script_feeding.bytes y tus mapas)."}};for(const k in N)if(!CTS.BLOCKS[k])CTS.BLOCKS[k]=N[k];})(typeof window!=='undefined'?window:globalThis);
/* aprendizaje de bloques desde cualquier grafo (.bytes) */
CTS.learnBlocks=function(graph,store,note){
  const D=v=>{const o={};for(const[k,e]of v[1])o[k]=e;return o};
  const added=[];store=store||CTS.CUSTOM||(CTS.CUSTOM={});
  const known=n=>(CTS.BLOCKS&&CTS.BLOCKS[n])||(CTS.CUSTOM&&CTS.CUSTOM[n])||store[n];
  const classify=x=>x[0]==='o'?(D(x).typeName?'node':D(x).varName?'outvar':'node'):x[0]==='s'?'rawstr':x[0]==='b'?'rawbool':x[0]==='x7'?'vec3':x[0]==='x10'?'raw1':'rawint';
  function reg(d,isTop,ret){
    const tn=d.typeName[1];if(known(tn))return;
    const vals=d.values?d.values[1]:[];
    const params=vals.map((a,i)=>{const ad=D(a);const vt=ad.valueType?ad.valueType[1]:'any';if(!ad.value)return{n:'p'+(i+1),vt,k:'node',alts:[vt]};return{n:'p'+(i+1),vt,k:classify(ad.value),alts:[vt]}});
    const nb=d.bodies?d.bodies[1].length:-1;
    const kind=nb===-1?'expr':(isTop&&nb>=1&&/^On[A-Z]/.test(tn)?'event':'action');
    store[tn]={kind,ret:kind==='expr'?(ret||'any'):null,bodies:nb,hasValues:!!d.values,params,variadic:false,top:kind==='event',n:1,cat:note||'Aprendidos',desc:'Aprendido de un archivo .bytes.'};
    added.push(tn);
  }
  function w(v,isTop,ret){
    if(v[0]==='o'){const d=D(v);
      if(d.typeName&&d.id&&d.Enabled&&d.typeName[0]==='s')reg(d,isTop,ret);
      for(const[k,e]of v[1]){
        if(k==='values'&&e[0]==='a'){e[1].forEach(a=>{const ad=a[0]==='o'?D(a):{};w(a,false,ad.valueType?ad.valueType[1]:null)});continue}
        w(e,false,null)}
    }else if(v[0]==='a')v[1].forEach(x=>w(x,false,null));
  }
  const cont=graph[1].find(([k])=>k==='contents');
  if(cont)cont[1][1].forEach(n=>w(n,true,null));else w(graph,false,null);
  return added;
};

/* ===== mapas de Craftland: lectura, edición de scripts/HUDs y guardado ===== */
(function(G){
const CTS=G.CTS;const {fields,ld,vi,concat,unutf8,gzip,gunzip,parseGraph,serGraph,zipRead,zipWrite}=CTS;
const D=v=>{const o={};for(const[k,e]of v[1])o[k]=e;return o};
const gget=(g,k)=>{const r=g[1].find(x=>x[0]===k);return r&&r[1]};
const TYPE_NAMES={11:'global',14:'player',15:'team'};
/* ---------- MD5 ---------- */
function md5(u8){
  const K=new Uint32Array(64),S=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21];
  for(let i=0;i<64;i++)K[i]=Math.floor(Math.abs(Math.sin(i+1))*4294967296)>>>0;
  const n=u8.length,pl=((n+8)>>6)+1,buf=new Uint8Array(pl*64);buf.set(u8);buf[n]=0x80;
  const dv=new DataView(buf.buffer);dv.setUint32(pl*64-8,(n<<3)>>>0,true);dv.setUint32(pl*64-4,Math.floor(n/536870912)>>>0,true);
  let a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476;const M=new Uint32Array(16);
  for(let o=0;o<pl*64;o+=64){
    for(let i=0;i<16;i++)M[i]=dv.getUint32(o+i*4,true);
    let A=a0,B=b0,C=c0,Dd=d0;
    for(let i=0;i<64;i++){let F,g;
      if(i<16){F=(B&C)|(~B&Dd);g=i}else if(i<32){F=(Dd&B)|(~Dd&C);g=(5*i+1)&15}else if(i<48){F=B^C^Dd;g=(3*i+5)&15}else{F=C^(B|~Dd);g=(7*i)&15}
      F=(F+A+K[i]+M[g])>>>0;A=Dd;Dd=C;C=B;const s=S[(i>>4)*4+(i&3)];B=(B+((F<<s)|(F>>>(32-s))))>>>0}
    a0=(a0+A)>>>0;b0=(b0+B)>>>0;c0=(c0+C)>>>0;d0=(d0+Dd)>>>0}
  const out=new Uint8Array(16),ov=new DataView(out.buffer);ov.setUint32(0,a0,true);ov.setUint32(4,b0,true);ov.setUint32(8,c0,true);ov.setUint32(12,d0,true);return out;
}
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
/* ---------- utilidades de grafo ---------- */
function normalizeCmp(){return G.CTSApp&&G.CTSApp.normalizeForCompare}
function hasByteEnc(g){return JSON.stringify(g,(k,x)=>typeof x==='bigint'?String(x):x).includes('"x10"')}
function keepIdsOf(g){
  const keep={fns:{},gvars:{}};
  const gd=gget(g,'graphVarDefines');if(gd)for(const v of gd[1]){const d=D(v);if(d.varName&&d.id)keep.gvars[d.varName[1]]=d.id[1]}
  const ct=gget(g,'contents');if(ct)for(const n of ct[1]){const d=D(n);if(/^DefFunc/.test(d.typeName&&d.typeName[1]||'')&&d.values){const v0=D(d.values[1][0]);if(v0.value&&v0.value[0]==='o'){const f=D(v0.value);if(f.funcName&&f.id)keep.fns[f.funcName[1]]=f.id[1]}}}
  return keep;
}
function widgetIdMap(roots){const m={};const w=n=>{m[n.path.join('/')]=n.id;n.kids.forEach(w)};roots.forEach(w);return m}
function widgetPathMap(roots){const m={};const w=n=>{m[n.id]=n.path.join('/');n.kids.forEach(w)};roots.forEach(w);return m}
/* ---------- abrir ---------- */
const Map_={};
Map_.md5=md5;
Map_.open=async function(bytes,fileName){
  const ents=zipRead(bytes);
  const pdE=ents.find(e=>/(^|\/)ProjectData_slot_\d+\.bytes$/.test(e.name));
  if(!pdE)throw new Error('No encuentro ProjectData_slot_N.bytes: no parece un mapa de Craftland');
  const m=/^(.*)ProjectData_slot_(\d+)\.bytes$/.exec(pdE.name);const prefix=m[1],slot=m[2];
  const find=n=>ents.find(e=>e.name===prefix+n.replace('#',slot));
  const metaE=find('ProjectData_slot_#.meta'),uldE=find('UserLevelData_#.bytes');
  const M={fileName:fileName||'mapa.zip',ents,prefix,slot,pd:pdE.data,meta:metaE&&metaE.data,uld:uldE&&uldE.data,drafts:{},applied:{},cache:{},dirtyGraphs:new Set(),dirtyHuds:new Set()};
  M.pdF=fields(M.pd);
  const f1=M.pdF.find(x=>x.f===1);M.f1inner=fields(f1.pl);
  const gz=M.f1inner.find(x=>x.f===1).pl;M.gzOrig=gz;
  M.top=parseGraph(gunzip(gz));
  M.graphs=M.top.find(([k])=>k==='graphs')[1][1];
  M.gid=g=>gget(g,'id')[1];
  M.byId={};M.graphs.forEach(g=>M.byId[M.gid(g)]=g);
  // bindings (meta f87)
  M.bind=[];
  if(M.meta){for(const x of fields(M.meta).filter(x=>x.f===87)){for(const s of fields(x.pl)){if(s.f!==2)continue;const q={};fields(s.pl).forEach(y=>q[y.f]=y);if(q[2]&&q[3])M.bind.push({type:Number(q[1]?q[1].pl:0),name:unutf8(q[2].pl),gid:unutf8(q[3].pl)})}}}
  // nombre del mapa
  M.mapName='';if(M.meta){const f2=fields(M.meta).find(x=>x.f===2);if(f2&&f2.w===2)M.mapName=unutf8(f2.pl)}
  // nombres de objetos (UserLevelData f2.f3)
  M.entNames={};
  try{const f2=fields(M.uld).find(x=>x.f===2);for(const e of fields(f2.pl).filter(x=>x.f===3)){const q=fields(e.pl);const id=q.find(x=>x.f===1);if(!id)continue;let nm='';for(const c of q.filter(x=>x.f===4)){const s=fields(c.pl).find(x=>x.f===7&&x.w===2);if(s){nm=unutf8(s.pl);break}}M.entNames[unutf8(id.pl)]=nm}}catch(e){}
  // HUDs (f4)
  M.huds=[];
  const f4=M.pdF.find(x=>x.f===4);
  if(f4)for(const t of fields(f4.pl)){
    const dec=CTS.decodeTree(ld(12,t.pl));const meta=dec.meta;CTS.layout(dec.roots);
    const text=CTS.widgetsToText(dec.roots,meta);
    M.huds.push({hudId:meta.hudId,name:meta.treeName,meta,roots:dec.roots,orig:t.raw,text,baseText:text,errors:[]});
  }
  M.hudByNum=id=>M.huds.find(h=>h.hudId===id);
  return M;
};
/* ---------- lista de scripts ---------- */
Map_.list=function(M){
  const out=[];const seen=new Set();
  const labelCount={};
  const push=(rec)=>{const k=rec.kind;labelCount[k]=(labelCount[k]||0)+1;rec.n=labelCount[k];out.push(rec);seen.add(rec.gid)};
  for(const b of M.bind){
    if(!M.byId[b.gid]||seen.has(b.gid))continue;
    let mm;
    if((mm=/^HudID-(\d+)$/.exec(b.name))){const h=M.hudByNum(+mm[1]);push({gid:b.gid,kind:'hud',hudId:+mm[1],label:'HUD «'+(h?h.name:'?')+'» (id '+mm[1]+')'});}
    else if(b.name==='forType'&&TYPE_NAMES[b.type]){const k=TYPE_NAMES[b.type];push({gid:b.gid,kind:k,type:b.type,label:{global:'Script Global',team:'Script del Equipo',player:'Script del Jugador'}[k]});}
    else if(/^\d{8,}$/.test(b.name)){const nm=M.entNames[b.name];push({gid:b.gid,kind:'object',label:'Objeto «'+(nm||b.name)+'»'});}
    else push({gid:b.gid,kind:'type',type:b.type,label:'Tipo '+b.type+' ('+b.name+')'});
  }
  for(const g of M.graphs){const id=M.gid(g);if(!seen.has(id))push({gid:id,kind:'other',label:'Script sin enlace ('+id.slice(0,11)+'…)'})}
  // etiquetas con número cuando hay varios del mismo tipo
  for(const r of out){if(['global','team','player'].includes(r.kind)&&labelCount[r.kind]>1)r.label+=' ('+r.n+' de '+labelCount[r.kind]+')'}
  return out;
};
/* ---------- código de un grafo ---------- */
function hudRoots(M,rec){const h=rec.kind==='hud'?M.hudByNum(rec.hudId):null;return h?h.roots:null}
Map_.code=function(M,gid){
  if(M.cache[gid])return M.cache[gid];
  const g=M.byId[gid];const rec=Map_.list(M).find(r=>r.gid===gid)||{kind:'other'};
  const roots=hudRoots(M,rec);
  // el texto base se descompila con la interfaz ORIGINAL del HUD
  const h=rec.kind==='hud'?M.hudByNum(rec.hudId):null;
  const origRoots=h?CTS.decodeTree(ld(12,fields(h.orig)[0].pl)).roots:null;if(origRoots)CTS.layout(origRoots);
  const widgetPath=origRoots?widgetPathMap(origRoots):undefined;
  const enc=hasByteEnc(g)?'byte':'l';
  let dec;try{dec=CTS.decompileGraph(g,{widgetPath})}catch(e){dec={text:'# No se pudo descompilar este script: '+e.message+'\n',unknown:[],failed:true}}
  const rcmp=(roots,r)=>r;
  let level='bad',msg='';
  if(!dec.failed){
    const pr=CTS.parseProgram(dec.text);
    if(pr.errors.length){msg='El código descompilado tiene errores de sintaxis';}
    else{const cp=CTS.compileProgram(pr.items,{enc,graphId:gid,widgets:origRoots?widgetIdMap(origRoots):null,keep:keepIdsOf(g)});
      if(cp.errors.length)msg=cp.errors[0].msg;
      else{const A=G.CTSApp;const f=A&&A.fidelity?A.fidelityWith(g,cp):{level:'tags',msg:''};level=f.level;msg=f.msg}}
  }
  const r={text:dec.text,unknown:dec.unknown||[],level,msg,enc,failed:!!dec.failed};M.cache[gid]=r;return r;
};
Map_.current=function(M,gid){return M.drafts[gid]!==undefined?M.drafts[gid]:(M.applied[gid]!==undefined?M.applied[gid]:Map_.code(M,gid).text)};
Map_.compile=function(M,gid,text){
  const g=M.byId[gid];const rec=Map_.list(M).find(r=>r.gid===gid)||{kind:'other'};
  const h=rec.kind==='hud'?M.hudByNum(rec.hudId):null;
  const pr=CTS.parseProgram(text);
  const cp=CTS.compileProgram(pr.items,{enc:Map_.code(M,gid).enc,graphId:gid,widgets:h&&h.roots?widgetIdMap(h.roots):null,keep:keepIdsOf(g)});
  return{errors:[...pr.errors,...cp.errors],warnings:cp.warnings,cp};
};
Map_.apply=function(M,gid,text){
  const r=Map_.compile(M,gid,text);if(r.errors.length)return r;
  const g=M.byId[gid];
  const set=(k,v)=>{const e=g[1].find(x=>x[0]===k);if(e)e[1]=v;else g[1].push([k,v])};
  set('contents',['a',r.cp.contents]);set('graphVarDefines',['a',r.cp.gdefs]);
  set('lastEditTime',['s',String(Math.floor(Date.now()/1000))]);
  M.applied[gid]=text;delete M.drafts[gid];M.dirtyGraphs.add(gid);return r;
};
Map_.pending=function(M){return Object.keys(M.drafts).filter(gid=>M.drafts[gid]!==(M.applied[gid]!==undefined?M.applied[gid]:Map_.code(M,gid).text))};
/* ---------- HUDs ---------- */
Map_.setHudText=function(M,hudId,text){
  const h=M.hudByNum(hudId);h.text=text;
  const pw=CTS.parseWidgets(text);const errs=pw.errors||[];h.errors=errs;
  if(pw.roots&&pw.roots.length&&!errs.some(e=>e.level==='error')){CTS.layout(pw.roots);h.roots=pw.roots;h.pw=pw}
  h.dirty=h.text!==h.baseText;if(h.dirty)M.dirtyHuds.add(hudId);else M.dirtyHuds.delete(hudId);
  return errs;
};
/* ---------- guardar ---------- */
Map_.applyAll=function(M){
  const bad=[];for(const gid of Map_.pending(M)){const r=Map_.apply(M,gid,M.drafts[gid]);if(r.errors.length)bad.push({gid,errors:r.errors})}
  return bad;
};
Map_.save=async function(M,targetSlot){
  targetSlot=Number(targetSlot==null?M.slot:targetSlot);
  if(!Number.isInteger(targetSlot)||targetSlot<1||targetSlot>99)throw new Error('La ranura debe ser un número entero entre 1 y 99');
  const bad=Map_.applyAll(M);if(bad.length)throw Object.assign(new Error('Hay scripts con errores'),{bad});
  for(const h of M.huds){if(h.errors&&h.errors.some(e=>e.level==='error'))throw new Error('El HUD «'+h.name+'» tiene errores en la interfaz')}
  // 1) ProjectData
  let f1raw=M.pdF.find(x=>x.f===1).raw;
  if(M.dirtyGraphs.size){
    const gzNew=await gzip(serGraph(M.top));
    const inner=concat(M.f1inner.map(x=>x.f===1?ld(1,gzNew):x.raw));f1raw=ld(1,inner);
  }
  let f4raw=null;
  if(M.dirtyHuds.size){
    const trees=M.huds.map(h=>{
      if(!M.dirtyHuds.has(h.hudId))return h.orig;
      const meta=Object.assign({},h.meta,h.pw&&h.pw.meta?h.pw.meta:{});meta.hudId=h.hudId;meta.nextId=h.meta.nextId;
      const enc=CTS.encodeTree(h.roots,meta);
      const tree=fields(fields(enc.bytes)[0].pl)[0].pl;return ld(1,tree);
    });
    f4raw=ld(4,concat(trees));
  }
  const pd=concat(M.pdF.map(x=>x.f===1?f1raw:(x.f===4&&f4raw)?f4raw:x.raw));
  // 2) meta: tamaño y MD5
  let meta=M.meta;
  if(meta){
    const pieces=fields(meta).map(x=>x.f===15?vi(15,pd.length):x.f===20?ld(20,md5(pd)):x.raw);meta=concat(pieces);
  }
  const outEnts=M.ents.map(e=>{
    let name=e.name.replace(/(_slot_)\d+/,'$1'+targetSlot)
      .replace(/((?:UserLevelData_C|UserLevelData|SceneReview)_)\d+(?=\.bytes$)/,'$1'+targetSlot);
    let data=e.data;
    if(e.name===M.prefix+'ProjectData_slot_'+M.slot+'.bytes')data=pd;
    if(meta&&e.name===M.prefix+'ProjectData_slot_'+M.slot+'.meta')data=meta;
    // Algunos mapas incluyen el número de ranura también en este campo JSON.
    if(/\.json$/i.test(name)){
      try{const t=new TextDecoder().decode(data).replace(/("MJNLFOEDNDI"\s*:\s*)\d+/,'$1'+targetSlot);data=new TextEncoder().encode(t)}catch(_){ }
    }
    return{name,data,dir:e.dir};
  });
  return zipWrite(outEnts,true);
};
G.CTS.Map=Map_;
})(typeof window!=='undefined'?window:globalThis);


/* ===== lógica de la aplicación ===== */
(function(G){
const CTS=G.CTS;const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=(t,a={},...c)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(a)){if(k==='class')e.className=v;else if(k==='html')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)}for(const x of c.flat())e.append(x&&x.nodeType?x:document.createTextNode(x??''));return e};
const STORE='cts_estado_v1';
const SCRIPT_SIZE=[264,172],HUD_SIZE=[172,100];
const STARTERS={
 'fn-ret':`# Fn con retorno: devuelve un valor (tipo después de ->)\nfn MiFuncion(a: Int, b: Int) -> Int:\n    var resultado: Int = a + b\n    return resultado\n`,
 'fn-sin':`# Fn sin retorno: ejecuta instrucciones\nfn MiProceso(texto: String):\n    PrintString(texto)\n    wait(500)\n`,
 'ev-awake':`# Secuencia que empieza con el evento "Al iniciar"\non awake:\n    wait_frame()\n    PrintString("Hola desde el script")\n`,
 'ev-press':`# Secuencia que empieza con "Al pulsar un botón del HUD"\n# (en un HUD puedes escribir la ruta del widget: on press("Box/Boton", jugador))\non press(0, jugador):\n    PrintString("¡Botón pulsado!")\n`,
 'ev-custom':`# Secuencia que empieza con un evento personalizado\non custom("pon-aquí-el-uid-del-evento", a, b):\n    PrintString("Evento recibido")\n`,
 'bloque':`# Secuencia que empieza con cualquier bloque del catálogo\n# (usa «start Nombre(args):» seguido de las instrucciones)\nstart OnUpdate():\n    pass\n`,
};
const DEFAULT_HUD_WIDGETS=`hud name="MI HUD" id=2 size=1048x590
container Box pos=0,0 size=100,100
    image Fondo pos=0,0 size=340,550 color=#1E1E2E sprite=T_34_M_WS_ICON_SQUARE
    label Titulo pos=0,240 size=300,40 text="Hola Craftland" font=26 align=center color=#FFFFFF
    button Boton pos=0,0 size=200,60 color=#FFFFFF01
        label Texto pos=0,0 size=200,60 text="Tócame" font=22 align=center color=#FFFFFF
`;
const DEFAULT_HUD_CODE=`# Script del HUD. Los widgets se nombran por su ruta.\non press("Box/Boton", jugador):\n    set(W("Box/Titulo"), "HudLabelWidget", "HudLabelWidget.Text", "¡Funciona!")\n\nfn W(ruta: String) -> any:\n    return GetWidgetFromCustomHudByString(GetEntityOwner(ThisEntity()), ThisEntity(), ruta)\n`;
let S={tab:'script',script:{name:'Mi plantilla',desc:'',code:STARTERS['fn-ret'],cover:null,coverMode:'cover',mode:'code'},hud:{name:'Mi HUD',widgets:DEFAULT_HUD_WIDGETS,code:DEFAULT_HUD_CODE,cover:null,coverMode:'cover',mode:'code',sub:'ui',meta:{}},custom:{},enc:{script:'byte',hud:'l'}};
function save(){try{const o=JSON.parse(JSON.stringify(S,(k,v)=>v instanceof Uint8Array?{__u8:Array.from(v)}:v));localStorage.setItem(STORE,JSON.stringify(o))}catch(e){}}
function load(){try{const t=localStorage.getItem(STORE);if(!t)return;const o=JSON.parse(t,(k,v)=>v&&v.__u8?Uint8Array.from(v.__u8):v);S=Object.assign(S,o);S.script=Object.assign({mode:'code',coverMode:'cover'},o.script);S.hud=Object.assign({mode:'code',coverMode:'cover',sub:'ui'},o.hud)}catch(e){}CTS.CUSTOM=S.custom||{}}
/* ---------- utilidades ---------- */
function toast(msg,kind){const t=el('div',{class:'toast '+(kind||'')},msg);$('#toasts').append(t);setTimeout(()=>t.classList.add('out'),3200);setTimeout(()=>t.remove(),3800)}
function download(name,bytes,mime){const b=new Blob([bytes],{type:mime||'application/octet-stream'});const a=el('a',{href:URL.createObjectURL(b),download:name});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const safeName=s=>(s||'plantilla').trim().replace(/[\\/:*?"<>|]+/g,'_').slice(0,80)||'plantilla';
async function rgbPng(c){
  const W=c.width,H=c.height,px=c.getContext('2d').getImageData(0,0,W,H).data;
  const raw=new Uint8Array((W*3+1)*H);let o=0;
  for(let y=0;y<H;y++){raw[o++]=0;for(let x=0;x<W;x++){const i=(y*W+x)*4;raw[o++]=px[i];raw[o++]=px[i+1];raw[o++]=px[i+2]}}
  const df=await CTS.deflateRaw(raw);let a=1,b=0;for(let i=0;i<raw.length;i++){a=(a+raw[i])%65521;b=(b+a)%65521}
  const ad=new Uint8Array(4);new DataView(ad.buffer).setUint32(0,((b<<16)|a)>>>0);
  const z=CTS.concat([Uint8Array.of(0x78,0x9c),df,ad]);
  const chunk=(t,d)=>{const tt=CTS.utf8(t);const l=new Uint8Array(4);new DataView(l.buffer).setUint32(0,d.length);const cr=new Uint8Array(4);new DataView(cr.buffer).setUint32(0,CTS.crc32(CTS.concat([tt,d])));return CTS.concat([l,tt,d,cr])};
  const ih=new Uint8Array(13);const dv=new DataView(ih.buffer);dv.setUint32(0,W);dv.setUint32(4,H);ih[8]=8;ih[9]=2;
  return CTS.concat([Uint8Array.of(0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a),chunk('IHDR',ih),chunk('IDAT',z),chunk('IEND',new Uint8Array(0))]);
}
async function fileToPng(file,W,H,mode){
  const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('No se pudo leer la imagen'));i.src=URL.createObjectURL(file)});
  return drawPng(img,img.naturalWidth,img.naturalHeight,W,H,mode);
}
async function drawPng(img,iw,ih,W,H,mode){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#10151a';g.fillRect(0,0,W,H);
  let s=mode==='contain'?Math.min(W/iw,H/ih):Math.max(W/iw,H/ih);if(mode==='stretch'){g.drawImage(img,0,0,W,H)}else{const w=iw*s,h=ih*s;g.drawImage(img,(W-w)/2,(H-h)/2,w,h)}
  return rgbPng(c);
}
async function defaultCover(name,W,H,hud){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,hud?'#1d2b4f':'#2b1f4a');gr.addColorStop(1,hud?'#0f6b6b':'#a1365f');g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,255,255,.10)';for(let i=0;i<6;i++)g.fillRect(8+i*30,H-26-(i%3)*10,22,8+(i%3)*10);
  g.fillStyle='#fff';g.font='bold '+Math.round(H/9)+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  let t=name||'Plantilla';while(g.measureText(t).width>W-16&&t.length>3)t=t.slice(0,-2);g.fillText(t,W/2,H/2);
  return rgbPng(c);
}
function bytesToUrl(u8){return URL.createObjectURL(new Blob([u8],{type:'image/png'}))}
/* ---------- compilación ---------- */
function compileScript(code,opts){const pr=CTS.parseProgram(code);const cp=CTS.compileProgram(pr.items,opts);return{errors:[...pr.errors,...cp.errors],warnings:cp.warnings,cp}}
function widgetIdMap(roots){const m={};(function w(n){m[n.path.join('/')]=n.id;n.kids.forEach(w)})(roots[0]);for(let i=1;i<roots.length;i++)(function w(n){m[n.path.join('/')]=n.id;n.kids.forEach(w)})(roots[i]);return m}
function checkHud(){
  const pw=CTS.parseWidgets(S.hud.widgets);const out={errors:[...pw.errors.filter(e=>e.level==='error')],warnings:pw.errors.filter(e=>e.level==='warning'),pw,cp:null,ui:true};
  let ids=null;if(pw.roots&&pw.roots.length&&!out.errors.length){CTS.layout(pw.roots);ids=widgetIdMap(pw.roots)}
  const r=compileScript(S.hud.code,{enc:S.enc.hud,widgets:ids,graphId:'GR_'+CTS.uuid()});
  out.cp=r.cp;out.codeErrors=r.errors;out.codeWarnings=r.warnings;out.ids=ids;return out;
}
/* ---------- generación ---------- */
async function buildScript(){
  const r=compileScript(S.script.code,{enc:S.enc.script});
  if(r.errors.length)return{errors:r.errors};
  const cover=S.script.cover||await defaultCover(S.script.name,SCRIPT_SIZE[0],SCRIPT_SIZE[1],false);
  const gid='BT_'+CTS.uuid(),guid=CTS.uuid();
  const graph=['o',[['id',['s',gid]],['declare',['i',0]],['lastEditTime',['s','']],['graphVarDefines',['a',[]]],['contents',['a',r.cp.contents]]]];
  const top=[['version',['i',1]],['graph',graph],['name',['s','']],['description',['s','']]];
  const td=await CTS.buildTemplateData({kind:'script',guid,name:S.script.name,desc:S.script.desc,cover,graphTop:top,nblocks:CTS.countTypeNames(graph)});
  const zip=await CTS.zipTemplate('script',guid,td,cover);return{zip,errors:[],warnings:r.warnings,guid};
}
async function buildHud(){
  const c=checkHud();if(c.errors.length||c.codeErrors.length)return{errors:[...c.errors,...c.codeErrors.map(e=>({...e,where:'script'}))]};
  const meta=Object.assign({},c.pw.meta,{name:S.hud.name||c.pw.meta.name});meta.nextId=S.hud.meta&&S.hud.meta.nextId;
  const enc=CTS.encodeTree(c.pw.roots,meta);
  const gid='GR_'+CTS.uuid();
  // recompilar con el graphId real (los eventos de botón lo llevan dentro)
  const r2=compileScript(S.hud.code,{enc:S.enc.hud,widgets:c.ids,graphId:gid});
  const graph=['o',[['id',['s',gid]],['declare',['i',0]],['lastEditTime',['s',String(Math.floor(Date.now()/1000))]],['graphVarDefines',['a',r2.cp.gdefs]],['contents',['a',r2.cp.contents]],['canvas',['o',[['positionX',['f',-1200]],['positionY',['f',-300]],['scale',['f',0.2]]]]]]];
  const top=[['version',['i',1]],['graphs',['a',[graph]]]];
  const cover=S.hud.cover||await defaultCover(S.hud.name,HUD_SIZE[0],HUD_SIZE[1],true);
  const guid=CTS.uuid();
  const td=await CTS.buildTemplateData({kind:'hud',guid,name:S.hud.name,cover,graphTop:top,treeBytes:enc.bytes,hudId:meta.hudId||2,nxt:enc.nxt,nwidgets:enc.flat.length,graphId:gid});
  const zip=await CTS.zipTemplate('hud',guid,td,cover);return{zip,errors:[],warnings:[...c.warnings,...r2.warnings],guid};
}
/* ---------- importar ---------- */
function learnBlocks(graph){
  const added=[];const D=v=>{const o={};for(const[k,e]of v[1])o[k]=e;return o};
  (function w(v){
    if(v[0]==='o'){const d=D(v);if(d.typeName&&d.id&&d.Enabled&&d.typeName[0]==='s'){const tn=d.typeName[1];if(!CTS.blockDef(tn)){
        const vals=d.values?d.values[1]:[];const params=vals.map((a,i)=>{const ad=D(a);const vt=ad.valueType?ad.valueType[1]:'any';if(!ad.value)return{n:'p'+(i+1),vt,k:'empty',alts:[vt]};const x=ad.value;
          const k=x[0]==='o'?(D(x).typeName?'node':D(x).varName?'outvar':'node'):x[0]==='s'?'rawstr':x[0]==='b'?'rawbool':x[0]==='x7'?'vec3':x[0]==='x10'?'raw1':'rawint';return{n:'p'+(i+1),vt,k,alts:[vt]}});
        const nb=d.bodies?d.bodies[1].length:-1;CTS.CUSTOM=CTS.CUSTOM||{};CTS.CUSTOM[tn]={kind:nb===-1?'expr':'action',ret:'any',bodies:nb,hasValues:!!d.values,params,variadic:false,top:false,n:1,cat:'Aprendidos',desc:'Aprendido al importar una plantilla.'};added.push(tn)}}
      for(const[k,e]of v[1])w(e)}else if(v[0]==='a')v[1].forEach(w);
  })(graph);
  if(added.length){S.custom=CTS.CUSTOM;save()}return added;
}
function normalizeForCompare(v,map,strip){
  const ID=/^(FC|GR|BT)_[0-9a-f-]{36}$/;
  const go=x=>{
    if(x[0]==='s'){if(ID.test(x[1])){if(!map.has(x[1]))map.set(x[1],'#'+map.size);return['s',map.get(x[1])]}return x}
    if(x[0]==='o')return['o',x[1].filter(([k])=>k!=='positionX'&&k!=='positionY'&&k!=='isVarNameModified').map(([k,e])=>[k,(strip&&(k==='valueType'||k==='varName'))?['s','*']:go(e)])];
    if(x[0]==='a')return['a',x[1].map(go)];if(x[0]==='l')return['l',String(x[1])];return x};
  return go(v);
}
function fidelity(graph,code,enc,graphId){
  const pr=CTS.parseProgram(code);if(pr.errors.length)return{level:'bad',msg:'El código descompilado tiene errores de sintaxis'};
  const cp=CTS.compileProgram(pr.items,{enc,graphId});if(cp.errors.length)return{level:'bad',msg:cp.errors[0].msg};
  const orig=graph[1].find(([k])=>k==='contents')[1][1];
  const cmp=(strip)=>{const m1=new Map(),m2=new Map();const a=orig.map(n=>JSON.stringify(normalizeForCompare(n,m1,strip),(k,x)=>typeof x==='bigint'?String(x):x));const b=cp.contents.map(n=>JSON.stringify(normalizeForCompare(n,m2,strip),(k,x)=>typeof x==='bigint'?String(x):x));return a.length===b.length&&a.every((x,i)=>x===b[i])};
  if(cmp(false))return{level:'exact',msg:'Importación exacta: al exportar se obtiene el mismo contenido.'};
  if(cmp(true))return{level:'tags',msg:'Importación fiel en lógica; solo pueden cambiar etiquetas de tipo o nombres repetidos.'};
  return{level:'bad',msg:'Esta plantilla usa construcciones que no se reconstruyen idénticas. Puedes editarla, pero usa «Modo seguro» si necesitas el original intacto.'};
}
function fidelityWith(graph,cp){
  const orig=graph[1].find(([k])=>k==='contents')[1][1];
  const cmp=(strip)=>{const m1=new Map(),m2=new Map();const a=orig.map(n=>JSON.stringify(normalizeForCompare(n,m1,strip),(k,x)=>typeof x==='bigint'?String(x):x));const b=cp.contents.map(n=>JSON.stringify(normalizeForCompare(n,m2,strip),(k,x)=>typeof x==='bigint'?String(x):x));return a.length===b.length&&a.every((x,i)=>x===b[i])};
  if(cmp(false))return{level:'exact',msg:'exacto'};if(cmp(true))return{level:'tags',msg:'fiel'};return{level:'bad',msg:'no idéntico'};
}
async function importZip(file){
  const bytes=new Uint8Array(await file.arrayBuffer());let ts;
  try{ts=CTS.readTemplates(bytes)}catch(e){toast('No se pudo leer el .zip: '+e.message,'err');return}
  if(!ts.length){toast('El .zip no contiene plantillas (TemplateData.bytes)','err');return}
  let t=ts[0];
  if(ts.length>1){t=await pickTemplate(ts)||null;if(!t)return}
  loadTemplate(t);
}
function pickTemplate(ts){
  return new Promise(res=>{
    const dlg=el('div',{class:'modal'},el('div',{class:'dlg'},el('h3',{},'Elige una plantilla ('+ts.length+')'),
      el('div',{class:'pick'},ts.map(t=>el('button',{class:'row',onclick:()=>{dlg.remove();res(t)}},el('span',{class:'pill '+t.kind},t.kind==='hud'?'HUD':'Script'),el('b',{},t.name||'(sin nombre)'),el('small',{},t.guid.slice(0,8))))),
      el('div',{class:'btns'},el('button',{class:'ghost',onclick:()=>{dlg.remove();res(null)}},'Cancelar'))));
    document.body.append(dlg);
  });
}
function loadTemplate(t){
  const top=CTS.parseGraph(t.graphBytes);
  const gk=top.find(([k])=>k==='graphs'||k==='graph')[1];const graph=gk[0]==='a'?gk[1][0]:gk;
  const added=learnBlocks(graph);
  const hasByte=JSON.stringify(graph,(k,x)=>typeof x==='bigint'?String(x):x).includes('"x10"');
  const enc=hasByte?'byte':'l';
  let widgetPath=null,decoded=null;
  if(t.kind==='hud'&&t.f12){decoded=CTS.decodeTree(t.f12);decoded.meta.name=t.name;CTS.layout(decoded.roots);widgetPath={};const walk=n=>{widgetPath[n.id]=n.path.join('/');n.kids.forEach(walk)};decoded.roots.forEach(walk)}
  const dec=CTS.decompileGraph(graph,{widgetPath});
  const gid=graph[1].find(([k])=>k==='id')[1][1];
  const fid=fidelity(graph,dec.text,enc,gid);
  const coverBytes=t.cover;
  if(t.kind==='hud'){
    S.hud=Object.assign(S.hud,{name:t.name,widgets:CTS.widgetsToText(decoded.roots,decoded.meta),code:dec.text,cover:coverBytes,meta:{nextId:decoded.meta.nextId},safe:{graphTop:top,f12:t.f12,f4:t.f4,fid:fid.level}});S.enc.hud=enc;S.tab='hud';
  }else{
    S.script=Object.assign(S.script,{name:t.name,desc:t.desc,code:dec.text,cover:coverBytes,safe:{graphTop:top,fid:fid.level}});S.enc.script=enc;S.tab='script';
  }
  save();if(G.CTSRender)G.CTSRender();
  const msgs=[fid.msg];if(added.length)msgs.push('Bloques nuevos aprendidos: '+added.join(', '));if(dec.unknown.length)msgs.push('Bloques desconocidos: '+dec.unknown.join(', '));
  toast(msgs.join(' · '),fid.level==='bad'?'warn':'ok');
}
G.CTSApp={S:()=>S,save,load,el,$,$$,toast,download,safeName,fileToPng,defaultCover,bytesToUrl,STARTERS,SCRIPT_SIZE,HUD_SIZE,compileScript,checkHud,buildScript,buildHud,importZip,fidelity,fidelityWith,set:(s)=>{S=s},DEFAULT_HUD_WIDGETS,DEFAULT_HUD_CODE};
})(window);

/* ===== interfaz ===== */
(function(G){
const A=G.CTSApp,CTS=G.CTS,{el,$,$$,toast,download,safeName,save}=A;
let busy=false;
const TYPES=['Int','Float','String','Bool','List','Vector3','Vector2','any'];
/* ---------- editor de código ---------- */
function codeEditor(get,set,onChange,errs,opts){
  opts=opts||{};
  const ta=el('textarea',{class:'code',spellcheck:'false',autocapitalize:'off',autocomplete:'off',wrap:'off'});ta.value=get();if(opts.readonly)ta.readOnly=true;
  const hl=el('pre',{class:'hl notr','aria-hidden':'true'});const badge=el('div',{class:'mcount',style:'display:none'});
  const tw=el('div',{class:'tawrap'},hl,ta,badge);
  const gut=el('div',{class:'gutter'});
  let sels=null,hist=[],internal=false;
  const upd=()=>{const n=ta.value.split('\n').length;const bad=new Map((errs&&errs()||[]).map(e=>[e.line,e.level]));const fr=document.createDocumentFragment();for(let i=1;i<=n;i++){const d=document.createElement('div');if(bad.get(i))d.className=bad.get(i);d.textContent=i;fr.append(d)}gut.textContent='';gut.append(fr);gut.scrollTop=ta.scrollTop};
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const sync=()=>{hl.style.transform='translate('+(-ta.scrollLeft)+'px,'+(-ta.scrollTop)+'px)'};
  function paint(){
    if(!sels){hl.textContent='';badge.style.display='none';return}
    const v=ta.value;let h='',p=0;
    for(const [s,e] of sels){h+=esc(v.slice(p,s))+(s===e?'<i class="cur"></i>':'<mark>'+esc(v.slice(s,e))+'</mark>');p=e}
    hl.innerHTML=h+esc(v.slice(p))+'\n';sync();
    badge.textContent=sels.length+' selecciones · Esc para salir';badge.style.display='';
  }
  function clearM(){if(sels){sels=null;paint()}}
  function setSel(ns){sels=ns;const f=ns[0];ta.setSelectionRange(f[0],f[1]);paint()}
  function fire(){internal=true;ta.dispatchEvent(new Event('input',{bubbles:true}));internal=false}
  function commit(text,ns){hist.push({v:ta.value,s:sels&&sels.map(x=>x.slice())});if(hist.length>200)hist.shift();ta.value=text;sels=ns;const f=ns[0];ta.setSelectionRange(f[0],f[1]);fire();paint()}
  function multiEdit(fn){
    const v=ta.value;let out='',p=0;const ns=[];
    sels.forEach((sl,i)=>{const r=fn(sl,i,v,p);out+=v.slice(p,r.s)+r.t;ns.push([out.length,out.length]);p=r.e});
    commit(out+v.slice(p),ns);
  }
  const isW=c=>/[\w$@`]/.test(c||'');
  function wordAt(v,pos){let a=pos,b=pos;while(a>0&&isW(v[a-1]))a--;while(b<v.length&&isW(v[b]))b++;return a<b?[a,b]:null}
  function findAll(v,q,whole){const out=[];let i=0;while((i=v.indexOf(q,i))>=0){const j=i+q.length;if(!whole||(!isW(v[i-1])&&!isW(v[j])))out.push([i,j]);i=j}return out}
  function selectAll(){
    const v=ta.value;let s=ta.selectionStart,e=ta.selectionEnd,whole=false;
    if(sels&&sels.length){s=sels[0][0];e=sels[0][1]}
    if(s===e){const w=wordAt(v,s);if(!w)return;s=w[0];e=w[1];whole=true}
    const q=v.slice(s,e);const all=findAll(v,q,whole);if(!all.length)return;
    setSel(all);toast(all.length+' coincidencia(s) seleccionadas · escribe para cambiarlas todas','ok');
  }
  function addNext(){
    const v=ta.value;
    if(!sels){let s=ta.selectionStart,e=ta.selectionEnd;if(s===e){const w=wordAt(v,s);if(!w)return;s=w[0];e=w[1]}setSel([[s,e]]);return}
    const q=v.slice(sels[0][0],sels[0][1]);if(!q)return;
    const last=sels[sels.length-1][1];let i=v.indexOf(q,last);if(i<0)i=v.indexOf(q);if(i<0)return;
    if(sels.some(x=>x[0]===i))return;
    const ns=sels.concat([[i,i+q.length]]).sort((a,b)=>a[0]-b[0]);sels=ns;paint();
    ta.scrollTop=Math.max(0,(v.slice(0,i).split('\n').length-6)*19);
  }
  const ins=t=>multiEdit(sl=>({s:sl[0],e:sl[1],t}));
  function undo(){const h=hist.pop();if(!h)return;ta.value=h.v;sels=h.s;if(sels){const f=sels[0];ta.setSelectionRange(f[0],f[1])}fire();paint()}
  ta.addEventListener('input',()=>{if(!internal)clearM();set(ta.value);upd();onChange&&onChange()});
  ta.addEventListener('scroll',()=>{gut.scrollTop=ta.scrollTop;if(sels)sync()});
  ta.addEventListener('mousedown',()=>clearM());
  ta.addEventListener('paste',e=>{if(!sels||opts.readonly)return;e.preventDefault();const t=(e.clipboardData.getData('text')||'').replace(/\r/g,'');const L=t.split('\n');if(L.length===sels.length)multiEdit((sl,i)=>({s:sl[0],e:sl[1],t:L[i]}));else ins(t)});
  const clip=(e,cut)=>{if(!sels||sels.length<2)return;e.preventDefault();const v=ta.value;e.clipboardData.setData('text/plain',sels.map(x=>v.slice(x[0],x[1])).join('\n'));if(cut&&!opts.readonly)ins('')};
  ta.addEventListener('copy',e=>clip(e,false));ta.addEventListener('cut',e=>clip(e,true));
  ta.addEventListener('keydown',e=>{
    const mod=e.ctrlKey||e.metaKey;
    if(mod&&e.shiftKey&&(e.key==='L'||e.key==='l')){e.preventDefault();selectAll();return}
    if(mod&&!e.shiftKey&&!e.altKey&&(e.key==='d'||e.key==='D')){e.preventDefault();addNext();return}
    if(sels){
      if(e.key==='Escape'){e.preventDefault();clearM();return}
      if(mod&&!e.altKey){if((e.key==='z'||e.key==='Z')&&!e.shiftKey&&!opts.readonly){e.preventDefault();undo()}return}
      const ro=opts.readonly;
      if(e.key.length===1&&!e.altKey||(e.key.length===1&&e.altKey&&e.ctrlKey)){e.preventDefault();if(!ro)ins(e.key);return}
      if(e.key==='Backspace'){e.preventDefault();if(!ro)multiEdit((sl,i,v,p)=>sl[0]!==sl[1]?{s:sl[0],e:sl[1],t:''}:{s:Math.max(p,sl[0]-1),e:sl[1],t:''});return}
      if(e.key==='Delete'){e.preventDefault();if(!ro)multiEdit((sl,i,v)=>{const nx=sels[i+1]?sels[i+1][0]:v.length;return sl[0]!==sl[1]?{s:sl[0],e:sl[1],t:''}:{s:sl[0],e:Math.min(nx,sl[1]+1),t:''}});return}
      if(e.key==='Enter'){e.preventDefault();if(!ro)multiEdit((sl,i,v)=>{const ls=v.lastIndexOf('\n',sl[0]-1)+1;const line=v.slice(ls,sl[0]);let ind=/^ */.exec(line)[0];if(/:\s*(#.*)?$/.test(line))ind+='    ';return{s:sl[0],e:sl[1],t:'\n'+ind}});return}
      if(e.key==='Tab'){e.preventDefault();if(!ro)ins('    ');return}
      if(e.key==='ArrowLeft'){e.preventDefault();setSel(sels.map(x=>x[0]!==x[1]?[x[0],x[0]]:[Math.max(0,x[0]-1),Math.max(0,x[0]-1)]));return}
      if(e.key==='ArrowRight'){e.preventDefault();const n=ta.value.length;setSel(sels.map(x=>x[0]!==x[1]?[x[1],x[1]]:[Math.min(n,x[1]+1),Math.min(n,x[1]+1)]));return}
      if(/^(Arrow|Home|End|Page)/.test(e.key))clearM();
      return;
    }
    if(opts.readonly)return;
    if(e.key==='Tab'){e.preventDefault();const s=ta.selectionStart,en=ta.selectionEnd;ta.setRangeText('    ',s,en,'end');ta.dispatchEvent(new Event('input',{bubbles:true}))}
    else if(e.key==='Enter'){const s=ta.selectionStart;const ls=ta.value.lastIndexOf('\n',s-1)+1;const line=ta.value.slice(ls,s);let ind=/^ */.exec(line)[0];if(/:\s*(#.*)?$/.test(line))ind+='    ';e.preventDefault();ta.setRangeText('\n'+ind,s,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input',{bubbles:true}))}
  });
  const wrap=el('div',{class:'editor'},gut,tw);upd();
  wrap.refresh=upd;wrap.ta=ta;
  wrap.setValue=t=>{ta.value=t;sels=null;paint();set(t);upd()};
  wrap.goto=(ln)=>{const lines=ta.value.split('\n');let p=0;for(let i=0;i<ln-1;i++)p+=lines[i].length+1;ta.focus();ta.setSelectionRange(p,p+(lines[ln-1]||'').length);ta.scrollTop=Math.max(0,(ln-4)*19)};
  wrap.insert=(txt)=>{const s=ta.selectionStart;const ls=ta.value.lastIndexOf('\n',s-1)+1;const ind=/^ */.exec(ta.value.slice(ls,s))[0];ta.setRangeText(txt.split('\n').join('\n'+ind),s,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus()};
  return wrap;
}
/* ---------- editor de bloques (filas apiladas) ---------- */
const KW_CHOICES=[['var','var x: Int = 0'],['asignar','x = x + 1'],['if','if x > 0:'],['else','else:'],['while','while x < 10:'],['for','for i in range(0, 10, 1):'],['llamar','MiFuncion(x)'],['wait','wait(500)'],['wait_frame','wait_frame()'],['set','set(entidad, "Clase", "Propiedad", valor)'],['return','return x'],['break','break'],['pass','pass'],['comentario','# comentario']];
function textToRows(text){return text.replace(/\r\n?/g,'\n').split('\n').map(l=>{const m=/^[ \t]*/.exec(l)[0].replace(/\t/g,'    ').length;return{ind:Math.floor(m/4),text:l.trim()}}).filter((r,i,a)=>!(r.text===''&&(i===a.length-1)))}
function rowsToText(rows){return rows.map(r=>'    '.repeat(r.ind)+r.text).join('\n')+'\n'}
function blockEditor(get,set,onChange,errs){
  let rows=textToRows(get());const box=el('div',{class:'blocks'});
  const commit=()=>{set(rowsToText(rows));onChange&&onChange();draw()};
  const markers=()=>new Map((errs()||[]).map(e=>[e.line,e.level]));
  function draw(){
    box.innerHTML='';const mk=markers();
    rows.forEach((r,i)=>{
      const ln=i+1;const isHead=/:\s*(#.*)?$/.test(r.text)||/^(fn|on|start)\b/.test(r.text);const isCom=r.text.startsWith('#');
      const inp=el('input',{class:'btxt',value:r.text,spellcheck:'false',placeholder:'(línea vacía)'});
      inp.addEventListener('input',()=>{r.text=inp.value;set(rowsToText(rows));onChange&&onChange()});
      inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();rows.splice(i+1,0,{ind:r.ind+(/:\s*$/.test(r.text)?1:0),text:''});commit();setTimeout(()=>box.children[i+1]&&box.children[i+1].querySelector('input').focus(),0)}});
      const kw=(r.text.split(/[\s(:]/)[0]||'').slice(0,12);
      const card=el('div',{class:'brow '+(isHead?'head ':'')+(isCom?'com ':'')+(mk.get(ln)||''),style:'margin-left:'+(r.ind*18)+'px'},
        el('span',{class:'bkw'},isCom?'#':kw||'·'),inp,
        el('span',{class:'bbtns'},
          el('button',{title:'Quitar sangría',onclick:()=>{if(r.ind>0){r.ind--;commit()}}},'←'),el('button',{title:'Más sangría',onclick:()=>{r.ind++;commit()}},'→'),
          el('button',{title:'Subir',onclick:()=>{if(i>0){[rows[i-1],rows[i]]=[rows[i],rows[i-1]];commit()}}},'↑'),el('button',{title:'Bajar',onclick:()=>{if(i<rows.length-1){[rows[i+1],rows[i]]=[rows[i],rows[i+1]];commit()}}},'↓'),
          el('button',{title:'Insertar debajo',onclick:()=>addMenu(i)},'＋'),el('button',{class:'del',title:'Eliminar',onclick:()=>{rows.splice(i,1);commit()}},'✕')));
      box.append(card);
    });
    box.append(el('button',{class:'add',onclick:()=>addMenu(rows.length-1)},'＋ Agregar bloque'));
  }
  function addMenu(i){
    const dlg=el('div',{class:'modal'},el('div',{class:'dlg'},el('h3',{},'Agregar bloque'),
      el('div',{class:'pick grid'},KW_CHOICES.map(([k,t])=>el('button',{class:'row',onclick:()=>{const prev=rows[i];const ind=prev?prev.ind+(/:\s*(#.*)?$/.test(prev.text)?1:0):0;rows.splice(i+1,0,{ind:t.startsWith('else')&&prev?Math.max(0,prev.ind-(/:\s*$/.test(prev.text)?0:0)):ind,text:t});dlg.remove();commit()}},el('b',{},k),el('small',{},t)))),
      el('div',{class:'btns'},el('button',{onclick:()=>{dlg.remove();catalogPicker(txt=>{const prev=rows[i];rows.splice(i+1,0,{ind:prev?prev.ind+(/:\s*(#.*)?$/.test(prev.text)?1:0):0,text:txt});commit()})}},'Del catálogo…'),el('button',{class:'ghost',onclick:()=>dlg.remove()},'Cerrar'))));
    document.body.append(dlg);
  }
  box.refresh=draw;box.rows=()=>rows;box.setText=t=>{rows=textToRows(t);draw()};draw();
  box.goto=ln=>{const c=box.children[ln-1];if(c){c.scrollIntoView({block:'center'});c.classList.add('flash');setTimeout(()=>c.classList.remove('flash'),1200)}};
  return box;
}
/* ---------- selector de bloques del catálogo ---------- */
function snippetFor(name,d){
  const ps=(d.params||[]).filter(p=>!['outvar','empty'].includes(p.k));
  const args=ps.map(p=>p.k==='rawstr'?'"'+p.n+'"':p.n).join(', ');
  const outs=(d.params||[]).filter(p=>p.k==='outvar');
  if(outs.length)return'var '+outs.map((p,i)=>(p.n||'salida')+': '+(p.vt&&p.vt!=='String'?p.vt:'any')).join(', ')+' = '+name+'('+args+')';
  if(d.kind==='control'||d.kind==='event'||d.kind==='def')return'# '+name+': usa su forma propia (if / while / for / on …)';
  return name+'('+args+')';
}
function catalogPicker(onPick){
  const all=Object.entries(Object.assign({},CTS.BLOCKS,CTS.CUSTOM||{}));
  const q=el('input',{class:'search',placeholder:'Buscar bloque o categoría…'});
  const list=el('div',{class:'pick tall'});
  const draw=()=>{const s=q.value.toLowerCase();list.innerHTML='';all.filter(([n,d])=>!s||n.toLowerCase().includes(s)||(d.cat||'').toLowerCase().includes(s)||(d.desc||'').toLowerCase().includes(s)).sort((a,b)=>(a[1].cat||'').localeCompare(b[1].cat||'')||a[0].localeCompare(b[0])).slice(0,120).forEach(([n,d])=>list.append(el('button',{class:'row',onclick:()=>{dlg.remove();onPick(snippetFor(n,d))}},el('span',{class:'pill c'},d.cat||'Otros'),el('b',{},n),el('small',{},d.desc||''))))};
  q.addEventListener('input',draw);
  const dlg=el('div',{class:'modal'},el('div',{class:'dlg wide'},el('h3',{},'Bloques del catálogo'),q,list,el('div',{class:'btns'},el('button',{class:'ghost',onclick:()=>dlg.remove()},'Cerrar'))));
  document.body.append(dlg);draw();q.focus();
}
/* ---------- panel de problemas ---------- */
function problems(list,jump){
  const box=el('div',{class:'problems'});
  if(!list.length){box.append(el('div',{class:'okmsg'},'✓ Sin errores ni avisos'));return box}
  const nE=list.filter(x=>x.level==='error').length;
  box.append(el('div',{class:'phead'},nE?`${nE} error(es)`:'Sin errores',list.length-nE?` · ${list.length-nE} aviso(s)`:''));
  list.slice(0,60).forEach(p=>box.append(el('button',{class:'prow '+p.level,onclick:()=>jump&&jump(p)},el('span',{class:'pl'},(p.where==='script'?'script ':'')+'línea '+p.line),el('span',{},p.msg))));
  if(list.length>60)box.append(el('div',{class:'muted'},'… y '+(list.length-60)+' más'));
  return box;
}
/* ---------- portada ---------- */
function coverPicker(kind){
  const S=A.S()[kind],[W,H]=kind==='script'?A.SCRIPT_SIZE:A.HUD_SIZE;
  const box=el('div',{class:'cover'});
  const img=el('img',{alt:'portada'});const draw=async()=>{const b=S.cover||await A.defaultCover(S.name,W,H,kind==='hud');img.src=A.bytesToUrl(b)};
  const file=el('input',{type:'file',accept:'image/*',hidden:true});
  file.addEventListener('change',async()=>{if(!file.files[0])return;try{S.cover=await A.fileToPng(file.files[0],W,H,S.coverMode);save();draw();toast('Portada lista ('+W+'×'+H+')','ok')}catch(e){toast(e.message,'err')}file.value=''});
  const mode=el('select',{onchange:e=>{S.coverMode=e.target.value;save()}},[['cover','Rellenar (recorta)'],['contain','Ajustar (sin recortar)'],['stretch','Estirar']].map(([v,t])=>el('option',{value:v,selected:S.coverMode===v},t)));
  box.append(img,el('div',{class:'ctl'},el('small',{},'Portada '+W+'×'+H+' px (el tamaño que usan las plantillas)'),el('div',{class:'btns'},el('button',{onclick:()=>file.click()},'Elegir imagen…'),el('button',{class:'ghost',onclick:()=>{S.cover=null;save();draw()}},'Usar la automática')),mode),file);
  draw();box.redraw=draw;return box;
}
/* ---------- pestaña Scripts ---------- */
function viewScript(){
  const St=A.S(),S=St.script;const root=el('section',{class:'view'});
  let editor,errsCache=[];
  const meta=el('div',{class:'card meta'},
    el('label',{},'Nombre de la plantilla (también será el nombre del .zip)',el('input',{value:S.name,oninput:e=>{S.name=e.target.value;save()}})),
    el('label',{},'Descripción',el('input',{value:S.desc||'',placeholder:'Qué hace esta plantilla',oninput:e=>{S.desc=e.target.value;save()}})),
    coverPicker('script'));
  const startSel=el('select',{onchange:e=>{const v=e.target.value;if(!v)return;if(!confirm('Esto reemplaza el código actual. ¿Continuar?')){e.target.value='';return}S.code=A.STARTERS[v];save();render();}},
    el('option',{value:''},'Empezar con…'),el('option',{value:'fn-ret'},'Fn con retorno'),el('option',{value:'fn-sin'},'Fn sin retorno'),el('option',{value:'ev-awake'},'Evento: Al iniciar'),el('option',{value:'ev-press'},'Evento: Al pulsar botón'),el('option',{value:'ev-custom'},'Evento personalizado'),el('option',{value:'bloque'},'Otro bloque (start …)'));
  const prob=el('div');
  const check=()=>{const r=A.compileScript(S.code,{enc:St.enc.script});errsCache=[...r.errors,...r.warnings];prob.innerHTML='';prob.append(problems(errsCache,p=>editor.goto&&editor.goto(p.line)));editor.refresh&&editor.refresh();return r};
  const mk=()=>S.mode==='blocks'?blockEditor(()=>S.code,v=>{S.code=v;save()},()=>{},()=>errsCache):codeEditor(()=>S.code,v=>{S.code=v;save()},null,()=>errsCache);
  editor=mk();const edHolder=el('div',{class:'edholder'},editor);
  const modeBtns=el('div',{class:'seg'},['code','blocks'].map(m=>el('button',{class:S.mode===m?'on':'',onclick:()=>{S.mode=m;save();render()}},m==='code'?'Código':'Bloques')));
  const bar=el('div',{class:'bar'},modeBtns,startSel,el('button',{onclick:()=>catalogPicker(t=>{if(S.mode==='blocks'){S.code=S.code.replace(/\n*$/,'\n')+'    '+t+'\n';save();render()}else editor.insert&&editor.insert(t)})},'＋ Bloque'),
    el('button',{class:'ghost',onclick:()=>{const r=check();toast(r.errors.length?r.errors.length+' error(es)':'Código correcto','ok')}},'Validar'));
  const safeRow=S.safe&&S.safe.fid!=='exact'?el('label',{class:'safe'},el('input',{type:'checkbox',checked:!!S.useSafe,onchange:e=>{S.useSafe=e.target.checked;save()}}),' Modo seguro: exportar el contenido original sin recompilar (solo cambian nombre y portada)'):null;
  const gen=el('button',{class:'primary big',onclick:async()=>{
    if(busy)return;busy=true;try{
      if(S.useSafe&&S.safe){const guid=CTS.uuid();const cover=S.cover||await A.defaultCover(S.name,...A.SCRIPT_SIZE,false);const gt=S.safe.graphTop;const td=await CTS.buildTemplateData({kind:'script',guid,name:S.name,desc:S.desc,cover,graphTop:gt,nblocks:CTS.countTypeNames(gt)});const zip=await CTS.zipTemplate('script',guid,td,cover);download(safeName(S.name)+'.zip',zip,'application/zip');toast('ZIP generado (modo seguro)','ok');return}
      const r=await A.buildScript();if(r.errors.length){check();toast('Corrige '+r.errors.length+' error(es) antes de generar','err');return}
      download(safeName(S.name)+'.zip',r.zip,'application/zip');toast('«'+safeName(S.name)+'.zip» generado'+(r.warnings.length?' ('+r.warnings.length+' aviso/s)':''),'ok')}catch(e){toast('Error: '+e.message,'err')}finally{busy=false}}},'Generar plantilla .zip');
  const tools=el('div',{class:'bar sub'},el('button',{class:'ghost',onclick:()=>download(safeName(S.name)+'.cts.txt',new TextEncoder().encode(S.code),'text/plain')},'Guardar código (.txt)'),
    el('label',{class:'btn ghost'},'Abrir código…',el('input',{type:'file',accept:'.txt,.cts',hidden:true,onchange:async e=>{const f=e.target.files[0];if(f){S.code=await f.text();save();render()}}})));
  root.append(meta,el('div',{class:'card'},bar,safeRow,edHolder,prob,tools,gen));
  setTimeout(check,0);
  const live=()=>{clearTimeout(live.t);live.t=setTimeout(check,300)};
  edHolder.addEventListener('input',live);
  return root;
}
/* ---------- vista previa de HUD ---------- */
function drawPreview(canvas,roots){
  const g=canvas.getContext('2d');const W=canvas.width=canvas.clientWidth*devicePixelRatio||600,H=canvas.height=canvas.clientHeight*devicePixelRatio||360;g.clearRect(0,0,W,H);
  if(!roots||!roots.length){return}
  const flat=CTS.layout(roots);
  // límites
  let minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9;const abs=[];
  (function w(n,ox,oy){const x=ox+n.x,y=oy+n.y;abs.push([n,x,y]);if(n.kind!=='container'||n.w<400){minx=Math.min(minx,x-n.w/2);maxx=Math.max(maxx,x+n.w/2);miny=Math.min(miny,y-n.h/2);maxy=Math.max(maxy,y+n.h/2)}n.kids.forEach(k=>w(k,x,y))})(roots[0],0,0);
  for(let i=1;i<roots.length;i++)(function w(n,ox,oy){abs.push([n,ox+n.x,oy+n.y]);n.kids.forEach(k=>w(k,ox+n.x,oy+n.y))})(roots[i],0,0);
  if(!isFinite(minx)){minx=-300;maxx=300;miny=-200;maxy=200}
  const pad=16*devicePixelRatio,sc=Math.min((W-2*pad)/(maxx-minx||1),(H-2*pad)/(maxy-miny||1)),cx=(minx+maxx)/2,cy=(miny+maxy)/2;
  const col=c=>{let h=String(c);h=h.length===6?h+'FF':h.padStart(8,'F');return'rgba('+parseInt(h.slice(0,2),16)+','+parseInt(h.slice(2,4),16)+','+parseInt(h.slice(4,6),16)+','+(parseInt(h.slice(6,8),16)/255).toFixed(3)+')'};
  for(const[n,x,y]of abs){const w=n.w*sc,h=n.h*sc,l=W/2+(x-cx)*sc-w/2,t=H/2-(y-cy)*sc-h/2;
    if(n.kind==='image'){g.fillStyle=col(n.color);g.fillRect(l,t,w,h)}
    else if(n.kind==='button'){g.fillStyle=col(n.color);g.fillRect(l,t,w,h);g.strokeStyle='rgba(94,234,212,.7)';g.setLineDash([4,3]);g.lineWidth=1;g.strokeRect(l,t,w,h);g.setLineDash([])}
    else if(n.kind==='label'){g.fillStyle=col(n.color);g.font=Math.max(7,n.font*sc*.78)+'px system-ui,sans-serif';g.textBaseline='middle';const al=n.align===1?'left':n.align===3?'right':'center';g.textAlign=al;g.fillText(n.text,al==='left'?l:al==='right'?l+w:l+w/2,t+h/2)}
  }
}
/* ---------- pestaña HUDs ---------- */
function viewHud(){
  const St=A.S(),S=St.hud;const root=el('section',{class:'view'});let uiEd,codeEd,errsUi=[],errsCode=[];
  const meta=el('div',{class:'card meta'},
    el('label',{},'Nombre de la plantilla HUD (también será el nombre del .zip)',el('input',{value:S.name,oninput:e=>{S.name=e.target.value;save()}})),
    coverPicker('hud'));
  const canvas=el('canvas',{class:'preview'});const prob=el('div');
  const check=()=>{
    const c=A.checkHud();errsUi=[...c.errors,...c.warnings];errsCode=[...c.codeErrors,...c.codeWarnings];
    prob.innerHTML='';
    const all=[...errsUi.map(e=>({...e,where:'ui'})),...errsCode.map(e=>({...e,where:'script'}))];
    prob.append(problems(all,p=>{if(p.where==='script'){S.sub='code';save();render();setTimeout(()=>codeEd&&codeEd.goto&&codeEd.goto(p.line),50)}else{uiEd&&uiEd.goto&&uiEd.goto(p.line)}}));
    uiEd&&uiEd.refresh&&uiEd.refresh();codeEd&&codeEd.refresh&&codeEd.refresh();
    if(c.pw&&c.pw.roots)drawPreview(canvas,c.pw.roots);return c;
  };
  const sub=el('div',{class:'seg'},[['ui','Interfaz (widgets)'],['code','Script']].map(([k,t])=>el('button',{class:S.sub===k?'on':'',onclick:()=>{S.sub=k;save();render()}},t)));
  const modeBtns=el('div',{class:'seg'},['code','blocks'].map(m=>el('button',{class:S.mode===m?'on':'',onclick:()=>{S.mode=m;save();render()}},m==='code'?'Código':'Bloques')));
  const mkUi=()=>codeEditor(()=>S.widgets,v=>{S.widgets=v;save()},null,()=>errsUi);
  const mkCode=()=>S.mode==='blocks'?blockEditor(()=>S.code,v=>{S.code=v;save()},()=>{},()=>errsCode):codeEditor(()=>S.code,v=>{S.code=v;save()},null,()=>errsCode);
  uiEd=mkUi();codeEd=mkCode();
  const edHolder=el('div',{class:'edholder'},S.sub==='ui'?uiEd:codeEd);
  const bar=el('div',{class:'bar'},sub,S.sub==='code'?modeBtns:null,
    S.sub==='code'?el('button',{onclick:()=>catalogPicker(t=>{if(S.mode==='blocks'){S.code=S.code.replace(/\n*$/,'\n')+'    '+t+'\n';save();render()}else codeEd.insert&&codeEd.insert(t)})},'＋ Bloque'):
      el('select',{onchange:e=>{const v=e.target.value;if(!v)return;const lines={container:'container Nombre pos=0,0 size=100,100',image:'image Nombre pos=0,0 size=100,100 color=#FFFFFF sprite=T_34_M_WS_ICON_SQUARE',label:'label Nombre pos=0,0 size=200,30 text="Texto" font=20 align=center color=#FFFFFF',button:'button Nombre pos=0,0 size=120,50 color=#FFFFFF01'};uiEd.insert&&uiEd.insert(lines[v]);e.target.value=''}},el('option',{value:''},'＋ Widget…'),['container','image','label','button'].map(k=>el('option',{value:k},k))),
    el('button',{class:'ghost',onclick:()=>{const c=check();toast(c.errors.length+c.codeErrors.length?'Hay errores':'Todo correcto','ok')}},'Validar'));
  const safeRow=S.safe&&S.safe.fid!=='exact'?el('label',{class:'safe'},el('input',{type:'checkbox',checked:!!S.useSafe,onchange:e=>{S.useSafe=e.target.checked;save()}}),' Modo seguro: exportar el script original sin recompilar (la interfaz sí se reconstruye)'):null;
  const gen=el('button',{class:'primary big',onclick:async()=>{
    if(busy)return;busy=true;try{
      let r;
      if(S.useSafe&&S.safe){const c=A.checkHud();if(c.errors.length){check();toast('Corrige los errores de la interfaz','err');return}
        const meta2=Object.assign({},c.pw.meta,{name:S.name});meta2.nextId=S.meta&&S.meta.nextId;const enc=CTS.encodeTree(c.pw.roots,meta2);const gt=S.safe.graphTop;const gk=gt.find(([k])=>k==='graphs')[1][1][0];const gid=gk[1].find(([k])=>k==='id')[1][1];const guid=CTS.uuid();const cover=S.cover||await A.defaultCover(S.name,...A.HUD_SIZE,true);
        const td=await CTS.buildTemplateData({kind:'hud',guid,name:S.name,cover,graphTop:gt,treeBytes:enc.bytes,hudId:meta2.hudId||2,nxt:enc.nxt,nwidgets:enc.flat.length,graphId:gid});r={zip:await CTS.zipTemplate('hud',guid,td,cover),errors:[],warnings:[]}}
      else r=await A.buildHud();
      if(r.errors.length){check();toast('Corrige '+r.errors.length+' error(es) antes de generar','err');return}
      download(safeName(S.name)+'.zip',r.zip,'application/zip');toast('«'+safeName(S.name)+'.zip» generado','ok')}catch(e){toast('Error: '+e.message,'err')}finally{busy=false}}},'Generar plantilla HUD .zip');
  const left=el('div',{class:'card'},bar,safeRow,edHolder,prob,gen);
  const right=el('div',{class:'card prev'},el('h4',{},'Vista previa (aproximada)'),canvas,el('small',{class:'muted'},'Los botones se dibujan con borde punteado. Los iconos (sprites) del juego se muestran como rectángulos de color.'));
  root.append(meta,el('div',{class:'two'},left,right));
  setTimeout(check,0);edHolder.addEventListener('input',()=>{clearTimeout(check.t);check.t=setTimeout(check,300)});
  addEventListener('resize',()=>check.t=setTimeout(check,150),{once:true});
  return root;
}
/* ---------- pestaña Catálogo ---------- */
function viewCatalog(){
  const root=el('section',{class:'view'});const St=A.S();
  const q=el('input',{class:'search',placeholder:'Buscar bloques o propiedades…'});const list=el('div',{class:'catlist'});
  const draw=()=>{const s=q.value.toLowerCase();list.innerHTML='';
    const blocks=Object.entries(Object.assign({},CTS.BLOCKS,CTS.CUSTOM||{})).filter(([n,d])=>!s||n.toLowerCase().includes(s)||(d.desc||'').toLowerCase().includes(s)||(d.cat||'').toLowerCase().includes(s)).sort((a,b)=>(a[1].cat||'').localeCompare(b[1].cat||'')||a[0].localeCompare(b[0]));
    let cat='';blocks.slice(0,150).forEach(([n,d])=>{if(d.cat!==cat){cat=d.cat;list.append(el('h4',{class:'cathead'},cat||'Otros'))}
      list.append(el('div',{class:'bl '+(CTS.CUSTOM&&CTS.CUSTOM[n]?'custom':'')},el('div',{class:'bh'},el('b',{},n),el('span',{class:'pill '+d.kind},d.kind),d.ret?el('span',{class:'pill t'},'→ '+d.ret):null,CTS.CUSTOM&&CTS.CUSTOM[n]?el('button',{class:'ghost small',onclick:()=>{if(confirm('¿Quitar «'+n+'» del catálogo propio?')){delete CTS.CUSTOM[n];St.custom=CTS.CUSTOM;save();draw()}}},'Quitar'):null),
        el('div',{class:'bd'},d.desc||''),el('code',{},snippetFor(n,d)),el('div',{class:'bp'},(d.params||[]).map(p=>el('span',{class:'chip'},p.n+': '+p.vt+(p.k!=='node'?' ['+p.k+']':''))))))});
    if(s){const ps=(CTS.PROPS||[]).filter(p=>(p.c+'.'+p.p).toLowerCase().includes(s)).slice(0,60);if(ps.length){list.append(el('h4',{class:'cathead'},'Propiedades'));ps.forEach(p=>list.append(el('div',{class:'bl'},el('b',{},p.p),el('span',{class:'pill c'},p.c),el('code',{},'set(entidad, "'+p.c+'", "'+p.p+'", valor)'))))}}
  };
  q.addEventListener('input',draw);
  // formulario de bloque propio
  const f={name:el('input',{placeholder:'NombreDelBloque'}),kind:el('select',{},['expr','action'].map(k=>el('option',{value:k},k==='expr'?'Devuelve un valor (expresión)':'Instrucción (acción)'))),ret:el('select',{},TYPES.map(t=>el('option',{},t))),bodies:el('input',{type:'number',min:'0',max:'4',value:'1'}),params:el('textarea',{rows:'4',placeholder:'Un parámetro por línea:  nombre:Tipo:clase\nclases: node (expresión), rawstr (texto fijo), rawint (número fijo), raw1 (enum corto), rawbool, vec3, outvar (variable de salida), empty (conector vacío)\nej.  jugador:Player:node\n     texto:String:rawstr'}),desc:el('input',{placeholder:'Descripción corta'})};
  const add=el('button',{class:'primary',onclick:()=>{
    const n=f.name.value.trim();if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(n)){toast('El nombre debe ser una palabra sin espacios','err');return}
    const ps=f.params.value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const[a,b='any',c='node']=l.split(':').map(x=>x.trim());return{n:a,vt:b,k:c,alts:[b]}});
    const bad=ps.find(p=>!['node','rawstr','rawint','raw1','rawbool','vec3','outvar','empty'].includes(p.k));if(bad){toast('Clase de parámetro desconocida: '+bad.k,'err');return}
    CTS.CUSTOM=CTS.CUSTOM||{};CTS.CUSTOM[n]={kind:f.kind.value,ret:f.kind.value==='expr'?f.ret.value:null,bodies:f.kind.value==='expr'?-1:parseInt(f.bodies.value||'1',10)||1,hasValues:ps.length>0,params:ps,variadic:false,top:false,n:1,cat:'Mis bloques',desc:f.desc.value||'Bloque propio'};St.custom=CTS.CUSTOM;save();toast('Bloque «'+n+'» agregado','ok');f.name.value='';f.params.value='';draw()}},'Agregar al catálogo');
  const exp=el('div',{class:'btns'},el('button',{class:'ghost',onclick:()=>download('mis-bloques.json',new TextEncoder().encode(JSON.stringify(CTS.CUSTOM||{},null,1)),'application/json')},'Exportar mis bloques'),
    el('label',{class:'btn ghost'},'Importar mis bloques…',el('input',{type:'file',accept:'.json',hidden:true,onchange:async e=>{const t=await e.target.files[0].text();try{Object.assign(CTS.CUSTOM=CTS.CUSTOM||{},JSON.parse(t));St.custom=CTS.CUSTOM;save();draw();toast('Bloques importados','ok')}catch(x){toast('JSON inválido','err')}}})));
  root.append(el('div',{class:'card'},el('h3',{},'Catálogo de bloques y propiedades'),el('p',{class:'muted'},'Se generó con los bloques de tus plantillas ('+Object.keys(CTS.BLOCKS).length+' bloques, '+CTS.PROPS.length+' propiedades). Puedes agregar bloques nuevos con sus propiedades.'),q,list),
    el('div',{class:'card'},el('h3',{},'Agregar un bloque propio'),el('p',{class:'muted'},'Describe cómo se guarda el bloque (mira un ejemplo en el manual, sección «Bloques propios»). Se guarda en este navegador y puedes exportarlo.'),
      el('label',{},'Nombre (typeName)',f.name),el('label',{},'Tipo',f.kind),el('label',{},'Tipo que devuelve (si es expresión)',f.ret),el('label',{},'Cantidad de cuerpos internos (instrucciones)',f.bodies),el('label',{},'Parámetros',f.params),el('label',{},'Descripción',f.desc),add,exp));
  draw();return root;
}
/* ---------- manual ---------- */
function viewManual(){
  const root=el('section',{class:'view manual'});root.innerHTML=(G.CTS_LANG==='en'&&G.CTS_MANUAL_EN)||G.CTS_MANUAL||'<p>Manual no disponible</p>';return root;
}
/* ---------- mapas: pestañas 3 a 8 ---------- */
let MAP=null;const MS={sel:{},hud:null,sub:'ui'};
const MAPS=CTS.Map;
async function openMapFile(file){
  try{const bytes=new Uint8Array(await file.arrayBuffer());MAP=await MAPS.open(bytes,file.name);MS.sel={};MS.hud=MAP.huds[0]?MAP.huds[0].hudId:null;
    const n=MAPS.list(MAP).length;toast('Mapa abierto: '+n+' script(s) y '+MAP.huds.length+' HUD(s)','ok');render()}
  catch(e){toast('No se pudo abrir el mapa: '+e.message,'err')}
}
G.CTS_LIBRARY_OPEN_MAP=openMapFile;
G.CTS_LIBRARY_SAVE_MAP=async function(){if(!MAP){toast('Primero carga un mapa','err');return}const requested=window.prompt('Número de ranura para guardar el mapa (1–99):',String(MAP.slot));if(requested===null)return;const n=Number(requested.trim());if(!/^\d+$/.test(requested.trim())||!Number.isInteger(n)||n<1||n>99){toast('Introduce un número entre 1 y 99','err');return}try{const zip=await MAPS.save(MAP,n);download(safeName(MAP.fileName.replace(/\.zip$/i,''))+' (ranura '+n+').zip',zip,'application/zip');toast('Mapa guardado en la ranura '+n,'ok')}catch(e){toast('Error al guardar: '+e.message,'err')}};
async function learnFromFile(file){
  try{const bytes=new Uint8Array(await file.arrayBuffer());let gz=null;
    if(bytes[0]===0x1f&&bytes[1]===0x8b)gz=bytes;
    else{const F=CTS.fields(bytes);const a=F.find(x=>x.f===1);if(a){const g=CTS.fields(a.pl).find(x=>x.f===1);if(g&&g.pl[0]===0x1f)gz=g.pl}
      if(!gz){const b=F.find(x=>x.f===5);if(b){const g=CTS.fields(b.pl).find(x=>x.f===1);if(g)gz=g.pl}}}
    if(!gz)throw new Error('no reconozco el formato (esperaba un .bytes de Craftland con grafo)');
    const top=CTS.parseGraph(CTS.gunzip(gz));const gk=top.find(([k])=>k==='graphs'||k==='graph');const gs=gk[1][0]==='a'?gk[1][1]:[gk[1]];
    CTS.CUSTOM=CTS.CUSTOM||{};let n=0;for(const g of gs)n+=CTS.learnBlocks(g,CTS.CUSTOM,'Aprendidos de '+file.name).length;
    A.S().custom=CTS.CUSTOM;save();toast(n?n+' bloque(s) nuevo(s) agregados al catálogo':'No había bloques nuevos: el catálogo ya los tiene','ok')}
  catch(e){toast('No se pudo leer: '+e.message,'err')}
}
function mapHeader(){
  const n=MAPS.pending(MAP).length+MAP.dirtyGraphs.size+MAP.dirtyHuds.size;
  const save_=el('button',{class:'primary',onclick:async()=>{
    if(busy)return;
    const requested=window.prompt('Número de ranura para guardar el mapa (1–99):',String(MAP.slot));
    if(requested===null)return;
    const targetSlot=Number(requested.trim());
    if(!/^\d+$/.test(requested.trim())||!Number.isInteger(targetSlot)||targetSlot<1||targetSlot>99){toast('Introduce un número de ranura entero entre 1 y 99','err');return}
    busy=true;try{
      const zip=await MAPS.save(MAP,targetSlot);const base=MAP.fileName.replace(/\.zip$/i,'');download(safeName(base)+' (ranura '+targetSlot+').zip',zip,'application/zip');
      toast('Mapa guardado en la ranura '+targetSlot+'. Pruébalo en Craftland (copia de seguridad del original recomendada).','ok')}
    catch(e){if(e.bad){const b=e.bad[0];const r=MAPS.list(MAP).find(x=>x.gid===b.gid);toast('Corrige «'+(r?r.label:b.gid)+'»: línea '+b.errors[0].line+' – '+b.errors[0].msg,'err')}else toast('Error: '+e.message,'err')}finally{busy=false}}},'Guardar mapa (.zip)');
  return el('div',{class:'card maphead'},el('div',{},el('b',{class:'notr'},MAP.mapName||'Mapa'),el('small',{class:'muted'},'  ·  '+MAP.fileName+' · ranura '+MAP.slot+' · '+MAPS.list(MAP).length+' scripts · '+MAP.huds.length+' HUDs'+(n?'  ·  con cambios sin guardar':''))),
    el('div',{class:'btns'},save_,el('label',{class:'btn ghost'},'Abrir otro mapa…',el('input',{type:'file',accept:'.zip',hidden:true,onchange:e=>{if(e.target.files[0])openMapFile(e.target.files[0]);e.target.value=''}}))));
}
function noMapCard(){
  return el('div',{class:'card'},el('h3',{},'Abre un mapa de Craftland'),el('p',{class:'muted'},'Elige el .zip del mapa (el que contiene ProjectData_slot_N.bytes). Aquí podrás editar sus scripts por código y sus HUDs. Nada sale de tu navegador.'),
    el('label',{class:'btn primary'},'Abrir mapa .zip…',el('input',{type:'file',accept:'.zip',hidden:true,onchange:e=>{if(e.target.files[0])openMapFile(e.target.files[0]);e.target.value=''}})));
}
function banner(kind,text){return el('div',{class:'banner '+kind},text)}
/* editor de código de un grafo del mapa */
function graphPanel(rec){
  const gid=rec.gid;const info=MAPS.code(MAP,gid);const box=el('div',{class:'graphpanel'});
  let editor,errs=[];const prob=el('div');const state=el('div');
  if(info.failed)box.append(banner('warn','No se pudo descompilar este script. Puedes dejarlo como está.'));
  else if(info.level==='exact'||info.level==='tags')box.append(banner('ok','Este script se reconstruye fiel: puedes editarlo con confianza.'));
  else box.append(banner('warn','Este script usa construcciones que no se reconstruyen idénticas. Si no lo modificas se conserva el original intacto; si lo aplicas, se recompila entero (revísalo y pruébalo en el juego).'));
  if(info.unknown.length)box.append(banner('warn','Bloques que el catálogo no conoce: '+info.unknown.join(', ')+'. Usa «Aprender bloques (.bytes)» arriba para agregarlos.'));
  const check=()=>{const t=MAPS.current(MAP,gid);const r=MAPS.compile(MAP,gid,t);errs=[...r.errors,...r.warnings];prob.innerHTML='';prob.append(problems(errs,p=>editor.goto&&editor.goto(p.line)));editor.refresh&&editor.refresh();
    const pend=MAP.drafts[gid]!==undefined&&MAP.drafts[gid]!==(MAP.applied[gid]!==undefined?MAP.applied[gid]:info.text);state.textContent=pend?'Cambios sin aplicar':(MAP.dirtyGraphs.has(gid)?'Cambios aplicados al mapa (se guardan al exportar)':'Sin cambios');return r};
  editor=codeEditor(()=>MAPS.current(MAP,gid),v=>{MAP.drafts[gid]=v},null,()=>errs);
  const apply=el('button',{class:'primary',onclick:()=>{const r=MAPS.apply(MAP,gid,MAPS.current(MAP,gid));if(r.errors.length){check();toast('Corrige '+r.errors.length+' error(es) antes de aplicar','err');return}check();toast('Aplicado. Pulsa «Guardar mapa» para descargar el .zip','ok')}},'Aplicar al mapa');
  const revert=el('button',{class:'ghost',onclick:()=>{if(!confirm('¿Volver al script original del mapa?'))return;delete MAP.drafts[gid];delete MAP.applied[gid];MAP.dirtyGraphs.delete(gid);toast('Para revertir también lo ya aplicado, vuelve a abrir el mapa','warn');render()}},'Descartar borrador');
  const bar=el('div',{class:'bar'},el('button',{onclick:()=>catalogPicker(t=>editor.insert&&editor.insert(t))},'＋ Bloque'),el('button',{class:'ghost',onclick:()=>{const r=check();toast(r.errors.length?r.errors.length+' error(es)':'Código correcto','ok')}},'Validar'),apply,revert,state);
  const hold=el('div',{class:'edholder'},editor);
  box.append(bar,hold,prob);
  hold.addEventListener('input',()=>{clearTimeout(check.t);check.t=setTimeout(check,350)});
  setTimeout(check,0);setTimeout(()=>{if(MS.gotoLine){editor.goto&&editor.goto(MS.gotoLine);MS.gotoLine=0}},40);return box;
}
function mapScriptView(opts){
  const root=el('section',{class:'view'});
  if(!MAP){root.append(noMapCard());return root}
  root.append(mapHeader());
  const recs=MAPS.list(MAP).filter(opts.filter);
  if(!recs.length){root.append(el('div',{class:'card'},el('p',{},opts.empty)));return root}
  let cur=MS.sel[opts.key];if(!recs.find(r=>r.gid===cur))cur=recs[0].gid;MS.sel[opts.key]=cur;
  const card=el('div',{class:'card'});
  if(recs.length>1||opts.alwaysSelect){
    const sel=el('select',{onchange:e=>{MS.sel[opts.key]=e.target.value;render()}});
    const groups={};recs.forEach(r=>(groups[r.kind]=groups[r.kind]||[]).push(r));
    const gname={global:'Global',team:'Equipo',player:'Jugador',object:'Objetos',hud:'Scripts de HUD',type:'Otros tipos',other:'Sin enlace'};
    for(const [k,list] of Object.entries(groups)){const og=el('optgroup',{label:gname[k]||k});list.forEach(r=>og.append(el('option',{value:r.gid,selected:r.gid===cur},r.label)));sel.append(og)}
    card.append(el('label',{},'Script',sel));
  }else card.append(el('h3',{},recs[0].label));
  card.append(graphPanel(recs.find(r=>r.gid===cur)));root.append(card);return root;
}
const viewMapCode=()=>mapScriptView({key:'all',filter:()=>true,alwaysSelect:true,empty:'Este mapa no tiene scripts.'});
const viewGlobal=()=>mapScriptView({key:'global',filter:r=>r.kind==='global',empty:'Este mapa no tiene Script Global. Créalo en el juego (agrega cualquier bloque al script Global), guarda el mapa y vuelve a abrirlo aquí.'});
const viewTeam=()=>mapScriptView({key:'team',filter:r=>r.kind==='team',empty:'Este mapa no tiene Script del Equipo. Créalo en el juego (agrega cualquier bloque al script del Equipo), guarda el mapa y vuelve a abrirlo aquí.'});
const viewPlayer=()=>mapScriptView({key:'player',filter:r=>r.kind==='player',empty:'Este mapa no tiene Script del Jugador. Créalo en el juego (agrega cualquier bloque al script del Jugador), guarda el mapa y vuelve a abrirlo aquí.'});
/* HUDs del mapa */
function viewMapHuds(){
  const root=el('section',{class:'view'});if(!MAP){root.append(noMapCard());return root}
  root.append(mapHeader());
  if(!MAP.huds.length){root.append(el('div',{class:'card'},el('p',{},'Este mapa no tiene HUDs.')));return root}
  const grid=el('div',{class:'hudgrid'});
  MAP.huds.forEach(h=>{const cv=el('canvas',{class:'preview thumb'});const nsc=MAPS.list(MAP).filter(r=>r.kind==='hud'&&r.hudId===h.hudId).length;
    grid.append(el('div',{class:'card hudcard'},el('h4',{},h.name||('HUD '+h.hudId)),cv,el('small',{class:'muted'},'id '+h.hudId+' · '+h.meta.width+'×'+h.meta.height+' · '+nsc+' script(s)'+(h.dirty?' · editado':'')),
      el('div',{class:'btns'},el('button',{onclick:()=>{MS.hud=h.hudId;A.S().tab='mhud';save();render()}},'Editar este HUD'))));
    setTimeout(()=>drawPreview(cv,h.roots),0)});
  root.append(grid,el('small',{class:'muted'},'Vista previa aproximada: los iconos del juego se dibujan como rectángulos de color.'));return root;
}
function viewMapHud(){
  const root=el('section',{class:'view'});if(!MAP){root.append(noMapCard());return root}
  root.append(mapHeader());if(!MAP.huds.length){root.append(el('div',{class:'card'},el('p',{},'Este mapa no tiene HUDs.')));return root}
  if(!MAP.hudByNum(MS.hud))MS.hud=MAP.huds[0].hudId;const h=MAP.hudByNum(MS.hud);
  const sel=el('select',{onchange:e=>{MS.hud=+e.target.value;render()}},MAP.huds.map(x=>el('option',{value:x.hudId,selected:x.hudId===MS.hud},(x.name||'HUD')+' (id '+x.hudId+')')));
  const seg=el('div',{class:'seg'},[['ui','Interfaz (widgets)'],['code','Script']].map(([k,t])=>el('button',{class:MS.sub===k?'on':'',onclick:()=>{MS.sub=k;render()}},t)));
  const card=el('div',{class:'card'},el('div',{class:'bar'},el('label',{style:'margin:0'},'HUD ',sel),seg));
  if(MS.sub==='ui'){
    const canvas=el('canvas',{class:'preview'});let errs=h.errors||[];const prob=el('div');let ed;
    const check=()=>{errs=MAPS.setHudText(MAP,h.hudId,h.text);prob.innerHTML='';prob.append(problems(errs,p=>ed.goto&&ed.goto(p.line)));ed.refresh&&ed.refresh();drawPreview(canvas,h.roots)};
    ed=codeEditor(()=>h.text,v=>{h.text=v},null,()=>errs);const hold=el('div',{class:'edholder'},ed);
    hold.addEventListener('input',()=>{clearTimeout(check.t);check.t=setTimeout(check,300)});
    const add=el('select',{onchange:e=>{const v=e.target.value;if(!v)return;const lines={container:'container Nombre pos=0,0 size=100,100',image:'image Nombre pos=0,0 size=100,100 color=#FFFFFF sprite=T_34_M_WS_ICON_SQUARE',label:'label Nombre pos=0,0 size=200,30 text="Texto" font=20 align=center color=#FFFFFF',button:'button Nombre pos=0,0 size=120,50 color=#FFFFFF01'};ed.insert&&ed.insert(lines[v]);e.target.value=''}},el('option',{value:''},'＋ Widget…'),['container','image','label','button'].map(k=>el('option',{value:k},k)));
    const reset=el('button',{class:'ghost',onclick:()=>{if(!confirm('¿Descartar los cambios de la interfaz de este HUD?'))return;MAPS.setHudText(MAP,h.hudId,h.baseText);render()}},'Descartar cambios');
    const left=el('div',{},el('div',{class:'bar'},add,reset),hold,prob);
    const right=el('div',{class:'prev'},el('h4',{},'Vista previa (aproximada)'),canvas,el('small',{class:'muted'},'Los botones llevan borde punteado. Los iconos del juego se muestran como rectángulos de color.'));
    card.append(el('div',{class:'two'},left,right));setTimeout(check,0);setTimeout(()=>{if(MS.gotoLine){ed.goto&&ed.goto(MS.gotoLine);MS.gotoLine=0}},40);
  }else{
    const recs=MAPS.list(MAP).filter(r=>r.kind==='hud'&&r.hudId===h.hudId);
    if(!recs.length)card.append(el('p',{},'Este HUD no tiene script.'));
    else{let cur=MS.sel.hudscript;if(!recs.find(r=>r.gid===cur))cur=recs[0].gid;MS.sel.hudscript=cur;
      if(recs.length>1)card.append(el('label',{},'Script del HUD',el('select',{onchange:e=>{MS.sel.hudscript=e.target.value;render()}},recs.map(r=>el('option',{value:r.gid,selected:r.gid===cur},r.label+' · '+r.gid.slice(3,11))))));
      card.append(graphPanel(recs.find(r=>r.gid===cur)))}
  }
  root.append(card);return root;
}

/* ---------- Buscar y reemplazar en todo el mapa ---------- */
const FS={q:'',r:'',cs:false,ww:false,re:false,sc:true,hd:true,risky:false,msg:null,err:''};
function fsRegex(){FS.err='';if(!FS.q)return null;let src=FS.re?FS.q:FS.q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');if(FS.ww)src='\\b(?:'+src+')\\b';try{return new RegExp(src,FS.cs?'g':'gi')}catch(e){FS.err=e.message;return null}}
function fsCollect(){
  const re=fsRegex();const items=[];if(!re||!MAP)return items;
  const scan=(label,text,extra)=>{const hits=[];let total=0;text.split('\n').forEach((ln,i)=>{re.lastIndex=0;let m,c=0;while((m=re.exec(ln))){c++;if(m[0]==='')re.lastIndex++;if(c>200)break}if(c){total+=c;hits.push({line:i+1,text:ln,count:c})}});if(total)items.push(Object.assign({label,text,hits,total},extra))};
  if(FS.sc)for(const rec of MAPS.list(MAP))scan(rec.label,MAPS.current(MAP,rec.gid),{type:'script',gid:rec.gid,level:MAPS.code(MAP,rec.gid).level});
  if(FS.hd)for(const h of MAP.huds)scan('Interfaz del HUD «'+(h.name||('HUD '+h.hudId))+'»',h.text,{type:'hud',hudId:h.hudId});
  return items;
}
const fsRepl=t=>{const re=fsRegex();return FS.re?t.replace(re,FS.r):t.replace(re,()=>FS.r)};
function fsDo(items){
  let n=0,files=0;const skipped=[],bad=[];
  for(const it of items){
    const nt=fsRepl(it.text);if(nt===it.text)continue;
    if(it.type==='script'){
      if(it.level==='bad'&&!FS.risky){skipped.push(it.label);continue}
      const r=MAPS.apply(MAP,it.gid,nt);if(r.errors.length){bad.push({label:it.label,msg:'línea '+r.errors[0].line+': '+r.errors[0].msg});continue}
    }else{
      const old=it.text;const errs=MAPS.setHudText(MAP,it.hudId,nt);const e=errs.find(x=>x.level==='error');
      if(e){MAPS.setHudText(MAP,it.hudId,old);bad.push({label:it.label,msg:'línea '+e.line+': '+e.msg});continue}
    }
    n+=it.total;files++;
  }
  FS.msg={n,files,skipped,bad};
}
function fsJump(it,line){MS.gotoLine=line;if(it.type==='script'){MS.sel.all=it.gid;A.S().tab='mapcode'}else{MS.hud=it.hudId;MS.sub='ui';A.S().tab='mhud'}save();render()}
function lineMarks(text,re){const sp=el('span',{class:'fl'});let p=0,m;re.lastIndex=0;while((m=re.exec(text))){if(m[0]===''){re.lastIndex++;continue}sp.append(text.slice(p,m.index),el('mark',{},m[0]));p=m.index+m[0].length}sp.append(text.slice(p));return sp}
function viewFind(){
  const root=el('section',{class:'view'});if(!MAP){root.append(noMapCard());return root}
  root.append(mapHeader());
  const out=el('div');
  const q=el('input',{id:'fq',placeholder:'Buscar (texto o id)…',value:FS.q,oninput:e=>{FS.q=e.target.value;FS.msg=null;draw()}});
  const r=el('input',{id:'fr',placeholder:'Reemplazar por…',value:FS.r,oninput:e=>{FS.r=e.target.value;draw()}});
  const ck=(k,t,title)=>el('label',{class:'chk',title:title||''},el('input',{type:'checkbox',checked:FS[k],onchange:e=>{FS[k]=e.target.checked;FS.msg=null;draw()}}),' '+t);
  const items=()=>fsCollect();
  function draw(){
    out.textContent='';const its=items();const re=fsRegex();
    if(FS.err)out.append(banner('warn','Expresión regular no válida: '+FS.err));
    if(FS.msg){const m=FS.msg;const b=el('div',{class:'banner '+(m.bad.length?'warn':'ok')},m.n+' reemplazo(s) en '+m.files+' elemento(s). Pulsa «Guardar mapa» para descargar el .zip.');out.append(b);
      if(m.skipped.length)out.append(banner('warn','Omitidos por fidelidad dudosa (marca «Incluir scripts de fidelidad dudosa» para forzarlos): '+m.skipped.join(', ')));
      m.bad.forEach(x=>out.append(banner('err','No se pudo reemplazar en «'+x.label+'» – '+x.msg)))}
    if(!re){out.append(el('p',{class:'muted'},'Escribe lo que buscas. Busca en el código de todos los scripts del mapa y en las interfaces de los HUDs.'));return}
    const total=its.reduce((a,x)=>a+x.total,0);
    out.append(el('div',{class:'bar'},el('b',{},total+' coincidencia(s) en '+its.length+' elemento(s)'),
      el('button',{class:'primary',disabled:!total,onclick:()=>{if(!confirm('¿Reemplazar '+total+' coincidencia(s) en '+its.length+' elemento(s)?'))return;fsDo(items());draw()}},'Reemplazar todo')));
    its.forEach(it=>{
      const card=el('div',{class:'card fcard'},el('div',{class:'bar'},el('b',{},it.label),el('small',{class:'muted'},it.total+' coincidencia(s)'+(it.type==='script'&&it.level==='bad'?' · fidelidad dudosa':'')),
        el('button',{class:'ghost small',onclick:()=>{const nt=fsRepl(it.text);if(nt===it.text)return;fsDo([it]);draw()}},'Reemplazar aquí')));
      it.hits.slice(0,12).forEach(h=>{
        const row=el('div',{class:'frow',onclick:()=>fsJump(it,h.line)},el('span',{class:'pl'},'línea '+h.line),lineMarks(h.text,re));
        if(FS.r!==''||true){const nl=FS.re?h.text.replace(re,FS.r):h.text.replace(re,()=>FS.r);if(nl!==h.text)row.append(el('span',{class:'fl nw'},'→ '+nl))}
        card.append(row)});
      if(it.hits.length>12)card.append(el('small',{class:'muted'},'… y '+(it.hits.length-12)+' línea(s) más'));
      out.append(card)});
  }
  root.append(el('div',{class:'card'},el('h3',{},'Buscar y reemplazar en todo el mapa'),
    el('div',{class:'two2'},el('label',{},'Buscar',q),el('label',{},'Reemplazar',r)),
    el('div',{class:'bar'},ck('cs','Distinguir mayúsculas'),ck('ww','Palabra completa'),ck('re','Expresión regular'),ck('sc','Scripts'),ck('hd','Interfaces de HUD'),ck('risky','Incluir scripts de fidelidad dudosa','Los scripts «bad» se recompilan enteros al reemplazar')),
    el('small',{class:'muted'},'Atajo: Ctrl+Shift+H en cualquier parte. Dentro de un editor, Ctrl+Shift+L selecciona todas las coincidencias (varios cursores) y Ctrl+D agrega la siguiente.')),out);
  draw();return root;
}
/* ---------- Inspector de archivos ---------- */
const INS={files:[],name:'',raw:null,zip:false,sel:0,mode:'info',filter:'',page:0,cache:{}};
const isZip=u=>u.length>22&&u[0]===0x50&&u[1]===0x4b;
async function openInspect(file){
  try{const u=new Uint8Array(await file.arrayBuffer());let files;
    if(isZip(u))files=CTS.zipRead(u).filter(e=>!e.dir).map(e=>({name:e.name,data:e.data}));else files=[{name:file.name,data:u}];
    Object.assign(INS,{files,name:file.name,raw:u,zip:isZip(u),sel:0,mode:'info',filter:'',page:0,cache:{}});
    A.S().tab='inspect';save();render();toast('Abierto: '+file.name,'ok')}
  catch(e){toast('No se pudo abrir: '+e.message,'err')}
}
function findPngs(u){const out=[];let i=0;const sg=[0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a];
  while((i=u.indexOf(0x89,i))>=0){let ok=i+8<u.length;for(let k=0;ok&&k<7;k++)if(u[i+1+k]!==sg[k])ok=false;if(!ok){i++;continue}
    let j=i+8,end=-1;while(j+12<=u.length){const len=((u[j]<<24)|(u[j+1]<<16)|(u[j+2]<<8)|u[j+3])>>>0;const t=String.fromCharCode(u[j+4],u[j+5],u[j+6],u[j+7]);j+=12+len;if(t==='IEND'){end=j;break}if(j>u.length)break}
    if(end>0){out.push(u.subarray(i,end));i=end}else i+=8}
  return out}
const hex=(u,n)=>Array.from(u.subarray(0,n),b=>b.toString(16).padStart(2,'0')).join('');
const printable=s=>s.length>0&&!/[\x00-\x08\x0b\x0c\x0e-\x1f�]/.test(s);
function validPB(u){if(!u.length)return null;let F;try{F=CTS.fields(u)}catch(e){return null}let n=0;for(const f of F){if(f.f<1||f.f>5000)return null;n+=f.raw.length}if(n!==u.length)return null;return F}
function dumpGraph(v,ind,out,key,lim){if(out.length>lim)return;const pad='  '.repeat(ind),[t,x]=v;const k=key===null?'':key+': ';
  if(t==='o'){if(!x.length){out.push(pad+k+'{}');return}out.push(pad+k+'{');x.forEach(([kk,vv])=>dumpGraph(vv,ind+1,out,kk,lim));out.push(pad+'}')}
  else if(t==='a'){if(!x.length){out.push(pad+k+'[]');return}out.push(pad+k+'[ // '+x.length);x.forEach((vv,i)=>dumpGraph(vv,ind+1,out,i,lim));out.push(pad+']')}
  else if(t==='s')out.push(pad+k+JSON.stringify(x.length>300?x.slice(0,300)+'…':x));
  else if(t==='x6'||t==='x7')out.push(pad+k+'('+x.join(', ')+')');
  else out.push(pad+k+String(x)+(t==='l'||t==='f'||t==='b'?'  ['+t+']':''));}
function tryGraph(u){try{const dv=new DataView(u.buffer,u.byteOffset,u.byteLength);const n=dv.getInt32(0,true);if(n<0||n>100000)return null;const g=CTS.parseGraph(u);if(!g.length||!g.every(([k])=>/^[\w.\-]{1,60}$/.test(k)))return null;return g}catch(e){return null}}
function dumpPB(u,ind,out,lim,depth){
  const F=validPB(u);if(!F)return false;const pad='  '.repeat(ind);
  for(const f of F){if(out.length>lim)return true;
    if(f.w===0)out.push(pad+'f'+f.f+': '+f.pl);
    else if(f.w===5){const dv=new DataView(f.pl.buffer,f.pl.byteOffset,4);out.push(pad+'f'+f.f+': 0x'+hex(f.pl,4)+'  (i32 '+dv.getInt32(0,true)+', float '+dv.getFloat32(0,true).toPrecision(7)+')')}
    else if(f.w===1)out.push(pad+'f'+f.f+': 0x'+hex(f.pl,8)+'  (8 bytes)');
    else dumpBlob('f'+f.f,f.pl,ind,out,lim,depth);}
  return true;
}
function dumpBlob(key,pl,ind,out,lim,depth){
  const pad='  '.repeat(ind);
  if(!pl.length){out.push(pad+key+': ""');return}
  if(pl[0]===0x1f&&pl[1]===0x8b){let raw;try{raw=CTS.gunzip(pl)}catch(e){out.push(pad+key+': gzip dañado ('+pl.length+' bytes)');return}
    const g=tryGraph(raw);out.push(pad+key+': gzip '+pl.length+' → '+raw.length+' bytes'+(g?' · grafo binario':''));
    if(g){g.forEach(([k,v])=>dumpGraph(v,ind+1,out,k,lim));return}
    if(depth<12&&dumpPB(raw,ind+1,out,lim,depth+1))return;out.push(pad+'  bytes '+hex(raw,48)+(raw.length>48?'…':''));return}
  if(pl[0]===0x89&&pl[1]===0x50&&pl[2]===0x4e&&pl[3]===0x47){out.push(pad+key+': imagen PNG ('+pl.length+' bytes)');return}
  let s=null;try{s=new TextDecoder('utf-8',{fatal:true}).decode(pl)}catch(e){}
  if(s!==null&&printable(s)){out.push(pad+key+': '+JSON.stringify(s.length>400?s.slice(0,400)+'…':s));return}
  const g=pl.length>8?tryGraph(pl):null;if(g){out.push(pad+key+': grafo binario ('+pl.length+' bytes)');g.forEach(([k,v])=>dumpGraph(v,ind+1,out,k,lim));return}
  if(depth<12){const mark=out.length;out.push(pad+key+' ('+pl.length+' bytes):');if(dumpPB(pl,ind+1,out,lim,depth+1))return;out.length=mark}
  out.push(pad+key+': bytes['+pl.length+'] '+hex(pl,48)+(pl.length>48?'…':''));
}
function dumpFile(f){
  if(INS.cache[f.name])return INS.cache[f.name];const u=f.data,out=[],lim=60000;
  try{
    if(u.length>=2&&u[0]===0x1f&&u[1]===0x8b){dumpBlob('gzip',u,0,out,lim,0)}
    else{let s=null;try{s=new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){}
      if(s!==null&&printable(s)&&(u.length<2||!validPB(u)||/^[\s{\["]/.test(s))){out.push(...s.split('\n'))}
      else{const g=u.length>8?tryGraph(u):null;if(g)g.forEach(([k,v])=>dumpGraph(v,0,out,k,lim));else if(!dumpPB(u,0,out,lim,0)){const pn=findPngs(u);if(pn.length){let o=0;pn.forEach((x,i)=>{o=u.indexOf(x[0],o);out.push('imagen PNG #'+(i+1)+': '+x.length+' bytes (desplazamiento '+u.indexOf(0x89,o)+')');o+=x.length})}else out.push('(formato no reconocido: mira la pestaña Hex)')}}}
  }catch(e){out.push('Error al analizar: '+e.message)}
  if(out.length>lim)out.push('… (volcado cortado en '+lim+' líneas; usa el filtro o Descargar volcado)');
  return INS.cache[f.name]=out;
}
function hexLines(u,page){const PS=16384,st=page*PS,out=[];for(let o=st;o<Math.min(u.length,st+PS);o+=16){const ch=u.subarray(o,Math.min(u.length,o+16));out.push(o.toString(16).padStart(8,'0')+'  '+Array.from(ch,b=>b.toString(16).padStart(2,'0')).join(' ').padEnd(47)+'  '+Array.from(ch,b=>b>31&&b<127?String.fromCharCode(b):'.').join(''))}return out}
function kindOf(f){const u=f.data;if(u[0]===0x89&&u[1]===0x50)return'Imagen PNG';if(u[0]===0x1f&&u[1]===0x8b)return'gzip';if(isZip(u))return'zip';
  let s=null;try{s=new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){}if(s!==null&&printable(s)&&/^\s*[\[{]/.test(s))return'JSON / texto';if(s!==null&&printable(s)&&!validPB(u))return'Texto';if(u.length>8&&tryGraph(u))return'Grafo binario';if(validPB(u))return'Protobuf (Craftland)';return'Binario'}
function infoRows(f){
  const rows=[['Archivo',f.name],['Tamaño',f.data.length.toLocaleString()+' bytes'],['Tipo detectado',kindOf(f)]];
  const out=[];const N=f.name.split('/').pop();
  if(/\.meta$/.test(N)&&validPB(f.data)){const F=validPB(f.data);const g=n=>{const x=F.find(y=>y.f===n);return x&&x.w===2?new TextDecoder().decode(x.pl):null};
    if(g(2))rows.push(['Nombre del mapa',g(2)]);if(g(3))rows.push(['Descripción',g(3)]);
    const t=F.find(y=>y.f===9&&y.w===0);if(t&&t.pl>1e9&&t.pl<3e9)rows.push(['Fecha (campo 9)',new Date(t.pl*1000).toLocaleString()])}
  if(/\.json$/.test(N)){try{const j=JSON.parse(new TextDecoder().decode(f.data));for(const[k,v]of Object.entries(j))if(typeof v==='number'&&v>1e9&&v<3e9)rows.push([k+' (fecha)',new Date(v*1000).toLocaleString()])}catch(e){}}
  return rows;
}
function mapInfo(){
  const pd=INS.files.find(f=>/ProjectData_slot_(\d+)\.bytes$/.test(f.name));if(!pd)return null;
  const slot=+/ProjectData_slot_(\d+)\.bytes$/.exec(pd.name)[1];
  const meta=INS.files.find(f=>/ProjectData_slot_\d+\.meta$/.test(f.name));
  const card=el('div',{class:'card'},el('h3',{},'Este .zip es un mapa de Craftland'));
  const rows=[['Ranura (slot)',String(slot)],['Archivos',INS.files.length+' ('+INS.files.map(f=>f.name.split('/').pop()).join(', ')+')']];
  if(meta){const F=validPB(meta.data);if(F){const g=n=>{const x=F.find(y=>y.f===n);return x&&x.w===2?new TextDecoder().decode(x.pl):null};if(g(2))rows.unshift(['Nombre',g(2)]);if(g(3))rows.splice(1,0,['Descripción',g(3)])}}
  card.append(el('table',{class:'kv'},rows.map(([k,v])=>el('tr',{},el('th',{},k),el('td',{},v)))));
  const allp=[];INS.files.filter(f=>/SceneReview/.test(f.name)).forEach(f=>findPngs(f.data).forEach(p=>allp.push(p)));
  if(allp.length){card.append(el('h4',{},'Imágenes de SceneReview ('+allp.length+')'));const g=el('div',{class:'imggrid'});allp.slice(0,24).forEach((p,i)=>{const url=URL.createObjectURL(new Blob([p],{type:'image/png'}));g.append(el('a',{href:url,download:'SceneReview_'+(i+1)+'.png',title:'Descargar'},el('img',{src:url,loading:'lazy'}),el('small',{},(p.length/1024).toFixed(0)+' KB')))});card.append(g)}
  const ns=el('input',{type:'number',min:1,max:99,value:slot,style:'width:90px'});
  card.append(el('div',{class:'bar'},
    el('button',{class:'primary',onclick:async()=>{try{await openMapFile(new File([INS.raw],INS.name,{type:'application/zip'}));A.S().tab='mapcode';save();render()}catch(e){toast(e.message,'err')}}},'Abrir en los editores de mapa'),
    el('label',{style:'margin:0'},'Cambiar a ranura ',ns),
    el('button',{onclick:async()=>{const n=Math.max(1,Math.min(99,+ns.value|0));if(n===slot){toast('Ya está en esa ranura','err');return}
      const ents=INS.files.map(f=>{let name=f.name.replace(/(_slot_)\d+/,'$1'+n).replace(/((?:UserLevelData_C|UserLevelData|SceneReview)_)\d+(?=\.bytes)/,'$1'+n);let data=f.data;
        if(/\.json$/.test(name)){const t=new TextDecoder().decode(data).replace(/("MJNLFOEDNDI"\s*:\s*)\d+/,'$1'+n);data=new TextEncoder().encode(t)}return{name,data}});
      const zip=await CTS.zipWrite(ents,true);download(safeName(INS.name.replace(/\.zip$/i,''))+' (ranura '+n+').zip',zip,'application/zip');toast('Zip con ranura '+n+' generado (función experimental: prueba el mapa en el juego)','ok')}},'Descargar con otra ranura')));
  return card;
}
function viewInspect(){
  const root=el('section',{class:'view'});
  const pick=el('label',{class:'btn primary'},'Abrir archivo…',el('input',{type:'file',accept:'.zip,.bytes,.meta,.json,.txt',hidden:true,onchange:e=>{if(e.target.files[0])openInspect(e.target.files[0]);e.target.value=''}}));
  if(!INS.files.length){
    const dz=el('div',{class:'card dropz'},el('h3',{},'Inspector de archivos'),el('p',{class:'muted'},'Abre un .zip de mapa o plantilla, o cualquier .bytes / .meta / .json suelto. Verás su información, imágenes, su estructura en forma de código y su contenido en hexadecimal. Todo ocurre en tu navegador.'),pick,el('p',{class:'muted'},'También puedes arrastrar el archivo aquí.'));
    ['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over')}));dz.addEventListener('dragleave',()=>dz.classList.remove('over'));
    dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');const f=e.dataTransfer.files[0];if(f)openInspect(f)});
    root.append(dz);return root}
  const f=INS.files[INS.sel]||INS.files[0];
  const list=el('div',{class:'flist'},INS.files.map((x,i)=>el('button',{class:'row'+(i===INS.sel?' on':''),onclick:()=>{INS.sel=i;INS.page=0;INS.filter='';render()}},el('b',{},x.name.split('/').pop()),el('small',{},x.data.length.toLocaleString()+' B'))));
  const seg=el('div',{class:'seg'},[['info','Información'],['dump','Código / estructura'],['hex','Hex']].map(([k,t])=>el('button',{class:INS.mode===k?'on':'',onclick:()=>{INS.mode=k;render()}},t)));
  const main=el('div',{class:'card'},el('div',{class:'bar'},el('b',{},INS.name),pick,seg,
    el('button',{class:'ghost',onclick:()=>download(safeName(f.name.split('/').pop()),f.data,'application/octet-stream')},'Descargar este archivo')));
  if(INS.mode==='info'){
    main.append(el('table',{class:'kv'},infoRows(f).map(([k,v])=>el('tr',{},el('th',{},k),el('td',{},v)))));
    const pngs=findPngs(f.data);
    if(pngs.length){main.append(el('h4',{},'Imágenes encontradas ('+pngs.length+')'));const g=el('div',{class:'imggrid'});
      pngs.forEach((p,i)=>{const url=URL.createObjectURL(new Blob([p],{type:'image/png'}));g.append(el('a',{href:url,download:safeName(f.name.split('/').pop())+'_'+(i+1)+'.png',title:'Descargar'},el('img',{src:url,loading:'lazy'}),el('small',{},(p.length/1024).toFixed(0)+' KB')))});main.append(g)}
    const mi=mapInfo();if(mi)root.append(mi);
  }else if(INS.mode==='dump'){
    const all=dumpFile(f);const holder=el('div',{class:'edholder'});const cnt=el('small',{class:'muted'});
    const show=()=>{const q=INS.filter.toLowerCase();let lines=all;if(q){lines=[];all.forEach((l,i)=>{if(l.toLowerCase().includes(q))lines.push((i+1)+': '+l)})}
      cnt.textContent=q?lines.length+' línea(s) con «'+INS.filter+'» / '+all.length:all.length+' línea(s)';
      holder.textContent='';holder.append(codeEditor(()=>lines.join('\n'),()=>{},null,()=>[],{readonly:true}))};
    main.append(el('div',{class:'bar'},el('input',{placeholder:'Filtrar líneas…',value:INS.filter,style:'max-width:280px',oninput:e=>{INS.filter=e.target.value;clearTimeout(show.t);show.t=setTimeout(show,250)}}),cnt,
      el('button',{class:'ghost',onclick:()=>download(safeName(f.name.split('/').pop())+'.txt',new TextEncoder().encode(all.join('\n')),'text/plain')},'Descargar volcado .txt')),holder,
      el('small',{class:'muted'},'Solo lectura. fN = número de campo; «gzip» = bloque comprimido (se abre solo); los grafos de scripts se muestran como árbol. Ctrl+Shift+L selecciona todas las coincidencias.'));show();
  }else{
    const PS=16384,pages=Math.max(1,Math.ceil(f.data.length/PS));
    main.append(el('div',{class:'bar'},el('button',{disabled:INS.page<=0,onclick:()=>{INS.page--;render()}},'← Anterior'),el('small',{class:'muted'},'Bloque '+(INS.page+1)+' / '+pages+' (16 KB)'),el('button',{disabled:INS.page>=pages-1,onclick:()=>{INS.page++;render()}},'Siguiente →')),
      el('div',{class:'edholder'},codeEditor(()=>hexLines(f.data,INS.page).join('\n'),()=>{},null,()=>[],{readonly:true})));
  }
  root.append(el('div',{class:'two3'},list,main));
  return root;
}
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.shiftKey&&/^[hHfF]$/.test(e.key)){e.preventDefault();const t=document.activeElement;
    if(t&&t.tagName==='TEXTAREA'){const s=t.value.slice(t.selectionStart,t.selectionEnd);if(s&&!s.includes('\n')){FS.q=s;FS.msg=null}}
    A.S().tab='find';save();render();setTimeout(()=>{const i=$('#fq');if(i){i.focus();i.select()}},0)}
});
(function(){const i=$('#impins');if(i)i.addEventListener('change',async e=>{const f=e.target.files[0];if(f)await openInspect(f);e.target.value=''})})();


function viewCreator(){
  const root=el('section',{class:'view creator-library'});
  root.innerHTML='<div class="creator-head"><div><h1>Biblioteca del creador</h1><p class="muted">Contenido publicado en el repositorio. Solo lectura.</p></div><button class="ghost small" id="creator-refresh">↻ Actualizar</button></div><div id="creator-library-content"><p class="muted">Cargando biblioteca…</p></div>';
  if(G.CTS_LIBRARY_RENDER) G.CTS_LIBRARY_RENDER(root);
  return root;
}
/* ---------- armazón ---------- */
function render(){
  const St=A.S();const main=$('#main');main.innerHTML='';
  $$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===St.tab));
  main.append(({script:viewScript,hud:viewHud,mapcode:viewMapCode,global:viewGlobal,team:viewTeam,player:viewPlayer,mhuds:viewMapHuds,mhud:viewMapHud,find:viewFind,inspect:viewInspect,cat:viewCatalog,manual:viewManual,creator:viewCreator}[St.tab]||viewScript)());
}
G.CTSRender=render;
function init(){
  A.load();const St=A.S();
  $$('#tabs button').forEach(b=>b.addEventListener('click',()=>{St.tab=b.dataset.tab;save();render()}));
  $('#imp').addEventListener('change',async e=>{const f=e.target.files[0];if(f)await A.importZip(f);e.target.value=''});
  $('#impmap').addEventListener('change',async e=>{const f=e.target.files[0];if(f){await openMapFile(f);if(!['mapcode','global','team','player','mhuds','mhud'].includes(St.tab)){St.tab='mapcode';save();render()}}e.target.value=''});
  $('#impbytes').addEventListener('change',async e=>{const f=e.target.files[0];if(f)await learnFromFile(f);e.target.value=''});
  $('#reset').addEventListener('click',()=>{if(confirm('Se borrarán los textos guardados en este navegador. ¿Continuar?')){localStorage.removeItem('cts_estado_v1');location.reload()}});
  render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(window);


window.CTS_MANUAL="<h1>Idioma</h1>\n<p>Con el selector <b>ES / EN</b> de la barra superior cambias la interfaz entre español e inglés. Los nombres de bloques y el código siguen en inglés porque es lo que entiende Craftland.</p>\n<h1>Buscar y reemplazar, multicursor e Inspector</h1>\n<ul>\n<li><b>Buscar y reemplazar</b> (Ctrl+Shift+H en cualquier parte): busca en todos los scripts y en las interfaces de HUD del mapa abierto. Opciones: distinguir mayúsculas, palabra completa y expresión regular. <b>Reemplazar todo</b> aplica el cambio al mapa (luego pulsa <b>Guardar mapa</b>). Los scripts de fidelidad «bad» se omiten salvo que marques la opción.</li>\n<li><b>Ctrl+Shift+L</b> dentro de cualquier editor de código selecciona <b>todas las coincidencias</b> del texto seleccionado (o de la palabra bajo el cursor) como varios cursores, igual que en VS Code: escribe para cambiarlas todas y Esc para salir. <b>Ctrl+D</b> agrega la siguiente coincidencia.</li>\n<li><b>Inspector</b>: abre por sí solo cualquier .zip, .bytes, .meta o .json (no necesita mapa). Muestra información, las imágenes PNG que contenga (p. ej. SceneReview), la estructura en forma de código (campos protobuf y grafos de scripts; los bloques gzip se abren solos; filtro de líneas; descarga en .txt) y una vista hexadecimal. En los zips de mapa puedes abrirlos en los editores de mapa o descargarlos con otra ranura (experimental).</li>\n</ul>\n<h1>Mapas (.zip)</h1>\n<p>Con <b>Abrir mapa .zip</b> cargas un mapa de Craftland. Las pestañas 3 a 8 editan, <b>solo por código</b>, el código del mapa, los scripts Global/Equipo/Jugador, los HUDs del mapa y sus scripts. <b>Aplicar al mapa</b> guarda el borrador y <b>Guardar mapa (.zip)</b> descarga <code>&lt;nombre&gt; (editado).zip</code> con tamaño y MD5 recalculados. Los scripts que no editas conservan sus bytes originales. Si un script aparece con fidelidad «bad», no se puede reconstruir al 100%: edítalo solo si es necesario. Haz siempre copia del mapa original; el archivo UserLevelData no se regenera. <b>Aprender bloques (.bytes)</b> añade bloques desconocidos al catálogo.</p>\n<h1>Manual del Taller de Plantillas</h1>\n<p>Esta aplicación crea y edita <b>plantillas de scripts (Fn)</b> y <b>plantillas de HUD</b> para Craftland, como archivos <code>.zip</code> con el mismo formato que usa el juego. Todo ocurre en tu dispositivo: no necesita internet ni instalar nada. Funciona en PC y en celular (abre el archivo <code>.html</code> con cualquier navegador).</p>\n<div class=\"note\">Escribes el programa como <b>código</b> (parecido a Python) o con <b>bloques apilados</b> (una fila por instrucción). Los dos modos son el mismo texto: puedes cambiar de uno a otro cuando quieras.</div>\n\n<h2>1. Inicio rápido</h2>\n<ol>\n<li>Abre la pestaña <b>Scripts (Fn)</b> o <b>HUDs</b>.</li>\n<li>Escribe el nombre de tu plantilla (será también el nombre del <code>.zip</code>).</li>\n<li>Elige con qué empezar: <i>Fn con retorno</i>, <i>Fn sin retorno</i>, un <i>evento</i> (Al iniciar, Al pulsar botón, personalizado) u <i>otro bloque</i>.</li>\n<li>Escribe tu código. El panel de abajo te muestra errores (rojo) y avisos (amarillo) con el número de línea.</li>\n<li>Opcional: elige una imagen de portada de tu dispositivo.</li>\n<li>Pulsa <b>Generar plantilla .zip</b>. Copia el <code>.zip</code> a la carpeta de plantillas del juego (<code>BlockTemplate</code> para scripts, <code>HudTemplate</code> para HUDs).</li>\n</ol>\n\n<h2>2. El lenguaje</h2>\n<h3>Estructura y sangría</h3>\n<p>Cada línea es una instrucción. Los bloques internos van con <b>4 espacios</b> de sangría después de una línea que termina en <code>:</code>. Los comentarios empiezan con <code>#</code>. Una línea vacía bloque se escribe <code>pass</code>.</p>\n<pre data-ex=\"script\"># Fn con retorno\nfn Doble(x: Int) -> Int:\n    return x * 2\n\n# Fn sin retorno\nfn Saludar(nombre: String):\n    PrintString(\"Hola \" + nombre)\n    wait(250)</pre>\n<h3>Tipos</h3>\n<p><code>Int</code> (entero), <code>Float</code> (decimal), <code>String</code> (texto), <code>Bool</code> (verdadero/falso), <code>List</code>, <code>Vector3</code>, <code>Vector2</code> y <code>any</code> (cualquiera). También puedes escribir otros tipos del juego (<code>Player</code>, <code>CustomHud</code>, <code>HudWidget</code>…).</p>\n<h3>Variables</h3>\n<table><tr><th>Forma</th><th>Qué hace</th></tr>\n<tr><td><code>var x: Int = 5</code></td><td>Declara una variable local (DefLocalVar). Sin <code>= valor</code> queda sin inicializar.</td></tr>\n<tr><td><code>x = x + 1</code> · <code>x += 1</code> · <code>x -= 1</code></td><td>Asigna a una variable local (SetLocalVar). <code>*=</code> y <code>/=</code> se expanden solos.</td></tr>\n<tr><td><code>graphvar Puntos: Int = 0</code></td><td>Declara una variable de grafo (solo en HUDs). Se usa con arroba: <code>@Puntos = @Puntos + 1</code>.</td></tr>\n<tr><td><code>`Nombre con espacios`</code></td><td>Los nombres con espacios o símbolos van entre comillas invertidas.</td></tr>\n<tr><td><code>ref(x, \"Float\")</code></td><td>Referencia a una variable con otra etiqueta de tipo interna (aparece al importar plantillas).</td></tr></table>\n<h3>Expresiones</h3>\n<p>Números (<code>3</code>, <code>0.5</code>), textos (<code>\"hola\"</code>), <code>true</code>/<code>false</code>, <code>null</code>, operadores <code>+ - * / %</code>, comparaciones <code>== != &lt; &lt;= &gt; &gt;=</code>, lógica <code>and or not</code>, índices <code>lista[0]</code>, vectores <code>vec3(0, 1, 0)</code>, y llamadas a bloques o Fn: <code>ArrayLength(lista)</code>. Si uno de los lados de un <code>+</code> es texto, se une como texto (StrConcat). <code>expr as Tipo</code> fuerza la etiqueta de tipo del conector.</p>\n<h3>Control de flujo</h3>\n<pre data-ex=\"script\">fn Demo(n: Int) -> Int:\n    var total: Int = 0\n    for i in range(0, n, 1):\n        if i % 2 == 0:\n            total += i\n        elif i == 7:\n            total -= 1\n        else:\n            pass\n    var k: Int = 0\n    while k &lt; 3:\n        k += 1\n        if k == 2:\n            break\n    return total</pre>\n<p><code>for i in range(inicio, fin, paso)</code> recorre mientras <code>i &lt; fin</code>. <code>foreach (elemento: any, indice: Int) in lista:</code> recorre una lista. <code>wait(milisegundos)</code> espera; <code>wait_frame()</code> espera un cuadro. <code>break</code> sale del bucle; <code>return</code> (sin valor) termina una Fn sin retorno.</p>\n<h3>Funciones (Fn)</h3>\n<p><b>Con retorno:</b> <code>fn Nombre(a: Int) -> Tipo:</code> y la <u>última línea</u> debe ser <code>return valor</code>. Se usa dentro de una expresión: <code>x = Nombre(3)</code>. <b>Sin retorno:</b> <code>fn Nombre(a: Int):</code>; se llama como instrucción: <code>Nombre(3)</code>.</p>\n<h3>Variables de salida</h3>\n<p>Algunos bloques entregan variables (clonar, crear widgets, convertir texto…). Se declaran en la misma línea: <code>var copia: any = CloneEntity(original)</code> · <code>var ok: Bool, valor: Int = String2Int(texto)</code>.</p>\n<h3>Propiedades de entidades</h3>\n<pre data-ex=\"script\">fn Demo2(hud: any):\n    set(hud, \"HudLabelWidget\", \"HudLabelWidget.Text\", \"Hola\")\n    var pos: Vector3 = get(hud, \"HudEmptyWidget\", \"HudWidget.AnchorPosition\")\n    VectorSetY(pos, 10)\n    set(hud, \"HudEmptyWidget\", \"HudWidget.AnchorPosition\", pos)</pre>\n<p><code>set(entidad, \"Clase\", \"Propiedad\", valor)</code> es Establecer propiedad y <code>get(entidad, \"Clase\", \"Propiedad\")</code> es Obtener propiedad. Si la propiedad no aparece en el catálogo recibes un <b>aviso</b> (no un error): puede existir en el juego. Búscala en la pestaña <b>Catálogo</b> o agrégala.</p>\n<h3>Eventos y secuencias</h3>\n<table><tr><th>Escribes</th><th>Bloque</th></tr>\n<tr><td><code>on awake:</code></td><td>Al iniciar (OnAwake)</td></tr>\n<tr><td><code>on update:</code></td><td>Cada cuadro (OnUpdate)</td></tr>\n<tr><td><code>on press(\"Box/Boton\", jugador):</code> o <code>on press(42, jugador):</code></td><td>Al pulsar un botón del HUD. En HUDs puedes usar la ruta del widget; en scripts usa el número de id.</td></tr>\n<tr><td><code>on release(…)</code></td><td>Al soltar un botón</td></tr>\n<tr><td><code>on custom(\"uid\", a, b):</code></td><td>Al recibir un evento personalizado con parámetros</td></tr>\n<tr><td><code>dispatch(\"uid\", x, y)</code></td><td>Envía un evento personalizado</td></tr>\n<tr><td><code>start Bloque(args):</code></td><td>Empieza una secuencia con cualquier bloque del catálogo</td></tr></table>\n<pre data-ex=\"script\">on awake:\n    wait_frame()\n    PrintString(\"Listo\")\n\non custom(\"e312b280-0000-0000-0000-000000000000\", a, b):\n    PrintString(\"Llegó un evento\")</pre>\n<h3>Bloques del catálogo</h3>\n<p>Cualquier bloque se escribe como <code>NombreDelBloque(argumentos)</code>. Usa <b>＋ Bloque</b> para buscarlos e insertarlos con sus parámetros. Los parámetros «fijos» (texto o número) se escriben como literales: <code>TypeEnum(\"CustomHud\")</code>. Un conector vacío se escribe <code>_</code>.</p>\n<h3>Bloques externos</h3>\n<p>Si usas una Fn o variable de grafo que vive fuera de la plantilla (por ejemplo en tu mapa), decláralas sin cuerpo:</p>\n<pre data-ex=\"script\">extern fn MiFnDelMapa(p1: any) id \"FC_00000000-0000-0000-0000-000000000000\"\nextern graphvar @ValorDelMapa: any id \"FC_00000000-0000-0000-0000-000000000001\"\nfn Usar():\n    MiFnDelMapa(@ValorDelMapa)</pre>\n<h3>Desactivar un bloque</h3>\n<p>Antepón <code>disabled</code> a una instrucción para dejarla desactivada (como un bloque apagado en el editor).</p>\n\n<h2>3. Modo Bloques</h2>\n<p>Cada fila es una línea del código. Con <b>→</b> y <b>←</b> cambias la sangría (qué bloque queda dentro de cuál), con <b>↑ ↓</b> la mueves, con <b>＋</b> insertas una instrucción debajo y con <b>✕</b> la eliminas. Escribe en el cuadro de la fila para editarla. El botón <b>＋ Bloque</b> abre el catálogo. En el celular usa este modo: los botones son grandes.</p>\n\n<h2>4. Plantillas de HUD</h2>\n<p>Una plantilla de HUD tiene dos partes: la <b>Interfaz (widgets)</b> y el <b>Script</b>. Los widgets se escriben uno por línea; la sangría indica quién es hijo de quién:</p>\n<pre data-ex=\"hud\">hud name=\"Mi HUD\" id=2 size=1048x590\ncontainer Box pos=0,0 size=100,100\n    image Fondo pos=0,0 size=340,550 color=#1E1E2E sprite=T_34_M_WS_ICON_SQUARE\n    label Titulo pos=0,240 size=300,40 text=\"Hola\" font=26 align=center color=#FFFFFF\n    button Boton pos=0,0 size=200,60 color=#FFFFFF01\n        label Texto pos=0,0 size=200,60 text=\"Tócame\" font=22 align=center color=#FFFFFF</pre>\n<table><tr><th>Atributo</th><th>Significado</th></tr>\n<tr><td><code>pos=x,y</code></td><td>Posición respecto al centro del padre (y positivo = arriba)</td></tr>\n<tr><td><code>size=ancho,alto</code></td><td>Tamaño</td></tr>\n<tr><td><code>color=#RRGGBB</code> o <code>#RRGGBBAA</code></td><td>Color y transparencia. Un botón invisible usa <code>#FFFFFF01</code>.</td></tr>\n<tr><td><code>sprite=Nombre</code> / <code>sprite=*id</code></td><td>Imagen del juego (iconos de ítems: <code>*102000007</code>)</td></tr>\n<tr><td><code>text=\"…\" font=N align=left|center|right</code></td><td>Para <code>label</code></td></tr>\n<tr><td><code>id=N</code></td><td>Opcional. Si lo omites se asigna solo. Al importar se conserva el original.</td></tr>\n<tr><td><code>raw=…</code></td><td>Aparece en widgets importados con datos extra: se conservan tal cual. Bórralo si quieres que se reconstruya con valores estándar.</td></tr></table>\n<p>En el script del HUD, los botones se enlazan por ruta: <code>on press(\"Box/Boton\", jugador):</code>. La ruta empieza en el widget raíz (normalmente <code>Box</code>). Si la ruta no existe en la interfaz recibes un error.</p>\n<div class=\"warnbox\">Un botón creado <u>por script</u> no se puede distinguir al pulsarlo (el evento se enlaza a un widget fijo). Para listas con botones usa filas fijas con paginación.</div>\n\n<h2>5. Portadas</h2>\n<p>Elige una imagen de tu dispositivo; se convierte a PNG del tamaño que usan las plantillas del juego: <b>264×172</b> px para scripts y <b>172×100</b> px para HUDs (formato horizontal). Puedes rellenar recortando, ajustar sin recortar o estirar. Sin imagen se genera una portada automática con el nombre.</p>\n\n<h2>6. Importar plantillas anteriores</h2>\n<p>Pulsa <b>Importar plantilla .zip</b>: si el <code>.zip</code> trae varias plantillas eliges cuál. Se convierte a código (y widgets) editable. La aplicación comprueba que se pueda reconstruir:</p>\n<table><tr><th>Mensaje</th><th>Qué significa</th></tr>\n<tr><td>Importación exacta</td><td>Al exportar se obtiene el mismo contenido.</td></tr>\n<tr><td>Fiel en lógica</td><td>Igual en lógica; pueden cambiar etiquetas internas de tipo o nombres repetidos de variables.</td></tr>\n<tr><td>Usa «Modo seguro»</td><td>Hay construcciones que no se reconstruyen idénticas. Con <b>Modo seguro</b> se exporta el contenido original sin recompilar (solo cambian nombre y portada; en HUDs la interfaz sí se reconstruye).</td></tr></table>\n<p>Los bloques que no estaban en el catálogo se <b>aprenden</b> automáticamente al importar y aparecen en <i>Catálogo → Aprendidos</i>.</p>\n\n<h2>7. Bloques propios</h2>\n<p>En <b>Catálogo</b> puedes agregar bloques nuevos. Debes indicar cómo se guarda cada parámetro:</p>\n<table><tr><th>Clase</th><th>Se guarda como</th></tr>\n<tr><td><code>node</code></td><td>Otro bloque conectado (cualquier expresión)</td></tr>\n<tr><td><code>rawstr</code></td><td>Texto fijo (p. ej. nombre de una propiedad)</td></tr>\n<tr><td><code>rawint</code> / <code>raw1</code></td><td>Número fijo (<code>raw1</code> = enumeración corta de 1 byte)</td></tr>\n<tr><td><code>rawbool</code></td><td>Verdadero/falso fijo</td></tr>\n<tr><td><code>vec3</code></td><td>Vector fijo</td></tr>\n<tr><td><code>outvar</code></td><td>Variable de salida (se declara con <code>var x: Tipo = Bloque(…)</code>)</td></tr>\n<tr><td><code>empty</code></td><td>Conector sin valor</td></tr></table>\n<p>Lo más fácil es <b>importar una plantilla</b> que use el bloque: el taller aprende su estructura solo. Los bloques propios se guardan en el navegador y se pueden exportar/importar como <code>.json</code>.</p>\n\n<h2>8. Errores frecuentes</h2>\n<table><tr><th>Mensaje</th><th>Qué hacer</th></tr>\n<tr><td>La variable «x» no está definida</td><td>Decláraala antes con <code>var x: Tipo = …</code> (o <code>@x</code> si es de grafo).</td></tr>\n<tr><td>«Algo» no es una Fn tuya ni un bloque conocido</td><td>Revisa el nombre (te sugiere el más parecido) o agrégalo al catálogo.</td></tr>\n<tr><td>La Fn tiene retorno y debe terminar con «return valor»</td><td>Pon <code>return …</code> como última línea de la Fn.</td></tr>\n<tr><td>Sangría inesperada</td><td>Usa 4 espacios por nivel y una línea que termine en <code>:</code> antes de indentar.</td></tr>\n<tr><td>Propiedad no vista (aviso)</td><td>No es un error: confirma el nombre en el juego.</td></tr></table>\n\n<h2>9. Límites que debes conocer</h2>\n<ul>\n<li>El taller no ejecuta el juego: valida la <b>forma</b> del programa (sintaxis, nombres, cantidad y tipo de argumentos), no su comportamiento dentro del mapa. Prueba siempre la plantilla en el juego.</li>\n<li>Los operadores <code>-=</code> (código 2) y algunas etiquetas de tipo se infieren de tus plantillas.</li>\n<li>Las listas con elementos literales no existen como bloque: crea una lista vacía <code>[]</code> y usa <code>ListAppend</code>.</li>\n</ul>\n<p>Para entender cómo se guardan los archivos <code>.bytes</code> por dentro, consulta el PDF <b>Guía de los archivos .bytes de Craftland</b> que acompaña a esta aplicación.</p>\n";
