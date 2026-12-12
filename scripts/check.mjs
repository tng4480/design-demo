import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const catalog=JSON.parse(await readFile('dist/catalog.json','utf8'));
assert(catalog.styles.length>=24,'Original and business styles must be represented');
for(const key of ['demos','sources','styles'])assert.equal(new Set(catalog[key].map(x=>x.id)).size,catalog[key].length,`${key}: duplicate IDs`);
for(const style of catalog.styles)assert(catalog.demos.some(d=>d.style===style.id),`${style.name}: no study`);
for(const demo of catalog.demos){if(demo.previewImage)assert((await stat('dist/'+demo.previewImage)).size>0,`${demo.id}: missing preview`);assert(catalog.sources.some(s=>s.id===demo.source),`${demo.id}: missing source`);assert(['Low','Medium','High'].includes(demo.effort));assert.match(demo.official,/^https:\/\//);assert(demo.watch&&demo.kind);}
for(const source of catalog.sources.filter(s=>s.capture))await stat(`dist/assets/${source.id}.jpg`);
for(const file of ['dist/transition-studies.js','scripts/interaction-build.mjs','dist/skill-lab/lab.js','dist/design-prompts/studies.js','dist/app.js','dist/engines.js','dist/neuro-noise.js','scripts/paper-shaders-build.mjs','dist/playground.js','dist/helmet.js','dist/icons.js','scripts/tabler-assets.mjs','dist/scroll-lab.js','dist/transitions/transition.js','dist/journey.js','scripts/generate-catalog.mjs','scripts/vendor.mjs']){const r=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);}
for(const file of ['transition-studies.html','transition-studies.js','transition-studies.css','interactions.html','INTERACTION_NOTICES.txt','AMICRO_LICENSE.txt','skills.html','skill-lab/lab.js','skill-lab/lab.css','skill-lab/NOTES.txt','design-prompts.html','design-prompts/studies.css','design-prompts/studies.js','drawer.html','VAUL_NOTICES.txt','shadergradient-scroll.html','shadergradient-app/story.css','SHADERGRADIENT_NOTICES.txt','shadergradient-demo-source.txt','componentry.html','componentry-app/lab.css','COMPONENTRY_LICENSE.txt','COMPONENTRY_NOTES.txt','neuro-noise.html','neuro-noise.css','neuro-noise.js','vendor/paper-neuro.js','PAPER_SHADERS_LICENSE.txt','PAPER_SHADERS_NOTICE.txt','shadcn.html','SHADCN_NOTICES.txt','shadcn-app/lab.css','react-bits.html','react-bits-frame.html','REACT_BITS_LICENSE.txt','assets/react-bits/orbit-pastel.svg','assets/react-bits/studio-pastel.svg','assets/react-bits/orbit.svg','assets/react-bits/studio.svg','index.html','atlas.css','effects.css','scroll-lab.html','scroll-lab.css','catalog.json','transitions/a.html','transitions/b.html','journey.html','journey.js','journey.css','icons.html','icons.js','icons.css','helmet.js','tabler-icons.json','TABLER_LICENSE.txt','vendor/gsap.js','vendor/ScrollTrigger.js','vendor/motion.js','vendor/lenis.js','vendor/lenis.css','vendor/barba.js','vendor/three.module.js','vendor/three.core.js','vendor/three-vanta.js','vendor/vanta.net.js','vendor/vanta.fog.js','vendor/vanta.waves.js','vendor/vanta.globe.js','vendor/vanta.topology.js','vendor/p5.js','THIRD_PARTY_NOTICES.txt'])assert((await stat('dist/'+file)).size>0,`${file}: empty`);
const notices=await readFile('dist/THIRD_PARTY_NOTICES.txt','utf8');for(const lib of ['motion','gsap','lenis','three','@barba/core','vanta','three-vanta','p5','react','react-dom','framer-motion'])assert(notices.includes('## '+lib),`${lib}: missing notice`);
const icons=JSON.parse(await readFile('dist/tabler-icons.json','utf8'));assert.equal(icons.entries.length,6238);assert(icons.entries.some(i=>i.name==='home'&&i.style==='outline'));assert(icons.entries.some(i=>i.style==='filled'));
assert.equal(catalog.demos.filter(d=>d.kind==='Runs React Bits').length,8);
assert.equal(catalog.demos.filter(d=>d.effect.startsWith('sc-')).length,4);
assert.equal(catalog.demos.filter(d=>d.kind==='Runs Componentry').length,3);
assert(catalog.demos.some(d=>d.id==='shadergradient-scroll'&&d.kind==='Runs Shader Gradient'));
assert(catalog.demos.some(d=>d.id==='drawer'&&d.kind==='Runs Vaul'));
const drawerPage=await readFile('dist/drawer.html','utf8');
for(const [,file] of drawerPage.matchAll(/(?:src|href)="(drawer-app\/[^"]+)"/g))assert((await stat('dist/'+file)).size>0,`Drawer asset missing: ${file}`);
assert.equal(catalog.demos.filter(d=>d.effect.startsWith('dp-')).length,4);
assert.equal(catalog.demos.filter(d=>d.effect.startsWith('sk-')).length,3);
const localFrames=JSON.parse(await readFile('componentry/images.json','utf8'));for(const file of Object.values(localFrames))assert((await stat('dist/'+file)).size>0,`Missing scroll artwork: ${file}`);
const rbPage=await readFile('dist/react-bits.html','utf8');assert(rbPage.includes('react-bits-app/app-'));


assert.equal(catalog.demos.filter(d=>d.kind==='Runs Skiper UI').length,6);
assert.equal(catalog.demos.filter(d=>d.kind==='Runs Amicro').length,1);


for(const id of ["am-cart","su-gooey","sp-home"])assert(!catalog.demos.some(d=>d.id===id));
for(const id of ["tx-clip","tx-zoom"])assert(catalog.demos.some(d=>d.id===id&&d.category==="Motion"&&d.kind==="Runs GSAP"));

assert(catalog.demos.some(d=>d.id==="su-preloader"&&d.kind==="Original study"));

assert.equal(catalog.demos.filter(d=>d.kind==='Runs Motion-Primitives').length,3);
const textPage=await readFile('dist/text-preview.html','utf8');
for(const [,file] of textPage.matchAll(/(?:src|href)="(text-app\/[^\"]+)"/g))assert((await stat('dist/'+file)).size>0);
for(const file of ['MOTION_PRIMITIVES_LICENSE.txt','TEXT_STUDIES_NOTICES.txt'])assert((await stat('dist/'+file)).size>0);

for(const id of ['im-reveal','im-fade','im-push'])assert(catalog.demos.some(d=>d.id===id));
for(const file of ['image-preview.html','image-studies.js','image-studies.css','IMAGE_STUDIES_NOTICES.txt','assets/react-bits/landscape.svg'])assert((await stat('dist/'+file)).size>0);
assert.equal(spawnSync(process.execPath,['--check','dist/image-studies.js']).status,0);

for(const id of ['operations','casework','board','report','fonts'])assert(catalog.demos.some(d=>d.id==='business-'+id));
assert.equal(spawnSync(process.execPath,['--check','dist/business-preview.js']).status,0);

assert(catalog.demos.some(d=>d.id==="humanizer" && d.source==="humanizer"));

const colourData=JSON.parse(await readFile("dist/colour-themes.json","utf8"));
for(const key of ["roles","themes","accentSets"])assert.equal(new Set(colourData[key].map(x=>x.id)).size,colourData[key].length);
for(const t of colourData.themes){assert(colourData.accentSets.some(a=>a.id===t.accents));for(const v of Object.values(t.tokens))assert.match(v,/^#[a-f0-9]{6}$/i);}
for(const a of colourData.accentSets)for(const v of Object.values(a.tokens))assert.match(v,/^#[a-f0-9]{6}$/i);
assert(catalog.demos.some(d=>d.id==="colour-themes"&&d.category==="Color"));
assert.equal(spawnSync(process.execPath,["--check","dist/colour-themes.js"]).status,0);
for(const f of ["colour-themes.html","colour-themes.css","colour-themes.js"])assert((await stat("dist/"+f)).size>0);

const {enrich}=await import('./study-guide.mjs');
const guide=await readFile('dist/agents.html','utf8');
assert.equal(guide.match(/<article id=/g)?.length,catalog.demos.length);
for(const demo of catalog.demos){
 const expected=enrich(demo);
 assert.equal(demo.url,expected.url,demo.id);
 assert.equal(demo.cue,expected.cue,demo.id);
 assert.equal(demo.lab,expected.lab,demo.id);
 assert(guide.includes(`href="${demo.url}"`)&&guide.includes(`id="${demo.id}"`),demo.id);
 if(demo.lab){
  const lab=new URL(demo.lab,'https://example.org/design-demo/');
  assert(lab.pathname.startsWith('/design-demo/'));
  const page=await readFile('dist/'+lab.pathname.slice('/design-demo/'.length),'utf8');
  if(lab.hash)assert(page.includes(`id="${lab.hash.slice(1)}"`),demo.id);
 }
}
for(const file of ['studio.css','embedded.css'])assert((await stat('dist/'+file)).size);
console.log(`Validated ${catalog.demos.length} studies, ${catalog.sources.length} sources, ${catalog.styles.length} styles, agent guide, study links, script syntax, local assets, and library notices.`);
