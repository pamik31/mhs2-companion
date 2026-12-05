(() => {
  "use strict";
  const CATS = ["monsties","monsters","genes","eggs","weapons","armor","items"];
  const TITLES = {monsties:"Monstie Database",monsters:"Monster Database",genes:"Gene Database",eggs:"Egg Guide",weapons:"Weapons",armor:"Armor",items:"Items"};
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let db = {}, page = "dashboard", query = "";
  let owned = load("mhs2-owned", []), builds = load("mhs2-builds", []);
  function load(k, fallback) { try { const x=JSON.parse(localStorage.getItem(k)); return Array.isArray(x)?x:fallback; } catch { return fallback; } }
  function persist(){ localStorage.setItem("mhs2-owned",JSON.stringify(owned)); localStorage.setItem("mhs2-builds",JSON.stringify(builds)); }
  function key(cat,item,i){ return cat+":"+(item.id ?? item.name ?? item.region ?? i); }
  function rows(cat){ return (db[cat]||[]).map((x,i)=>({...x,_key:key(cat,x,i),_cat:cat})); }
  function all(){ return CATS.flatMap(rows); }
  function stats(){
    $("#monstieCount").textContent=(db.monsties||[]).length;
    $("#geneCount").textContent=(db.genes||[]).length;
    $("#ownedCount").textContent=owned.length;
  }
  function status(t,ok=true){const e=$("#connection");e.textContent=t;e.style.color=ok?"#7de0a1":"#ff9b8f";}
  function go(p){page=p;query="";render();}
  function shell(title,body){$("#content").innerHTML=`<h2 class="section-title">${esc(title)}</h2>${body}`;}
  function render(){
    stats();
    document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
    if(page==="dashboard") dashboard();
    else if(page==="collection") collectionPage();
    else if(page==="builder") builder();
    else if(page==="builds") buildPage();
    else categoryPage(page);
  }
  function dashboard(){
    const total=all().length, count=owned.length, pct=total?Math.min(100,Math.round(count/total*100)):0;
    shell("Welcome, Rider!",`
      <div class="card-grid">
        ${["monsties","monsters","genes","eggs","weapons","armor","items"].map(c=>`<article class="card"><h3>${TITLES[c]}</h3><p>${(db[c]||[]).length} entries</p><button class="action-btn" data-go="${c}">Open database</button></article>`).join("")}
      </div>
      <div class="result"><h3>Collection progress</h3><p>${count} of ${total} entries collected (${pct}%)</p><div class="progress"><div class="progress-bar" style="width:${pct}%"></div></div><p><button class="action-btn" data-go="collection">My Collection</button></p></div>
      <div class="toolbar"><button class="nav-btn" id="exportDb">Export database</button><label class="nav-btn" for="importDb">Import database</label><input id="importDb" type="file" accept=".json,application/json" hidden></div>`);
  }
  function categoryPage(cat){
    const data=rows(cat).filter(x=>Object.values(x).join(" ").toLowerCase().includes(query.toLowerCase()));
    shell(TITLES[cat]||cat,`<div class="toolbar"><input id="search" type="search" placeholder="Search ${cat}..." value="${esc(query)}"><span class="tag">${data.length} entries</span></div><div class="card-grid">${data.map(x=>`
      <article class="card"><h3>${esc(x.name||x.region||"Unnamed entry")}</h3>
      <p>${Object.entries(x).filter(([k,v])=>!["_key","_cat","id","name","region"].includes(k)&&v!==""&&v!=null).map(([k,v])=>`<span class="tag">${esc(k)}: ${esc(v)}</span>`).join(" ")||esc(x.notes||x.description||"Details not available yet.")}</p>
      <button class="${owned.includes(x._key)?"nav-btn":"action-btn"}" data-owned="${esc(x._key)}">${owned.includes(x._key)?"✓ Collected":"+ Add to collection"}</button></article>`).join("")||"<p>No matching entries.</p>"}</div>`);
  }
  function collectionPage(){
    const data=all().filter(x=>owned.includes(x._key)&&Object.values(x).join(" ").toLowerCase().includes(query.toLowerCase()));
    shell("My Collection",`<div class="toolbar"><input id="search" placeholder="Search collection..." value="${esc(query)}"><span class="tag">${data.length} collected</span></div><div class="card-grid">${data.map(x=>`<article class="card"><h3>${esc(x.name||x.region||"Entry")}</h3><p class="tag">${esc(x._cat)}</p><button class="nav-btn" data-owned="${esc(x._key)}">Remove</button></article>`).join("")||"<p>Collection masih kosong. Tambahkan entri dari database.</p>"}</div>`);
  }
  function builder(){
    const opts=(db.genes||[]).map(g=>`<option value="${esc(g.name)}">${esc(g.name)}</option>`).join("");
    shell("Gene Builder",`<p>Susun rencana kombinasi gen pada papan 3×3. Perhitungan bonus bingo dalam game belum termasuk pada versi dasar ini.</p>
      <div class="gene-board">${Array.from({length:9},(_,i)=>`<div class="gene-cell"><label>${i+1}</label><select class="gene-slot"><option value="">Empty</option>${opts}</select></div>`).join("")}</div>
      <div class="toolbar"><input id="buildName" placeholder="Nama build"><button class="action-btn" id="saveBuild">Save build</button><button class="nav-btn" id="clearBuild">Clear</button></div><div class="result" id="buildPreview">Pilih gen untuk mulai menyusun build.</div>`);
    preview();
  }
  function preview(){const chosen=[...document.querySelectorAll(".gene-slot")].map(x=>x.value).filter(Boolean);const el=$("#buildPreview");if(el)el.textContent=chosen.length?chosen.join(" • "):"Pilih gen untuk mulai menyusun build.";}
  function buildPage(){shell("Saved Builds",`<div class="card-grid">${builds.map((b,i)=>`<article class="card"><h3>${esc(b.name)}</h3><p>${b.genes.map(esc).join(" • ")}</p><button class="nav-btn" data-delete="${i}">Delete</button></article>`).join("")||"<p>Belum ada build tersimpan.</p>"}</div>`);}
  function exportDb(){const blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="mhs2-database.json";a.click();URL.revokeObjectURL(url);}
  document.addEventListener("click",e=>{
    const nav=e.target.closest("[data-page],[data-go]");if(nav){go(nav.dataset.page||nav.dataset.go);return;}
    const own=e.target.closest("[data-owned]");if(own){const k=own.dataset.owned;owned=owned.includes(k)?owned.filter(x=>x!==k):[...owned,k];persist();render();return;}
    const del=e.target.closest("[data-delete]");if(del){builds.splice(+del.dataset.delete,1);persist();buildPage();return;}
    if(e.target.id==="exportDb")exportDb();
    if(e.target.id==="clearBuild"){document.querySelectorAll(".gene-slot").forEach(x=>x.value="");preview();}
    if(e.target.id==="saveBuild"){const genes=[...document.querySelectorAll(".gene-slot")].map(x=>x.value).filter(Boolean);if(!genes.length){alert("Pilih minimal satu gen.");return;}builds.push({name:$("#buildName").value.trim()||"My Build",genes});persist();go("builds");}
  });
  document.addEventListener("input",e=>{
    if(e.target.id==="search"){query=e.target.value;const pos=e.target.selectionStart;render();const x=$("#search");if(x){x.focus();x.setSelectionRange(pos,pos);}}
    if(e.target.classList.contains("gene-slot"))preview();
  });
  document.addEventListener("change",async e=>{
    if(e.target.id==="importDb"&&e.target.files[0]){try{const incoming=JSON.parse(await e.target.files[0].text());for(const c of CATS)if(!Array.isArray(incoming[c]))throw Error("Kategori tidak valid: "+c);db=incoming;status("Database imported");render();}catch(err){alert("Import gagal: "+err.message);}e.target.value="";}
  });
  async function start(){
    try{const r=await fetch("./data.json",{cache:"no-cache"});if(!r.ok)throw Error("HTTP "+r.status);db=await r.json();for(const c of CATS)if(!Array.isArray(db[c]))db[c]=[];status("Database loaded");render();}
    catch(err){status("Database error",false);$("#content").innerHTML=`<div class="result"><h2>Database gagal dimuat</h2><p>${esc(err.message)}</p><p>Periksa file data.json lalu muat ulang halaman.</p></div>`;}
    if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>status("Online · offline cache unavailable"));
  }
  start();
})();