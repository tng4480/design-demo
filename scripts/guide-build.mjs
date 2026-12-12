import {readFile,writeFile} from 'node:fs/promises';
import {enrich} from './study-guide.mjs';
const catalog=JSON.parse(await readFile('dist/catalog.json','utf8'));
// Never use the first example in a source directory as a substitute for an unrelated study.
const sourceOnly=new Set(['wire-orbit','iso-layers','kinetic-headline','deco-ticket','deco-mark','framer-showcase','aurora','magnetic-dock']);
const reference={'liquid-metal':'Liquid Metal','glass-nav':'Morphic Navbar'};
catalog.demos=catalog.demos.map(d=>{
 const source=catalog.sources.find(s=>s.id===d.source);
 if(reference[d.id])d.official=source.demos.find(x=>x.name===reference[d.id]).url;
 if(sourceOnly.has(d.id))d.official=source.url;
 return enrich(d);
});
const {demos,sources,styles}=catalog;
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const entries=demos.map(d=>{
 const s=sources.find(x=>x.id===d.source);
 const style=styles.find(x=>x.id===d.style)?.name||d.category;
 return `<article id="${d.id}"><small>${safe(style)} · ${safe(d.kind)} · ${d.effort} effort</small>
<h2><a href="${d.url}">${safe(d.title)} ↗</a></h2>
<p>${safe(d.summary)} ${safe(d.cue)}</p>
<p><strong>Use for</strong> ${safe(d.use)}</p><p>${safe(d.watch)}</p>
${d.lab?`<a href="${d.lab}">Full demo</a> · `:''}<a href="${safe(d.official)}">${safe(s.name)} reference</a> · <code>${d.id}</code></article>`;
});
await writeFile('dist/catalog.json',JSON.stringify(catalog,null,2));
await writeFile('dist/agents.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>UI Atlas | Agent guide</title><link rel="alternate" type="application/json" href="catalog.json">
<style>body{max-width:1080px;margin:auto;background:#fafaf7;color:#213228;padding:5vw;font:16px/1.5 system-ui}a{color:#32562c;text-underline-offset:4px}h1{font:italic clamp(36px,6vw,68px) Georgia;margin:30px 0 10px}p{max-width:72ch}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:32px;margin-top:40px}article{border-top:1px solid #a8b59f;padding:20px 0;font-size:14px}article:target{background:#edf2da}h2{margin:8px 0;letter-spacing:-.04em}small{color:#49634b}code{overflow-wrap:anywhere}</style>
<a href="index.html">← UI Atlas</a><h1>Agent guide</h1>
<p>Search these ${demos.length} studies by interaction or use case. Open a title to try the effect. Each study has a permanent link and a copyable design brief.</p>
<p>For structured access, read <a href="catalog.json">catalog.json</a>. Filter <code>demos</code> by category, style, use or effort. Resolve <code>url</code> and optional <code>lab</code> relative to the catalog. Follow <code>cue</code> to inspect the behaviour. Join <code>source</code> to <code>sources.id</code> for the framework and licence. Check <code>kind</code> and <code>watch</code> before attributing an example to a library.</p>
<main>${entries.join('\n')}</main></html>`);
