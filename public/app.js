// Frontend JDO Lead-opvolger: praat alleen met de eigen server (/api), nooit direct met de database of de AI.
(() => {
const ST = {nieuw:"Nieuw",benaderd:"Benaderd",interesse:"Interesse",vraag:"Heeft een vraag",later:"Later opnieuw",geen:"Geen interesse",afgemeld:"Afgemeld (niet meer benaderen)",handmatig:"Handmatig beoordelen"};
const COL = {nieuw:"var(--line)",benaderd:"var(--mute)",interesse:"var(--ok)",vraag:"var(--warn)",later:"#c9a04a",geen:"var(--acc)",afgemeld:"#7a0016",handmatig:"#ff6f86"};
const MAXMSG = 1000;
const SAMPLE = `Sanne de Vries;+31612345001;Make-up;2025-03
Yara Bakker;+31612345002;Hairstyling;2025-01
Fatima El Amrani;+31612345003;Make-up & Hair;2024-11
Lisa Jansen;+31612345004;Make-up;2025-06
Noa Visser;0612345005;Private Class;2025-02
Amira Yilmaz;+31612345006;Make-up;2024-09
Eva Smit;+31612345007;Hairstyling;2025-04
Mila de Boer;+31612345008;Onbekend;2024-12
<b>Test</b>;12;Make-up;2025-01
Julia Mulder;+31612345001;Make-up;2025-05`;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dt = x => new Date(x).toLocaleString("nl-NL",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const mask = t => String(t||"").replace(/\d(?=\d{2})/g,"•");
let token = sessionStorage.getItem("jdo_token") || "", leads = [], logs = [], sel = null, draft = null;

async function api(path, body){
  const r = await fetch("/api/"+path, {method: body ? "POST" : "GET", headers: {"content-type":"application/json", authorization: "Bearer "+token}, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(()=>({}));
  if (r.status === 401 && path !== "login") { token = ""; sessionStorage.removeItem("jdo_token"); route(); }
  if (!r.ok) throw new Error(j.error || "Er ging iets mis.");
  return j;
}

/* routing + login */
function route(){
  const loggedIn = !!token;
  $("#v-login").hidden = loggedIn; $("#logout").hidden = !loggedIn;
  document.querySelector("nav").querySelectorAll("a").forEach(a => a.hidden = !loggedIn);
  const v = !loggedIn ? "" : ["#import","#log"].includes(location.hash) ? location.hash.slice(1) : "overzicht";
  for (const k of ["overzicht","import","log"]) { $("#v-"+k).hidden = k!==v; const a=$("#n-"+k); if(k===v) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); }
  if (loggedIn && v === "log") loadLog();
}
addEventListener("hashchange", route);
$("#lf").addEventListener("submit", async e => {
  e.preventDefault(); $("#lbtn").disabled = true; $("#lmsg").textContent = "";
  try { const r = await api("login", {wachtwoord: $("#pw").value}); token = r.token; sessionStorage.setItem("jdo_token", token); $("#pw").value=""; route(); load(); }
  catch(err){ $("#lmsg").textContent = err.message; }
  finally { $("#lbtn").disabled = false; }
});
$("#demo").addEventListener("click", async () => {
  try { const r = await api("demo", {}); token = r.token; sessionStorage.setItem("jdo_token", token); route(); load(); }
  catch(err){ $("#lmsg").textContent = err.message; }
});
$("#logout").addEventListener("click", () => { token=""; sessionStorage.removeItem("jdo_token"); leads=[]; route(); });

/* data */
async function load(){
  try { leads = await api("leads"); $("#gmsg").textContent=""; renderAll(); }
  catch(e){ if (token) $("#gmsg").textContent = e.message; }
}
async function loadLog(){
  try { logs = await api("seclog"); } catch(e){ logs = []; }
  $("#ltab").innerHTML = logs.length ? logs.map(x=>`<tr><td>${esc(dt(x.at))}</td><td><span class="tag s-geen">${esc(x.soort)}</span></td><td>${esc(x.invoer)}</td></tr>`).join("") : '<tr><td colspan="3" class="mute">Nog niets geblokkeerd.</td></tr>';
}

/* render */
function renderAll(){ renderStats(); renderFilters(); renderList(); renderBatches(); if(sel) renderDetail(); }
function renderStats(){
  const c=k=>leads.filter(l=>l.status===k).length;
  const reacted=leads.filter(l=>["interesse","vraag","later","geen","afgemeld","handmatig"].includes(l.status)).length;
  const s=[[leads.length,"leads in het systeem"],[leads.length-c("nieuw"),"benaderd"],[reacted,"hebben gereageerd"],[c("interesse")+c("vraag"),"warme leads voor een adviseur"],[c("afgemeld"),"afgemeld (AVG)"]];
  $("#stats").innerHTML=s.map(([b,t])=>`<div><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join("");
}
function renderFilters(){
  const fs=$("#fstatus"), fb=$("#fbatch"), vs=fs.value, vb=fb.value;
  fs.innerHTML='<option value="">Alle statussen</option>'+Object.entries(ST).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join("");
  const bs=[...new Set(leads.map(l=>l.batch))].sort((a,b)=>a-b);
  fb.innerHTML='<option value="">Alle batches</option>'+bs.map(b=>`<option value="${esc(b)}">Batch ${esc(b)}</option>`).join("");
  fs.value=vs; fb.value=vb;
}
function renderList(){
  const q=$("#zoek").value.trim().toLowerCase(), fs=$("#fstatus").value, fb=$("#fbatch").value;
  const rows=leads.filter(l=>(!q||String(l.naam).toLowerCase().includes(q))&&(!fs||l.status===fs)&&(!fb||String(l.batch)===fb));
  if(!rows.length){ $("#list").innerHTML=`<p class="mute" style="padding:16px 0">${leads.length?"Geen leads voor dit filter.":"Nog geen leads. Importeer ze via Leads importeren."}</p>`; return; }
  $("#list").innerHTML=rows.slice(0,300).map(l=>`<button class="lead" role="option" data-id="${esc(l.id)}" aria-selected="${l.id===sel}"><b>${esc(l.naam)}</b><span class="tag s-${esc(l.status)}">${esc(ST[l.status]||l.status)}</span><span>${esc(l.interesse)} · batch ${esc(l.batch)}</span><span>${esc(dt(l.updated_at))}</span></button>`).join("");
}
$("#list").addEventListener("click",e=>{const b=e.target.closest(".lead"); if(!b) return; sel=b.dataset.id; renderList(); renderDetail();});
$("#zoek").addEventListener("input",renderList); $("#fstatus").addEventListener("change",renderList); $("#fbatch").addEventListener("change",renderList);

function renderBatches(){
  const bs=[...new Set(leads.map(l=>l.batch))].sort((a,b)=>a-b);
  if(!bs.length){ $("#btab").innerHTML='<tr><td colspan="4" class="mute">Nog geen batches.</td></tr>'; return; }
  $("#btab").innerHTML=bs.map(b=>{
    const ls=leads.filter(l=>l.batch===b), n=ls.length;
    const segs=Object.keys(ST).map(k=>[k,ls.filter(l=>l.status===k).length]).filter(x=>x[1]);
    const nieuw=ls.filter(l=>l.status==="nieuw").length;
    return `<tr><td>Batch ${esc(b)}</td><td>${n}</td><td><div class="bar">${segs.map(([k,c])=>`<i style="width:${c/n*100}%;background:${COL[k]}"></i>`).join("")}</div><span class="small mute">${esc(segs.map(([k,c])=>ST[k]+" "+c).join(" · "))}</span></td>
      <td><div class="row" style="margin:0"><button class="ghost" data-open="${b}">Openingsbericht met AI</button>${nieuw?`<button data-send="${b}">Markeer ${nieuw} als benaderd</button>`:""}</div></td></tr>`;
  }).join("");
}
$("#btab").addEventListener("click",async e=>{
  const o=e.target.closest("[data-open]"), s=e.target.closest("[data-send]"), box=$("#opening");
  if(o){ o.disabled=true; box.innerHTML='<p class="mute">AI schrijft de openingsberichten…</p>';
    try{ const r=await api(`batches/${o.dataset.open}/opening`,{});
      box.innerHTML=`<h3 style="font-size:18px;margin-top:16px">Openingsberichten batch ${esc(o.dataset.open)}</h3><p class="small mute">Controleer de tekst voordat je verstuurt.</p>`+r.berichten.map(m=>`<p class="small" style="margin:12px 0 0"><b>${esc(m.interesse)}</b></p><pre class="msg">${esc(m.bericht)}</pre>`).join("");
    }catch(err){ box.innerHTML=`<p class="err">${esc(err.message)}</p>`; } finally{ o.disabled=false; } }
  if(s){ s.disabled=true; try{ await api(`batches/${s.dataset.send}/benaderd`,{}); await load(); }catch(err){ $("#gmsg").textContent=err.message; } }
});

/* detail */
function renderDetail(){
  const l=leads.find(x=>x.id===sel), d=$("#detail");
  if(!l){ d.innerHTML='<p class="mute">Kies links een lead.</p>'; return; }
  const af=l.status==="afgemeld";
  d.innerHTML=`<h2>${esc(l.naam)}</h2><span class="tag s-${esc(l.status)}">${esc(ST[l.status]||l.status)}</span>
  <dl><dt>Telefoon</dt><dd>${esc(af?mask(l.telefoon):l.telefoon)}</dd><dt>Interesse</dt><dd>${esc(l.interesse)}</dd><dt>Laatste contact</dt><dd>${esc(l.laatste||"onbekend")}</dd><dt>Batch</dt><dd>${esc(l.batch)}</dd></dl>
  ${af?`<p class="err">Deze lead heeft zich afgemeld. Niet meer benaderen.</p>`:`
  <h3>Antwoord van de lead</h3>
  <label class="small mute" for="reply">Plak hier het WhatsApp-bericht (max. ${MAXMSG} tekens)</label>
  <textarea id="reply" rows="4" maxlength="5000"></textarea>
  <div class="small mute" id="rcnt">0 / ${MAXMSG}</div>
  <div class="row"><button id="ana">Analyseer met AI</button></div>
  <p class="small" id="amsg" role="status"></p><div id="res"></div>`}
  <h3>Geschiedenis</h3>
  ${(l.historie||[]).slice().reverse().map(h=>`<div class="hist"><span class="mute">${esc(dt(h.at))}</span> · ${esc(h.wat)}${h.bericht?`<br><i>"${esc(h.bericht)}"</i>`:""}</div>`).join("")||'<p class="mute small">Nog niets.</p>'}`;
  if(!af){
    const ta=$("#reply"); ta.addEventListener("input",()=>{const n=ta.value.length; $("#rcnt").textContent=`${n} / ${MAXMSG}`; $("#rcnt").className="small "+(n>MAXMSG?"err":"mute");});
    $("#ana").addEventListener("click",()=>analyse(l));
    if(draft&&draft.id===l.id) showResult(l,draft);
  }
}
async function analyse(l){
  const t=$("#reply").value.trim(), m=$("#amsg"), btn=$("#ana");
  btn.disabled=true; m.className="small mute"; m.textContent="AI leest het bericht…";
  try{
    const r=await api(`leads/${l.id}/analyse`,{bericht:t});
    draft={id:l.id, bericht:t, ...r};
    m.className="small "+(r.handmatig?"err":"mute"); m.textContent=r.handmatig?r.melding:"";
    showResult(l,draft);
  }catch(err){ m.className="small err"; m.textContent=err.message; }
  finally{ btn.disabled=false; }
}
function showResult(l,r){
  const box=$("#res"); if(!box) return;
  $("#reply").value=r.bericht;
  const pick=r.handmatig?"handmatig":r.categorie;
  const opts=Object.entries(ST).filter(([k])=>k!=="nieuw"&&k!=="benaderd").map(([k,v])=>`<option value="${k}" ${k===pick?"selected":""}>${esc(v)}</option>`).join("");
  box.innerHTML=`${r.handmatig?'<div class="ai"><b>Niet door AI beoordeeld</b><p class="small" style="margin:4px 0">Kies zelf de status en schrijf zelf een antwoord.</p></div>':`
    <div class="ai"><b>AI: ${esc(ST[r.categorie])}</b> <span class="small mute">(zekerheid ${esc(r.zekerheid)})</span>
    <p style="margin:6px 0">${esc(r.samenvatting)}</p><p class="small" style="margin:0"><b>Volgende stap:</b> ${esc(r.volgendeStap)}</p></div>`}
    <label class="small mute" for="cat">Status (jij beslist)</label><select id="cat">${opts}</select>
    <label class="small mute" for="concept" style="display:block;margin-top:8px">Antwoord aan de lead (pas aan waar nodig)</label>
    <textarea id="concept" rows="5" maxlength="1000">${esc(r.handmatig?"":r.concept)}</textarea>
    <div class="row"><button id="ok">Goedkeuren en opslaan</button><button class="ghost" id="cp" type="button">Kopieer antwoord</button></div>
    <p class="small" id="smsg" role="status"></p>`;
  $("#ok").addEventListener("click",async()=>{
    $("#ok").disabled=true;
    try{ await api(`leads/${l.id}/goedkeuren`,{status:$("#cat").value, bericht:r.bericht, antwoord:$("#concept").value, aiCategorie:r.handmatig?null:r.categorie});
      draft=null; await load(); $("#smsg") && ($("#smsg").textContent="Opgeslagen.");
    }catch(err){ $("#smsg").className="small err"; $("#smsg").textContent=err.message; $("#ok").disabled=false; }
  });
  $("#cp").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#concept").value); $("#smsg").className="small ok"; $("#smsg").textContent="Gekopieerd. Plak het in WhatsApp Business.";}catch(e){$("#smsg").textContent="Kopiëren lukte niet, selecteer de tekst zelf.";}});
}

/* import */
$("#sample").addEventListener("click",()=>{$("#csv").value=SAMPLE;});
$("#doimp").addEventListener("click",async()=>{
  const m=$("#imsg"); $("#doimp").disabled=true; m.className="small mute"; m.textContent="Bezig…";
  try{ const r=await api("import",{csv:$("#csv").value});
    m.className="small "+(r.overgeslagen.length?"err":"ok");
    m.textContent=`${r.geimporteerd} leads geïmporteerd.`+(r.overgeslagen.length?` ${r.overgeslagen.length} overgeslagen: ${r.overgeslagen.join("; ")}.`:"");
    if(r.geimporteerd) $("#csv").value=""; await load();
  }catch(err){ m.className="small err"; m.textContent=err.message; }
  finally{ $("#doimp").disabled=false; }
});

route(); if(token) load();
})();
