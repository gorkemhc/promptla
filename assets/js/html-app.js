(function(){
'use strict';

const DATA=window.PROMPTLA_DATA||{prompts:[],categories:{},collections:{},models:[]};
const body=document.body;
const PAGE=body?.dataset.page||'detail';
const ROOT=body?.dataset.root||'';
const SITE_URL='https://gorkemhc.github.io/promptla/';

function esc(v){return String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[c]));}
function attr(v){return esc(v).replace(/`/g,'&#096;');}
function path(p){p=String(p||''); if(!p||/^(https?:|data:|blob:|#|mailto:|tel:)/i.test(p)) return p; if(p.startsWith('../')) return p; return ROOT+p.replace(/^\//,'');}
function page(p){
  const clean=String(p||'').replace(/^\//,'');
  const normalized=location.pathname.replace(/\\/g,'/');
  if(normalized.includes('/pages/')) return clean;
  return 'pages/'+clean;
}
function fmtDate(s){try{return new Intl.DateTimeFormat('tr-TR',{dateStyle:'medium'}).format(new Date(s));}catch(e){return s||'';}}
function categoryLabel(cat){return DATA.categories?.[cat]?.label||cat||'Genel';}
function allPrompts(){return [...DATA.prompts];}
function findPrompt(slugOrId){return allPrompts().find(p=>p.slug===slugOrId||String(p.id)===String(slugOrId));}
function promptUrl(p){return page('prompt-detay.html?slug='+encodeURIComponent(p.slug));}
function replaceVars(text,values){return String(text||'').replace(/\[([A-Z0-9_]+)\]/g,(m,k)=>values[k]||m);}
function activeVersionLabel(v){return v==='expert'?'Uzman':v==='advanced'?'Gelişmiş':'Hızlı';}

function applySeo(title,description,canonical,ogImage){
  if(title) document.title=title;
  const ensure=(selector,tag,attrs)=>{let el=document.querySelector(selector);if(!el){el=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));document.head.appendChild(el);}return el;};
  const desc=ensure('meta[name="description"]','meta',{name:'description'}); if(description) desc.content=description;
  const can=ensure('link[rel="canonical"]','link',{rel:'canonical'}); can.href=canonical||SITE_URL;
  const ogt=ensure('meta[property="og:title"]','meta',{property:'og:title'}); ogt.content=title||document.title;
  const ogd=ensure('meta[property="og:description"]','meta',{property:'og:description'}); ogd.content=description||'';
  const ogu=ensure('meta[property="og:url"]','meta',{property:'og:url'}); ogu.content=canonical||SITE_URL;
  const ogi=ensure('meta[property="og:image"]','meta',{property:'og:image'}); ogi.content=ogImage||SITE_URL+'images/urun1.webp';
  ensure('meta[property="og:type"]','meta',{property:'og:type'}).content='website';
}

function renderHeader(){
  document.querySelectorAll('[data-logo-text]').forEach(x=>x.textContent='PROMPT');
  document.querySelectorAll('[data-logo-accent]').forEach(x=>x.textContent='LA');
  document.querySelectorAll('.hamburger').forEach(btn=>{
    btn.setAttribute('role','button');
    btn.setAttribute('tabindex','0');
    btn.setAttribute('aria-label','Menüyü aç');
    btn.setAttribute('aria-expanded','false');
  });
  document.querySelectorAll('.nav-dropdown').forEach(dropdown=>{
    const toggle=dropdown.querySelector('.nav-dropdown-toggle'),menu=dropdown.querySelector('.nav-submenu');
    if(!toggle||!menu||!String(toggle.getAttribute('href')||'').includes('promptlar.html'))return;
    if(!menu.querySelector('a[href*="prompt-builder.html"]'))menu.insertAdjacentHTML('beforeend',`<a data-added="builder" href="${page('prompt-builder.html')}">Prompt Builder</a>`);
    if(!menu.querySelector('a[href*="rehber.html"]'))menu.insertAdjacentHTML('beforeend',`<a data-added="guide" href="${page('rehber.html')}">Prompt Rehberi</a>`);
  });
}

async function copyPrompt(prompt,version='quick',values={}){
  const text=replaceVars(prompt.versions[version],values);
  return window.promptlaCopyText(text);
}

function promptCard(p){
  return `<article class="prompt-card-modern prompt-card-v2" data-category="${attr(p.category)}" data-prompt-id="${attr(p.id)}"><a class="prompt-card-image" href="${attr(promptUrl(p))}"><img src="${attr(path(p.thumbnail||p.image))}" alt="${attr(p.title)}" loading="lazy" width="640" height="360"><span class="prompt-level-badge">${esc(p.level)}</span></a><div class="prompt-card-content"><div class="prompt-card-meta"><span>${esc(categoryLabel(p.category))}</span><span>${esc(p.subcategory)}</span></div><h3><a href="${attr(promptUrl(p))}">${esc(p.title)}</a></h3><p class="prompt-card-description">${esc(p.description)}</p><div class="prompt-model-tags">${p.models.slice(0,3).map(x=>`<span>${esc(x)}</span>`).join('')}</div><div class="profile-action-row prompt-card-actions"><button class="mini-action-btn" data-prompt-copy="${attr(p.id)}" type="button">⧉ Hızlı Kopyala</button><a class="mini-action-btn" href="${attr(promptUrl(p))}">Aç</a></div></div></article>`;
}

let libraryState={search:'',category:'all',subcategory:'all',model:'all',level:'all',sort:'featured',page:1,pageSize:12};
function filteredPrompts(){
  let list=allPrompts();
  const s=libraryState.search.toLocaleLowerCase('tr-TR').trim();
  if(s)list=list.filter(p=>[p.title,p.description,p.subcategory,...p.tags,...p.models].join(' ').toLocaleLowerCase('tr-TR').includes(s));
  if(libraryState.category!=='all')list=list.filter(p=>p.category===libraryState.category);
  if(libraryState.subcategory!=='all')list=list.filter(p=>p.subcategory===libraryState.subcategory);
  if(libraryState.model!=='all')list=list.filter(p=>p.models.includes(libraryState.model));
  if(libraryState.level!=='all')list=list.filter(p=>p.level===libraryState.level);
  const sort=libraryState.sort;
  if(sort==='new')list.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  else if(sort==='az')list.sort((a,b)=>a.title.localeCompare(b.title,'tr'));
  else list.sort((a,b)=>(Number(b.featured)-Number(a.featured))||a.id-b.id);
  return list;
}

function renderLibrary(){
  const grid=document.getElementById('promptGrid');if(!grid)return;
  const list=filteredPrompts();
  const pages=Math.max(1,Math.ceil(list.length/libraryState.pageSize));
  libraryState.page=Math.min(libraryState.page,pages);
  const slice=list.slice((libraryState.page-1)*libraryState.pageSize,libraryState.page*libraryState.pageSize);
  grid.innerHTML=slice.map(promptCard).join('')||'<div class="profile-empty-state">Bu filtrelerle eşleşen prompt bulunamadı.</div>';
  const count=document.getElementById('promptResultCount');if(count)count.textContent=`${list.length} prompt bulundu`;
  const pag=document.getElementById('promptPagination');if(pag)pag.innerHTML=`<button class="mini-action-btn" data-page-prev ${libraryState.page===1?'disabled':''}>← Önceki</button><span>${libraryState.page} / ${pages}</span><button class="mini-action-btn" data-page-next ${libraryState.page===pages?'disabled':''}>Sonraki →</button>`;
}

function initPromptLibrary(){
  const params=new URLSearchParams(location.search);libraryState.category=params.get('cat')||'all';
  const controls=document.getElementById('promptFilters');
  if(controls){
    const categories=Object.entries(DATA.categories).map(([k,v])=>`<option value="${attr(k)}" ${libraryState.category===k?'selected':''}>${esc(v.label)}</option>`).join('');
    const subs=[...new Set(allPrompts().map(p=>p.subcategory))].sort((a,b)=>a.localeCompare(b,'tr')).map(x=>`<option>${esc(x)}</option>`).join('');
    const models=[...new Set(allPrompts().flatMap(p=>p.models))].sort().map(x=>`<option>${esc(x)}</option>`).join('');
    controls.innerHTML=`<div class="prompt-search-box"><label for="promptSearch">Prompt ara</label><input id="promptSearch" type="search" placeholder="Örn. hata ayıklama, ürün reklamı..."></div><label>Kategori<select id="categoryFilter"><option value="all">Tüm kategoriler</option>${categories}</select></label><label>Alt kategori<select id="subcategoryFilter"><option value="all">Tüm alt kategoriler</option>${subs}</select></label><label>Model<select id="modelFilter"><option value="all">Tüm modeller</option>${models}</select></label><label>Seviye<select id="levelFilter"><option value="all">Tüm seviyeler</option><option>Başlangıç</option><option>Orta</option><option>İleri</option></select></label><label>Sırala<select id="sortFilter"><option value="featured">Öne çıkan</option><option value="new">En yeni</option><option value="az">A–Z</option></select></label>`;
    [['promptSearch','search'],['categoryFilter','category'],['subcategoryFilter','subcategory'],['modelFilter','model'],['levelFilter','level'],['sortFilter','sort']].forEach(([id,key])=>document.getElementById(id)?.addEventListener(id==='promptSearch'?'input':'change',e=>{libraryState[key]=e.target.value;libraryState.page=1;renderLibrary();}));
  }
  window.requestAnimationFrame(()=>{
    const grid=document.getElementById('promptGrid');
    if(grid&&!grid.children.length) renderLibrary();
  });
  renderLibrary();
  document.getElementById('promptPagination')?.addEventListener('click',e=>{
    if(e.target.closest('[data-page-prev]'))libraryState.page--;
    if(e.target.closest('[data-page-next]'))libraryState.page++;
    renderLibrary();
    document.getElementById('prompt-library')?.scrollIntoView({behavior:'smooth'});
  });
  document.addEventListener('click',async e=>{
    const copy=e.target.closest('[data-prompt-copy]');
    if(copy){
      const p=findPrompt(copy.dataset.promptCopy);
      if(p){await copyPrompt(p,'quick',Object.fromEntries(p.variables.map(v=>[v.key,v.default])));}
    }
  });
}

function builderMarkup(p,standalone=false){
  const defaults=Object.fromEntries(p.variables.map(v=>[v.key,v.default]));
  return `<div class="prompt-builder-shell" data-builder-id="${attr(p.id)}"><div class="builder-top"><div><span class="eyebrow">DOLDURULABİLİR PROMPT BUILDER</span><h2>${esc(standalone?'Promptunu özelleştir':'Canlı prompt oluştur')}</h2><p>Alanları değiştir; önizleme anında güncellensin.</p></div><div class="version-switch" role="tablist"><button class="active" data-version="quick" type="button">Hızlı</button><button data-version="advanced" type="button">Gelişmiş</button><button data-version="expert" type="button">Uzman</button></div></div><div class="builder-grid"><form class="builder-fields">${p.variables.map(v=>`<label>${esc(v.label)}<textarea name="${attr(v.key)}" rows="2">${esc(v.default)}</textarea></label>`).join('')}</form><div class="builder-preview"><div class="builder-preview-head"><strong>Canlı Önizleme</strong><span data-version-label>Hızlı sürüm</span></div><textarea readonly data-builder-output>${esc(replaceVars(p.versions.quick,defaults))}</textarea><div class="builder-actions"><button class="btn" type="button" data-builder-copy>Promptu Kopyala</button></div></div></div></div>`;
}

function bindBuilder(container,p){
  let version='quick';
  const fields=container.querySelector('.builder-fields');
  const output=container.querySelector('[data-builder-output]');
  const values=()=>Object.fromEntries(p.variables.map(v=>[v.key,fields.elements[v.key]?.value||'']));
  const refresh=()=>{output.value=replaceVars(p.versions[version],values());container.querySelector('[data-version-label]').textContent=activeVersionLabel(version)+' sürüm';};
  fields.addEventListener('input',refresh);
  container.querySelectorAll('[data-version]').forEach(btn=>btn.addEventListener('click',()=>{version=btn.dataset.version;container.querySelectorAll('[data-version]').forEach(x=>x.classList.toggle('active',x===btn));refresh();}));
  container.querySelector('[data-builder-copy]')?.addEventListener('click',async()=>{await copyPrompt(p,version,values());});
  refresh();
}

function renderPromptDetail(){
  const app=document.getElementById('promptDetailApp');if(!app)return;
  const slug=new URLSearchParams(location.search).get('slug');
  const p=findPrompt(slug);
  if(!p){app.innerHTML='<div class="profile-empty-state">Prompt bulunamadı. <a href="promptlar.html">Kütüphaneye dön</a></div>';return;}
  applySeo(`${p.title} | PROMPTLA`,p.description,SITE_URL+'pages/prompt-detay.html?slug='+encodeURIComponent(p.slug),SITE_URL+p.image);
  app.innerHTML=`<section class="prompt-detail-hero"><div class="prompt-detail-copy"><div class="prompt-breadcrumb"><a href="${page('promptlar.html')}">Promptlar</a><span>/</span><span>${esc(categoryLabel(p.category))}</span></div><span class="eyebrow">${esc(p.subcategory)} • ${esc(p.level)}</span><h1>${esc(p.title)}</h1><p>${esc(p.description)}</p><div class="prompt-model-tags large">${p.models.map(x=>`<span>${esc(x)}</span>`).join('')}</div><div class="prompt-detail-actions"><button class="btn" data-detail-copy type="button">⧉ Promptu Kopyala</button><a class="btn btn-secondary" href="${attr(page('prompt-builder.html?slug='+p.slug))}">Builder’da Kullan</a></div></div><div class="prompt-detail-image"><img src="${attr(path(p.image))}" alt="${attr(p.title)}" width="900" height="600"><div class="prompt-detail-tags">${p.tags.map(x=>`<span>#${esc(x)}</span>`).join('')}</div></div></section><section id="detailBuilder"></section><section class="prompt-learning-grid"><article class="detail-card"><span class="eyebrow">ÖNCE</span><h2>Zayıf prompt</h2><pre>${esc(p.before)}</pre></article><article class="detail-card is-good"><span class="eyebrow">SONRA</span><h2>Yapılandırılmış prompt</h2><pre>${esc(p.versions.advanced)}</pre></article></section><section class="prompt-detail-info"><article class="detail-card"><h2>Çıktı biçimi</h2><p>${esc(p.outputFormat)}</p></article><article class="detail-card"><h2>Kısıtlar</h2><p>${esc(p.constraints)}</p></article><article class="detail-card"><h2>Sürüm</h2><p>v${esc(p.version)} • Son güncelleme ${esc(fmtDate(p.createdAt))}</p></article></section><section class="related-prompts"><div class="section-heading"><span class="eyebrow">BENZER İÇERİK</span><h2>İlgili promptlar</h2></div><div class="prompt-grid-modern">${allPrompts().filter(x=>x.category===p.category&&x.id!==p.id).slice(0,3).map(promptCard).join('')}</div></section>`;
  const b=document.getElementById('detailBuilder');b.innerHTML=builderMarkup(p);bindBuilder(b,p);
  app.querySelector('[data-detail-copy]')?.addEventListener('click',async()=>{await copyPrompt(p,'quick',Object.fromEntries(p.variables.map(v=>[v.key,v.default])));});
  app.onclick=async e=>{
    const copy=e.target.closest('[data-prompt-copy]');
    if(copy){const q=findPrompt(copy.dataset.promptCopy);if(q)await copyPrompt(q,'quick',Object.fromEntries(q.variables.map(v=>[v.key,v.default])));}
  };
}

function initStandaloneBuilder(){
  const selector=document.getElementById('builderPromptSelect'),app=document.getElementById('builderApp');
  if(!selector||!app)return;
  const list=allPrompts();
  selector.innerHTML=list.map(p=>`<option value="${attr(p.slug)}">${esc(categoryLabel(p.category))} — ${esc(p.title)}</option>`).join('');
  const query=new URLSearchParams(location.search).get('slug');
  if(query&&findPrompt(query))selector.value=query;
  const show=()=>{const p=findPrompt(selector.value)||list[0];app.innerHTML=builderMarkup(p,true);bindBuilder(app,p);};
  selector.addEventListener('change',show);
  show();
}

function renderHome(){
  const weekly=findPrompt(7)||DATA.prompts.find(p=>p.weekly)||DATA.prompts[0];
  const box=document.getElementById('weeklyPrompt');
  if(box&&weekly) box.innerHTML=`<div class="weekly-prompt-image"><img src="${attr(path(weekly.image))}" loading="lazy" width="1200" height="675" alt="${attr(weekly.title)} örnek sonucu"></div><div><span class="eyebrow">HAFTANIN PROMPTU</span><h2>${esc(weekly.title)}</h2><p>${esc(weekly.description)}</p><div class="prompt-model-tags">${weekly.models.slice(0,4).map(x=>`<span>${esc(x)}</span>`).join('')}</div><div class="hero-buttons weekly-prompt-actions"><a class="btn" href="${attr(promptUrl(weekly))}">Promptu Aç</a><a class="btn btn-secondary" href="${attr(page('prompt-builder.html?slug='+weekly.slug))}">Builder’da Kullan</a></div></div>`;
  const featured=document.getElementById('featuredPromptGrid');
  if(featured) featured.innerHTML=allPrompts().filter(p=>p.featured).slice(0,6).map(promptCard).join('');
  const stats=document.getElementById('platformStats');
  if(stats) stats.innerHTML=`<div><strong>${allPrompts().length}</strong><span>Profesyonel prompt</span></div><div><strong>${Object.keys(DATA.categories).length}</strong><span>Ana kategori</span></div><div><strong>10</strong><span>Hazır otomasyon</span></div><div><strong>3</strong><span>Prompt seviyesi</span></div>`;
}

function renderModels(){
  const table=document.getElementById('modelComparisonTable');if(!table)return;
  table.innerHTML=`<div class="comparison-table-wrap"><table class="comparison-table"><thead><tr><th>Model / araç</th><th>En güçlü alan</th><th>Bağlam</th><th>Görsel</th><th>Kod</th><th>Türkçe</th><th></th></tr></thead><tbody>${DATA.models.map(m=>`<tr><td><strong>${esc(m.name)}</strong></td><td>${esc(m.best)}</td><td>${esc(m.context)}</td><td>${esc(m.image)}</td><td>${esc(m.code)}</td><td>${esc(m.tr)}</td><td><a class="mini-action-btn" href="${attr(page(m.link))}">İncele</a></td></tr>`).join('')}</tbody></table></div>`;
}

function bindGlobalPromptActions(){
  if(PAGE==='prompts'||PAGE==='prompt-detail') return;
  document.addEventListener('click',async e=>{
    const copy=e.target.closest('[data-prompt-copy]');
    if(copy){const p=findPrompt(copy.dataset.promptCopy);if(p)await copyPrompt(p,'quick',Object.fromEntries(p.variables.map(v=>[v.key,v.default])));}
  });
}

let hasBooted=false;
function boot(){
  if(hasBooted)return;
  hasBooted=true;
  renderHeader();
  bindGlobalPromptActions();
  if(PAGE==='home')renderHome();
  if(PAGE==='prompts')initPromptLibrary();
  if(PAGE==='prompt-detail')renderPromptDetail();
  if(PAGE==='builder')initStandaloneBuilder();
  if(PAGE==='models')renderModels();
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
else boot();

window.addEventListener('pageshow',()=>{
  if(!hasBooted){boot();return;}
  if(PAGE==='prompts')renderLibrary();
});
})();
