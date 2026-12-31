// Parallax core: exact rationals (BigInt), xorshift32, FNV-1a, SHA-256, canonical JSON.
// No Math.random / Date / locale in canonical paths.
export const ENGINE_VERSION="1.0.0", CONTENT_VERSION="1.0.0", SCHEMA_VERSION=1;
export function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){[a,b]=[b,a%b];}return a===0n?1n:a;}
export function rat(n,d=1n){n=BigInt(n);d=BigInt(d);if(d===0n)throw new Error("DIV0");if(d<0n){n=-n;d=-d;}if(n===0n)return{n:0n,d:1n};const g=gcd(n,d);return{n:n/g,d:d/g};}
export const R=(n,d=1)=>rat(n,d);
export function add(a,b){return rat(a.n*b.d+b.n*a.d,a.d*b.d);}
export function sub(a,b){return rat(a.n*b.d-b.n*a.d,a.d*b.d);}
export function mul(a,b){return rat(a.n*b.n,a.d*b.d);}
export function div(a,b){if(b.n===0n)throw new Error("DIV0");return rat(a.n*b.d,a.d*b.n);}
export function cmp(a,b){const x=a.n*b.d,y=b.n*a.d;return x<y?-1:x>y?1:0;}
export function eqRat(a,b){return a.n===b.n&&a.d===b.d;}
export function serRat(r){return{n:r.n.toString(),d:r.d.toString()};}
export function parseRatStr(s){return rat(BigInt(s.n),BigInt(s.d));}
// Parser per spec 5.3: returns rational or null (invalid, not wrong)
export function parseNumeric(str){
 if(typeof str!=="string")return null;
 let s=str.trim();
 if(!s)return null;
 s=s.replace(/−/g,"-"); // unicode minus
 if(!/^[+-]?\d{1,9}(\.\d{1,6})?$/.test(s))return null;
 let neg=false;
 if(s[0]==="+")s=s.slice(1); else if(s[0]==="-"){neg=true;s=s.slice(1);}
 const [ip,fp=""]=s.split(".");
 let num=BigInt(ip+fp||"0"), den=10n**BigInt(fp.length);
 if(num===0n)neg=false;
 let r=rat(num,den); if(neg)r=rat(-r.n,r.d);
 const abs10=10n**9n; if(r.n>abs10*r.d||r.n<-abs10*r.d)return null;
 return r;
}
// round half away from zero to dp decimals -> rational
export function roundTo(r,dp){
 const scale=10n**BigInt(dp);
 let num=r.n*scale, den=r.d;
 let neg=num<0n; if(neg)num=-num;
 let q=num/den, rem=num%den;
 if(2n*rem>=den)q+=1n;
 if(neg)q=-q;
 return rat(q,scale);
}
export function fmtRat(r,dp){
 // dp null => exact decimal if terminates else fraction-ish rounded 2? Use supplied dp normally.
 if(dp===null||dp===undefined){
   // exact terminating?
   let d=r.d, twos=0n,fives=0n;
   while(d%2n===0n){d/=2n;twos++;}
   while(d%5n===0n){d/=5n;fives++;}
   if(d===1n){const k=twos>fives?twos:fives;const scaled=r.n*(2n**(k-twos))*(5n**(k-fives));const s=scaled.toString();const neg=s.startsWith("-");const dig=neg?s.slice(1):s;const kk=Number(k);if(kk===0)return s;const padded=dig.padStart(kk+1,"0");const intp=padded.slice(0,padded.length-kk),fr=padded.slice(padded.length-kk).replace(/0+$/,"");return (neg?"-":"")+intp+(fr?"."+fr:"");}
   return fmtRat(r,2);
 }
 const rr=roundTo(r,dp); const scale=10n**BigInt(dp);
 let scaled=rr.n*scale/rr.d; // integer
 const neg=scaled<0n; if(neg)scaled=-scaled;
 const s=scaled.toString().padStart(dp+1,"0");
 if(dp===0)return (neg?"-":"")+s;
 const intp=s.slice(0,s.length-dp),fr=s.slice(s.length-dp);
 return (neg?"-":"")+intp+"."+fr;
}
export function fmtSigned(r,dp){const s=fmtRat(r,dp);return s.startsWith("-")?s:"+"+s;}
// PRNG
export class RNG{
 constructor(seed){this.state=(seed>>>0)||0x6d2b79f5;}
 nextU32(){let x=this.state>>>0;x=(x^(x<<13))>>>0;x=(x^(x>>>17))>>>0;x=(x^(x<<5))>>>0;this.state=x;return x;}
 int(lo,hi){const span=hi-lo+1;const limit=Math.floor(4294967296/span)*span;for(let i=0;i<128;i++){const v=this.nextU32();if(v<limit)return lo+(v%span);}throw new Error("GEN_RNG_REJECTION");}
 pick(arr){return arr[this.int(0,arr.length-1)];}
 shuffle(arr){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=this.int(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;}
}
export function fnv1a(text){
 const bytes=new TextEncoder().encode(text);let h=2166136261>>>0;
 for(const b of bytes){h=Math.imul(h^b,16777619)>>>0;}
 return h>>>0;
}
export function subRNG(seedHex,family,level,slot,cand,purpose){
 const s=`px1|${ENGINE_VERSION}|${seedHex}|${family}|${level}|${slot}|${cand}|${purpose}`;
 return new RNG(fnv1a(s));
}
// SHA-256 pure JS (ASCII/UTF8 hex)
const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
export function sha256(ascii){
 const bytes=new TextEncoder().encode(ascii);
 let h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
 const bitLen=bytes.length*8;
 const withPad=new Uint8Array(Math.ceil((bytes.length+9)/64)*64);
 withPad.set(bytes);withPad[bytes.length]=0x80;
 const dv=new DataView(withPad.buffer);
 dv.setUint32(withPad.length-4,bitLen>>>0);dv.setUint32(withPad.length-8,Math.floor(bitLen/4294967296));
 const w=new Uint32Array(64);
 const rr=(x,n)=>((x>>>n)|(x<<(32-n)))>>>0;
 for(let chunk=0;chunk<withPad.length;chunk+=64){
  for(let i=0;i<16;i++)w[i]=dv.getUint32(chunk+i*4);
  for(let i=16;i<64;i++){const s0=rr(w[i-15],7)^rr(w[i-15],18)^(w[i-15]>>>3);const s1=rr(w[i-2],17)^rr(w[i-2],19)^(w[i-2]>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;}
  let [a,b,c,d,e,f,g,hh]=h;
  for(let i=0;i<64;i++){const S1=rr(e,6)^rr(e,11)^rr(e,25);const ch=(e&f)^((~e)&g);const t1=(hh+S1+ch+K[i]+w[i])>>>0;const S0=rr(a,2)^rr(a,13)^rr(a,22);const maj=(a&b)^(a&c)^(b&c);const t2=(S0+maj)>>>0;hh=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
  h=[(h[0]+a)>>>0,(h[1]+b)>>>0,(h[2]+c)>>>0,(h[3]+d)>>>0,(h[4]+e)>>>0,(h[5]+f)>>>0,(h[6]+g)>>>0,(h[7]+hh)>>>0];
 }
 return h.map(x=>x.toString(16).padStart(8,"0")).join("");
}
export function canonical(v){
 if(v===null)return "null";
 if(typeof v==="boolean")return v?"true":"false";
 if(typeof v==="number"){if(!Number.isSafeInteger(v))throw new Error("NONINT");return String(v);}
 if(typeof v==="string")return JSON.stringify(v.normalize());
 if(Array.isArray(v))return "["+v.map(canonical).join(",")+"]";
 if(typeof v==="object"){const keys=Object.keys(v).sort();if(keys.includes("__proto__")||keys.includes("prototype")||keys.includes("constructor"))throw new Error("BADKEY");return "{"+keys.map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}";}
 throw new Error("BADTYPE");
}
export function mulberrySeedHex(){try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0].toString(16).padStart(8,"0");}catch(e){return "00000001";}}
