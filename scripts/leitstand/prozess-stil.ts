/** Das Aussehen des Blocks „Prozess“; er nimmt Farben und Schrift aus `seite-stil.ts` und kommt dahinter. */

const SCREEN = `
.health{font-size:20px;line-height:1.35}.health strong{font-weight:600}.process .neck{margin-top:8px}.neck strong{font-weight:600}
.mark{display:inline-block;width:.8em;height:.8em;margin-right:.4em;fill:currentColor;vertical-align:-.04em}
.flow{list-style:none;margin:22px 0 0;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));column-gap:18px}
.flow li{margin:0}.station{position:relative;display:flex;flex-direction:column;background:var(--plane);padding:12px 10px 14px;font-size:14px;line-height:1.35;overflow-wrap:normal;hyphens:auto}
.station h3{font-size:15px;margin:0}.station b{font-weight:500;font-size:32px;line-height:1.15}.station span{color:var(--dim)}.station .word,.chip{font-weight:600;color:var(--ink)}.station .word{margin-top:4px}
.station.tight{box-shadow:inset 0 0 0 3px var(--ink)}.station.void b{color:var(--dim)}
.chip{display:inline-block;align-self:start;margin:6px 0 2px;padding:3px 8px;background:var(--ink);color:var(--bg)!important;font-size:14px;line-height:1.3}
.dots{display:flex;flex-wrap:wrap;gap:3px;min-height:10px;margin:4px 0 6px}.dots i{width:10px;height:10px;background:var(--proven)}.dots .f,.station span>.f{background:none;box-shadow:inset 0 0 0 2px var(--proven)}.station span>.f{display:inline-block;width:10px;height:10px;margin-right:5px}.flow+.note{margin-top:14px}
.next{position:absolute;left:100%;top:26px;width:18px;height:12px;fill:none;stroke:var(--dim);stroke-width:2}
.loop .next{display:none}
.loop{grid-column:3/5;grid-row:2;position:relative;font-size:15px;line-height:1.35;text-align:center}
.bend{position:relative;display:block;height:20px;margin:6px 24% 6px;border:2px solid var(--ink);border-top:0}.bend svg{position:absolute;left:-7px;top:-3px;width:12px;height:9px;fill:var(--ink)}
.turn{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 20px;margin-top:20px;padding:12px 16px;background:var(--plane);line-height:1.4}.turn.you{background:var(--you);color:var(--on)}.turn.you .chip{background:var(--on);color:var(--you)!important}
.turn a{font-weight:600}.turn .word{font-weight:600;white-space:nowrap}.turn small{grid-column:1/-1;color:inherit;font-size:15px}
.rows{margin:20px 0 0}.rows>div{display:grid;grid-template-columns:minmax(150px,220px) minmax(0,1fr) 200px;gap:2px 20px;padding:10px 0;border-top:1px solid var(--rest)}
.rows dt{font-weight:600}.rows dd{margin:0}.rows small{display:block;font-size:15px}.rows dd:last-child{text-align:right}.rows .word{font-weight:600}.rows .word small{font-weight:400;max-width:24ch;margin-left:auto}
.process details{margin-top:0}
.process table{font-size:15px;min-width:660px}.process td:nth-child(3),.process td:nth-child(4),.process th:nth-child(3),.process th:nth-child(4){text-align:left;white-space:normal}.process td:nth-child(3){min-width:200px}.process td{overflow-wrap:normal}
.means{margin:0}.means dt{font-weight:600;margin-top:12px}.means dd{margin:0;color:var(--dim);font-size:15px;max-width:62ch}
.process .note{color:var(--dim);font-size:15px;margin-top:10px}
@media screen and (max-width:760px){
.flow{grid-template-columns:minmax(0,1fr);row-gap:20px}
.station{display:grid;grid-template-columns:52px minmax(0,1fr);column-gap:12px;font-size:15px}.station>*{grid-column:2}.station b{grid-column:1;grid-row:1/span 7}.station.void{padding-block:8px}.station.void b{font-size:24px;line-height:1.2}
.chip{justify-self:start}.next{left:28px;top:100%;width:20px;height:14px;transform:rotate(90deg);margin-top:3px}
.loop .next{display:none}
.station:has(+.loop) .next{display:none}.loop .next{display:block;grid-column:2}
.loop{grid-column:auto;grid-row:auto;display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;align-items:center;text-align:left;padding-left:12px}.bend{height:26px;width:26px;margin:0}
.turn,.rows>div{grid-template-columns:minmax(0,1fr) auto;gap:2px 12px}.rows dd:nth-of-type(1){grid-column:1/-1;grid-row:2}.rows .word small{max-width:18ch}
.process table{min-width:0}.process thead{display:none}.process table,.process tbody,.process tr,.process th,.process td{display:block;text-align:left!important;white-space:normal!important}.process tr{padding:10px 0;border-top:1px solid var(--rest)}.process td,.process th{border:0;padding:1px 0;font-size:15px}.process tbody th{font-weight:600;font-size:16px}.process td{display:grid;grid-template-columns:120px minmax(0,1fr);gap:10px}.process td::before{content:attr(data-label);color:var(--dim)}.process tr>:nth-child(6){display:grid}}
@media (forced-colors:active){.dots i{forced-color-adjust:none;background:CanvasText}.dots .f,.station span>.f{forced-color-adjust:none;background:Canvas;border:2px solid CanvasText}.station,.turn{border:1px solid CanvasText}.station.tight{border:3px solid CanvasText}.chip{border:1px solid CanvasText}}`

/** Gedruckt steht alles offen da, und keine Station, keine Zeile bricht um. */
const PRINT = `
@media print{.means{columns:2;column-gap:28px}.means>div:first-child dt{margin-top:0}.station,.loop,.turn,.rows>div,.means>div{break-inside:avoid}.flow,.health,.neck{break-inside:avoid;break-after:avoid}.process h4{break-after:avoid}}`

export const processCss = SCREEN + PRINT
