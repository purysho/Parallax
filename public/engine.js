import {RNG,fnv1a,subRNG,rat,add,sub,mul,div,cmp,eqRat,roundTo,fmtRat,fmtSigned,serRat,canonical,sha256,ENGINE_VERSION,CONTENT_VERSION,SCHEMA_VERSION} from "./core.js";
export const FAMILIES=["BZ","LZ","TI","TW","DR","PC"];
export const LEVELS=["explore","apply","investigate"];
const CTX={
 BZ:[{id:"bz-library",title:"Fictional library activity visits",unit:"visits",a:"Reading club",b:"Chess club",setup:"Two fictional clubs record visits this term."},
 {id:"bz-badges",title:"Fictional club badges collected",unit:"badges",a:"Art badges",b:"Music badges",setup:"Members collect badges in a fictional club challenge."},
 {id:"bz-museum",title:"Fictional exhibition attendance",unit:"visits",a:"Weekday visits",b:"Weekend visits",setup:"A fictional exhibition counts visits by day type."}],
 LZ:[{id:"lz-greenhouse",title:"Fictional greenhouse light readings",unit:"points",a:"",b:"",setup:"A simulated light sensor records an index in points."},
 {id:"lz-workshop",title:"Fictional workshop practice minutes",unit:"points",a:"",b:"",setup:"Simulated practice scores are recorded each year."},
 {id:"lz-reservoir",title:"Fictional reservoir index readings",unit:"points",a:"",b:"",setup:"A simulated reservoir index is recorded yearly. These are not real measurements."}],
 TI:[{id:"ti-tree",title:"Fictional model tree growth",unit:"points",a:"",b:"",setup:"A model tree is measured at three years only. No values between observations are shown."},
 {id:"ti-collection",title:"Fictional collection tally",unit:"points",a:"",b:"",setup:"A fictional collection is tallied at three observation years."},
 {id:"ti-reading",title:"Fictional reading-session index",unit:"points",a:"",b:"",setup:"A simulated reading index is recorded at three years only."}],
 TW:[{id:"tw-activity",title:"Fictional activity counts",unit:"counts",a:"",b:"",setup:"Fictional activity counts are recorded each year."},
 {id:"tw-library",title:"Fictional library loans",unit:"loans",a:"",b:"",setup:"Fictional library loans are counted each year."},
 {id:"tw-exhibition",title:"Fictional model exhibition visits",unit:"visits",a:"",b:"",setup:"A fictional exhibition counts visits each year."}],
 DR:[{id:"dr-craft",title:"Fictional craft kits completed",unit:"kits",a:"North club",b:"South club",setup:"Each kit is an opportunity to complete one craft kit. Totals differ."},
 {id:"dr-tickets",title:"Fictional tickets scanned",unit:"tickets",a:"Workshop A",b:"Workshop B",setup:"Tickets scanned out of tickets reserved, in this fictional example."},
 {id:"dr-questions",title:"Fictional questions answered",unit:"questions",a:"Team Rivet",b:"Team Elm",setup:"Questions answered out of questions offered, in this fictional practice game."}],
 PC:[{id:"pc-tiles",title:"Fictional model tiles completed",unit:"percent",a:"",b:"",setup:"Percentage of tiles completed in a fictional model."},
 {id:"pc-stations",title:"Fictional exhibition stations ready",unit:"percent",a:"",b:"",setup:"Percentage of fictional exhibition stations ready."},
 {id:"pc-club",title:"Fictional club participation",unit:"percent",a:"",b:"",setup:"Percentage participation in a fictional club."}],
};
function numCheck(id,prompt,expected,round,unitLabel,hint,expl,hyp){if(hyp&&hyp.rat)hyp={...hyp,rat:serRat(hyp.rat)};return{kind:"number",id,prompt,expected:serRat(expected),round,unitLabel,hint,explanation:expl,...(hyp?{hypothesis:hyp}:{})};}
function choiceCheck(kind,id,prompt,correctText,distractors,correctHyp,hint,expl){
 const opts=[{id:"correct",text:correctText,hypothesis:correctHyp||""},...distractors.map((d,i)=>({id:"d"+i,text:typeof d==="string"?d:d.text,hypothesis:(typeof d==="object"&&d.hypothesis)||""}))];
 return{kind,id,prompt,options:opts,expectedId:"correct",hint,explanation:expl};
}
function domainAuto(max){const steps=[1,2,5,10,20,50,100,200,500,1000,2000,5000];for(const s of steps){const k=Math.ceil(max/s);if(k>=3&&k<=7)return{top:k*s,step:s};}for(const s of steps){const k=Math.ceil(max/s);if(k<=7)return{top:Math.max(3,k)*s,step:s};}throw new Error("DOMAIN");}
function shuffleOpts(rng,check){check.options=rng.shuffle(check.options);return check;}
function finishCase(base,rng){
 for(const c of base.checks)if(c.kind!=="number")shuffleOpts(rng,c);
 base.fingerprint=sha256(canonical(fingerprintSource(base.source))).slice(0,32);
 base.order=base.family==="PC"?null:(rng.int(0,1)?["b","a"]:["a","b"]);
 return base;
}
// ---- constructors: return case (without fp) or throw ----
function makeBZ(rng,ctx,level){
 for(let t=0;t<200;t++){
  const tops=level==="explore"?[50,100]:[50,100,150,200];
  const T=rng.pick(tops), s=rng.pick([1,2,3,4,5,6,8,10]); if(T-5*s<=0||T-5*s<T/2)continue;
  const C=T-5*s, k=rng.pick([1,2]), j=rng.pick([3,4]); const low=C+s*k, high=C+s*j;
  if(high>T||low>=high)continue; const tr=rat(high,low), ar=rat(high-C,low-C);
  if(cmp(tr,rat(3,2))>0||cmp(ar,rat(3,2))<0||cmp(ar,tr)<=0)continue;
  if(level==="explore"&&j%k!==0)continue;
  let hiLabel=ctx.a,loLabel=ctx.b; if(rng.int(0,1)){hiLabel=ctx.b;loLabel=ctx.a;}
  const diff=rat(high-low), rel=rat(100*(high-low),low), appTxt=fmtRat(ar,1), appExact=fmtRat(ar,null), trueTxt=fmtRat(tr,null);
  let c1,c3;
  if(level==="investigate"){
   c1=numCheck("c01","Actual relative increase: by what percent is the larger value greater than the smaller? Round to 1 decimal place.",rel,1,"% (relative to smaller value)","Start from the actual values, not the bar lengths. Subtract, divide by the smaller value, multiply by 100.",`Actual values are ${high} and ${low} ${ctx.unit}. Relative increase = 100 × (${high} − ${low}) / ${low} = ${fmtRat(rel,1)}% (to 1 decimal place).`);
   c3=choiceCheck("choice","c03","Which evidence statement is correct?",`The values are ${trueTxt} times as large, while the cropped heights look ${appExact} times as large.`,
    [{text:`The actual ${ctx.unit} doubled because the cropped bars look much taller.`,hypothesis:"H-BZ01"},{text:"The cropped axis proves the counts are false.",hypothesis:"H-BZ01"},"The values changed when the axis changed."],"", "Compare the true ratio (values) with the visible ratio (values above the axis start).",`True ratio = ${high}/${low} = ${trueTxt}. On the cropped view the heights above ${C} are ${human(high-C)} and ${human(low-C)}, a ratio of ${appExact}. The numbers did not change; for comparing sizes, bars should start at zero.`);
  }else{
   c1=numCheck("c01",`Actual difference: subtract to find how many more ${ctx.unit} the larger value has than the smaller.`,diff,"exact",ctx.unit,"Use the actual values from the table, not the visible bar lengths.",`Actual difference = ${high} − ${low} = ${diff.n} ${ctx.unit}. The axis start does not change the numbers.`,{rat:tr,text:"Could this be a ratio rather than a difference? This question asks you to subtract the actual values."});
   if(level==="explore"){
    c3=choiceCheck("choice","c03","What stays the same, and what changes, in the cropped view?",`The numbers stay the same; the cropped heights grow relative to one another.`,
     [{text:"The actual values doubled in the cropped view.",hypothesis:"H-BZ01"},{text:"A cropped axis proves the counts are false.",hypothesis:"H-BZ01"},"Changing the axis changes the underlying numbers."],"","Look at the axis start on each view, then at the values in the table.",`Both views show ${low} and ${high} ${ctx.unit}. The cropped view starts at ${C}, so the visible heights are ${high-C} and ${low-C} above the axis — a ratio of ${appExact} instead of the true ${trueTxt}. For a size comparison a bar chart should start at zero. You cannot tell intent from the axis alone.`);
   }else{
    c3=numCheck("c03","Visible-height ratio in the cropped view: larger visible height divided by smaller visible height. Round to 1 decimal place.",ar,1,"times","Visible height means distance above that view's axis start. Subtract the axis start from each value first.",`Visible heights above ${C} are ${high-C} and ${low-C}. Ratio = ${high-C}/${low-C} = ${appTxt} times (1 decimal place). The true value ratio is ${trueTxt} times.`);
   }
  }
  const c2=choiceCheck("repair","c02","Repair: which display lets bar heights be compared as actual magnitudes?",
   "Start the bars at zero (same values, same top).",
   [{text:`Keep the cropped axis starting at ${C}.`,hypothesis:"H-BZ01"},{text:"Keep the cropped bars and only change the labels.",hypothesis:"H-BZ01"}],"","For comparing sizes, bar length should be proportional to value. Where does each axis begin?",`A zero baseline makes bar height proportional to value: ${low} and ${high}. The cropped view makes the heights above ${C} (${high-C} and ${low-C}) look ${appExact} times apart instead of ${trueTxt} times. Changing labels only would not fix the bar lengths.`);
  const views=[{id:"a",kind:"bar",metric:ctx.unit,yMin:0,yMax:T,tickStep:T/5,baselineMode:"zero",label:`${loLabel} ${low} · ${hiLabel} ${high}`},
               {id:"b",kind:"bar",metric:ctx.unit,yMin:C,yMax:T,tickStep:(T-C)/5,baselineMode:"cropped",label:`Axis starts at ${C}`}];
  return finishCase({family:"BZ",level,contextId:ctx.id,...ctxBase(ctx),purpose:"compare-magnitudes",source:{family:"BZ",labels:[loLabel,hiLabel],values:[low,high],unit:ctx.unit,cut:C,top:T},views,checks:[c1,c2,c3]},rng);
 }
 throw new Error("GEN_BZ");
}
function ctxBase(ctx){return{title:ctx.title,setup:ctx.setup};}
function human(n){return String(n);}
function makeLZ(rng,ctx,level){
 for(let t=0;t<300;t++){
  const Z=rng.pick([40,60,80,100,120]), S=rng.pick([10,20,30]);
  const fullMax=Math.ceil((Z+S)/20)*20; const offs=[S/5,2*S/5,3*S/5,4*S/5];
  let seq;
  if(level==="explore")seq=rng.int(0,1)?[...offs]:[...offs].reverse();
  else if(level==="apply"){seq=[...offs];const i=rng.int(0,2);[seq[i],seq[i+1]]=[seq[i+1],seq[i]];if(seq[0]===seq[3])continue;}
  else{seq=rng.shuffle(offs);if(seq[0]===seq[3])continue;}
  if(new Set(seq).size<3)continue;
  const y0=2020+rng.int(0,4); const years=[y0,y0+1,y0+2,y0+3]; const vals=seq.map(o=>Z+o);
  const net=vals[3]-vals[0]; if(net===0)continue;
  const zoom={id:"b",kind:"line",metric:ctx.unit,yMin:Z,yMax:Z+S,tickStep:S/5,xMode:"elapsed",baselineMode:"cropped",label:`Zoomed scale ${Z} to ${Z+S}`};
  const full={id:"a",kind:"line",metric:ctx.unit,yMin:0,yMax:fullMax,tickStep:fullMax/5,xMode:"elapsed",baselineMode:"zero",label:`Full scale 0 to ${fullMax}`};
  const mag=rat(fullMax,S);
  const c1=numCheck("c01",`Signed change from ${years[0]} to ${years[3]} (last minus first). Positive for an increase, negative for a decrease.`,rat(net),"exact",ctx.unit,"Use the first and last values in the table.",`Last − first = ${vals[3]} − ${vals[0]} = ${net>0?"+"+net:net} ${ctx.unit} in both views. The observations do not change.`);
  let c2,c3;
  if(level==="investigate"){
   c2=choiceCheck("repair","c02","Repair: to compare the physical steepness of the two lines fairly, what should the views share?",
    "One common vertical domain (same axis range on both views).",
    [{text:"Keep the two different vertical domains.",hypothesis:"H-LZ02"},{text:"Make one line thicker so it looks steeper.",hypothesis:"H-LZ02"}],"","Steepness on the page depends on how many units fit in the same height. What must match?",`With different vertical spans (${fullMax} units vs ${S} units in the same plot height), the zoomed line looks ${fmtRat(mag,null)} times as stretched vertically. Sharing one domain makes visual steepness comparable. Either the full domain or the zoom domain can be the shared one.`);
   c3=choiceCheck("choice","c03","Why can the zoomed line look much steeper?",`The vertical span is smaller (${S} units instead of ${fullMax}), stretching each unit taller.`,
    [{text:"The actual change per year is larger in the zoomed view.",hypothesis:"H-LZ02"},{text:"Nonzero axes always make a line chart invalid.",hypothesis:"H-LZ01"}],"","Compare the vertical spans, then the endpoint values.",`The values are identical (${vals.join(", ")}); net change ${net>0?"+"+net:net} ${ctx.unit}. The zoom packs ${S} units into the full plot height instead of ${fullMax}, a magnification of ${fmtRat(mag,null)}. A labelled zoom is legitimate for inspecting small changes.`);
  }else{
   c2=choiceCheck("repair","c02","Purpose: inspect the small year-to-year changes. Which statement about the two views is correct?",
    "Either labelled view can show the same change; the zoom helps inspect detail.",
    [{text:"Every nonzero line axis is invalid.",hypothesis:"H-LZ01"},{text:"The zoom changes the observations.",hypothesis:"H-LZ01"}],"","Check whether the values in the table are the same in both views, and whether both axes are labelled.",`Both views plot the same values (${vals.join(", ")}). Lines show change between points, unlike bars filled from a baseline, so a clearly labelled zoom can be appropriate for inspecting detail. It would not be fair for comparing visual steepness across panels.`);
   if(level==="explore"){
    c3=choiceCheck("choice","c03","What is the same in both views?",`The same measured values and the same net change (${net>0?"+"+net:net} ${ctx.unit}).`,
     ["The zoomed view has larger changes.","The full view hides a different set of observations.",{text:"A nonzero axis means the values are wrong.",hypothesis:"H-LZ01"}],"","Compare the table values for the two views.",`Both views use ${vals.join(", ")} ${ctx.unit}; net change from ${years[0]} to ${years[3]} is ${vals[3]} − ${vals[0]} = ${net>0?"+"+net:net}. Only the vertical scale differs.`);
   }else{
    c3=numCheck("c03","Scale magnification: full vertical span divided by zoom vertical span. Round to 1 decimal place.",mag,1,"times","Divide the full axis range by the zoom axis range.",`Full span = ${fullMax}, zoom span = ${S}. Magnification = ${fullMax}/${S} = ${fmtRat(mag,1)} times. The zoom stretches each unit that many times taller, so the line looks steeper without any larger change.`);
   }
  }
  return finishCase({family:"LZ",level,contextId:ctx.id,...ctxBase(ctx),purpose:level==="investigate"?"compare-steepness":"inspect-change",source:{family:"LZ",years,values:vals,unit:ctx.unit,zoomMin:Z,zoomMax:Z+S,fullMax},views:[full,zoom],checks:[c1,c2,c3]},rng);
 }
 throw new Error("GEN_LZ");
}
function makeTI(rng,ctx,level){
 for(let t=0;t<400;t++){
  let d1=rng.pick([1,2]),d2=rng.pick([3,4,5]); if(rng.int(0,1)){[d1,d2]=[d2,d1];}
  const start=rng.int(10,40), delta1=rng.int(2,24), delta2=rng.int(2,24);
  const r1=rat(delta1,d1), r2=rat(delta2,d2);
  const rawOrder=Math.sign(delta1-delta2), rateOrder=Math.sign(cmp(r1,r2));
  if(rawOrder===0||rateOrder===0||rawOrder===-rateOrder)continue;
  if(level==="explore"){if(r1.d!==1n||r2.d!==1n)continue;const sep=Math.abs(Number(r1.n-r2.n));if(sep<1)continue;}
  if(level==="apply"&&eqRat(roundTo(r1,1),roundTo(r2,1)))continue;
  if(level==="investigate"&&eqRat(roundTo(r1,2),roundTo(r2,2)))continue;
  const t0=rng.int(2010,2020); const years=[t0,t0+d1,t0+d1+d2]; const vals=[start,start+delta1,start+delta1+delta2];
  const dom=domainAuto(vals[2]);
  const biggerRawIdx=delta1>delta2?0:1; const fasterIdx=cmp(r1,r2)>0?0:1;
  const durLong=Math.max(d1,d2);
  let c1;
  if(level==="explore")c1=numCheck("c01",`Duration: how many years pass in the longer of the two intervals (${years[0]}–${years[1]} and ${years[1]}–${years[2]})?`,rat(durLong),"exact","years","Subtract the years at the ends of that interval.",`The intervals last ${d1} year${d1>1?"s":""} and ${d2} years, so the longer interval lasts ${durLong} years.`);
  else{const dp=level==="apply"?1:2;const rr=biggerRawIdx===0?r1:r2;const yy=biggerRawIdx===0?[years[0],years[1]]:[years[1],years[2]];const dd=biggerRawIdx===0?d1:d2;const dv=biggerRawIdx===0?delta1:delta2;
   c1=numCheck("c01",`Average change per year for ${yy[0]}–${yy[1]} (the interval with the bigger raw increase). Round to ${dp} decimal place${dp>1?"s":""}.`,rr,dp,ctx.unit+" per year","Divide the change in value by the number of years.",`That interval rises by ${dv} over ${dd} year${dd>1?"s":""}: ${dv}/${dd} = ${fmtRat(rr,dp)} per year (to ${dp} decimal place${dp>1?"s":""}).`);}
  const c2=choiceCheck("repair","c02","Repair: if comparing average change each year, how should the years be placed horizontally?",
   "In proportion to elapsed time (equal years at equal distances).",
   [{text:"Equally spaced, whatever the gaps between years.",hypothesis:"H-TI01"},{text:"Swap the year labels so the points line up evenly.",hypothesis:"H-TI01"}],"","On a time axis, distance should represent elapsed years. What spacing does that require here?",`Elapsed-time spacing places the points ${years.map((y,i)=>i===0?"at the proportion for "+y:i===1?d1+" of the way through the gaps":"at the end").join(", ")} in proportion to ${d1} and ${d2} years. Equal spacing would pretend the intervals lasted equally long. (Equal spacing is fine only for showing observation order, not time slopes.)`);
  const fasterYears=fasterIdx===0?`${years[0]}–${years[1]}`:`${years[1]}–${years[2]}`;
  const fasterTxt=fasterIdx===0?`${delta1} over ${d1} year${d1>1?"s":""} = ${fmtRat(r1,null)} per year`:`${delta2} over ${d2} year${d2>1?"s":""} = ${fmtRat(r2,null)} per year`;
  const slowerTxt=fasterIdx===0?`${delta2} over ${d2} years = ${fmtRat(r2,null)} per year`:`${delta1} over ${d1} year${d1>1?"s":""} = ${fmtRat(r1,null)} per year`;
  const c3=choiceCheck("choice","c03","Which interval has the greater average change per year?",
   `${fasterYears}: ${fasterTxt}, compared with ${slowerTxt}.`,
   [{text:`${fasterIdx===0?years[1]+"–"+years[2]:years[0]+"–"+years[1]}: it has the bigger raw increase, so it must be faster per year.`,hypothesis:"H-TI01"},{text:"Both intervals have the same average rate because both rise.",hypothesis:"H-TI01"}],"","Divide each raw increase by its number of years before comparing.",`Raw increases are ${delta1} (over ${d1} year${d1>1?"s":""}) and ${delta2} (over ${d2} years). Rates: ${fmtRat(r1,null)} and ${fmtRat(r2,null)} per year. ${fasterYears} is faster on average, even though the other interval's raw gain may be larger. This is an average over the interval, not a claim about each single year or a cause.`);
  const views=[{id:"a",kind:"line",metric:ctx.unit,yMin:0,yMax:dom.top,tickStep:dom.step,xMode:"elapsed",baselineMode:"zero",label:"Years in proportion to elapsed time"},
               {id:"b",kind:"line",metric:ctx.unit,yMin:0,yMax:dom.top,tickStep:dom.step,xMode:"category",baselineMode:"zero",label:"Years equally spaced (observation order)"}];
  return finishCase({family:"TI",level,contextId:ctx.id,...ctxBase(ctx),purpose:"compare-rate-per-year",source:{family:"TI",years,values:vals,unit:ctx.unit},views,checks:[c1,c2,c3]},rng);
 }
 throw new Error("GEN_TI");
}
function makeTW(rng,ctx,level){
 for(let t=0;t<300;t++){
  const n=rng.pick([5,6]), subLen=rng.pick([2,3]); const startIdx=n-subLen; if(startIdx<1)continue;
  const y0=rng.int(2015,2020); const years=Array.from({length:n},(_,i)=>y0+i);
  const mirror=rng.int(0,1)===1; const delta=rng.int(3,15), gain=rng.int(5,20);
  let vals;
  if(!mirror){
   const first=rng.int(60,100); const end=first-delta; const subFirst=end-gain; if(subFirst<=0)continue;
   vals=new Array(n);
   vals[startIdx]=subFirst;
   if(subLen===3){if(end-subFirst<2)continue; vals[startIdx+1]=rng.int(subFirst+1,end-1);}
   vals[n-1]=end;
   for(let i=0;i<startIdx;i++)vals[i]=rng.int(subFirst,first);
   vals[0]=first; if(vals[startIdx]>=vals[0])continue;
  }else{
   const first=rng.int(30,60); const end=first+delta; const subFirst=end+gain;
   vals=new Array(n); vals[startIdx]=subFirst;
   if(subLen===3){if(subFirst-end<2)continue; vals[startIdx+1]=rng.int(end+1,subFirst-1);}
   vals[n-1]=end;
   for(let i=0;i<startIdx;i++)vals[i]=rng.int(first,subFirst);
   vals[0]=first; if(vals[startIdx]<=vals[0])continue;
  }
  if(vals.some(v=>v<=0))continue;
  const subChange=vals[n-1]-vals[startIdx], fullChange=vals[n-1]-vals[0];
  if(Math.sign(subChange)===Math.sign(fullChange)||subChange===0||fullChange===0)continue;
  const dom=domainAuto(Math.max(...vals));
  const direction=v=>v>0?"rose":"fell";
  const c1=numCheck("c01",`Signed change over the short window ${years[startIdx]}–${years[n-1]} (last minus first in that window).`,rat(subChange),"exact",ctx.unit,"Use only the first and last values inside the short window.",`Short-window change = ${vals[n-1]} − ${vals[startIdx]} = ${subChange>0?"+"+subChange:subChange} ${ctx.unit} (${years[startIdx]} to ${years[n-1]}).`);
  const c2=choiceCheck("repair","c02",`Repair: which view answers "What was the change from ${years[0]} to ${years[n-1]}?"`,
   `The full view covering ${years[0]}–${years[n-1]}.`,
   [{text:`Only the short view covering ${years[startIdx]}–${years[n-1]}.`,hypothesis:"H-TW01"},{text:"Either view, because they show the same years.",hypothesis:"H-TW01"}],"","Match the years in the question with the years shown in the view.",`The full observed period ${years[0]}–${years[n-1]} changed by ${fullChange>0?"+"+fullChange:fullChange} ${ctx.unit}. The short view (${years[startIdx]}–${years[n-1]}) changed by ${subChange>0?"+"+subChange:subChange}. Both views are labelled correctly for their own periods; the full-period question needs the full range.`);
  const absSub=Math.abs(subChange),absFull=Math.abs(fullChange);
  const c3=choiceCheck("choice","c03","Using the full table, which statement is supported?",
   `Over the short window it ${direction(subChange)} by ${absSub}, but over the full period ${years[0]}–${years[n-1]} it ${direction(fullChange)} by ${absFull}.`,
   [{text:`It ${direction(subChange)} over the full period ${years[0]}–${years[n-1]}.`,hypothesis:"H-TW01"},{text:"The full table cannot tell us anything about the full period.",hypothesis:"H-TW01"},{text:"The short-window trend proves why the full period changed.",hypothesis:"H-TW01"}],"","Check the endpoints for the short window and for the full period separately.",`Short window ${years[startIdx]}–${years[n-1]}: ${vals[startIdx]} → ${vals[n-1]} (${subChange>0?"+"+subChange:subChange}). Full period ${years[0]}–${years[n-1]}: ${vals[0]} → ${vals[n-1]} (${fullChange>0?"+"+fullChange:fullChange}). A claim must name its period, and neither trend by itself proves a cause.`);
  const views=[{id:"a",kind:"line",metric:ctx.unit,yMin:0,yMax:dom.top,tickStep:dom.step,xMode:"elapsed",baselineMode:"zero",label:`Full range ${years[0]}–${years[n-1]}`},
               {id:"b",kind:"line",metric:ctx.unit,yMin:0,yMax:dom.top,tickStep:dom.step,xMode:"elapsed",baselineMode:"zero",label:`Short window ${years[startIdx]}–${years[n-1]}`,subset:[startIdx,n-1]}];
  return finishCase({family:"TW",level,contextId:ctx.id,...ctxBase(ctx),purpose:"evaluate-full-period",source:{family:"TW",years,values:vals,unit:ctx.unit,startIndex:startIdx,endIndex:n-1},views,checks:[c1,c2,c3]},rng);
 }
 throw new Error("GEN_TW");
}
function makeDR(rng,ctx,level){
 for(let t=0;t<500;t++){
  let A,B;
  if(level==="investigate"){
   const tA=rng.pick([20,25,40,50,80,100,125,200]), tB=rng.pick([20,25,40,50,80,100,125,200]); if(tA===tB)continue;
   const eA=rng.int(1,tA-1), eB=rng.int(1,tB-1);
   A={label:ctx.a,events:eA,total:tA}; B={label:ctx.b,events:eB,total:tB};
   if(Math.abs(Number(rat(100*eA,tA).n)/Number(rat(100*eA,tA).d)-Number(rat(100*eB,tB).n)/Number(rat(100*eB,tB).d))<2)continue;
  }else{
   const tA=rng.pick([20,25,40,50,80,100,125,200]), tB=rng.pick([20,25,40,50,80,100,125,200]); if(tA===tB)continue;
   const rA=rng.pick([10,20,25,30,40,50,60,70,75,80]), rB=rng.pick([10,20,25,30,40,50,60,70,75,80]); if(rA===rB)continue;
   if((tA*rA)%100||(tB*rB)%100)continue;
   A={label:ctx.a,events:tA*rA/100,total:tA}; B={label:ctx.b,events:tB*rB/100,total:tB};
   if(A.events<=0||B.events<=0||A.events>=tA||B.events>=tB)continue;
  }
  const rateA=rat(100*A.events,A.total), rateB=rat(100*B.events,B.total);
  const countCmp=Math.sign(A.events-B.events), rateCmp=cmp(rateA,rateB);
  if(countCmp===0||rateCmp===0||countCmp===rateCmp)continue; // strict reversal: count winner != rate winner
  const countWin=A.events>B.events?A:B, rateWin=rateCmp>0?A:B;
  const useRatePurpose=level==="investigate"?rng.int(0,1)===1:true;
  const target=useRatePurpose?rateWin:countWin;
  const qGroup=rng.int(0,1)?B:A; const qRate=qGroup===A?rateA:rateB;
  const dp=level==="explore"?null:1;
  const c1=numCheck("c01",`Rate per 100 for ${qGroup.label}: events per 100 opportunities${level==="explore"?"":". Round to 1 decimal place"}.`,qRate,level==="explore"?"exact":1,"per 100","Divide events by the group's total opportunities, then multiply by 100.",`For ${qGroup.label}: ${qGroup.events} events out of ${qGroup.total} opportunities. Rate = 100 × ${qGroup.events}/${qGroup.total} = ${level==="explore"?fmtRat(qRate,null):fmtRat(qRate,1)} per 100.`);
  const c2=choiceCheck("repair","c02",useRatePurpose?"Metric choice: which display answers “Which group had the larger share of its opportunities resulting in an event?”":"Metric choice: which display answers “Which group needs more event-related items, allowing one item per event?”",
   useRatePurpose?`Events per 100 opportunities (rate).`:`The total event count.`,
   useRatePurpose?[{text:"The total event count.",hypothesis:"H-DR01"},{text:"Either one; larger counts always mean larger shares.",hypothesis:"H-DR01"}]:[{text:"Events per 100 opportunities (rate).",hypothesis:"H-DR02"},{text:"Either one; the larger rate always needs more items.",hypothesis:"H-DR02"}],"","Ask whether the question is about a share of opportunities or about how many events there are in total.",useRatePurpose?`${A.label}: ${A.events}/${A.total} = ${fmtRat(rateA,1)} per 100. ${B.label}: ${B.events}/${B.total} = ${fmtRat(rateB,1)} per 100. The groups have different totals, so counts alone cannot compare shares. Counts are still the right tool for a total-demand question.`:`${A.label} had ${A.events} events and ${B.label} had ${B.events}. One item per event means ${countWin.label} needs more items (${countWin.events}), regardless of rates. Rates answer share questions, not total demand.`);
  const winTxt=useRatePurpose?`${rateWin.label} — ${fmtRat(rateCmp>0?rateA:rateB,1)} per 100 (vs ${fmtRat(rateCmp>0?rateB:rateA,1)} per 100), even though ${countWin.label} has more events in total (${countWin.events} vs ${(countWin===A?B:A).events}).`:`${countWin.label} — ${countWin.events} events (vs ${(countWin===A?B:A).events}), even though ${(countWin===A?B:A).label} has the higher rate per 100.`;
  const c3=choiceCheck("choice","c03",useRatePurpose?"Which group had the larger share of opportunities resulting in an event?":"Which group needs more event-related items (one per event)?",
   winTxt,
   [{text:`${(useRatePurpose?countWin:rateWin).label} — the other measure is larger for this group, but that is not what was asked.`,hypothesis:useRatePurpose?"H-DR01":"H-DR02"}], "", "Use the measure named in the question, with its numerator and denominator.",`Counts: ${A.label} ${A.events}/${A.total}, ${B.label} ${B.events}/${B.total}. Rates per 100: ${fmtRat(rateA,1)} vs ${fmtRat(rateB,1)}. The question's purpose decides which measure answers it; a rate alone does not prove quality or cause.`);
  const domC=domainAuto(Math.max(A.events,B.events));
  const views=[{id:"a",kind:"bar",metric:"events",yMin:0,yMax:domC.top,tickStep:domC.step,baselineMode:"zero",label:`Total events (${ctx.unit})`},
               {id:"b",kind:"bar",metric:"per-100",yMin:0,yMax:100,tickStep:20,baselineMode:"zero",label:"Events per 100 opportunities"}];
  return finishCase({family:"DR",level,contextId:ctx.id,...ctxBase(ctx),purpose:useRatePurpose?"compare-proportions":"compare-total-demand",source:{family:"DR",rows:[A,B],unit:ctx.unit},views,checks:[c1,c2,c3]},rng);
 }
 throw new Error("GEN_DR");
}
function makePC(rng,ctx,level){
 for(let t=0;t<400;t++){
  let startBp,deltaBp;
  if(level==="investigate"){startBp=rng.int(41,170)*50; deltaBp=rng.int(10,40)*50; if(rng.int(0,1))deltaBp=-deltaBp;}
  else{startBp=rng.pick([2000,2500,3000,4000,5000,6000,7500,8000]); deltaBp=rng.pick([500,1000,1500,2000]); if(rng.int(0,1))deltaBp=-deltaBp;}
  const endBp=startBp+deltaBp; if(startBp<=0||endBp<0||endBp>10000)continue;
  const pp=rat(deltaBp,100), rel=rat(100*deltaBp,startBp);
  if(cmp(rel,pp)===0)continue;
  if(level==="explore"&&rel.d!==1n)continue;
  if(level==="apply"&&eqRat(roundTo(rel,1),roundTo(pp,0)))continue;
  const y0=rng.int(2018,2023); const years=[y0,y0+1];
  const sPct=fmtRat(rat(startBp,100),null), ePct=fmtRat(rat(endBp,100),null);
  const dp=level==="explore"?"exact":level==="apply"?1:2;
  const c1=numCheck("c01",`Percentage-point difference: end percentage minus start percentage. Give a signed answer in percentage points.`,pp,"exact","percentage points","Subtract the two percentages. The answer is in percentage points, not percent.",`End − start = ${ePct} − ${sPct} = ${fmtSigned(pp,null)} percentage points.`);
  const c2=numCheck("c02",`Relative change: difference divided by the starting percentage, ×100. Signed answer, as a percent${level==="explore"?"":"."+" Round to "+dp+" decimal place"+(dp===2?"s":"")}`,rel,dp,"% relative to start","Divide the percentage-point difference by the starting percentage, then multiply by 100.",`Relative change = 100 × (${deltaBp})/(${startBp}) = ${level==="explore"?fmtRat(rel,null):fmtRat(rel,dp)}% relative to the starting ${sPct}%. The start is the comparison base.`,{rat:pp,text:"You may have subtracted the percentages without comparing with the starting percentage. This question asks for the difference relative to the start."});
  const word=deltaBp>0?"increased":"decreased";
  const correctStmt=`It ${word} by ${fmtRat(rat(Math.abs(deltaBp),100),null)} percentage points, which is ${fmtRat(rat(rel.n<0n?-rel.n:rel.n,rel.d),level==="explore"?null:dp)}% relative to the starting value.`;
  const c3=choiceCheck("choice","c03","Which labelling is correct?",
   correctStmt,
   [{text:`It ${word} by ${fmtRat(rat(Math.abs(deltaBp),100),null)}% relative to the starting value.`,hypothesis:"H-PC01"},{text:`It ${word} by ${fmtRat(rat(rel.n<0n?-rel.n:rel.n,rel.d),level==="explore"?null:dp)} percentage points.`,hypothesis:"H-PC02"},{text:`The percentages show how many individual cases there were in each year.`,hypothesis:"H-PC01"}],"","Keep the two units separate: percentage points for the subtraction, percent for the relative change.",`From ${sPct}% to ${ePct}%: the difference is ${fmtSigned(pp,null)} percentage points. Relative to the start: 100 × ${fmtRat(pp,null)} / ${sPct} = ${level==="explore"?fmtRat(rel,null):fmtRat(rel,dp)}%. These are changes in given percentages; no counts are provided, so no count claim follows.`);
  const views=[{id:"a",kind:"line",metric:"percent",yMin:0,yMax:100,tickStep:20,xMode:"elapsed",baselineMode:"zero",label:`Percentage ${sPct}% → ${ePct}%`}];
  return finishCase({family:"PC",level,contextId:ctx.id,...ctxBase(ctx),purpose:"relative-change",source:{family:"PC",years,valuesBp:[startBp,endBp],unit:"percent-bp"},views,checks:[c1,c2,c3]},rng);
 }
 throw new Error("GEN_PC");
}
const MAKERS={BZ:makeBZ,LZ:makeLZ,TI:makeTI,TW:makeTW,DR:makeDR,PC:makePC};
export function fingerprintSource(src){
 const norm=JSON.parse(JSON.stringify(src));
 if(norm.years){const base=norm.years[0]; norm.offsets=norm.years.map(y=>y-base); delete norm.years;}
 return norm;
}
export function generatePack(config){
 if(!config||typeof config.seedHex!=="string"||!/^[0-9a-f]{8}$/.test(config.seedHex))throw new Error("BAD_SEED");
 if(!Array.isArray(config.families)||!config.families.length)throw new Error("BAD_FAMILIES");
 const fams=[...new Set(config.families)]; for(const f of fams)if(!FAMILIES.includes(f))throw new Error("BAD_FAMILY");
 if(!LEVELS.includes(config.level)||![5,10,15].includes(config.count))throw new Error("BAD_CONFIG");
 const sortedFams=FAMILIES.filter(f=>fams.includes(f));
 // schedule
 const schedRng=subRNG(config.seedHex,"ALL",config.level,0,0,"schedule");
 const cycle=schedRng.shuffle(sortedFams);
 const cases=[],fps=new Set();
 for(let slot=0;slot<config.count;slot++){
  const family=cycle[slot%cycle.length];
  let made=null,lastErr=null;
  for(let cand=0;cand<64;cand++){
   try{
    const rng=subRNG(config.seedHex,family,config.level,slot,cand,"values");
    const ctxRng=subRNG(config.seedHex,family,config.level,slot,cand,"context");
    const ctx=CTX[family][ctxRng.int(0,CTX[family].length-1)];
    const built=MAKERS[family](rng,ctx,config.level);
    const fp=built.fingerprint;
    if(fps.has(fp))continue;
    fps.add(fp);
    made={...built,id:`PX-${config.seedHex}-${String(slot+1).padStart(2,"0")}`,slot,candidateIndex:cand};
    // re-shuffle options deterministically per slot (already done in finishCase with values rng) ok
    break;
   }catch(e){lastErr=e;continue;}
  }
  if(!made)throw new Error("GEN_EXHAUSTED "+family+" slot "+slot+" "+(lastErr&&lastErr.message));
  cases.push(made);
 }
 const payload={schemaVersion:SCHEMA_VERSION,engineVersion:ENGINE_VERSION,contentVersion:CONTENT_VERSION,config:{seedHex:config.seedHex,families:sortedFams,level:config.level,count:config.count},cases};
 const digest=sha256(canonical(payload));
 return {...payload,digest};
}
export function distOf(pack){const m={};for(const c of pack.cases)m[c.family]=(m[c.family]||0)+1;return m;}
export function digestPayload(p){const q={...p};delete q.digest;return sha256(canonical(q));}
export function validatePackDigest(pack){return pack&&pack.digest===digestPayload(pack);}
