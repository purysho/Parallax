import {generatePack,distOf,FAMILIES} from "./engine.js";
import {chartSVG,dataTable,chartTextAlt} from "./charts.js";
import {parseNumeric,eqRat,rat,mulberrySeedHex,sha256,canonical,SCHEMA_VERSION,ENGINE_VERSION,CONTENT_VERSION} from "./core.js";
const $=s=>document.querySelector(s);
const app=$("#app");
let state={view:"home",pack:null,dirty:false,previewIdx:0,showKey:false,attempt:null,caseIdx:0,checkIdx:0,board:false,printMode:null,standalone:false,studentFromFile:false};
const PRESETS={
 "First look":{families:["BZ","LZ"],level:"explore",count:5,hint:"Bar baselines and line zoom, Explore, 5 cases"},
 "Compare fairly":{families:["BZ","DR","PC"],level:"apply",count:5,hint:"Baselines, denominators and percentages, Apply, 5 cases"},
 "Time and trends":{families:["LZ","TI","TW"],level:"apply",count:5,hint:"Zoom, intervals and windows, Apply, 5 cases"},
 "Mixed evidence lab":{families:["BZ","LZ","TI","TW","DR","PC"],level:"investigate",count:10,hint:"All six families, Investigate, 10 cases"},
 "Mixed quick check":{families:["BZ","LZ","TI","TW","DR","PC"],level:"explore",count:5,hint:"All six families, Explore, 5 cases"},
 "Bars and rates":{families:["BZ","DR"],level:"apply",count:5,hint:"Baselines and denominators, Apply, 5 cases"},
 "Percents in focus":{families:["PC"],level:"apply",count:5,hint:"Percentage points vs relative percent, Apply, 5 cases"},
 "Time only":{families:["TI","TW"],level:"investigate",count:5,hint:"Intervals and windows, Investigate, 5 cases"},
};
let cfg={preset:"First look",families:["BZ","LZ"],level:"explore",count:5,seedHex:mulberrySeedHex()};
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");}
function famName(f){return {BZ:"Bar baseline",LZ:"Line zoom",TI:"Time interval",TW:"Time window",DR:"Counts vs rates",PC:"Percent vs percentage points"}[f];}
function newAttempt(pack){const checks={};for(const c of pack.cases)for(const ch of c.checks)checks[c.id+"/"+ch.id]={firstValid:null,attempts:0,hintViewed:false,solutionViewed:false,everCorrect:false,skipped:false};return{packDigest:pack.digest,checks};}
function orderedViews(c){
 if(c.family==="PC")return[c.views[0]];
 const byId={a:c.views[0],b:c.views[1]};
 const ord=c.order||["a","b"];
 return ord.map((id,i)=>({view:byId[id],label:i===0?"View A":"View B",id}));
}
function render(){
 app.innerHTML="";
 if(state.printMode){renderPrint();return;}
 if(state.view==="home")renderHome();
 else if(state.view==="teacher")renderTeacher();
 else if(state.view==="student")renderStudent();
 else if(state.view==="summary")renderSummary();
 else if(state.view==="board")renderBoard();
 window.scrollTo(0,0);
}
function header(){
 const h=document.createElement("header");h.className="top";
 h.innerHTML=`<div class="brand">Parallax<small>Same data. Different view. Better questions.</small></div>
 ${(state.standalone?"":`<nav class="row" aria-label="Main">
 <button class="btn ghost" id="nav-home">Home</button>
 <button class="btn ghost" id="nav-teach">Create an activity</button>
 <button class="btn ghost" id="nav-practise">Practise</button></nav>`)}`;
 app.appendChild(h);
 const bind=(id,fn)=>{const e=h.querySelector("#"+id);if(e)e.onclick=fn;};
 bind("nav-home",()=>{state.view="home";render();});
 bind("nav-teach",()=>{state.view="teacher";render();});
 bind("nav-practise",()=>{startStudent();});
}
function card(html){const d=document.createElement("div");d.className="card";d.innerHTML=html;return d;}
function renderHome(){
 header();
 const m=document.createElement("main");
 m.innerHTML=`
 <div class="card"><h1 tabindex="-1">Investigate what a chart actually supports</h1>
 <p>These are <strong>fictional datasets</strong>. Compare the pictures, then check the numbers. Change one presentation decision, hold the data constant, and see what perception changes — and what facts do not.</p>
 <p class="muted">Free, offline, no account. A labelled nonzero <em>line</em> axis can be legitimate for inspecting change; a cropped <em>bar</em> axis distorts size comparisons. Parallax teaches the purpose, not a slogan.</p>
 <div class="row"><button class="btn" id="go-teach">Create an activity</button><button class="btn secondary" id="go-prac">Practise now</button></div>
 <p class="muted" style="margin-top:12px">Desktop downloads (v0.1.1):
 <a class="pill" href="https://github.com/purysho/Parallax/releases/latest/download/Parallax-Windows-Setup.exe">Windows .exe</a>
 <a class="pill" href="https://github.com/purysho/Parallax/releases/latest/download/Parallax-macOS.dmg">macOS .dmg</a>
 <a class="pill" href="https://github.com/purysho/Parallax/releases/latest/download/Parallax-Linux.AppImage">Linux .AppImage</a>
 · This web app also works fully offline via exported files.</p></div>
 <div class="card"><h2>How it works</h2><ol>
 <li><strong>Teacher:</strong> choose topics (bar baseline, line zoom, time interval, time window, denominators, percent vs percentage points), level and 5, 10 or 15 investigations. Each investigation has 3 checks.</li>
 <li><strong>Generate</strong> a reproducible pack from a seed, preview it, then download a standalone student HTML file or print a worksheet with a separate answer key.</li>
 <li><strong>Student:</strong> inspect a chart pair, check the underlying data and purpose, make a judgement, repair the representation when appropriate, and verify with explicit maths.</li></ol>
 <details><summary>Offline instructions</summary><p>Download the teacher file once, open it in a browser (double-click works), generate and save an activity. Transfer the student HTML by your school-approved method (LMS, USB, shared drive). Students open it locally — no internet needed. If a device blocks HTML files, use the printed worksheet instead. Nothing is uploaded; progress stays in this browser only and can be cleared.</p></details>
 <p class="muted">Practice only — not a secure assessment. Answers are derivable from the file by design. No names, rankings or tracking.</p></div>
 <div class="card"><h2>Try a ready-made investigation</h2><p id="packinfo">${state.pack?"A pack is ready in this browser.":"Generate one in “Create an activity”, or practise with a fresh default set:"}</p>
 <button class="btn secondary" id="quick">Start: First look (Explore, 5)</button></div>`;
 app.appendChild(m);
 m.querySelector("#go-teach").onclick=()=>{state.view="teacher";render();};
 m.querySelector("#go-prac").onclick=()=>startStudent();
 m.querySelector("#quick").onclick=()=>startStudent();
}
function startStudent(){
 if(!state.pack){cfg={preset:"First look",families:["BZ","LZ"],level:"explore",count:5,seedHex:mulberrySeedHex()};state.pack=generatePack({seedHex:cfg.seedHex,families:cfg.families,level:cfg.level,count:cfg.count});}
 state.attempt=newAttempt(state.pack);state.caseIdx=0;state.checkIdx=0;state.view="student";render();
}
function renderTeacher(){
 header();
 const m=document.createElement("main");
 const famChecks=FAMILIES.map(f=>`<label style="display:inline-flex;gap:6px;align-items:center;margin-right:14px"><input type="checkbox" value="${f}" ${cfg.families.includes(f)?"checked":""}> ${famName(f)} (${f})</label>`).join("");
 m.innerHTML=`<div class="card"><h1 tabindex="-1">Create an activity</h1>
 <p class="muted">Count means investigations (cases), each with 3 checks. Changing settings marks the preview stale — press Generate before exporting a changed setup.</p>
 <label for="preset">Preset</label><select id="preset">${Object.keys(PRESETS).map(p=>`<option ${p===cfg.preset?"selected":""}>${p}</option>`).join("")}</select>
 <p class="muted" id="presetHint">${PRESETS[cfg.preset].hint}</p>
 <fieldset><legend>Topics (choose at least one)</legend>${famChecks}<p id="famErr" style="color:var(--error)" role="alert" hidden>Choose at least one topic.</p></fieldset>
 <fieldset><legend>Level</legend>${["explore","apply","investigate"].map(l=>`<label style="display:inline-flex;gap:6px;margin-right:16px"><input type="radio" name="level" value="${l}" ${cfg.level===l?"checked":""}> ${l[0].toUpperCase()+l.slice(1)}</label>`).join("")}<p class="muted">Explore: integers and scaffolds · Apply: numeric answers, less obvious · Investigate: ratios, slopes and nuanced purpose.</p></fieldset>
 <label for="count">Investigations</label><select id="count">${[5,10,15].map(n=>`<option ${cfg.count===n?"selected":""}>${n}</option>`).join("")}</select>
 <details><summary>Seed (optional — reproducibility token, 8 hex digits)</summary><label for="seed">Seed <input id="seed" value="${esc(cfg.seedHex)}" aria-describedby="seedHelp"></label><p id="seedHelp" class="muted">Same seed + same settings = identical pack. Try <code>00000001</code>.</p><p id="seedErr" style="color:var(--error)" role="alert" hidden>Seed must be exactly 8 hex digits (0–9, a–f).</p></details>
 <div class="row"><button class="btn" id="gen">Generate activity</button><button class="btn ghost" id="newseed">New random seed</button></div>
 <p id="genStatus" role="status"></p></div>
 <div id="previewArea"></div>`;
 app.appendChild(m);
 const markDirty=()=>{state.dirty=true;const pa=m.querySelector("#previewArea");if(pa&&state.pack)pa.querySelector(".stale")&&(pa.querySelector(".stale").hidden=false);};
 m.querySelector("#preset").onchange=e=>{const p=PRESETS[e.target.value];cfg.preset=e.target.value;cfg.families=[...p.families];cfg.level=p.level;cfg.count=p.count;m.querySelector("#presetHint").textContent=p.hint;renderTeacher();};
 m.querySelectorAll("input[type=checkbox][value]").forEach(cb=>cb.onchange=()=>{cfg.families=FAMILIES.filter(f=>m.querySelector(`input[value="${f}"]`).checked);cfg.preset="Custom";state.dirty=true;});
 m.querySelectorAll("input[name=level]").forEach(r=>r.onchange=()=>{cfg.level=r.value;state.dirty=true;});
 m.querySelector("#count").onchange=e=>{cfg.count=+e.target.value;state.dirty=true;};
 m.querySelector("#seed").onchange=e=>{cfg.seedHex=e.target.value.trim().toLowerCase();};
 m.querySelector("#newseed").onclick=()=>{cfg.seedHex=mulberrySeedHex();m.querySelector("#seed").value=cfg.seedHex;state.dirty=true;};
 m.querySelector("#gen").onclick=()=>{
  const seed=m.querySelector("#seed").value.trim().toLowerCase();
  const seedOk=/^[0-9a-f]{8}$/.test(seed);
  m.querySelector("#seedErr").hidden=seedOk; if(!seedOk){m.querySelector("#seed").focus();return;}
  const fams=FAMILIES.filter(f=>m.querySelector(`input[value="${f}"]`).checked);
  m.querySelector("#famErr").hidden=fams.length>0; if(!fams.length){return;}
  cfg.seedHex=seed;cfg.families=fams;
  try{state.pack=generatePack({seedHex:seed,families:fams,level:cfg.level,count:cfg.count});state.dirty=false;state.previewIdx=0;m.querySelector("#genStatus").textContent="Generated "+state.pack.cases.length+" investigations.";renderTeacherPreview(m.querySelector("#previewArea"));}
  catch(e){m.querySelector("#genStatus").innerHTML=`<span style="color:var(--error)">Generation failed (${esc(e.message)}). Nothing was exported. Try a new seed.</span>`;}
 };
 if(state.pack)renderTeacherPreview(m.querySelector("#previewArea"),m);
}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(url);a.remove();},2000);}
function ensureFresh(m,statusEl){
 if(state.dirty){if(statusEl)statusEl.textContent="Settings changed — press Generate activity first, then export.";return false;}
 if(!state.pack)return false;return true;
}
function renderTeacherPreview(area,main){
 const p=state.pack; if(!p){area.innerHTML=`<div class="card"><p>No activity yet. Choose settings above and press Generate.</p></div>`;return;}
 const dist=distOf(p);
 const omitted=FAMILIES.filter(f=>p.config.families.includes(f)&&!dist[f]);
 const c=p.cases[state.previewIdx];
 let viewsHtml="";
 area.innerHTML=`<div class="card"><h2>Preview</h2>
 <p class="stale" ${state.dirty?"":"hidden"} style="background:var(--caution);padding:8px;border-radius:8px">Settings changed — preview below is the last generated snapshot. Press Generate to update it; exports from this snapshot stay unchanged.</p>
 <p>Seed <code>${p.config.seedHex}</code> · ${p.config.level} · ${p.cases.length} investigations · digest <code>${p.digest.slice(0,12)}…</code></p>
 <p>Families: ${Object.entries(dist).map(([f,n])=>`<span class="pill">${famName(f)} ×${n}</span>`).join(" ")}${omitted.length?`<br><span class="muted">Omitted this time (5 slots, 6 topics chosen): ${omitted.map(famName).join(", ")}.</span>`:""}</p>
 <div class="row"><button class="btn" id="dl-student">Download student activity (.html)</button>
 <button class="btn secondary" id="print-ws">Print worksheet</button><button class="btn secondary" id="print-key">Print answer key</button>
 <button class="btn ghost" id="dl-recipe">Save recipe (.json)</button>
 <button class="btn ghost" id="board-btn">Board mode</button></div>
 <label style="margin-top:10px">Open recipe <input type="file" id="recipe-file" accept=".json,application/json"></label>
 <p id="expStatus" role="status" class="muted">Student HTML: self-contained, opens offline, no account. Worksheet: printable prompts. Key: separate print with/use answers.</p>
 <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="showkey" ${state.showKey?"checked":""}> Show answer key in preview</label>
 <label for="caseSel">Investigation</label><select id="caseSel">${p.cases.map((cc,i)=>`<option value="${i}" ${i===state.previewIdx?"selected":""}>${i+1}. ${famName(cc.family)} — ${esc(cc.title)}</option>`).join("")}</select>
 <div id="casePreview"></div></div>`;
 const cp=area.querySelector("#casePreview");
 const draw=()=>{
  const cc=p.cases[state.previewIdx];
  let vh="";
  if(cc.family==="PC"){vh=`<p><span class="viewtag">Chart</span></p>`+chartSVG(cc,cc.views[0],"",cc.title)+dataTable(cc,cc.views[0]);}
  else{const ov=orderedViews(cc);vh=`<div class="charts">`+ov.map((o,i)=>`<div class="chartcard"><p><span class="viewtag">${o.label}</span> ${esc(o.view.label)}</p>${chartSVG(cc,o.view,o.label,cc.title)}<p class="muted">${esc(chartTextAlt(cc,o.view))}</p></div>`).join("")+`</div>`+dataTable(cc,ov[0].view);}
  let key="";
  if(state.showKey){key=`<div class="feedback fb-help"><h3>Answer key — ${cc.id}</h3>`+cc.checks.map((ch,i)=>`<p><strong>Check ${i+1} (${ch.kind}):</strong> ${esc(displayAnswer(ch))}<br><span class="muted">${esc(ch.explanation)}</span></p>`).join("")+`</div>`;}
  cp.innerHTML=`<h3>${state.previewIdx+1}. ${famName(cc.family)} · ${cc.id}</h3><p>${esc(cc.setup)}</p><p><strong>Purpose:</strong> ${esc(purposeText(cc))}</p>${vh}${key}`;
 };
 draw();
 area.querySelector("#caseSel").onchange=e=>{state.previewIdx=+e.target.value;renderTeacherPreview(area,main);};
 area.querySelector("#showkey").onchange=e=>{state.showKey=e.target.checked;draw();};
 const st=area.querySelector("#expStatus");
 area.querySelector("#dl-student").onclick=()=>{if(!ensureFresh(main,st))return;downloadStudentHTML(p);st.textContent="Student file download started: parallax-"+p.config.seedHex+"-"+p.config.count+".html — open it in a browser, offline.";};
 area.querySelector("#print-ws").onclick=()=>{if(!ensureFresh(main,st))return;state.printMode="worksheet";render();};
 area.querySelector("#print-key").onclick=()=>{if(!ensureFresh(main,st))return;state.printMode="key";render();};
 area.querySelector("#dl-recipe").onclick=()=>{if(!ensureFresh(main,st))return;const rec=makeRecipe(p);downloadBlob(new Blob([JSON.stringify(rec,null,2)],{type:"application/json"}),`parallax-${p.config.seedHex}-${p.config.count}.parallax.json`);st.textContent="Recipe saved. Re-importing it regenerates the identical pack (after digest check).";};
 area.querySelector("#board-btn").onclick=()=>{if(!ensureFresh(main,st))return;state.showKey=false;state.view="board";state.caseIdx=state.previewIdx;render();};
 area.querySelector("#recipe-file").onchange=async e=>{
  const f=e.target.files[0]; if(!f)return;
  try{const txt=await f.text(); if(f.size>256*1024)throw new Error("Recipe too large (max 256 KiB).");
   const rec=JSON.parse(txt); importRecipe(rec); st.innerHTML=`<span style="color:var(--ok)">Recipe imported and verified. Pack regenerated identically.</span>`; state.previewIdx=0; renderTeacherPreview(area,main);
  }catch(err){st.innerHTML=`<span style="color:var(--error)">Recipe rejected — ${esc(err.message)} Your current snapshot is unchanged.</span>`;}
  e.target.value="";
 };
}
function makeRecipe(p){
 const body={kind:"parallax-recipe",schemaVersion:SCHEMA_VERSION,engineVersion:ENGINE_VERSION,contentVersion:CONTENT_VERSION,config:p.config,packDigest:p.digest};
 return {...body,recipeDigest:sha256(canonical(body))};
}
function importRecipe(rec){
 if(!rec||rec.kind!=="parallax-recipe")throw new Error("not a Parallax recipe.");
 if(rec.schemaVersion!==SCHEMA_VERSION||rec.engineVersion!==ENGINE_VERSION||rec.contentVersion!==CONTENT_VERSION)throw new Error("unsupported version — this app handles schema 1 / engine 1.0.0.");
 const body={kind:rec.kind,schemaVersion:rec.schemaVersion,engineVersion:rec.engineVersion,contentVersion:rec.contentVersion,config:rec.config,packDigest:rec.packDigest};
 if(rec.recipeDigest!==sha256(canonical(body)))throw new Error("integrity mismatch (recipe digest).");
 const pack=generatePack(rec.config);
 if(pack.digest!==rec.packDigest)throw new Error("integrity mismatch (regenerated pack differs).");
 state.pack=pack;cfg.seedHex=pack.config.seedHex;cfg.families=[...pack.config.families];cfg.level=pack.config.level;cfg.count=pack.config.count;state.dirty=false;
}
function purposeText(c){
 return {BZ:`Compare magnitudes: for comparing sizes, bars should start at zero so length is proportional to value.`,LZ:c.purpose==="compare-steepness"?"Compare steepness fairly across panels: both views need a common vertical domain.":"Inspect change between points: a clearly labelled zoom can help show small changes.",TI:"Compare average change per year: horizontal distance must represent elapsed years.",TW:"Evaluate the full observed period: match the claim's years to the view's years.",DR:c.purpose==="compare-proportions"?"Compare proportions: use events per 100 opportunities when group totals differ.":"Compare total demand: use the total count when one item is needed per event.",PC:"Separate the two meanings: percentage-point difference vs percent change relative to the start."}[c.family];
}
function displayAnswer(ch){
 if(ch.kind==="number"){const r=rat(BigInt(ch.expected.n),BigInt(ch.expected.d));return fmtAnswer(r,ch);}
 const o=ch.options.find(o=>o.id===ch.expectedId);return o?o.text:"";
}
import {fmtRat} from "./core.js";
function fmtAnswer(r,ch){return ch.round==="exact"?fmtRat(r,null):fmtRat(r,ch.round);}
function downloadStudentHTML(p){downloadStudentHTMLReal(p);}
let _mods=null;
async function loadMods(){
 if(_mods)return _mods;
 const grab=async u=>{const r=await fetch(u);return await r.text();};
 const [core,engine,charts,appjs] = await Promise.all([grab("core.js"),grab("engine.js"),grab("charts.js"),grab("app.js")]);
 _mods={core,engine,charts,appjs}; return _mods;
}
async function standaloneHTML(p,b64){
 const mods=await loadMods();
 const css=await (await fetch("styles.css")).text();
 const strip = s=>s.replace(/^import[^;]+;$/gm,"").replace(/^export\s+/gm,"").replace(/const \$=.*?querySelector\(s\);/,"const $=s=>document.querySelector(s);");
 // Assemble: core, charts (needs rat/fmtRat), engine (needs many) — engine imports named from core; charts imports from core.
 // We wrap each module body in a function scope sharing a namespace object.
 const wrap=(src)=>`{ ${src.replace(/export\s+(function|const|class|let|var)/g,"$1").replace(/export\s*\{[^}]*\};?/g,"")} }`;
 // Simpler robust approach: concatenate with a shared prelude by transforming imports to destructuring from __core etc.
 function transform(src,deps){
  let out=src;
  out=out.replace(/import\s*\{([^}]+)\}\s*from\s*"[^"]+";/g,(m,names)=>`const {${names}} = ${deps};`);
  out=out.replace(/^export\s+/gm,"");
  out=out.replace(/export\s*\{[^}]*\};?/gm,"");
  return out;
 }
 const coreBody=transform(mods.core,"{}");
 const chartsBody=transform(mods.charts,"__core");
 const engineBody=transform(mods.engine,"__core");
 let appBody=transform(mods.appjs,"__core");
 // app.js also imports from engine/charts/styles and a mid-file import of fmtRat; handle all import lines generically:
 appBody=appBody.replace(/const \{([^}]+)\} = __core;\s*const \{([^}]+)\} = __core;/g,"const {$1,$2}=__core;");
 // Provide engine/charts symbols
 appBody=`const {generatePack,distOf,FAMILIES}=__engine; const {chartSVG,dataTable,chartTextAlt}=__charts;\n`+appBody;
 appBody=appBody.replace(/const \{parseNumeric[^}]*\} = __core;/,(m)=>m); // keep core destructure (first)
 // The main app needs its DOM ids present; standalone HTML provides #app like index.
 const script=`
 const __core={}; const __charts={}; const __engine={};
 ${coreBody.replace(/^const ENGINE_VERSION.*$/m,"const ENGINE_VERSION=\"1.0.0\",CONTENT_VERSION=\"1.0.0\",SCHEMA_VERSION=1;")}
 Object.assign(__core,{gcd,rat,R,add,sub,mul,div,cmp,eqRat,serRat,parseRatStr,parseNumeric,roundTo,fmtRat,fmtSigned,RNG,fnv1a,subRNG,sha256,canonical,mulberrySeedHex,ENGINE_VERSION,CONTENT_VERSION,SCHEMA_VERSION});
 ${chartsBody}
 Object.assign(__charts,{chartSVG,dataTable,chartTextAlt,chartPoints});
 ${engineBody}
 Object.assign(__engine,{generatePack,distOf,FAMILIES,validatePackDigest});
 ${appBody}
 ;(function(){try{const raw=document.getElementById("pack").textContent;const pack=JSON.parse(raw);state.pack=pack;state.standalone=true;state.attempt=newAttempt(pack);state.view="student";render();}catch(e){document.getElementById("app").innerHTML="<main><div class=card><h1>This activity is damaged or unsupported.</h1><p>Ask your teacher for a fresh copy.</p></div></main>";}})();
 `;
 // Note: appBody references const $ etc; ensure no duplicate const from transform of app import line conflict: app.js defines const $=... removed by strip in original? keep guard:
 const safeScript=script.replace(/const \$\$?=/g,"const $=s=>document.querySelector(s); const _dup$=0; //");
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Parallax activity ${p.config.seedHex} (fictional practice)</title><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"><style>${css}</style></head><body><div id="app"></div><script type="application/json" id="pack">${esc(payloadOf(p))}</script><script>${safeScript.replace(/<\/script>/g,"<\\/script>")}<\/script></body></html>`;
}
function payloadOf(p){return canonical(p);}
async function downloadStudentHTMLReal(p){
 const payload=canonical(p);
 const b64=btoa(unescape(encodeURIComponent(payload)));
 const html=await standaloneHTML(p,b64);
 downloadBlob(new Blob([html],{type:"text/html"}),`parallax-${p.config.seedHex}-${p.config.count}-${p.digest.slice(0,8)}.html`);
}
function renderStudent(){
 header();
 const p=state.pack, att=state.attempt;
 const m=document.createElement("main");
 const c=p.cases[state.caseIdx]; const ch=c.checks[state.checkIdx];
 const key=c.id+"/"+ch.id; const st=att.checks[key];
 const total=p.cases.length*3;
 const doneCount=Object.values(att.checks).filter(x=>x.firstValid).length;
 m.innerHTML=`<div class="card"><p class="muted">Investigation ${state.caseIdx+1} of ${p.cases.length} · Check ${state.checkIdx+1} of 3 · ${esc(c.id)} · ${famName(c.family)}</p>
 <progress value="${doneCount}" max="${total}" aria-label="Checks answered"></progress>
 <h1 tabindex="-1" id="caseTitle">${esc(c.title)}</h1><p>${esc(c.setup)} <span class="pill">Fictional data</span></p>
 <p><strong>Purpose:</strong> ${esc(purposeText(c))}</p>
 <div id="chartsArea"></div>
 <details id="dataDetails"><summary>View data (table)</summary><div id="dataArea"></div></details>
 <div id="checkArea"></div><div id="fbArea" aria-live="polite"></div>
 <div class="row" style="margin-top:14px">
 <button class="btn ghost" id="prevBtn" ${state.checkIdx===0&&state.caseIdx===0?"disabled":""}>Back</button>
 <button class="btn ghost" id="skipBtn">Skip for now</button>
 <button class="btn secondary" id="hintBtn">Show hint</button>
 <button class="btn secondary" id="solBtn">Show worked explanation</button>
 <button class="btn" id="nextBtn">Next</button></div>
 <p class="muted">Hints and worked explanations count as help for the “first independent” record below — retries are never penalised.</p>
 <div id="helpArea"></div></div>`;
 app.appendChild(m);
 const ca=m.querySelector("#chartsArea");
 if(c.family==="PC"){
  ca.innerHTML=`<p><span class="viewtag">Chart</span> ${esc(c.views[0].label)}</p>`+chartSVG(c,c.views[0],"",c.title);
  m.querySelector("#dataArea").innerHTML=dataTable(c,c.views[0]);
 }else{
  const ov=orderedViews(c);
  ca.innerHTML=`<div class="charts">`+ov.map(o=>`<div class="chartcard"><p><span class="viewtag">${o.label}</span> ${esc(o.view.label)}</p>${chartSVG(c,o.view,o.label,c.title)}<p class="muted">${esc(chartTextAlt(c,o.view))}</p></div>`).join("")+`</div>`;
  m.querySelector("#dataArea").innerHTML=dataTable(c,ov[0].view);
 }
 const checkArea=m.querySelector("#checkArea"), fb=m.querySelector("#fbArea"), help=m.querySelector("#helpArea");
 let selectedRepair=null;
 function drawCheck(){
  checkArea.innerHTML=`<h2>${esc(ch.prompt)}</h2>`;
  if(ch.kind==="number"){
   checkArea.innerHTML+=`<label for="ans">Your answer (${esc(ch.unitLabel)})</label><input id="ans" inputmode="decimal" aria-describedby="ansHelp"><p id="ansHelp" class="muted">Example format: 12.5 — no commas, no % sign, a leading minus for negative.</p><div class="row"><button class="btn" id="checkBtn">Check answer</button><button class="btn ghost" id="retryBtn" hidden>Try again</button></div>`;
   const input=checkArea.querySelector("#ans");
   const submit=()=>{
    const val=parseNumeric(input.value);
    if(val===null){fb.innerHTML=`<div class="feedback fb-help" role="alert"><strong>Not counted yet.</strong> Enter a number like 12.5 or −3 (no commas, %, or spaces inside). Blank or invalid input is never marked wrong.</div>`;input.focus();return;}
    const expected=rat(BigInt(ch.expected.n),BigInt(ch.expected.d));
    const correct=ch.round==="exact"?eqRat(val,expected):eqRat(val,expected);
    recordAttempt(st,correct);
    const retryBtn=checkArea.querySelector("#retryBtn"); if(retryBtn)retryBtn.hidden=false;
    showFeedback(correct,ch,val,input);
   };
   checkArea.querySelector("#checkBtn").onclick=submit;
   input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();submit();}});
   const rb=checkArea.querySelector("#retryBtn"); if(rb)rb.onclick=()=>{input.value="";input.focus();};
  }else{
   // options; for repair also show candidate preview note
   const field=document.createElement("fieldset");field.innerHTML=`<legend>Choose one</legend>`;
   for(const o of ch.options){
    const lab=document.createElement("label");lab.className="opt";
    lab.innerHTML=`<input type="radio" name="opt" value="${esc(o.id)}"><span>${esc(o.text)}</span>`;
    lab.querySelector("input").onchange=()=>{selectedRepair=o.id;const pv=m.querySelector("#repairPreview");if(pv)pv.textContent="Candidate choice: "+o.text;};
    field.appendChild(lab);
   }
   checkArea.appendChild(field);
   if(ch.kind==="repair"){const pv=document.createElement("p");pv.id="repairPreview";pv.className="muted";pv.setAttribute("aria-live","polite");checkArea.appendChild(pv);}
   const row=document.createElement("div");row.className="row";
   row.innerHTML=`<button class="btn" id="checkBtn">Check answer</button><button class="btn ghost" id="retryBtn" hidden>Try again</button>`;
   checkArea.appendChild(row);
   row.querySelector("#checkBtn").onclick=()=>{
    const sel=checkArea.querySelector("input[name=opt]:checked");
    if(!sel){fb.innerHTML=`<div class="feedback fb-help" role="alert"><strong>Choose an option first.</strong> Nothing has been marked.</div>`;return;}
    const correct=sel.value===ch.expectedId;
    recordAttempt(st,correct);
    row.querySelector("#retryBtn").hidden=false;
    showFeedback(correct,ch,sel.value);
   };
   row.querySelector("#retryBtn").onclick=()=>{checkArea.querySelectorAll("input[name=opt]").forEach(r=>r.checked=false);fb.innerHTML="";};
  }
 }
 function recordAttempt(stx,correct){
   const assisted=stx.hintViewed||stx.solutionViewed;
   if(!stx.firstValid)stx.firstValid={outcome:correct?"correct":"incorrect",assisted};
   if(stx.attempts<99)stx.attempts++;
   if(correct)stx.everCorrect=true;
 }
 function showFeedback(correct,ch,answerVal,inputEl){
   let hyp="";
   if(!correct){
     let hypId="";
     if(ch.kind==="number"&&ch.hypothesis){const expected=rat(BigInt(ch.expected.n),BigInt(ch.expected.d));const parsed=answerVal;if(parsed&&eqRat(parsed,rat(BigInt(ch.hypothesis.rat.n),BigInt(ch.hypothesis.rat.d))))hypId=ch.hypothesis.text;}
     if(ch.kind!=="number"){const o=ch.options.find(o=>o.id===answerVal);if(o&&o.hypothesis)hypId=hypFor(o.hypothesis);}
     hyp=hypId?`<p><em>${esc(hypId)}</em></p>`:"";
   }
   fb.innerHTML=`<div class="feedback ${correct?"fb-ok":"fb-no"}" role="status"><h3 tabindex="-1" id="fbHead">${correct?"Correct — evidence checks out.":"Not yet — check the evidence below."}</h3>
   <p>${esc(ch.explanation)}</p>${hyp}${correct?"":`<p class="muted">You can try again, use a hint, or show the worked explanation. First-attempt records stay as they were.</p>`}</div>`;
   const h=fb.querySelector("#fbHead"); if(h)h.focus({preventScroll:false});
   saveAttemptLocal();
 }
 function hypFor(id){return { "H-BZ01":"You might be comparing the length above the cropped axis rather than the values. Where does that axis begin?","H-LZ01":"A line shows changes between points. Are any observations different in the other view?","H-LZ02":"Could the vertical span account for the changed appearance?","H-TI01":"A bigger increase may cover more years. How many years are in each interval?","H-TW01":"Which years are included in this view, and which years does the claim mention?","H-DR01":"The groups have different totals. What does each count represent out of its total?","H-DR02":"This question asks for a total (one item per event), not a proportion. Which raw count is greater?","H-PC01":"You may have swapped the two units. Keep percentage points (the subtraction) separate from percent relative to the start.","H-PC02":"The question asks for the difference between two percentages, in percentage points."}[id]||"";}
 drawCheck();
 m.querySelector("#hintBtn").onclick=()=>{st.hintViewed=true;help.innerHTML=`<div class="feedback fb-help"><strong>Hint (counts as help for first-attempt record):</strong> ${esc(ch.hint||"Re-read the purpose and the axis labels, then check the table values.")}</div>`;saveAttemptLocal();};
 m.querySelector("#solBtn").onclick=()=>{st.solutionViewed=true;help.innerHTML=`<div class="feedback fb-help"><strong>Worked explanation (counts as help; a later correct answer shows supported practice, not independent):</strong> ${esc(ch.explanation)}</div>`;saveAttemptLocal();};
 const goNext=()=>{
  if(state.checkIdx<2){state.checkIdx++;}
  else if(state.caseIdx<p.cases.length-1){state.caseIdx++;state.checkIdx=0;}
  else{state.view="summary";render();return;}
  renderStudent();
 };
 m.querySelector("#nextBtn").onclick=goNext;
 m.querySelector("#prevBtn").onclick=()=>{if(state.checkIdx>0)state.checkIdx--;else if(state.caseIdx>0){state.caseIdx--;state.checkIdx=2;}renderStudent();};
 m.querySelector("#skipBtn").onclick=()=>{st.skipped=true;saveAttemptLocal();goNext();};
 const t=m.querySelector("#caseTitle"); if(t)t.focus();
}
function saveAttemptLocal(){
 try{if(state.standalone)return;localStorage.setItem("purysho.parallax.v1.attempt",JSON.stringify({schemaVersion:1,packDigest:state.pack.digest,checks:state.attempt.checks}));}catch(e){}
}
function renderSummary(){
 header();
 const p=state.pack,att=state.attempt;
 const counts={independent:0,resolved:0,unresolved:0,revealed:0,unattempted:0,skipped:0};
 const byFam={};
 for(const c of p.cases){byFam[c.family]=byFam[c.family]||{ind:0,total:0,res:0};
  for(const ch of c.checks){const s=att.checks[c.id+"/"+ch.id];byFam[c.family].total++;
   if(s.firstValid&&s.firstValid.outcome==="correct"&&!s.firstValid.assisted){counts.independent++;byFam[c.family].ind++;}
   else if(s.everCorrect){counts.resolved++;byFam[c.family].res++;}
   else if(s.solutionViewed){counts.revealed++;}
   else if(s.firstValid){counts.unresolved++;}
   else{counts.unattempted++;if(s.skipped)counts.skipped++;}
  }}
 const total=p.cases.length*3;
 const m=document.createElement("main");
 m.innerHTML=`<div class="card"><h1 tabindex="-1">Summary</h1>
 <p>First independent correct: <strong>${counts.independent} of ${total} checks</strong></p>
 <p>Resolved after help or retry: ${counts.resolved} · Attempted but unresolved: ${counts.unresolved} · Revealed without correct answer: ${counts.revealed} · Not attempted: ${counts.unattempted}${counts.skipped?` (including ${counts.skipped} skipped)`:""}</p>
 <table><caption>By family (n/N independently correct; no mastery label)</caption><thead><tr><th>Family</th><th>First independent</th><th>Resolved after help</th></tr></thead><tbody>
 ${Object.entries(byFam).map(([f,v])=>`<tr><th scope="row">${esc(famName(f))}</th><td>${v.ind}/${v.total}</td><td>${v.res}/${v.total}</td></tr>`).join("")}</tbody></table>
 <p class="muted">Optional reflection (unscored, not saved): What would you ask before drawing a conclusion from a similar chart — units, axis, denominator, period, purpose, underlying data?</p>
 <div class="row"><button class="btn" id="again">Try another set (new seed)</button><button class="btn secondary" id="review">Review answers</button><button class="btn ghost" id="restart">Restart this set</button>${state.standalone?"":`<button class="btn ghost" id="homeBtn">Return home</button>`}</div>
 <p id="sumMsg" role="status"></p></div>`;
 app.appendChild(m);
 m.querySelector("#again").onclick=()=>{cfg.seedHex=mulberrySeedHex();state.pack=generatePack({seedHex:cfg.seedHex,families:p.config.families,level:p.config.level,count:p.config.count});state.attempt=newAttempt(state.pack);state.caseIdx=0;state.checkIdx=0;state.view="student";render();};
 m.querySelector("#review").onclick=()=>{state.caseIdx=0;state.checkIdx=0;state.view="student";render();};
 m.querySelector("#restart").onclick=()=>{if(confirm("Restart this set? Current progress in this browser will be cleared. The activity file itself is unchanged.")){state.attempt=newAttempt(state.pack);state.caseIdx=0;state.checkIdx=0;state.view="student";render();}};
 const hb=m.querySelector("#homeBtn"); if(hb)hb.onclick=()=>{state.view="home";render();};
}
function renderBoard(){
 const p=state.pack; if(!p){state.view="home";render();return;}
 const c=p.cases[state.caseIdx];
 header();
 const mm=document.createElement("main");
 const ov=c.family==="PC"?[{view:c.views[0],label:"Chart"}]:orderedViews(c);
 mm.innerHTML=`<div class="card"><p class="muted">Board mode · Investigation ${state.caseIdx+1} of ${p.cases.length} · Answer ${state.showKey?"shown":"hidden"}</p>
 <h1 tabindex="-1">${esc(c.title)}</h1><p>${esc(c.setup)}</p><p><strong>Purpose:</strong> ${esc(purposeText(c))}</p>
 <div class="charts">${ov.map(o=>`<div class="chartcard"><p><span class="viewtag">${o.label}</span> ${esc(o.view.label)}</p>${chartSVG(c,o.view,o.label,c.title)}<p class="muted">${esc(chartTextAlt(c,o.view))}</p></div>`).join("")}</div>
 ${dataTable(c,ov[0].view)}
 ${state.showKey?`<div class="feedback fb-help"><h2>Answer</h2>`+c.checks.map((ch,i)=>`<p><strong>Check ${i+1}:</strong> ${esc(displayAnswer(ch))}<br><span>${esc(ch.explanation)}</span></p>`).join("")+`</div>`:""}
 <div class="row"><button class="btn ghost" id="bprev">Previous</button><button class="btn" id="bnext">Next</button><button class="btn secondary" id="breveal">${state.showKey?"Hide answer":"Reveal answer"}</button><button class="btn ghost" id="bexit">Exit board mode</button></div></div>`;
 const wasBoard=document.body.classList.contains("board");document.body.classList.add("board");
 app.appendChild(mm);
 const clean=()=>document.body.classList.remove("board");
 mm.querySelector("#bnext").onclick=()=>{if(state.caseIdx<p.cases.length-1){state.caseIdx++;state.showKey=false;renderBoard();}};
 mm.querySelector("#bprev").onclick=()=>{if(state.caseIdx>0){state.caseIdx--;state.showKey=false;renderBoard();}};
 mm.querySelector("#breveal").onclick=()=>{state.showKey=!state.showKey;renderBoard();};
 mm.querySelector("#bexit").onclick=()=>{clean();state.view="teacher";render();};
}
function renderPrint(){
 const p=state.pack; const mode=state.printMode;
 header();
 const m=document.createElement("main");m.className="printsheet";
 const back=document.createElement("div");back.className="noprint row";
 back.innerHTML=`<button class="btn" id="doPrint">Print / save as PDF</button><button class="btn ghost" id="backBtn">Back (no answers added)</button>`;
 m.appendChild(back);
 const title=document.createElement("h1");title.textContent=mode==="key"?"Parallax — Teacher answer key":"Parallax — Worksheet (fictional data)";
 m.appendChild(title);
 const sub=document.createElement("p");sub.textContent=`Seed ${p.config.seedHex} · digest ${p.digest.slice(0,12)} · ${mode==="key"?"Separate key — do not hand to students with answers visible.":"Write your answers in the spaces. Check the numbers, not just the picture."}`;
 m.appendChild(sub);
 p.cases.forEach((c,i)=>{
  const sec=document.createElement("section");sec.className="card";
  sec.innerHTML=`<h2>${i+1}. ${esc(c.title)} <span class="muted">(${esc(c.id)})</span></h2><p>${esc(c.setup)}</p><p><strong>Purpose:</strong> ${esc(purposeText(c))}</p>`;
  if(c.family==="PC"){sec.innerHTML+=chartSVG(c,c.views[0],"",c.title)+dataTable(c,c.views[0]);}
  else{const ov=orderedViews(c);sec.insertAdjacentHTML("beforeend",`<div class="charts">`+ov.map(o=>`<div class="chartcard"><p><span class="viewtag">${o.label}</span> ${esc(o.view.label)}</p>${chartSVG(c,o.view,o.label,c.title)}</div>`).join("")+`</div>`+dataTable(c,ov[0].view));}
  c.checks.forEach((ch,ci)=>{
   const d=document.createElement("div");d.className="prompt";
   if(mode==="key"){
    d.innerHTML=`<h3>Check ${ci+1} — ${esc(ch.prompt)}</h3><p><strong>Answer:</strong> ${esc(displayAnswer(ch))}</p><p>${esc(ch.explanation)}</p>`;
   }else{
    d.innerHTML=`<h3>Check ${ci+1} — ${esc(ch.prompt)}</h3>`;
    if(ch.kind==="number"){d.innerHTML+=`<p>Answer (${esc(ch.unitLabel)}): <span style="display:inline-block;border-bottom:2px solid #000;min-width:180px">&nbsp;</span></p><div style="border:1px solid #999;height:56px;margin:6px 0"></div>`;}
    else{for(const o of ch.options){d.innerHTML+=`<p>☐ ${esc(o.text)}</p>`;}}
   }
   sec.appendChild(d);
  });
  if(i<p.cases.length-1){const pb=document.createElement("div");pb.className="pagebreak";sec.appendChild(pb);}
  m.appendChild(sec);
 });
 app.appendChild(m);
 back.querySelector("#doPrint").onclick=()=>window.print();
 back.querySelector("#backBtn").onclick=()=>{state.printMode=null;state.view="teacher";render();};
}
// Boot: standalone?
(function boot(){
 const packEl=document.getElementById("pack");
 if(packEl){
   try{const payload=JSON.parse(packEl.textContent);state.pack=payload;state.standalone=true;state.attempt=newAttempt(payload);state.view="student";}
   catch(e){state.view="home";}
 }else{
   // hosted: try restore attempt only (pack regenerated from saved recipe? keep simple: fresh)
   state.view="home";
   const saved=state.pack;
 }
 render();
})();
