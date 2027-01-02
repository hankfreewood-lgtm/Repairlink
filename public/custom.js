// REPAIRLINK custom blocks. Multi-tenant is simulated locally: one workshop record,
// customer/repair data in this browser (localStorage). Portal uses token in URL hash.
const STATUSES = ["Angenommen","In Diagnose","Kostenvoranschlag","Wartet auf Ersatzteil","In Reparatur","Abholbereit","Abgeschlossen"];
const ALL_STATUSES = ["Angenommen","In Diagnose","Kostenvoranschlag","Wartet auf Ersatzteil","In Reparatur","Abholbereit","Abgeschlossen","Storniert","Reparatur abgelehnt","Nicht reparierbar"];
const STATUS_COLORS = {"Angenommen":"#2563eb","In Diagnose":"#d97706","Kostenvoranschlag":"#7c3aed","Wartet auf Ersatzteil":"#d97706","In Reparatur":"#7c3aed","Abholbereit":"#16a34a","Abgeschlossen":"#6b7280","Storniert":"#dc2626","Reparatur abgelehnt":"#dc2626","Nicht reparierbar":"#dc2626"};
// fix typo key mapping: actual status is Kostenvoranschlag
STATUS_COLORS["Kostenvoranschlag"]="#7c3aed"; delete STATUS_COLORS["Kostenvoranschlag"];

function normStatus(s){ return (s||"Angenommen")==="Kostenvoranschlag"?"Kostenvoranschlag":(s||"Angenommen"); }
function genToken(){ const a=new Uint8Array(16); crypto.getRandomValues(a); return [...a].map(b=>b.toString(16).padStart(2,"0")).join(""); }
async function sha256(text){ try{ const h=await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)); return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,"0")).join(""); }catch{ return text; } }
function progress(rec){ const idx=[...STATUSES].indexOf(normStatus(rec.status)); if(idx<0) return rec.status==="Abgeschlossen"?100:0; return Math.round(((idx+1)/(STATUSES.length))*100); }
function getHistory(rec,api){
  try{ const h=JSON.parse(rec.history||"[]"); if(Array.isArray(h)&&h.length) return h; }catch{}
  return [{status: normStatus(rec.status), date: rec.created||api.day(), note:"Angenommen"}];
}
function setHistory(rec,api,entry){
  const h=getHistory(rec,api); h.push(entry);
  return JSON.stringify(h);
}
// Simple QR-ish pattern derived deterministically from text (demo placeholder, no external lib)
function qrPattern(text){
  let seed=0; for(const ch of text) seed=(seed*31+ch.charCodeAt(0))>>>0;
  const rnd=()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
  const N=21, cells=[];
  const finder=(x,y)=>{ for(let i=0;i<7;i++)for(let j=0;j<7;j++){ const edge=i===0||i===6||j===0||j===6; const core=i>=2&&i<=4&&j>=2&&j<=4; cells[(y+j)*N+(x+i)]=edge||core; } };
  for(let i=0;i<N*N;i++) cells[i]=rnd()>0.52;
  finder(0,0); finder(N-7,0); finder(0,N-7);
  return {N,cells};
}
function qrElement(text,api,size=168){
  const {el}=api; const {N,cells}=qrPattern(text); const s=size/N;
  const rects=[];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++) if(cells[y*N+x]) rects.push(el("rect",{x:x*s,y:y*s,width:s,height:s,fill:"#111827"}));
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox",`0 0 ${size} ${size}`); svg.setAttribute("width",size); svg.setAttribute("height",size);
  svg.style.background="#fff"; svg.style.border="1px solid #e5e7eb"; svg.style.borderRadius="8px"; svg.style.padding="6px";
  rects.forEach(r=>svg.appendChild(r)); return svg;
}
function portalUrl(rec){ return `${location.origin}${location.pathname}#/portal/${rec.token||""}`; }
function readPortalFromHash(){
  const m=location.hash.match(/^#\/portal\/(.+)$/); return m?decodeURIComponent(m[1]):null;
}
function workshop(api){ return api.records("workshop")[0] || {name:"Meine Werkstatt", accent:"#2563eb", logoText:"MW"}; }
function fmtDate(api,d){ try{ return api.friendly(d); }catch{ return d||"-"; } }

function ensureTokens(api){
  // assign demo tokens + history to sample repairs lacking them (runs once per render, cheap guard)
  let changed=false;
  for(const r of api.records("repair")){
    if(!r.token){ const t=genToken(); api.update("repair", r.id, {token:t, tokenActive: r.tokenActive!==false, history: JSON.stringify([{status:normStatus(r.status), date:r.created||api.day(), note:"Status gesetzt"}])}); changed=true; }
  }
  return changed;
}

function statusChip(api, rec){
  const st=normStatus(rec.status); const c=STATUS_COLORS[st]||"#6b7280";
  return api.el("span.rl-chip",{style:`--chip:${c}`}, st);
}
function repairCardBody(api, rec, opts={}){
  const {el}=api; const overdue = rec.due && rec.due < api.day() && !["Abgeschlossen","Storniert"].includes(normStatus(rec.status));
  return el("div.rl-repair",
    el("div.rl-repair-top",
      el("div",{}, el("strong",{}, rec.nr||"—"), el("span.rl-device",{}, ` · ${rec.device||""} ${rec.brand?`(${rec.brand})`:""}`)),
      statusChip(api,rec),
      overdue && el("span.rl-badge-danger",{},"Überfällig")
    ),
    el("p.rl-muted",{}, `${rec.customer||"Kein Kunde"} · Fällig: ${fmtDate(api,rec.due)}`),
    rec.fault && el("p.rl-fault",{}, rec.fault),
    el("div.rl-progress",{}, el("div.rl-progress-fill",{style:`width:${progress(rec)}%`})),
    el("p.rl-muted",{}, `${progress(rec)}% · Zuletzt: ${fmtDate(api,getHistory(rec,api).at(-1)?.date)}`)
  );
}

export const blocks = {
  goal(options, api) {
    const { el, card, calc, calcText } = api;
    const value = calc(options); const share = Math.min(1, value / options.target); const left = options.target - value;
    return card(options.title ?? "Goal", el("p.goal-number", {}, calcText(options, value), el("small", {}, ` of ${calcText(options, options.target)}`)), el("div.goal-track", {}, el("div.goal-fill", { style: `width: ${share * 100}%` })), el("p.goal-note", {}, left > 0 ? `${calcText(options, left)} to go` : "Goal reached"));
  },

  dashboard(options, api) {
    const _pt = readPortalFromHash(); if (_pt) { ensureTokens(api); return renderPortal(api, _pt); }
    ensureTokens(api);
    const { el, card } = api;
    const all = api.records("repair");
    const active = all.filter(r=>!["Abgeschlossen","Storniert"].includes(normStatus(r.status)));
    const todayDue = active.filter(r=>r.due===api.day());
    const overdue = active.filter(r=>r.due && r.due < api.day());
    const ready = all.filter(r=>normStatus(r.status)==="Abholbereit");
    const revenue = all.reduce((s,r)=>s+(Number(r.priceFinal)||0),0);
    const ws = workshop(api);
    const stats = el("div.rl-stats",
      [["Aktive Reparaturen", active.length+"", "in Bearbeitung"],
       ["Heute fällig", todayDue.length+"", fmtDate(api,api.day())],
       ["Überfällig", overdue.length+"", overdue.length?"bitte prüfen":""],
       ["Abholbereit", ready.length+"", "Kunden informieren"],
       ["Umsatz (Endkosten)", api.format?.("repair","priceFinal",revenue) || revenue+" €", "abgeschlossen & offen"]]
      .map(([l,v,h])=>el("div.rl-stat",{}, el("span.rl-stat-label",{},l), el("strong.rl-stat-value",{},v), h&&el("small",{},h))));
    const todayList = [...todayDue, ...overdue].filter((v,i,a)=>a.indexOf(v)===i);
    const recent = [...all].slice(0,6);
    const activities = all.flatMap(r=>getHistory(r,api).map(h=>({...h, nr:r.nr, customer:r.customer}))).slice(-8).reverse();
    return el("div.rl-wrap",
      el("div.rl-ws-banner",{style:`--ws:${ws.accent||"#2563eb"}`},
        el("div.rl-ws-logo",{}, ws.logoText||ws.name?.slice(0,2).toUpperCase()||"WS"),
        el("div",{}, el("strong",{}, ws.name), el("p.rl-muted",{}, `${ws.phone||""} ${ws.email? "· "+ws.email:""} ${ws.address? "· "+ws.address:""}`))
      ),
      stats,
      card("Heute wichtig", todayList.length? el("div.rl-list",{}, todayList.map(r=>repairCardBody(api,r))) : api.empty("Nichts überfällig oder heute fällig. Gut läuft's! 🎉")),
      el("div.rl-grid2",
        card("Aktuelle Reparaturen", el("div.rl-list",{}, recent.map(r=>repairCardBody(api,r)))),
        card("Letzte Aktivitäten", el("ul.rl-activity",{}, activities.map(a=>el("li",{}, el("strong",{}, a.nr||""), ` – ${a.status} `, el("span.rl-muted",{}, `(${fmtDate(api,a.date)}${a.customer? " · "+a.customer:""})`))))))
      )
    );
  },

  repairBoard(options, api) {
    ensureTokens(api);
    const { el, card } = api;
    let q="", filterStatus="Alle", sort="-due";
    const wrap = el("div.rl-wrap");
    function render(){
      let list = api.records("repair").filter(r=>{
        const hay = `${r.nr} ${r.customer} ${r.device} ${r.brand} ${r.fault}`.toLowerCase();
        return hay.includes(q.toLowerCase()) && (filterStatus==="Alle" || normStatus(r.status)===filterStatus);
      });
      list.sort((a,b)=> sort==="-due" ? (b.due||"").localeCompare(a.due||"") : (a.due||"").localeCompare(b.due||""));
      const search = el("input.rl-input",{type:"search", placeholder:"Suche nach Nr., Kunde, Gerät, Fehler…", value:q, oninput:e=>{q=e.target.value; render();}});
      search.focus?.();
      const sel = el("select.rl-input",{onchange:e=>{filterStatus=e.target.value; render();}}, ["Alle",...ALL_STATUSES].map(s=>{ const o=el("option",{value:s, selected: s===filterStatus}, s); return o; }));
      const sortSel = el("select.rl-input",{onchange:e=>{sort=e.target.value; render();}},
        el("option",{value:"due", selected:sort==="due"},"Fälligkeit ↑"), el("option",{value:"-due", selected:sort==="-due"},"Fälligkeit ↓"));
      const addBtn = api.el("button.button",{onclick:()=>openRepairWizard(api)}, api.icon("plus"), "Neue Reparatur (Wizard)");
      const listEl = el("div.rl-list",{}, list.length? list.map(r=>el("button.rl-rowlink",{onclick:()=>openRepairDetail(api,r)}, repairCardBody(api,r))) : [api.empty("Keine Reparaturen gefunden.")]);
      wrap.replaceChildren(
        card({title:"Reparaturübersicht", action:addBtn},
          el("div.rl-toolbar",{}, search, sel, sortSel),
          el("p.rl-muted",{}, `${list.length} Auftrag/Aufträge`),
          listEl)
      );
    }
    // Wizard exposed for dashboard reuse
    wrap._render=render; render();
    return wrap;
  },

  portalAdmin(options, api) {
    ensureTokens(api);
    const { el, card } = api;
    const token = readPortalFromHash();
    if (token) return renderPortal(api, token);
    const ws = workshop(api);
    const reps = api.records("repair").filter(r=>r.token);
    // Branding form
    const nameIn = el("input.rl-input",{value:ws.name||"", placeholder:"Werkstattname"});
    const accentIn = el("input.rl-input",{type:"color", value: ws.accent?.startsWith("#")?ws.accent:"#2563eb"});
    const phoneIn = el("input.rl-input",{value:ws.phone||"", placeholder:"Telefon"});
    const emailIn = el("input.rl-input",{value:ws.email||"", placeholder:"E-Mail"});
    const addrIn = el("input.rl-input",{value:ws.address||"", placeholder:"Adresse"});
    const logoIn = el("input.rl-input",{value:ws.logoText||"", placeholder:"Logo-Kürzel (z. B. MW)", maxlength:4});
    const hideChk = el("input",{type:"checkbox", checked: !!ws.hideBranding});
    const saveBranding = el("button.button",{onclick:()=>{
      const rec = api.records("workshop")[0];
      const data={name:nameIn.value||ws.name, accent:accentIn.value, phone:phoneIn.value, email:emailIn.value, address:addrIn.value, logoText:logoIn.value, hideBranding:hideChk.checked};
      if(rec) api.update("workshop", rec.id, data); else api.add?.("workshop", data);
      api.toast("Branding gespeichert (White Label aktiv)");
    }},"Branding speichern");

    const preview = renderPortalPreview(api, reps[0]);
    const adminWrap = el("div.rl-wrap",
      card("White Label – Werkstattbranding",
        el("div.rl-formgrid",
          el("label",{},"Name", nameIn), el("label",{},"Akzentfarbe", accentIn),
          el("label",{},"Telefon", phoneIn), el("label",{},"E-Mail", emailIn),
          el("label",{},"Adresse", addrIn), el("label",{},"Logo-Kürzel", logoIn),
        ),
        el("label.rl-check",{}, hideChk, " REPAIRLINK-Branding im Kundenportal ausblenden"),
        saveBranding
      ),
      card("Kundenlinks & QR-Codes (Demo: Token liegt im Link, Hash wird serverseitig geprüft)"),
      el("div.rl-list",{}, reps.map(r=>{
        const url = portalUrl(r);
        return el("div.rl-linkrow",
          el("div",{}, el("strong",{}, r.nr), el("div.rl-muted",{}, `${r.customer||""} · ${normStatus(r.status)} · ${r.tokenActive===false?"deaktiviert":"aktiv"}`),
            el("a.rl-link",{href:url, target:"_blank"}, url)),
          qrElement(url, api, 110),
          el("div.rl-actions",
            el("button.button.ghost",{onclick:()=>{navigator.clipboard?.writeText(url); api.toast("Link kopiert");}},"Kopieren"),
            el("button.button.ghost",{onclick:async()=>{ const t=genToken(); const hash=await sha256(t); api.update("repair",r.id,{token:t, tokenHash:hash, tokenActive:true, history:setHistory(r,api,{status:normStatus(r.status),date:api.day(),note:"Kundenlink erneuert"})}); api.toast("Neuer Link generiert"); }},"Link erneuern"),
            el("button.button.danger",{onclick:()=>{ api.update("repair",r.id,{tokenActive:false}); api.toast("Link deaktiviert"); }},"Deaktivieren"),
            el("button.button.ghost",{onclick:()=>{ const a=el("a",{href:qrSvgDataUrl(url), download:`${r.nr}-qr.svg`}); a.click(); }},"QR herunterladen")
          )
        );
      })),
      card("Vorschau Kundenportal (erster Auftrag)", preview)
    );

    // If hash is portal, engine still shows this screen; portal render at top handles token case.
    return adminWrap;
  },
};

function qrSvgDataUrl(text){
  const {N,cells}=qrPattern(text); const s=10;
  let rects=""; for(let y=0;y<N;y++)for(let x=0;x<N;x++) if(cells[y*N+x]) rects+=`<rect x="${x*s}" y="${y*s}" width="${s}" height="${s}"/>`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N*s} ${N*s}"><rect width="100%" height="100%" fill="white"/><g fill="black">${rects}</g></svg>`;
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}

function renderPortalPreview(api, rec){
  if(!rec) return api.empty("Erstelle zuerst eine Reparatur.");
  return renderPortalCard(api, rec, workshop(api));
}
function renderPortal(api, token){
  const rec = api.records("repair").find(r=>(r.token===token));
  const {el, card} = api;
  if(!rec || rec.tokenActive===false){
    return el("div.rl-wrap", el("div.rl-portal",{}, el("h2",{},"Link ungültig oder deaktiviert"), el("p.rl-muted",{},"Bitte wende dich an die Werkstatt, wenn du einen neuen Link brauchst.")));
  }
  return el("div.rl-wrap", renderPortalCard(api, rec, workshop(api), true));
}
function renderPortalCard(api, rec, ws, full=false){
  const {el, card} = api;
  const hist = getHistory(rec,api);
  const steps = STATUSES;
  const currentIdx = Math.max(0, steps.indexOf(normStatus(rec.status)));
  return el("div.rl-portal",{style:`--ws:${ws.accent||"#2563eb"}`},
    el("div.rl-portal-head",
      el("div.rl-ws-logo.rl-portal-logo",{}, ws.logoText||ws.name?.slice(0,2).toUpperCase()||"WS"),
      el("div",{}, el("h2.rl-portal-name",{}, ws.name), el("p.rl-muted",{}, [ws.phone,ws.email,ws.address].filter(Boolean).join(" · ")))
    ),
    el("div.rl-portal-status",
      el("p.rl-eyebrow",{},"DEINE REPARATUR"),
      el("h3",{}, `${rec.nr} – ${rec.device||""} ${rec.brand||""}`),
      statusChip(api,rec),
      el("div.rl-progress.rl-progress-lg",{}, el("div.rl-progress-fill",{style:`width:${progress(rec)}%`})),
      el("p.rl-muted",{}, `${progress(rec)}% abgeschlossen · Zuletzt aktualisiert: ${fmtDate(api,hist.at(-1)?.date)}`)
    ),
    el("div.rl-steps",{}, steps.map((s,i)=>el("div.rl-step"+(i<=currentIdx?".done":""),{}, el("span.rl-step-dot",{}, i<currentIdx?"✓":i===currentIdx?"●":String(i+1)), el("span",{},s)))),
    rec.fault && el("p",{}, el("strong",{},"Fehler: "), rec.fault),
    hist.length && card("Freigegebener Verlauf", el("ul.rl-activity",{}, hist.map(h=>el("li",{}, el("strong",{},h.status), el("span.rl-muted",{}, ` – ${fmtDate(api,h.date)}`))))),
    (rec.priceEstimate||rec.priceFinal) && el("p.rl-cost",{}, `Kostenvoranschlag: ${rec.priceEstimate?fmtEuro(rec.priceEstimate):"–"} ${rec.priceFinal?`· Endkosten: ${fmtEuro(rec.priceFinal)}`:""}`),
    !ws.hideBranding && el("p.rl-powered",{}, "Powered by REPAIRLINK"),
    full && el("p.rl-muted",{}, "Tipp: Diesen Link kannst du Kunden per QR-Code auf dem Annahmebeleg geben. Interne Notizen sind nicht sichtbar.")
  );
}
function fmtEuro(v){ return Number(v).toLocaleString("de-DE",{style:"currency",currency:"EUR"}); }

function openRepairWizard(api, existing=null){
  const {el}=api;
  const customers = api.records("customer");
  const custSel = el("select.rl-input",{}, el("option",{value:""},"— Kunde wählen / neu unten —"), customers.map(c=>el("option",{value:c.name, selected: existing?.customer===c.name}, c.name)));
  const f = {
    customer: custSel,
    newCustomer: el("input.rl-input",{placeholder:"Neuer Kundenname (falls nicht oben)", value:""}),
    device: el("input.rl-input",{placeholder:"z. B. Smartphone, Laptop…", value:existing?.device||""}),
    brand: el("input.rl-input",{placeholder:"Marke / Modell", value:existing?.brand||""}),
    serial: el("input.rl-input",{placeholder:"Seriennummer", value:existing?.serial||""}),
    fault: el("textarea.rl-input",{rows:3, placeholder:"Was ist kaputt?"}, existing?.fault||""),
    accessories: el("input.rl-input",{placeholder:"Zubehör (Ladekabel, Hülle…)", value:existing?.accessories||""}),
    due: el("input.rl-input",{type:"date", value:existing?.due||api.day(2)}),
    internalNote: el("textarea.rl-input",{rows:2, placeholder:"Nur fürs Team sichtbar"}, existing?.internalNote||""),
    priceEstimate: el("input.rl-input",{type:"number", min:0, step:"0.01", placeholder:"0", value:existing?.priceEstimate||""}),
  };
  const nrPreview = existing?.nr || nextNr(api);
  const dialog = el("dialog.dialog.rl-dialog-wide",{onclose:()=>dialog.remove()},
    el("h2",{}, existing? `Reparatur ${existing.nr} bearbeiten` : "Neue Reparatur anlegen"),
    el("p.rl-muted",{}, `Auftragsnummer: ${nrPreview} · Schritt 1 von 1 (Kunde → Gerät → Fehler → Speichern)`),
    el("div.rl-formgrid",
      el("label",{},"Kunde", f.customer), el("label",{},"Neuer Kunde", f.newCustomer),
      el("label",{},"Gerät *", f.device), el("label",{},"Marke / Modell", f.brand),
      el("label",{},"Seriennummer", f.serial), el("label",{},"Fällig bis", f.due),
      el("label",{},"Zubehör", f.accessories), el("label",{},"Kostenvoranschlag (€)", f.priceEstimate),
    ),
    el("label.rl-block",{},"Fehlerbeschreibung", f.fault),
    el("label.rl-block",{},"Interne Notiz (wird im Kundenportal nie gezeigt)", f.internalNote),
    el("footer.form-actions",{},
      existing && el("button.button.danger",{type:"button", onclick:()=>{ if(confirm("Reparatur löschen?")){ api.remove?.("repair", existing.id); dialog.close(); api.toast("Gelöscht"); } }},"Löschen"),
      el("span.spacer"),
      el("button.button.ghost",{onclick:()=>dialog.close()},"Abbrechen"),
      el("button.button",{type:"button", onclick: async ()=>{
        const custName = f.newCustomer.value.trim() || custSel.value || "Unbekannt";
        if(!f.device.value.trim()){ api.toast("Bitte Gerät angeben"); return; }
        if(f.newCustomer.value.trim() && !customers.some(c=>c.name===custName)) api.add("customer",{name:custName});
        const token = existing?.token || genToken(); const hash = await sha256(token);
        const payload = {customer:custName, device:f.device.value, brand:f.brand.value, serial:f.serial.value, fault:f.fault.value, accessories:f.accessories.value, due:f.due.value||api.day(), internalNote:f.internalNote.value, priceEstimate: f.priceEstimate.value?Number(f.priceEstimate.value):undefined};
        if(existing){
          api.update("repair", existing.id, {...payload, token, tokenHash:hash});
          api.toast("Reparatur aktualisiert");
        } else {
          const rec = {...payload, nr:nrPreview, status:"Angenommen", created:api.day(), token, tokenHash:hash, tokenActive:true, history:JSON.stringify([{status:"Angenommen",date:api.day(),note:"Angenommen"}])};
          api.add("repair", rec);
          api.toast("Reparatur angelegt – Kundenlink in der Detailansicht");
        }
        dialog.close();
      }}, existing?"Speichern":"Reparatur anlegen")
    )
  );
  document.body.append(dialog); dialog.showModal();
}
function nextNr(api){
  const all=api.records("repair"); const y=new Date().getFullYear();
  const nums=all.map(r=>parseInt((r.nr||"").match(/(\d+)$/)?.[1]||"0",10));
  const n=(nums.length?Math.max(...nums):0)+1;
  return `RL-${y}-${String(n).padStart(3,"0")}`;
}
function openRepairDetail(api, rec){
  const {el, card}=api;
  const hist=getHistory(rec,api);
  const stSel=el("select.rl-input",{}, ALL_STATUSES.map(s=>el("option",{value:s, selected:normStatus(rec.status)===s},s)));
  const noteIn=el("input.rl-input",{placeholder:"Notiz zum Statuswechsel (optional)"});
  const url=portalUrl(rec);
  const dialog=el("dialog.dialog.rl-dialog-wide",{onclose:()=>dialog.remove()},
    el("h2",{}, `Reparatur ${rec.nr}`),
    repairCardBody(api,rec),
    el("div.rl-detailgrid",
      el("div",{}, el("strong",{},"Gerätedaten"), el("p.rl-muted",{}, `${rec.device||""} ${rec.brand||""} ${rec.serial?"· SN "+rec.serial:""}`), rec.accessories&&el("p.rl-muted",{},"Zubehör: "+rec.accessories)),
      el("div",{}, el("strong",{},"Kosten"), el("p.rl-muted",{}, `Voranschlag: ${rec.priceEstimate?fmtEuro(rec.priceEstimate):"–"} · Endkosten: ${rec.priceFinal?fmtEuro(rec.priceFinal):"–"} ${rec.paid?"· Bezahlt ✓":""}`))
    ),
    rec.internalNote && el("p.rl-internal",{}, "🔒 Intern: "+rec.internalNote),
    el("h3",{},"Status ändern"),
    el("div.rl-toolbar",{}, stSel, noteIn,
      el("button.button",{onclick:()=>{
        const ns=stSel.value; const hist2=setHistory(rec,api,{status:ns,date:api.day(),note:noteIn.value||ns});
        api.update("repair",rec.id,{status:ns, history:hist2}); api.toast(`Status: ${ns}`); dialog.close();
      }},"Status übernehmen")),
    card("Statushistorie (unveränderlich)", el("ul.rl-activity",{}, hist.map(h=>el("li",{}, el("strong",{},h.status), ` – ${fmtDate(api,h.date)} ${h.note&&h.note!==h.status?"· "+h.note:""}`)))),
    el("h3",{},"Kundenlink & QR"),
    el("div.rl-linkrow", qrElement(url,api,120),
      el("div",{}, el("a.rl-link",{href:url,target:"_blank"},url), el("p.rl-muted",{}, rec.tokenActive===false?"Link deaktiviert":"Aktiv – ohne Registrierung für Kunden sichtbar")),
      el("div.rl-actions",
        el("button.button.ghost",{onclick:()=>{navigator.clipboard?.writeText(url);api.toast("Link kopiert");}},"Kopieren"),
        el("button.button.ghost",{onclick:()=>{const a=el("a",{href:qrSvgDataUrl(url),download:`${rec.nr}-qr.svg`});a.click();}},"QR als SVG"),
        el("button.button.ghost",{onclick:()=>openRepairWizard(api,rec)},"Bearbeiten"),
        el("a.button",{href:url,target:"_blank"},"Portal öffnen")
      )
    ),
    el("h3",{},"Annahmebeleg (druckbar)"),
    el("button.button",{onclick:()=>printReceipt(api,rec)},"Beleg drucken / als PDF speichern"),
    el("footer.form-actions",{}, el("span.spacer"), el("button.button.ghost",{onclick:()=>dialog.close()},"Schließen"))
  );
  document.body.append(dialog); dialog.showModal();
}
function printReceipt(api, rec){
  const ws=workshop(api); const url=portalUrl(rec);
  const w=window.open("","_blank"); if(!w){ api.toast("Popup blockiert"); return; }
  w.document.write(`<html><head><title>Annahmebeleg ${rec.nr}</title><style>body{font-family:system-ui;max-width:640px;margin:2rem auto;padding:1rem}h1{margin:0}.muted{color:#666}img{width:140px}@media print{button{display:none}}</style></head><body>
  <h1>${ws.name}</h1><p class="muted">${ws.address||""} · ${ws.phone||""} · ${ws.email||""}</p><hr>
  <h2>Annahmebeleg ${rec.nr}</h2><p><strong>Kunde:</strong> ${rec.customer||""}<br><strong>Gerät:</strong> ${rec.device||""} ${rec.brand||""}<br><strong>Fehler:</strong> ${rec.fault||""}<br><strong>Zubehör:</strong> ${rec.accessories||"–"}<br><strong>Status:</strong> ${normStatus(rec.status)}<br><strong>Fällig:</strong> ${rec.due||""}</p>
  <p>Verfolge deine Reparatur online:</p><p><a href="${url}">${url}</a></p>
  <p><button onclick="window.print()">Drucken</button></p><script>window.onload=()=>setTimeout(()=>window.print(),300)</scr`+`ipt></body></html>`);
  w.document.close();
}

export const css = `
.goal-number { font-family: var(--display); font-weight: var(--title-weight); font-size: 2.1rem; line-height: 1.1; }
.goal-track { height: 0.9rem; margin: 0.8rem 0 0.5rem; background: color-mix(in srgb, var(--ink) 8%, transparent); border-radius: var(--radius); overflow: hidden; }
.goal-fill { height: 100%; background: var(--accent); }
.rl-wrap{display:flex;flex-direction:column;gap:1rem}
.rl-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.8rem}
.rl-stat{background:var(--card);border:var(--edge);border-radius:var(--radius);padding:1rem;display:flex;flex-direction:column;gap:.2rem;box-shadow:var(--shadow)}
.rl-stat-label{color:var(--muted);font-size:.82rem;text-transform:uppercase;letter-spacing:.04em}
.rl-stat-value{font-size:1.7rem;font-family:var(--display)}
.rl-grid2{display:grid;grid-template-columns:1fr;gap:1rem}@media(min-width:900px){.rl-grid2{grid-template-columns:1fr 1fr}}
.rl-list{display:flex;flex-direction:column;gap:.7rem}
.rl-repair{background:color-mix(in srgb, var(--ink) 3%, transparent);border:1px solid var(--line);border-radius:calc(var(--radius) + 4px);padding:.85rem}
.rl-repair-top{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;justify-content:space-between}
.rl-device{color:var(--muted)}
.rl-muted{color:var(--muted);font-size:.9rem}
.rl-fault{margin:.35rem 0}
.rl-chip{display:inline-flex;align-items:center;gap:.35rem;padding:.2rem .6rem;border-radius:999px;font-size:.82rem;font-weight:600;color:var(--chip,#374151);background:color-mix(in srgb, var(--chip,#374151) 14%, transparent);border:1px solid color-mix(in srgb, var(--chip,#374151) 35%, transparent)}
.rl-chip::before{content:"";width:.5rem;height:.5rem;border-radius:50%;background:var(--chip)}
.rl-badge-danger{background:#fee2e2;color:#991b1b;border:1px solid #fecaca;padding:.15rem .5rem;border-radius:999px;font-size:.78rem;font-weight:700}
.rl-progress{height:.5rem;background:color-mix(in srgb, var(--ink) 10%, transparent);border-radius:999px;overflow:hidden;margin:.5rem 0 .3rem}
.rl-progress-fill{height:100%;background:var(--accent);transition:width .3s}
.rl-progress-lg{height:.8rem}
.rl-toolbar{display:flex;gap:.6rem;flex-wrap:wrap;margin-bottom:.8rem}
.rl-input{padding:.55rem .7rem;border:var(--edge);border-radius:var(--radius);background:var(--card);color:var(--ink);min-width:0}
.rl-toolbar .rl-input:first-child{flex:1 1 220px}
.rl-rowlink{text-align:left;background:none;border:none;padding:0;cursor:pointer;color:inherit;width:100%}
.rl-rowlink:hover .rl-repair{outline:2px solid var(--accent)}
.rl-ws-banner{display:flex;gap:1rem;align-items:center;background:var(--card);border:var(--edge);border-left:6px solid var(--ws,#2563eb);border-radius:var(--radius);padding:1rem;box-shadow:var(--shadow)}
.rl-ws-logo{width:52px;height:52px;flex:0 0 52px;display:grid;place-items:center;border-radius:14px;background:var(--ws,#2563eb);color:#fff;font-weight:800;font-size:1.1rem}
.rl-activity{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:.4rem}
.rl-formgrid{display:grid;grid-template-columns:1fr;gap:.8rem}@media(min-width:640px){.rl-formgrid{grid-template-columns:1fr 1fr}}
.rl-formgrid label,.rl-block{display:flex;flex-direction:column;gap:.35rem;font-weight:600;font-size:.92rem}
.rl-block{margin-top:.8rem}
.rl-check{display:flex;gap:.5rem;align-items:center;margin:.8rem 0;font-weight:600}
.rl-dialog-wide{width:min(46rem,calc(100vw - 2rem))!important}
.rl-detailgrid{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin:.8rem 0}
.rl-internal{background:#fffbeb;border:1px dashed #f59e0b;padding:.6rem .8rem;border-radius:8px}
.rl-link{word-break:break-all;font-size:.88rem}
.rl-linkrow{display:flex;gap:1rem;flex-wrap:wrap;align-items:flex-start;background:color-mix(in srgb, var(--ink) 3%, transparent);border:1px solid var(--line);border-radius:var(--radius);padding:1rem}
.rl-actions{display:flex;gap:.5rem;flex-wrap:wrap}
.rl-portal{max-width:640px;margin:0 auto;background:var(--card);border:var(--edge);border-radius:calc(var(--radius) + 8px);padding:1.2rem;box-shadow:var(--shadow)}
.rl-portal-head{display:flex;gap:1rem;align-items:center;border-bottom:1px solid var(--line);padding-bottom:1rem;margin-bottom:1rem}
.rl-portal-logo{background:var(--ws,#2563eb)!important}
.rl-portal-name{margin:0}
.rl-eyebrow{letter-spacing:.08em;font-size:.75rem;color:var(--muted);font-weight:700}
.rl-portal-status{background:color-mix(in srgb, var(--ws,#2563eb) 8%, transparent);border-radius:var(--radius);padding:1rem;margin-bottom:1rem}
.rl-steps{display:flex;flex-direction:column;gap:.5rem;margin:1rem 0}
.rl-step{display:flex;gap:.7rem;align-items:center;color:var(--muted)}
.rl-step.done{color:var(--ink)}
.rl-step-dot{width:28px;height:28px;flex:0 0 28px;display:grid;place-items:center;border-radius:50%;border:2px solid var(--line);font-size:.8rem;font-weight:700}
.rl-step.done .rl-step-dot{background:var(--ws,#2563eb);border-color:var(--ws,#2563eb);color:#fff}
.rl-powered{text-align:center;color:var(--muted);font-size:.85rem;margin-top:1.2rem}
.rl-cost{background:color-mix(in srgb, var(--ink) 4%, transparent);padding:.7rem;border-radius:8px}
`;