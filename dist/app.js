const mattSkills=await fetch('matt-skills.json').then(r=>{if(!r.ok)throw Error('Skills directory unavailable');return r.json()}).catch(()=>[]);
import {markup,mount} from './engines.js?v=atlas-129';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const catalog=await fetch('catalog.json?v=atlas-129').then(r=>{if(!r.ok)throw Error('Catalog unavailable');return r.json();});
const {demos,sources,styles,inspirations}=catalog;
const getSaved=()=>{try{return JSON.parse(localStorage.getItem('atlas-shortlist')||'[]').filter(id=>demos.some(d=>d.id===id));}catch{return[];}};
const state={view:'explore',category:'All',source:'',style:'',effort:'',sort:'curated',query:'',saved:new Set(getSaved()),compare:new Set(),paused:matchMedia('(prefers-reduced-motion: reduce)').matches};
const source=id=>sources.find(s=>s.id===id), style=id=>styles.find(s=>s.id===id);let mounts=new Map(),observer,renderObserver,detailMounts=[],toastTimer,detailGeneration=0;const activePreviews=new Set(),pendingMounts=new Map();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');reduced.addEventListener('change',e=>{if(e.matches){state.paused=true;setPause();}});
function notify(text){
 const status=document.querySelector('dialog[open] .study-status');
 if(status){status.textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>status.textContent='',2600);return;}
 clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2200);}
function setPause(){document.body.classList.toggle('motion-paused',state.paused);$('#motion-toggle').setAttribute('aria-pressed',state.paused);$('#motion-toggle').setAttribute('aria-label',state.paused?'Resume motion':'Pause motion');$('#motion-toggle').innerHTML=state.paused?'▶ <span>Resume motion</span>':'Ⅱ <span>Pause motion</span>';if(window.gsap)gsap.globalTimeline.paused(state.paused);}
setPause();$('#demo-count').textContent=demos.filter(d=>!['sk-impeccable','sk-taste','sk-awesome','humanizer'].includes(d.id)).length;$('#source-count').textContent=sources.length;$('#style-count').textContent=styles.length;
$('#source-filter').innerHTML+=[...sources].sort((a,b)=>a.name.localeCompare(b.name)).map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('');
$('#style-filter').innerHTML+=styles.map(s=>`<option value="${s.id}">${s.name}</option>`).join('');
$('#quick-styles').innerHTML=['business-operations','business-casework','business-board','business-report','glass','kinetic','mesh','brutal','wireframe'].map(id=>`<button data-style="${id}">${style(id).name}</button>`).join('');
function save(){try{localStorage.setItem('atlas-shortlist',JSON.stringify([...state.saved]));}catch{notify('Browser storage unavailable; shortlist lasts this session.');}$('#saved-count').textContent=state.saved.size;}
save();
const liveGallery=d=>/^(su-|am-|tx-|te-|im-)/.test(d.effect)||d.effect.startsWith('rb-')||d.effect.startsWith('sc-')||['cr-circuit','cr-hover'].includes(d.effect);
function previewHTML(d,extra=''){if(extra==='catalog-preview'&&d.previewImage&&liveGallery(d))return `<div class="preview ${d.effect} gallery-live" data-effect="${d.effect}" data-demo="${d.id}">${markup(d.effect)}<img class="live-poster" src="${esc(d.previewImage)}?v=atlas-129" alt="${esc(d.title)} demo preview" decoding="async" loading="lazy"></div>`;if(extra==='catalog-preview'&&d.previewImage)return `<div class="preview catalog-preview thumbnail-${d.effect}"><img class="study-thumbnail" src="${esc(d.previewImage)}?v=atlas-129" alt="${esc(d.title)} demo preview" width="800" height="560" decoding="async" loading="lazy"></div>`;return `<div class="preview ${d.effect} ${extra}" data-effect="${d.effect}" data-demo="${d.id}">${markup(d.effect)}</div>`;}
function preview(d,extra=''){
 if(!['catalog-preview','style-preview'].includes(extra))return previewHTML(d,extra);
 const skin=d.previewImage&&extra==='catalog-preview'?(liveGallery(d)?d.effect+' gallery-live':'catalog-preview thumbnail-'+d.effect):d.effect;
 return `<div class="preview deferred-preview preview-dormant preview-idle ${skin}" data-preview-id="${d.id}" data-preview-mode="${extra}" aria-label="${esc(d.title)} preview"></div>`;
}
function hydratePreview(el){
 if(el.dataset.rendered)return;
 const d=demos.find(d=>d.id===el.dataset.previewId);if(!d)return;
 const template=document.createElement('template');template.innerHTML=previewHTML(d,el.dataset.previewMode);
 const rendered=template.content.firstElementChild;el.className=rendered.className+' deferred-preview preview-idle';
 if(rendered.dataset.effect)el.dataset.effect=rendered.dataset.effect;
 if(rendered.dataset.demo)el.dataset.demo=rendered.dataset.demo;
 el.replaceChildren(...rendered.childNodes);el.dataset.rendered='true';
}
function disposeMount(el){
 clearTimeout(pendingMounts.get(el));pendingMounts.delete(el);
 const instance=mounts.get(el);mounts.delete(el);
 try{instance?.dispose();}catch(error){console.warn('Preview cleanup failed',el.dataset.effect,error);}
 el.classList.add('preview-idle');el.classList.remove('preview-ready');
 if(el.dataset.previewId&&el.dataset.rendered){
  el.replaceChildren();delete el.dataset.rendered;delete el.dataset.effect;delete el.dataset.demo;
  el.classList.add('preview-dormant');
 }
}
function unloadPreview(el){
 activePreviews.delete(el);disposeMount(el);
 if(el.dataset.previewId){el.replaceChildren();delete el.dataset.rendered;delete el.dataset.effect;delete el.dataset.demo;el.classList.add('preview-dormant');}
}
function queueMount(el){
 hydratePreview(el);el.classList.remove('preview-idle');
 if(!el.dataset.effect||mounts.has(el)||pendingMounts.has(el))return;
 pendingMounts.set(el,setTimeout(()=>{
  pendingMounts.delete(el);
  if(!activePreviews.has(el)||!el.isConnected||document.hidden||$('#detail').open||$('#comparison').open)return;
  try{mounts.set(el,mount(el,el.dataset.effect,()=>state.paused,notify));}
  catch(error){console.warn('Preview could not start',el.dataset.effect,error);}
 },120));
}
function plate(d){return 'Nº '+String(demos.indexOf(d)+1).padStart(3,'0');}
function effortMeter(d){const n={low:1,medium:2,high:3}[d.effort.toLowerCase()]||0;return `<span class="effort-meter" data-level="${n}" title="${d.effort} effort" aria-label="${d.effort} effort">${'<i></i>'.repeat(3)}<em>${d.effort}</em></span>`;}
function card(d){return `<article data-study="${d.id}" class="demo-card ${d.previewImage?'quiet-card':''} ${liveGallery(d)?'live-card':''}"><div class="preview-wrap">${preview(d,'catalog-preview')}<div class="preview-actions"><button data-save="${d.id}" class="${state.saved.has(d.id)?'selected':''}" aria-label="${state.saved.has(d.id)?'Unsave':'Save'} ${esc(d.title)}" aria-pressed="${state.saved.has(d.id)}">${state.saved.has(d.id)?'♥':'♡'}</button><button data-compare="${d.id}" class="${state.compare.has(d.id)?'selected':''}" aria-label="Compare ${esc(d.title)}" aria-pressed="${state.compare.has(d.id)}">⊞</button></div><button class="expand-demo ${d.previewImage&&!liveGallery(d)?'thumbnail-open':''}" data-open="${d.id}" aria-label="Open ${esc(d.title)} study"><span>Open study ↗</span></button></div><div class="plate-line"><span class="plate">${plate(d)}</span>${effortMeter(d)}</div><div class="card-heading"><a class="card-title" href="${d.url}" data-open="${d.id}">${esc(d.title)} ↗</a><span class="effort ${d.effort.toLowerCase()}">${d.effort} effort</span></div><p class="card-description">${d.summary}</p><div class="card-meta"><button class="source-link" data-source="${d.source}">${esc(source(d.source)?.name)}</button><span>${style(d.style)?.name||d.category}</span><span class="kind">${d.kind}</span></div></article>`;}
function clearMounts(){
 observer?.disconnect();renderObserver?.disconnect();
 pendingMounts.forEach(clearTimeout);pendingMounts.clear();activePreviews.clear();
 [...mounts.keys()].forEach(disposeMount);
 document.querySelectorAll('main .preview').forEach(el=>el.classList.add('preview-idle'));
}
function observe(){
 observer?.disconnect();renderObserver?.disconnect();
 if(document.hidden||$('#detail').open||$('#comparison').open)return;
 const previews=document.querySelectorAll('main .preview');
 renderObserver=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){if(isIntersecting)hydratePreview(target);else if(target.dataset.previewId)unloadPreview(target);}
 },{rootMargin:`${innerHeight}px 0px ${innerHeight}px 0px`});
 observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting){activePreviews.add(target);queueMount(target);}
   else{activePreviews.delete(target);disposeMount(target);}
  }
 },{rootMargin:'0px'});
 previews.forEach(el=>{renderObserver.observe(el);observer.observe(el);});
}
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{clearMounts();observe();},180);},{passive:true});
document.addEventListener('visibilitychange',()=>{
 // Keep the current study intact when switching to a reference or another tab.
 if(document.hidden)clearMounts();
 else observe();
});
const skillIds=new Set(['sk-impeccable','sk-taste','sk-awesome','humanizer']);$('#skill-count').textContent=mattSkills.length+skillIds.size;
const titles={skills:['Agent skills','Browse design, writing and engineering skills and their original sources.'],explore:['Design studies','Try a preview or open a study for a closer look.'],sources:['Follow the source','Tools and libraries, standout examples, and the implementation tradeoffs.'],styles:['Find your visual language','Explore styles and their studies and source references.'],scroll:['Move through the possibilities','A small collection of scrolling experiments, alongside the wider palette.'],favorites:['Your shortlist','The choices you’ve saved. Compare them, or export the list for your next project.']};
function matchesStudy(d){
 const words=[d.id,d.title,d.summary,d.use,d.style,d.cue,d.category,d.kind,style(d.style)?.name,source(d.source)?.name,source(d.source)?.framework].join(' ').toLowerCase();
 return state.query.trim().toLowerCase().split(/\s+/).every(term=>words.includes(term));
}
// Spread WebGL backgrounds through the opening rows to keep the two-renderer limit.
const curated=demos.filter(d=>!d.effect.startsWith('vanta-'));
demos.filter(d=>d.effect.startsWith('vanta-')).forEach((demo,i)=>curated.splice(7+i*9,0,demo));
function filterDemos(){if(state.view==='skills')return demos.filter(d=>skillIds.has(d.id)&&matchesStudy(d));let list=curated.filter(d=>(state.view==='favorites'||!skillIds.has(d.id))&&(state.view!=='favorites'||state.saved.has(d.id))&&(state.view!=='scroll'||d.category==='Motion')&&(state.category==='All'||d.category===state.category)&&(!state.source||d.source===state.source)&&(!state.style||d.style===state.style)&&(!state.effort||d.effort===state.effort)&&(!state.query||matchesStudy(d)));if(state.sort==='alpha')list.sort((a,b)=>a.title.localeCompare(b.title));if(state.sort==='effort')list.sort((a,b)=>['Low','Medium','High'].indexOf(a.effort)-['Low','Medium','High'].indexOf(b.effort));return list;}
function sourceCard(s){const count=demos.filter(d=>d.source===s.id).length;return `<article class="source-card"><header><h3>${esc(s.name)}</h3>${s.githubStarsApprox?`<span class="star-count">☆ ~${esc(s.githubStarsApprox)}<br><small>14 OCT 2026</small></span>`:''}</header>${s.capture?`<button data-source-detail="${s.id}" style="padding:0;width:100%"><img class="source-frame" loading="lazy" decoding="async" src="assets/${s.id}.jpg" alt="Official ${esc(s.name)} reference capture" style="height:180px;object-fit:cover;object-position:center"></button>`:''}<p>${esc(s.bestFor||s.role||s.standouts?.join(', '))}</p><div class="license">${esc(s.license)}</div><p><b>Works with</b> · ${esc(s.framework)}</p><details><summary>Standout examples & implementation notes</summary><p>${esc(s.caveat||'Follow the exact upstream implementation and license.')}</p><code>${esc(s.install||'Follow official documentation')}</code><ul>${(s.demos||[]).map(d=>`<li><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.name)} ↗</a></li>`).join('')}${!s.demos?.length&&s.standouts?`<li>Explore in the official catalog: ${esc(s.standouts.join(', '))}</li>`:''}</ul></details><div class="links"><a href="${esc(s.url)}" target="_blank" rel="noopener">Official site ↗</a>${s.github?`<a href="${esc(s.github)}" target="_blank" rel="noopener">GitHub ↗</a>`:''}${count?`<button class="text-button" data-source="${s.id}">${count} local ${count===1?'study':'studies'} →</button>`:''}<button class="text-button" data-source-detail="${s.id}">Inspect source →</button></div></article>`;}
function syncControls(){$('#source-filter').value=state.source;$('#style-filter').value=state.style;$('#effort-filter').value=state.effort;$('#sort-filter').value=state.sort;$('#search').value=state.query;document.querySelectorAll('[data-category]').forEach(n=>{n.classList.toggle('active',n.dataset.category===state.category);n.setAttribute('aria-pressed',n.dataset.category===state.category);});document.querySelectorAll('[data-view]').forEach(n=>n.classList.toggle('active',n.dataset.view===state.view));$('#breadcrumb').textContent=state.view==='favorites'?'Shortlist':state.view[0].toUpperCase()+state.view.slice(1);}
function render(){clearMounts();syncControls();const [title,description]=titles[state.view];$('#section-title').textContent=title;$('#section-description').textContent=description;$('#filters').hidden=['styles','sources','skills'].includes(state.view);let html='';if(state.view==='skills'){const q=state.query.toLowerCase();const local=filterDemos();const matt=mattSkills.filter(x=>[x.name,x.description,x.group,x.invocation,'Matt Pocock'].join(' ').toLowerCase().includes(q));const directory=(list)=>`<div class="skill-directory">${list.map(x=>`<article class="skill-entry"><div><span>${x.invocation==='user'?'User-invoked':'Agent-invoked'}</span><h3>${esc(x.name)}</h3><p>${esc(x.description)}</p></div><a href="${esc(x.url)}" target="_blank" rel="noopener">View skill ↗</a></article>`).join('')}</div>`;const engineering=matt.filter(x=>x.group==='engineering'&&x.invocation==='model');const workflows=matt.filter(x=>x.group==='productivity'||x.invocation==='user');html=`<div class="skills-intro"><p>Browse skill guidance and examples from their original sources.</p></div>${local.length?`<section><h3 class="skills-heading">Design & writing</h3><div class="grid">${local.map(card).join('')}</div></section>`:''}${engineering.length?`<section><h3 class="skills-heading">Engineering</h3>${directory(engineering)}</section>`:''}${workflows.length?`<section><h3 class="skills-heading">Workflows & productivity</h3>${directory(workflows)}</section>`:''}<p class="skills-note">Matt Pocock’s collection · <a href="https://github.com/mattpocock/skills" target="_blank" rel="noopener">View source ↗</a> · Snapshot: 6 November 2026</p>${!local.length&&!matt.length?'<div class="empty">No matching skills.</div>':''}`;$('#result-count').textContent=(local.length+matt.length)+' skills';}else if(state.view==='sources'){const list=sources.filter(s=>[s.name,s.framework,s.bestFor,s.license].join(' ').toLowerCase().includes(state.query.toLowerCase()));html=`<div class="source-grid">${list.map(sourceCard).join('')}</div>`;$('#result-count').textContent=list.length+' sources';}else if(state.view==='styles'){const list=styles.filter(s=>[s.name,s.description].join(' ').toLowerCase().includes(state.query.toLowerCase()));html=`<div class="style-grid">${list.map(s=>{const d=demos.find(d=>d.style===s.id&&d.category==='Styles')||demos.find(d=>d.style===s.id);return `<article class="style-card">${preview(d,'style-preview')}<button class="style-info" data-style="${s.id}" style="text-align:left;width:100%"><h3>${s.name}</h3><p>${s.description}</p><small>${demos.filter(d=>d.style===s.id).length} studies · ${s.stack}</small></button></article>`;}).join('')}</div>`;$('#result-count').textContent=list.length+' styles';}else{const list=filterDemos();if(state.view==='scroll')html='<div class="scroll-intro"><div><h3>Some effects need a little more room.</h3><p>Open a full-page lab for pinned storytelling, horizontal travel, kinetic text, layered cards, and optional Lenis smoothing. A separate two-page experience runs Barba transitions.</p></div><a class="primary-button" href="scroll-lab.html" target="_blank" rel="noopener">Open the scroll lab ↗</a><a class="primary-button" href="journey.html" target="_blank" rel="noopener">Cinematic chapters ↗</a></div>';html+=list.length?`<div class="grid">${list.map(card).join('')}</div>`:`<div class="empty"><h3>${state.view==='favorites'?'A palette worth keeping.':'No studies in this combination.'}</h3><p>${state.view==='favorites'?'Save a study with the heart button to start your shortlist.':'Try a different source, style, or search.'}</p><button data-reset>Explore all studies →</button></div>`;$('#result-count').textContent=list.length+(list.length===1?' study':' studies');if(state.view==='scroll')html+=`<section class="inspiration-list"><h3>Worth visiting: real creative websites</h3><p class="source-note">Official showcase selections. These are external inspirations, not local reproductions. Some animations were not fully visually inspected.</p>${inspirations.map(s=>`<div class="inspiration-row"><div>${esc(s.name)}<br><small>${s.name.includes('A24')?'Independent creative example':'Creative-site inspiration'}</small></div><p>${esc(s.study)}</p><a href="${esc(s.url)}" target="_blank" rel="noopener">Visit site ↗</a></div>`).join('')}<div class="inspiration-row"><div>Lusion</div><p>Custom 3D storytelling and scroll-led brand experiences.</p><a href="https://lusion.co/" target="_blank" rel="noopener">Visit site ↗</a></div></section>`;}$('#content').innerHTML=html;observe();}
function navigate(view){state.view=view;state.category='All';state.source='';state.style='';state.effort='';state.query='';document.body.classList.remove('menu-open');history.replaceState(null,'','#'+view);render();scrollTo({top:0,behavior:state.paused?'instant':'smooth'});}
function reset(){state.source=state.style=state.effort=state.query='';state.category='All';state.sort='curated';if(state.view==='favorites')state.view='explore';render();}
function comparisonTray(){$('#compare-tray').hidden=!state.compare.size;$('#compare-count').textContent=state.compare.size+' / 3 selected';$('#compare-names').textContent=[...state.compare].map(id=>demos.find(d=>d.id===id).title).join(' · ');$('#compare-open').disabled=state.compare.size<2;}
function disposeDetail(){detailGeneration++;const previous=detailMounts;detailMounts=[];previous.forEach(m=>{try{m.dispose();}catch(error){console.warn('Study cleanup failed',error);}});}
function mountDetails(root){root.querySelectorAll('[data-effect]').forEach(el=>{try{detailMounts.push(mount(el,el.dataset.effect,()=>state.paused||document.hidden,notify));}catch(error){console.warn('Study preview could not start',error);el.insertAdjacentHTML('beforeend','<p>Preview unavailable. Use the full demo or official example below.</p>');}});}
const dialog=$('#detail'),homeTitle=document.title;
const currentId=()=>new URL(location.href).searchParams.get('study');
function clearRoute(){
 document.title=homeTitle;
 dialog.removeAttribute('aria-labelledby');
 dialog.classList.remove('focus-mode');
 if(!currentId())return;
 const url=new URL(location.href);
 url.searchParams.delete('study');
 history.replaceState(null,'',url);
}
function restoreRoute(){
 if(location.hash.startsWith('#study=')){
  const url=new URL(location.href);
  url.searchParams.set('study',url.hash.slice(7));
  url.hash='';
  history.replaceState(null,'',url);
 }
 const id=currentId();
 if(demos.some(d=>d.id===id))openDemo(id,false);
 else if(dialog.open)dialog.close();
 else if(id){clearRoute();notify('Study unavailable. Browse the collection below.');}
}
window.addEventListener('popstate',restoreRoute);
const accents={liquid:'#b9b4ed','particle-type':'#c9f795',stars:'#e5edff',wireframe:'#b5b2e0',sculpture:'#b5c6b0','vanta-net':'#b9d5a4','vanta-fog':'#d3dfbd','vanta-waves':'#426d75','vanta-globe':'#abc6a0','vanta-topology':'#89964e'};
function openDemo(id,push=true){
 const d=demos.find(d=>d.id===id);
 if(!d)return;
 const s=source(d.source),st=style(d.style),accent=accents[d.effect];
 const url=new URL(d.url,document.baseURI);
 if(push&&currentId()!==id){
  const route=new URL(location.href);
  route.searchParams.set('study',id);
  history[currentId()?'replaceState':'pushState'](null,'',route);
 }
 document.title=d.title+' — UI Atlas';
 clearMounts();disposeDetail();
 const filtered=filterDemos(),list=filtered.includes(d)?filtered:demos,index=list.indexOf(d);
 const neighbour=step=>list[(index+step+list.length)%list.length].id;
 const brief=[d.title+' · '+url.href,d.summary,d.cue,'Best for '+d.use,d.kind+' · '+s.name+' · '+d.effort+' effort',d.watch,d.lab?new URL(d.lab,url).href:'',d.official,s.license].filter(Boolean).join('\n');
 const markupText=markup(d.effect);
 const embedded=/^(st-|biz-|colour-themes|su-|am-|tx-|te-|im-|sc-|dp-|sk-|rb-|cr-|sg-|journey|drawer)/.test(d.effect);
 const notice=d.effect.startsWith('im-')?'IMAGE_STUDIES_NOTICES':d.effect.startsWith('te-')?'TEXT_STUDIES_NOTICES':/^(su-|tx-|am-)/.test(d.effect)?'INTERACTION_NOTICES':'THIRD_PARTY_NOTICES';
 $('#dialog-eyebrow').innerHTML=`<span id="study-heading">${esc(d.title)}</span>${list.length>1?`<button aria-label="Previous study" data-open="${neighbour(-1)}">←</button> ${index+1} / ${list.length} <button aria-label="Next study" data-open="${neighbour(1)}">→</button>`:''}`;
 dialog.setAttribute('aria-labelledby','study-heading');
 $('#detail-body').innerHTML=`<div class="detail-layout">
  <div class="detail-left">
   ${preview(d)}
   <p class="cue">${esc(d.cue)}</p>
   <div class="demo-controls">
    <button id="zoom-study" aria-pressed="false">Expand</button>
    <button id="restart">Restart ↻</button>
    <button id="pause-study">${state.paused?'Resume':'Pause'} motion</button>
    ${accent?`<label>Accent <input type="color" value="${accent}" aria-label="Demo accent color"></label>`:''}
    ${d.effect==='halftone'?'<label>Dot scale <input type="range" min="4" max="12" value="6" aria-label="Halftone dot scale"></label>':''}
    <button data-save="${d.id}">${state.saved.has(d.id)?'♥ Saved':'♡ Save study'}</button>
    <button data-compare="${d.id}" aria-pressed="${state.compare.has(d.id)}">⊞ Compare</button>
   </div><div role="status" class="study-status"></div>
  </div>
  <section class="detail-right">
   <div class="detail-tags">${esc(st?.name||d.category)} <span class="effort ${d.effort.toLowerCase()}">${d.effort} effort</span></div>
   <h2>${esc(d.title)}</h2><p>${esc(d.summary)}</p>
   <div class="detail-links">${d.lab?`<a class="primary-button" href="${d.lab}" target="_blank" rel="noopener">Full demo ↗</a>`:''}${d.effect==='colour-themes'?'<a href="colour-themes.json">Palette data ↗</a>':''}<button id="copy-brief">Copy agent brief</button><button id="copy-link">Copy link</button></div>
   <dl><dt>Best used for</dt><dd>${esc(d.use)}</dd>
   <dt>Implementation</dt><dd>${esc(d.kind)} · ${esc(s.name)}<br>${esc(d.watch)}</dd>
   <dt>Upstream licence and cost</dt><dd>${esc(s.license)}</dd></dl>
   <div class="detail-links"><a href="${esc(d.official)}" target="_blank" rel="noopener">Upstream reference ↗</a><button data-source-detail="${s.id}">Inspect source →</button></div>
   <details class="code-area"><summary>Implementation notes</summary>
    <p class="source-note">Upstream · ${esc(s.framework)}. ${esc(st?.watch||s.caveat)}</p><pre>${esc(s.install||'See the official documentation.')}</pre>
    ${embedded?'<p class="source-note">This preview embeds a separate demo. See the frame setup in the interaction code.</p>':`<p class="source-note">Local markup</p><pre id="study-code">${esc(markupText)}</pre><button data-copy-markup>Copy study markup</button>`}
    <div class="detail-links"><a href="${d.effect==='colour-themes'?'colour-themes.css':d.effect.startsWith('biz-')?'business-preview.css':'effects.css'}" target="_blank">CSS ↗</a><a href="${d.effect==='colour-themes'?'colour-themes.js':d.effect.startsWith('biz-')?'business-preview.js':'engines.js'}" target="_blank">Interactions ↗</a><a href="${notice}.txt" target="_blank">Notices ↗</a></div>
   </details>
   <details class="code-area" id="brief-text"><summary>Agent brief</summary><pre>${esc(brief)}</pre></details>
  </section></div>`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 const stage=$('.detail-left .preview');
 stage.setAttribute('aria-label',d.title+' preview');
 const generation=detailGeneration;
 requestAnimationFrame(()=>{if(dialog.open&&generation===detailGeneration)mountDetails(stage.parentNode);});
 const color=$('.demo-controls input[type=color]'),range=$('.demo-controls input[type=range]');
 if(color)color.oninput=()=>stage.style.setProperty('--accent',color.value);
 if(range)range.oninput=()=>stage.style.setProperty('--dot-scale',range.value+'px');
 const zoom=$('#zoom-study');
 const syncZoom=()=>{const full=dialog.classList.contains('focus-mode');zoom.textContent=full?'Restore':'Expand';zoom.setAttribute('aria-pressed',full);};
 syncZoom();zoom.onclick=()=>{dialog.classList.toggle('focus-mode');syncZoom();dialog.scrollTop=0;};
 $('#restart').onclick=()=>openDemo(id,false);
 $('#pause-study').onclick=e=>{state.paused=!state.paused;setPause();e.target.textContent=state.paused?'Resume motion':'Pause motion';};
 async function copy(text,message){
  try{await navigator.clipboard.writeText(text);notify(message);}
  catch{dialog.classList.remove('focus-mode');syncZoom();$('#brief-text').open=true;$('#brief-text').scrollIntoView();notify('Select the brief to copy it manually.');}
 }
 $('#copy-brief').onclick=()=>copy(brief,'Agent brief copied.');
 $('#copy-link').onclick=()=>copy(url.href,'Study link copied.');
}

function openSource(id){clearRoute();clearMounts();const s=source(id);if(!s)return;disposeDetail();$('#dialog-eyebrow').textContent='SOURCE REFERENCE / CHECKED 14 OCT 2026';$('#detail-body').innerHTML=`<div class="detail-right"><h2>${esc(s.name)}</h2><p>${esc(s.bestFor||s.role)}</p>${s.capture?`<img class="source-frame" loading="lazy" decoding="async" src="assets/${s.id}.jpg" alt="Captured official ${esc(s.name)} page" style="max-width:100%;border-radius:5px" onerror="this.hidden=true">`:''}<dl><dt>Stack</dt><dd>${esc(s.framework)}</dd><dt>License / cost</dt><dd>${esc(s.license)}</dd><dt>Implementation notes</dt><dd>${esc(s.caveat||s.role)}</dd>${s.githubStarsApprox?`<dt>GitHub popularity</dt><dd>Approximately ${esc(s.githubStarsApprox)} stars observed 14 October 2026. A popularity signal, not an implementation-quality score.</dd>`:''}</dl><div class="detail-links"><a class="primary-button" href="${esc(s.url)}" target="_blank" rel="noopener">Official site ↗</a>${s.github?`<a href="${s.github}" target="_blank" rel="noopener">Repository ↗</a>`:''}</div><h3 style="margin-top:25px;font-size:14px">Official examples to inspect</h3><div class="detail-links">${(s.demos||[]).map(d=>`<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.name)} ↗</a>`).join('')}${!s.demos?.length?esc(s.standouts?.join(' · ')||'No verified example available for this exact source.'):''}</div><p class="source-note">Official examples may be interactive, paid, or require an account. Screenshots are reference captures where available, not local component implementations.</p></div>`;if(!$('#detail').open)$('#detail').showModal();}
function compareOpen(){clearMounts();disposeDetail();const list=[...state.compare].map(id=>demos.find(d=>d.id===id));$('#comparison-body').innerHTML=`<div class="compare-grid" style="--columns:${list.length}">${list.map(d=>{const s=source(d.source);return `<section class="compare-cell">${preview(d)}<h3><a href="${d.url}">${d.title} ↗</a></h3><p>${esc(d.cue)}</p><span class="effort ${d.effort.toLowerCase()}">${d.effort} effort</span><p>${d.kind} · ${s.name}</p><dl><dt>Best for</dt><dd>${d.use}</dd><dt>Source stack</dt><dd>${esc(s.framework)}</dd><dt>License</dt><dd>${esc(s.license)}</dd><dt>Practical limitation</dt><dd>${esc(d.watch)}</dd></dl><div class="detail-links"><a href="${esc(d.official)}" target="_blank" rel="noopener">Upstream reference ↗</a></div></section>`;}).join('')}</div>`;$('#comparison').showModal();mountDetails($('#comparison-body'));}
function exportSaved(){const selected=demos.filter(d=>state.saved.has(d.id));if(!selected.length){notify('Save a few studies first.');return;}const md='# UI Atlas shortlist\n\nExported '+new Date().toISOString().slice(0,10)+'\n\n'+selected.map(d=>`## [${d.title}](${new URL(d.url,document.baseURI).href})\n\n- ${d.cue}\n- Source: [${source(d.source).name}](${d.official})\n- Preview: ${d.kind}\n- Effort: ${d.effort}\n- Use: ${d.use}\n- Caveat: ${d.watch}\n- Source license: ${source(d.source).license}\n`).join('\n');const url=URL.createObjectURL(new Blob([md],{type:'text/markdown'}));const a=document.createElement('a');a.href=url;a.download='ui-atlas-shortlist.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Shortlist exported.');}
document.addEventListener('click',e=>{const trigger=e.target.closest('[data-open]');if(trigger&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();e.stopPropagation();openDemo(trigger.dataset.open);}},{capture:true});
document.addEventListener('click',e=>{const n=e.target.closest('button,a');if(!n)return;if(n.dataset.style||n.dataset.source)document.body.classList.remove('menu-open');if(n.dataset.view)navigate(n.dataset.view);else if(n.dataset.open)return;else if(n.dataset.style){state.view='explore';state.category='All';state.style=n.dataset.style;state.source=state.query=state.effort='';render();$('#section-title').textContent=style(state.style).name+' studies';$('#section-title').scrollIntoView({behavior:state.paused?'instant':'smooth',block:'center'});}else if(n.dataset.source){state.view='explore';state.source=n.dataset.source;state.category='All';state.query=state.style=state.effort='';$('#detail').close();render();$('#section-title').textContent=source(state.source).name+' — local studies';$('#section-title').scrollIntoView({behavior:state.paused?'instant':'smooth',block:'center'});}else if(n.dataset.sourceDetail)openSource(n.dataset.sourceDetail);else if(n.dataset.category){state.category=n.dataset.category;render();}else if(n.dataset.save){const id=n.dataset.save;if(state.saved.has(id))state.saved.delete(id);else state.saved.add(id);save();document.querySelectorAll(`[data-save="${id}"]`).forEach(b=>{b.classList.toggle('selected',state.saved.has(id));b.setAttribute('aria-pressed',state.saved.has(id));b.innerHTML=b.closest('.preview-actions')?(state.saved.has(id)?'♥':'♡'):(state.saved.has(id)?'♥ Saved':'♡ Save study');});if(state.view==='favorites'&&!$('#detail').open)render();}else if(n.dataset.compare){const id=n.dataset.compare;if(state.compare.has(id))state.compare.delete(id);else if(state.compare.size<3)state.compare.add(id);else{notify('Compare up to three studies at a time.');return;}document.querySelectorAll(`[data-compare="${id}"]`).forEach(b=>{b.classList.toggle('selected',state.compare.has(id));b.setAttribute('aria-pressed',state.compare.has(id));});comparisonTray();}else if(n.hasAttribute('data-reset'))reset();else if(n.hasAttribute('data-replay'))detailMounts.forEach(m=>m.replay());else if(n.hasAttribute('data-copy-markup'))navigator.clipboard.writeText($('#study-code').textContent).then(()=>notify('Study markup copied.')).catch(()=>notify('Clipboard unavailable; select the markup to copy.'));});
$('#motion-toggle').onclick=()=>{state.paused=!state.paused;setPause();};$('#mobile-menu').onclick=()=>document.body.classList.toggle('menu-open');
document.addEventListener('click',event=>{
 if(!event.target.closest('.sidebar,#mobile-menu'))document.body.classList.remove('menu-open');
});
$('#reset').onclick=reset;$('#search').addEventListener('input',e=>{state.query=e.target.value;render();scrollTo(0,0);});for(const [sel,key] of [['#source-filter','source'],['#style-filter','style'],['#effort-filter','effort'],['#sort-filter','sort']])$(sel).onchange=e=>{state[key]=e.target.value;render();};
dialog.addEventListener('keydown',event=>{
 if(event.target.closest('input,textarea,select,.preview,details')||event.metaKey||event.altKey||event.ctrlKey)return;
 const action={ArrowRight:'Next study',ArrowLeft:'Previous study'}[event.key];
 if(action){event.preventDefault();dialog.querySelector('[aria-label="'+action+'"]')?.click();}
});
$('#detail-close').onclick=()=>$('#detail').close();$('#detail').addEventListener('close',()=>{if($('#detail').open)return;clearRoute();disposeDetail();observe();});$('#compare-close').onclick=()=>$('#comparison').close();$('#comparison').addEventListener('close',()=>{disposeDetail();observe();});$('#compare-open').onclick=compareOpen;$('#compare-clear').onclick=()=>{state.compare.clear();comparisonTray();render();};$('#export-shortlist').onclick=exportSaved;
document.addEventListener('keydown',e=>{if(!document.querySelector('dialog[open]')&&e.key==='/'&&!e.target.matches('input,textarea')){e.preventDefault();$('#search').focus();}});
window.addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(v.startsWith("study="))restoreRoute();else if(titles[v])navigate(v);});if(titles[location.hash.slice(1)])state.view=location.hash.slice(1);render();comparisonTray();restoreRoute();
