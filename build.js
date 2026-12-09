import {build} from 'esbuild'
import {copyFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
const pages=['index','overview','savings','payments','simulator','activity','settings','escrow','wallet','guide']
rmSync('dist',{recursive:true,force:true})
mkdirSync('dist')
for(const [src,dest] of [['node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2','dm.woff2'],['styles.css','styles.css'],['brand.svg','brand.svg']])copyFileSync(src,'dist/'+dest)
for(const page of pages){
 const dir=page==='index'?'dist':'dist/'+page
 mkdirSync(dir,{recursive:true})
 writeFileSync(dir+'/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Headroom · ${page==='index'?'Stellar treasury':page[0].toUpperCase()+page.slice(1)}</title><link rel="icon" href="/brand.svg"><link rel="preload" as="font" href="/dm.woff2" crossorigin><link rel="stylesheet" href="/styles.css"></head><body data-page="${page}"><div id="splash"><img src="/brand.svg" width="72" alt="Headroom"></div><script>if(sessionStorage.floatStarted)document.querySelector('#splash').remove();sessionStorage.floatStarted=1</script><canvas id="waves" aria-hidden="true"></canvas><div id="app"></div><dialog></dialog><div role="status" id="toast"></div><script type="module" src="/app.js"></script></body></html>`)
}
await build({entryPoints:['app.js'],outdir:'dist',bundle:true,format:'esm',splitting:true,inject:['shim.js'],define:{'process.env.NODE_ENV':'"production"','global':'globalThis'},minify:true,platform:'browser',target:'es2022'})
