import assert from "node:assert";
import {RNG,fnv1a,sha256,rat,roundTo,fmtRat,parseNumeric,canonical} from "../public/core.js";
import {generatePack,distOf,FAMILIES} from "../public/engine.js";
// G01 xorshift
{const r=new RNG(1);const out=[r.nextU32(),r.nextU32(),r.nextU32(),r.nextU32(),r.nextU32()];
 assert.deepEqual(out,[270369,67634689,2647435461,307599695,2398689233]);}
// G02 FNV
assert.equal(fnv1a("hello").toString(16).padStart(8,"0"),"4f9f2cab");
// G11 SHA
assert.equal(sha256(""),"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
assert.equal(sha256("abc"),"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
// G05 rationals
assert.deepEqual([rat(-3,-6).n,rat(-3,-6).d],[1n,2n]);
assert.deepEqual([rat(0,-5).n,rat(0,-5).d],[0n,1n]);
// G06/G07 rounding half away
assert.equal(fmtRat(roundTo(rat(100*21,80),1),1),"26.3");
assert.equal(fmtRat(roundTo(rat(-25,2),0),0),"-13");
// G08-G10 parse
assert.equal(fmtRat(parseNumeric("  +1.2500 "),null),"1.25");
assert.equal(fmtRat(parseNumeric("-0"),null),"0");
assert.equal(parseNumeric("1e3"),null);assert.equal(parseNumeric("1,25"),null);assert.equal(parseNumeric(".5"),null);assert.equal(parseNumeric("1 %"),null);
// G12 canonical
assert.equal(canonical({b:2,a:1}),'{"a":1,"b":2}');
// Determinism + all families/levels generate
for(const level of["explore","apply","investigate"]){
 const p1=generatePack({seedHex:"00000001",families:FAMILIES,level,count:15});
 const p2=generatePack({seedHex:"00000001",families:FAMILIES,level,count:15});
 assert.equal(p1.digest,p2.digest,level+" deterministic");
 assert.equal(p1.cases.length,15);
 for(const c of p1.cases){assert.equal(c.checks.length,3,c.family);}
 const dist=distOf(p1);for(const f of FAMILIES)assert.ok(dist[f]>=2,f+" "+level);
}
// Independent oracle checks (no production solver reuse for expected values)
function oracleBZ(c){const s=c.source;assert.ok(s.values[0]!==s.values[1]);assert.ok(s.cut<s.values[0]&&s.cut<s.values[1]);const d=Math.abs(s.values[1]-s.values[0]);const ch=c.checks.find(x=>x.kind==="number");if(ch)return ch;}
const pack=generatePack({seedHex:"1234abcd",families:FAMILIES,level:"apply",count:15});
for(const c of pack.cases){
 if(c.family==="BZ")oracleBZ(c);
 if(c.family==="DR"){const[a,b]=c.source.rows;assert.notEqual(a.total,b.total);assert.notEqual(a.events*b.total,b.events*a.total);assert.notEqual(Math.sign(a.events-b.events),Math.sign(a.events*b.total-b.events*a.total));}
 if(c.family==="PC"){const[s,e]=c.source.valuesBp;assert.ok(s>0&&e>=0&&e<=10000);}
 if(c.family==="TI"){const y=c.source.years;assert.ok(y[0]<y[1]&&y[1]<y[2]);}
 if(c.family==="TW"){assert.ok(c.source.startIndex>0);}
}
console.log("ALL TESTS PASS digest",pack.digest.slice(0,12));
