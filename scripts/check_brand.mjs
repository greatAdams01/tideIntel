import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const modules=process.env.TIDEINTEL_NODE_MODULES || '/Users/greatadams/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules';
const {chromium}=createRequire(path.join(modules,'package.json'))('playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
try {
  for (const [name,width,height] of [['desktop',1440,1000],['mobile',390,844]]) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(pathToFileURL(path.join(root,'brand/index.html')).href);
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:path.join(root,`brand/previews/reference-${name}.png`)});
    const state=await page.evaluate(()=>({
      pageWidth:document.documentElement.scrollWidth,viewport:innerWidth,
      brokenImages:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.getAttribute('src')),
      fonts:{manrope:document.fonts.check('400 16px Manrope'),mono:document.fonts.check('400 16px "Roboto Mono"')},
      links:[...document.querySelectorAll('[href]')].map(a=>a.getAttribute('href'))
    }));
    const missing=[];
    for (const link of state.links) {
      if (!link||link.startsWith('#')||/^(https?:|mailto:)/.test(link))continue;
      try {await fs.access(path.resolve(root,'brand',decodeURIComponent(link.split('#')[0])))}catch{missing.push(link)}
    }
    for (const section of ['colour','applications']) {
      await page.locator(`#${section}`).scrollIntoViewIfNeeded();
      await page.screenshot({path:path.join(root,`brand/previews/reference-${name}-${section}.png`)});
    }
    results.push({name,viewport:width,pageWidth:state.pageWidth,brokenImages:state.brokenImages,missingLinks:missing,fonts:state.fonts,errors});
    if(state.pageWidth>width||state.brokenImages.length||missing.length||errors.length||!state.fonts.manrope||!state.fonts.mono)throw Error(JSON.stringify(results));
    await page.close();
  }
  await fs.writeFile(path.join(root,'brand/browser-checks.json'),JSON.stringify({checkedAt:new Date().toISOString(),results},null,2)+'\n');
  console.log(JSON.stringify(results,null,2));
} finally {await browser.close()}
