/**
 * Messseite zu remote-control/228: zwei Seiten, die sich nur in der Angabe zur Statusleiste unterscheiden. Eigener
 * Port, keine Daten, keine Verbindung zu Minimap. Aufruf: `node server.mjs [Port]`, Ende mit Strg+C, spätestens nach einer Stunde.
 */
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'

const port = Number(process.argv[2] ?? 47990)
const kinds = { heute: '', oben: '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">' }

const page = (kind) => `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Kopf ${kind}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#111419"><meta name="color-scheme" content="dark">${kinds[kind]}
<link rel="manifest" href="/${kind}.webmanifest">
<style>
*{box-sizing:border-box}body{margin:0;color:#ebeff5;background:#111419;font:15px/1.5 system-ui}
#probe{position:fixed;visibility:hidden;height:env(safe-area-inset-top)}
header{position:fixed;inset:var(--top,28px) 0 auto;display:flex;gap:8px;align-items:center;height:44px;padding:0 16px;background:#111419}
header b{flex:1;font-size:17px}header i{display:grid;place-items:center;width:44px;height:44px;font-style:normal;border:1px solid #45536b;border-radius:99px}
#rule{position:absolute;inset:0 0 auto}#rule span{position:absolute;right:0;left:0;color:#a4afbf;font-size:10px;line-height:10px;border-top:1px solid #45536b}
main{position:relative;padding:190px 16px 40px}output{display:block;margin:12px 0;white-space:pre-line;font-size:17px}
button{min-width:64px;min-height:48px;margin:0 8px 8px 0;color:#ebeff5;font:inherit;background:#2b333e;border:0;border-radius:12px}
</style></head><body><div id="probe"></div><div id="rule"></div><header><i>←</i><b>Titel ${kind}</b><i>＋</i></header>
<main><output></output><button data-by="-4">höher</button><button data-by="4">tiefer</button><button id="lines">Linien</button></main>
<script>
const $=(q)=>document.querySelector(q);let top_=28
for(let y=0;y<180;y+=10){const s=document.createElement('span');s.style.top=y+'px';s.textContent=y;$('#rule').append(s)}
function show(){document.documentElement.style.setProperty('--top',top_+'px')
$('output').textContent=['Fassung: ${kind}','Vom Homescreen: '+(navigator.standalone?'ja':'nein'),'Kopf beginnt bei: '+top_,'innerHeight: '+innerHeight,'screen.height: '+screen.height,'Rand oben laut iOS: '+$('#probe').offsetHeight,'iOS: '+((navigator.userAgent.match(/Version\\/[\\d.]+/)||['?'])[0])].join('\\n')}
document.onclick=({target})=>{if(target.dataset.by){top_=Math.max(0,top_+Number(target.dataset.by));show()}if(target.id==='lines')$('#rule').hidden=!$('#rule').hidden}
addEventListener('resize',show);show()
</script></body></html>`

const manifest = (kind) =>
  JSON.stringify({ name: `Kopf ${kind}`, short_name: `Kopf ${kind}`, id: `/${kind}`, start_url: `/${kind}`, scope: `/${kind}`, display: 'standalone', background_color: '#111419', theme_color: '#111419' })

const server = createServer(({ method, url }, response) => {
  const [, kind, ending] = url?.match(/^\/(heute|oben)(\.webmanifest)?$/) ?? []
  if (method !== 'GET' || !kind) return response.writeHead(404).end()
  response.writeHead(200, { 'Content-Type': ending ? 'application/manifest+json' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(ending ? manifest(kind) : page(kind))
})
server.listen(port, () => {
  for (const { address, family, internal } of Object.values(networkInterfaces()).flat())
    if (family === 'IPv4' && !internal) for (const kind of Object.keys(kinds)) console.log(`http://${address}:${port}/${kind}`)
})
setTimeout(() => process.exit(), 3_600_000)
