import {rat,fmtRat} from "./core.js";
const W=520,H=248,X0=88,X1=608,Y0=30,Y1=278;
const f3=v=>String(Math.round(v*1000)/1000);
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");}
export function chartPoints(c,view){
 const s=c.source;
 // returns [{x,y,label,valueLabel}]
 if(c.family==="BZ"){
  const vals=s.values, labs=s.labels;
  return vals.map((v,i)=>({cat:i,label:labs[i],value:v,vx:X0+W*(i+0.5)/2, top:Y1-H*(v-view.yMin)/(view.yMax-view.yMin)}));
 }
 if(c.family==="DR"){
  const rows=s.rows;
  if(view.metric==="events")return rows.map((r,i)=>({cat:i,label:r.label,value:r.events,vx:X0+W*(i+0.5)/2,top:Y1-H*(r.events-view.yMin)/(view.yMax-view.yMin)}));
  return rows.map((r,i)=>{const v=100*r.events/r.total;return{cat:i,label:r.label,value:v,raw:r,display:fmtRat(rat(100*r.events,r.total),1),vx:X0+W*(i+0.5)/2,top:Y1-H*(v-view.yMin)/(view.yMax-view.yMin)};});
 }
 // line families
 let years,vals;
 if(c.family==="PC"){years=s.years;vals=s.valuesBp.map(b=>b/100);}
 else{years=s.years;vals=s.values;}
 let idx=years.map((_,i)=>i);
 if(view.subset)idx=idx.slice(view.subset[0],view.subset[1]+1);
 const tFirst=years[idx[0]],tLast=years[idx[idx.length-1]];
 return idx.map(i=>{
  let x;
  if(view.xMode==="category")x=idx.length===1?X0:X0+W*(idx.indexOf(i)/(idx.length-1));
  else x=tLast===tFirst?X0:X0+W*(years[i]-tFirst)/(tLast-tFirst);
  const v=vals[i];
  return{cat:i,label:String(years[i]),value:v,vx:x,pointsV:v,top:Y1-H*(v-view.yMin)/(view.yMax-view.yMin)};
 });
}
export function chartSVG(c,view,displayLabel,title){
 const pts=chartPoints(c,view);
 const ticks=[];for(let v=view.yMin;v<=view.yMax+1e-9;v+=view.tickStep)ticks.push(v);
 const yOf=v=>Y1-H*(v-view.yMin)/(view.yMax-view.yMin);
 let g="";
 for(const t of ticks){const y=yOf(t);g+=`<line x1="${X0}" y1="${f3(y)}" x2="${X1}" y2="${f3(y)}" class="grid"/><text x="${X0-8}" y="${f3(y+4)}" text-anchor="end" class="tick">${esc(fmtRat(rat(Math.round(t*100),100),null))}${view.metric==="percent"?"%":""}</text>`;}
 g+=`<line x1="${X0}" y1="${Y0}" x2="${X0}" y2="${Y1}" class="axis"/><line x1="${X0}" y1="${Y1}" x2="${X1}" y2="${Y1}" class="axis"/>`;
 let marks="";
 if(view.kind==="bar"){
  const bw=Math.min(96,0.6*W/pts.length);
  for(const p of pts){marks+=`<rect x="${f3(p.vx-bw/2)}" y="${f3(p.top)}" width="${f3(bw)}" height="${f3(Y1-p.top)}" class="bar"/><text x="${f3(p.vx)}" y="${f3(p.top-6)}" text-anchor="middle" class="val">${esc(p.display!==undefined?p.display:fmtRat(rat(p.value),null))}</text><text x="${f3(p.vx)}" y="${Y1+18}" text-anchor="middle" class="tick">${esc(p.label)}</text>`;}
 }else{
  const path=pts.map((p,i)=>(i?"L":"M")+f3(p.vx)+" "+f3(p.top)).join(" ");
  marks+=`<path d="${path}" class="line"/>`;
  for(const p of pts){marks+=`<circle cx="${f3(p.vx)}" cy="${f3(p.top)}" r="4.5" class="pt"/><text x="${f3(p.vx)}" y="${f3(p.top-8)}" text-anchor="middle" class="val">${esc(fmtRat(rat(Math.round(p.value*100),100),null))}</text><text x="${f3(p.vx)}" y="${Y1+18}" text-anchor="middle" class="tick">${esc(p.label)}</text>`;}
 }
 const xTitle=c.family==="TI"&&view.xMode==="category"?"Observation year (equal spacing)":(c.family==="LZ"||c.family==="TI"||c.family==="TW"||c.family==="PC"?"Year":"");
 const desc=`${title}. Vertical axis from ${view.yMin} to ${view.yMax} ${view.metric}. ${view.label}.`;
 return `<svg viewBox="0 0 640 360" role="img" class="chart" aria-label="${esc(title)}: ${esc(view.label)}"><title>${esc(title)}</title><desc>${esc(desc)}</desc>${g}${marks}<text x="${X1}" y="${Y1+38}" text-anchor="end" class="tick">${esc(xTitle)}</text><text x="14" y="${Y0-8}" class="tick">${esc(view.metric)}</text></svg>`;
}
export function dataTable(c,view){
 const s=c.source; let rows="";
 const cap=`Fictional data for ${c.title} — ${view?view.label:""}`;
 const row=(a,b,cc)=>`<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td>${cc!==undefined?`<td>${esc(cc)}</td>`:""}</tr>`;
 if(c.family==="BZ"){
  return `<div class="tblwrap" tabindex="0" aria-label="Data table (scrollable)"><table><caption>${esc(cap)}</caption><thead><tr><th scope="col">Category</th><th scope="col">Value (${esc(s.unit)})</th></tr></thead><tbody>${s.labels.map((l,i)=>`<tr><th scope="row">${esc(l)}</th><td>${s.values[i]}</td></tr>`).join("")}</tbody></table></div>`;
 }
 if(c.family==="DR"){
  return `<div class="tblwrap" tabindex="0" aria-label="Data table (scrollable)"><table><caption>${esc(cap)}</caption><thead><tr><th scope="col">Group</th><th scope="col">Events</th><th scope="col">Opportunities (total)</th><th scope="col">Per 100</th></tr></thead><tbody>${s.rows.map(r=>`<tr><th scope="row">${esc(r.label)}</th><td>${r.events}</td><td>${r.total}</td><td>${fmtRat(rat(100*r.events,r.total),1)}</td></tr>`).join("")}</tbody></table></div>`;
 }
 if(c.family==="PC"){
  return `<div class="tblwrap" tabindex="0" aria-label="Data table (scrollable)"><table><caption>${esc(cap)}</caption><thead><tr><th scope="col">Year</th><th scope="col">Percentage</th></tr></thead><tbody>${s.years.map((y,i)=>`<tr><th scope="row">${y}</th><td>${fmtRat(rat(s.valuesBp[i],100),null)}%</td></tr>`).join("")}</tbody></table></div>`;
 }
 const subset=view&&view.subset;
 const idx=s.years.map((_,i)=>i).filter(i=>!subset||(i>=subset[0]&&i<=subset[1]));
 return `<div class="tblwrap" tabindex="0" aria-label="Data table (scrollable)"><table><caption>${esc(cap)}</caption><thead><tr><th scope="col">Year</th><th scope="col">Value (${esc(s.unit)})</th></tr></thead><tbody>${idx.map(i=>`<tr><th scope="row">${s.years[i]}</th><td>${s.values[i]}</td></tr>`).join("")}</tbody></table></div>`;
}
export function chartTextAlt(c,view){
 const s=c.source;
 if(c.family==="BZ")return `Bar chart, axis ${view.yMin} to ${view.yMax} ${s.unit}. ${s.labels[0]}: ${s.values[0]}. ${s.labels[1]}: ${s.values[1]}. ${view.label}.`;
 if(c.family==="DR")return view.metric==="events"?`Bar chart of total events. ${s.rows.map(r=>`${r.label} ${r.events} events out of ${r.total}`).join("; ")}.`: `Bar chart of events per 100 opportunities. ${s.rows.map(r=>`${r.label} ${fmtRat(rat(100*r.events,r.total),1)} per 100 (${r.events} of ${r.total})`).join("; ")}.`;
 if(c.family==="PC")return `Line chart of percentage from ${fmtRat(rat(s.valuesBp[0],100),null)}% in ${s.years[0]} to ${fmtRat(rat(s.valuesBp[1],100),null)}% in ${s.years[1]}, axis 0 to 100%.`;
 const subset=view.subset; const idx=s.years.map((_,i)=>i).filter(i=>!subset||(i>=subset[0]&&i<=subset[1]));
 return `Line chart, vertical axis ${view.yMin} to ${view.yMax} ${s.unit}, ${view.xMode==="category"?"observation years equally spaced":"years in proportion to elapsed time"}. ${idx.map(i=>`${s.years[i]}: ${s.values[i]}`).join("; ")}. ${view.label}.`;
}
