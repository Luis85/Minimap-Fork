/** Das Aussehen des Schaubilds „Soll und Ist“; Schrift und Grautöne kommen aus `seite-stil.ts`. Grün heißt nur hier gebaut. */

const SCREEN = `
.arch{--done:light-dark(#8edcab,#1c7a45);--left:light-dark(#dcdcd8,#3d3d3a)}
.whole,.face{background:linear-gradient(var(--done),var(--done)) 0 0/var(--go) 100% no-repeat var(--left)}.whole{height:26px;margin:14px 0 6px}
.arch>.note{margin-bottom:16px}.layer{background:var(--plane);padding:14px}.layer>h3{color:var(--dim);font-size:15px;margin:0 0 10px}.layer .note{margin:12px 0 8px}
.parts{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,212px),1fr));align-items:start}
.part{margin:0;border:0}.face{display:block;padding:11px 13px;font-weight:400}summary.face:hover{text-decoration:none}summary.face:hover h4{text-decoration:underline;text-underline-offset:3px}summary.face::-webkit-details-marker{display:none}
.part.none{border:1.5px solid var(--dim);padding:10px 12px}
.head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:0 10px}.head h4{margin:0;font-size:16px;line-height:1.3}.head em{font-style:normal;font-weight:600;font-size:14px;white-space:nowrap}.small h4{font-size:15px}
.part p{display:grid;grid-template-columns:34px minmax(0,1fr);font-size:14px;line-height:1.4;margin-top:7px}.part p b{font-weight:600}
.part ul{list-style:none;padding:10px 13px 12px;background:var(--bg);font-size:14px;line-height:1.4}.part li{padding-left:18px;position:relative}.part li::before{content:"";position:absolute;left:0;top:5px;width:10px;height:10px;background:var(--left)}.part li.on::before{background:var(--done)}.part li b{font-weight:600}.part li small{display:inline}
.leads{display:flex;justify-content:center;align-items:center;gap:10px;max-width:none;padding:5px 0;color:var(--dim);font-size:14px}.leads svg{width:14px;height:24px;flex:none;fill:none;stroke:var(--ink);stroke-width:2}
@media (forced-colors:active){.whole,.face{forced-color-adjust:none;background:linear-gradient(90deg,Highlight var(--go),Canvas 0);color:CanvasText;border:1px solid CanvasText}.face{background:Canvas;border-left:8px solid Highlight}}`

const PRINT = `
@media print{.arch{--done:#8edcab;--left:#dcdcd8}.parts{grid-template-columns:repeat(3,minmax(0,1fr))}.tiles{grid-template-columns:repeat(4,minmax(0,1fr))}.part,.leads{break-inside:avoid}.leads,.layer>h3{break-after:avoid}.whole{break-after:avoid}}`

export const architectureCss = SCREEN + PRINT
