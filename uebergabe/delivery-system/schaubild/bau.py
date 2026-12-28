import html
esc=html.escape
class Sheet:
    def __init__(s): s.o=[]
    def box(s,x,y,w,h,title,rows=(),kind='n'):
        s.o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" class="{kind}"/>')
        s.o.append(f'<text x="{x+14}" y="{y+26}" class="t {kind}t">{esc(title)}</text>')
        for i,r in enumerate(rows): s.o.append(f'<text x="{x+14}" y="{y+48+i*18}" class="r {kind}r">{esc(r)}</text>')
    def line(s,d,cls='kan',both=False):
        a=f' marker-end="url(#a-{cls})"'+(f' marker-start="url(#a-{cls})"' if both else '')
        s.o.append(f'<path d="{d}" class="l {cls}"{a}/>')
    def text(s,x,y,t,cls='lab',anchor='start'): s.o.append(f'<text x="{x}" y="{y}" class="{cls}" text-anchor="{anchor}">{esc(t)}</text>')
    def svg(s,w,h,cls,label,pre):
        defs=''.join(f'<marker id="a-{c}{pre}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="f-{c}"/></marker>' for c in('kan','code','frei','rede'))
        body='\n'.join(s.o)
        for c in('kan','code','frei','rede'): body=body.replace(f'url(#a-{c})',f'url(#a-{c}{pre})')
        return f'<svg viewBox="0 0 {w} {h}" class="{cls}" role="img" aria-label="{esc(label)}"><defs>{defs}</defs>{body}</svg>'
LABEL='Du sprichst mit jeder Session. Alle Rollen reden über einen Kanal in Git. Der Delivery Manager verteilt Aufträge an Codex 1 und 2, Code fließt über den Fork und seine CI ins Hauptprojekt. Übertrag und Merge gibst nur du frei.'
# ---- breit
b=Sheet()
b.box(440,14,280,74,'Du',['entscheidest, priorisierst, gibst frei'],'du')
X=[10,202,394,586,778,970]; W=180
R=[('Inbox',['deine Anlaufstelle,','verteilt Anliegen,','bündelt Fragen'],'n'),('Product Manager',['Prioritäten, Nutzen,','holt Rat ein,','beauftragt UX'],'n'),('Solution Architekt',['Zielbild und Konzepte','liest Tickets gegen,','zeichnet Soll und Ist'],'n'),('PO Delivery System',['entwickelt System, Skills','und Prozesse weiter,','eigenes Epic, Versionen'],'n'),('Agile Coach',['belegt Verbesserungen,','führt das Improvement','Backlog'],'n'),('UX Designer',['Ansichten und Texte','pausiert seit 28.12.'],'p')]
b.o.append('<path d="M580 88V130M100 130H1060" class="l rede"/>')
b.text(724,120,'Gespräch, in jeder Session möglich','lab rede')
for x,(t,r,k) in zip(X,R):
    b.line(f'M{x+90} 130V166','rede'); b.box(x,170,W,112,t,r,k)
for i,x in enumerate(X):
    if i<5: b.line(f'M{x+90} 288V334','kan',True)
b.o.append('<rect x="10" y="340" width="1140" height="66" rx="10" class="bar"/>')
b.text(28,368,'Gemeinsamer Kanal','bart'); b.text(28,390,'Branch „koordination“ im Fork','barr')
b.text(330,368,'Nachrichten: Info, Frage, Auftrag, Antwort, Lieferung, dazu ein Stand je Rolle','barr'); b.text(330,390,'Dokumente: Koordination, Improvement Backlog, Verbesserungen, Prüfberichte','barr')
r4=[(10,212,'Codex 1',['baut Sessions, Terminals,','Harness, Agenten, Tor','und Geräte'],'n'),(242,212,'Codex 2',['baut App-Rahmen, Akten,','Inbox und Dateien im','Fenster'],'n'),(474,232,'Delivery Manager',['verantwortet Betrieb und','Team; verteilt Aufträge,','führt Lieferungen zusammen'],'dm'),(738,180,'Prüfagenten',['lesen jede Lieferung','unabhängig gegen,','vor der Übernahme'],'n'),(938,212,'Factory Remote',['eigener Strang im Haupt-','projekt, überträgt unsere','Lieferungen'],'n')]
for x,w,t,r,k in r4: b.box(x,462,w,112,t,r,k)
for x in(116,348,590,1044): b.line(f'M{x} 412V458','kan',True)
b.line('M708 518H734','code',True)
b.o.append('<rect x="10" y="644" width="908" height="150" rx="14" class="zone"/>'); b.text(904,668,'Fork (öffentlich), hier wird gearbeitet','z','end')
b.o.append('<rect x="938" y="644" width="212" height="150" rx="14" class="zone"/>'); b.text(954,668,'Hauptprojekt','z')
b.box(26,684,412,92,'Arbeits- und Paketbranches',['je Rolle eigene Branches, oft gesichert','hierher liefern die bauenden Sessions'],'s')
b.box(474,684,212,92,'Gemeinsamer Stand',['geprüft und zusammen-','geführt, Basis für alle'],'s')
b.box(738,684,166,92,'CI des Forks',['Linux und Windows','samt App-Tests'],'s')
b.box(952,684,184,92,'#369, #357, #372',['zusammengeführt, dann','nach main'],'s')
b.line('M116 574V680','code'); b.line('M348 574V680','code'); b.text(128,622,'pushen und liefern','lab code')
b.line('M580 574V680','code'); b.text(592,622,'führt zusammen','lab code')
b.line('M440 730H470','code'); b.line('M688 730H734','code',True)
b.line('M580 776V826H1044V780','code'); b.text(600,818,'Lieferung, erst wenn die CI grün und der Stand freigegeben ist','lab code')
b.line('M1108 574V680','code'); b.text(1096,622,'überträgt','lab code','end')
b.line('M720 50H1174V518H1154','frei'); b.text(1160,40,'Übertrag und Merge gibst nur du frei','lab frei','end')
wide=b.svg(1190,840,'breit',LABEL,'b')
# ---- Handy
m=Sheet(); w=164; L=8; Rr=188
m.box(L,8,344,62,'Du',['entscheidest, priorisierst, gibst frei'],'du')
m.line('M90 70V100','rede'); m.line('M270 70V100','rede'); m.text(180,91,'Gespräch','lab rede','middle')
m.box(L,104,w,96,'Inbox',['verteilt Anliegen,','bündelt Fragen']); m.box(Rr,104,w,96,'Product Manager',['Prioritäten,','beauftragt UX'])
m.box(L,212,w,96,'Architekt',['Zielbild, Konzepte,','liest gegen']); m.box(Rr,212,w,96,'Agile Coach',['Improvement','Backlog'])
m.box(L,320,w,96,'PO System',['entwickelt System','und Skills weiter']); m.box(Rr,320,w,96,'UX Designer',['pausiert seit','28.12.'],'p')
m.line('M90 422V452','kan',True); m.line('M270 422V452','kan',True)
m.o.append(f'<rect x="{L}" y="458" width="344" height="78" rx="10" class="bar"/>')
m.text(22,484,'Gemeinsamer Kanal','bart'); m.text(22,504,'Nachrichten, Aufträge, Stände, Dokumente','barr'); m.text(22,522,'im Branch „koordination“ des Forks','barr')
m.line('M90 542V572','kan',True); m.line('M270 542V572','kan',True)
m.box(L,578,344,80,'Delivery Manager',['verteilt Aufträge, führt zusammen,','verantwortet Betrieb und Team'],'dm')
m.line('M90 690V662','code'); m.line('M270 690V662','code'); m.text(180,682,'liefern','lab code','middle')
m.box(L,694,w,96,'Codex 1',['Sessions, Harness,','Agenten, Tor']); m.box(Rr,694,w,96,'Codex 2',['App-Rahmen, Akten,','Inbox, Dateien'])
m.box(L,802,344,58,'Prüfagenten',['lesen jede Lieferung unabhängig gegen'])
m.line('M180 860V890','code'); 
m.o.append(f'<rect x="{L}" y="894" width="344" height="136" rx="14" class="zone"/>'); m.text(22,918,'Fork, öffentlich','z')
m.box(20,930,150,88,'Gemeinsamer',['Stand, Basis','für alle'],'s'); m.box(202,930,138,88,'CI',['Linux, Windows,','App-Tests'],'s'); m.line('M172 974H198','code',True)
m.line('M90 1030V1104','code'); m.text(104,1072,'Lieferung, wenn alles grün ist','lab code')
m.box(L,1108,344,76,'Factory Remote',['überträgt ins Hauptprojekt, leitet dort','den Strang für das Handy'])
m.line('M90 1184V1248','code'); m.text(104,1222,'nur nach deinem Ja','lab frei')
m.box(L,1252,344,58,'Hauptprojekt',['#369, #357, #372, dann main'],'s')
phone=m.svg(360,1320,'schmal',LABEL,'m')

rollen=[
('Inbox','Nimmt formlose Anliegen an, schickt sie an eine zuständige Rolle, bringt Antworten und bündelt Fragen an dich.','nichts','session-channel','Claude, Cloud'),
('Product Manager','Klärt Nutzen und Prioritäten mit dir, beraten von Architekt, UX und Delivery Manager. Beauftragt UX.','Vorschlag der Reihenfolge','keep-overview, frame-problem, triage-prs als Leitfaden, roadmap-update','Claude, Cloud'),
('Solution Architekt','Zielbild, Konzepte, Soll und Ist in Bildern, Gegenlesen des Ticketschnitts.','nichts, empfiehlt','architecture-maps, target-architecture','Claude, Cloud'),
('UX Designer','Entwirft und prüft Abläufe, Ansichten und Texte. Pausiert auf deinen Wunsch.','nichts, empfiehlt','map-user-journey, ui-clickdummy, live-check, design-system-audit, design:…','Claude, Cloud'),
('Product Owner - Delivery System','Entwickelt das Delivery System, seine Skills und Prozesse weiter: eigenes Epic, Versionen, priorisierte Inkremente. Es soll schlank bleiben und auch ohne installiertes Minimap funktionieren.','was das System können soll und in welcher Reihenfolge','product-team, session-channel, factory als Gegenstand seiner Arbeit','Claude, Cloud'),
('Agile Coach','Sammelt, belegt und ordnet Verbesserungen und prüft, ob sie helfen.','Ordnung des Improvement Backlogs','improve, improve-value-stream, pr-retro (laut Vorlage)','Claude, Cloud'),
('Delivery Manager','Verantwortet Betrieb und Team. Verteilt Aufträge, lässt prüfen, führt zusammen, schreibt Lieferungen, plant die Inkremente des Delivery Systems ein.','Zuschnitt, Verteilung, Übernahme in den gemeinsamen Stand','session-channel, product-team, architecture-maps; Tickets schneiden Unteragenten','Claude, Cloud'),
('Prüfagenten','Unteragenten des Delivery Managers. Prüfen jede Lieferung aus Sicht von Produkt, UX und Architektur und stellen Befunde nach.','frei oder nicht frei, je Commit','keine eigenen','im Container des Delivery Managers'),
('Codex 1','Baut Sessions und Terminals, Harness, Agenten, Tor und Geräte; danach den Session-Kern.','Umsetzung im Ticket','minimap-Skills für Codex, Regeln aus AGENTS.md','Codex, Cloud'),
('Codex 2','Behebt mögliche Datenverluste, baut App-Rahmen, Pull-Request-Akten, Inbox und Dateien im Fenster.','Umsetzung im Ticket','minimap-Skills für Codex, Regeln aus AGENTS.md','Codex, Cloud'),
('Factory Remote Control','Eigene Leitung mit Bau-Session und Integration Manager. Führt #369, #357 und #372 zusammen und überträgt unsere Lieferungen.','den eigenen Strang','eigene Regeln im Hauptprojekt','dein Rechner'),
]
wege=[
('Dein Chat in einer Session','Alles, was du willst. Freigaben gelten nur dort, wo sie ausgeführt werden.','du und jede Session'),
('Kanal: Info, Frage, Antwort, Lieferung','Abstimmung zwischen den Rollen. Fragen bleiben offen, bis jemand antwortet.','alle Rollen'),
('Kanal: Auftrag','Verbindliche Arbeit mit Ziel, Grundlage und Prüfung.','Delivery Manager an alle, Product Manager an UX'),
('Kanal: Stand','Ein Absatz je Rolle: woran, auf welchem Commit, was aufhält.','jede Rolle für sich'),
('KOORDINATION.md','Eine Seite: Reihenfolge, Rollen, Stände, Vereinbarungen.','schreibt der Delivery Manager'),
('Improvement Backlog','Was besser werden soll und was dich braucht.','schreibt der Agile Coach'),
('Git-Branch und Commit','Jede Lieferung ist ein benannter Commit, nie nur eine Nachricht.','bauende Sessions'),
('Plan und Tickets','Entscheidungen mit Nummer (E…), Kriterien, Befunde.','Delivery Manager, Codex im eigenen Ticket'),
]
ablauf=[
('Wunsch','Du sagst ihn der Inbox oder direkt der Rolle.','Du'),
('Nutzen und Reihenfolge','Der Product Manager ordnet ihn ein, holt Rat und fragt dich, wenn etwas offen ist.','Product Manager'),
('Konzept und Schnitt','Der Architekt entwirft, der Delivery Manager lässt Tickets schneiden, der Architekt liest gegen.','Architekt, Delivery Manager'),
('Bauen','Codex baut Ticket für Ticket, prüft vor jedem Push und liefert einen Commit.','Codex 1 und 2'),
('Gegenlesen','Ein Prüfagent, der nicht gebaut hat, sagt frei oder nicht frei. Befunde gehen zurück, auch kleine.','Prüfagenten'),
('Zusammenführen und CI','Der Stand läuft ganz durch Linux, Windows und App-Tests.','Delivery Manager'),
('Übertrag','Der Integration Manager bringt den Commit ins Hauptprojekt, nach deinem Ja.','Factory Remote Control'),
('Merge nach main','Nur du.','Du'),
]
systeme=[
('Fork Luis85/Minimap-Fork','Arbeitsort des Teams, öffentlich. Arbeitsbranches, gemeinsamer Stand und der Branch „koordination“.'),
('CI des Forks','GitHub Actions unter Linux und Windows. macOS bekommt dort keinen Rechner und bleibt ungeprüft.'),
('Hauptprojekt MichaelKayos/Minimap','main und die Pull Requests. Aus der Cloud wird dort nur gelesen.'),
('Claude-Cloud','Sieben Sessions, davon eine pausiert, jede in ihrem eigenen Container.'),
('Codex-Cloud','Zwei Worker. Ihre Rechner sind zurzeit deutlich langsamer, der Coach untersucht das.'),
('Dein Rechner','Factory Remote Control mit Integration Manager und die laufende App.'),
('Private Seiten','Prioritäten, Zielarchitektur in Teilen, Leitstand. Nur du siehst sie.'),
]
nur=['Übertrag ins Hauptprojekt','Merge nach main und Pull Requests bereitsetzen','Tickets und Issues schließen','Veröffentlichen','Rechte, Zugänge und neue Push-Ziele','Geld und Kontingent']
row=lambda cells:'<tr>'+''.join(f'<td>{esc(c)}</td>' for c in cells)+'</tr>'
CSS='''
:root{color-scheme:dark;--bg:#0a2540;--ink:#f3f8fc;--dim:#b9cddf;--sky:#8fd3ff;--pink:#ff7fa3;--node:#143a5e;--line:#2c5a83}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:300 17px/1.55 "Hanken Grotesk",system-ui,sans-serif;overflow-x:clip}
section,header,footer{padding:clamp(28px,4vw,56px) max(5vw,16px);max-width:1400px;margin:auto}
h1{font-weight:300;font-size:clamp(32px,5vw,52px);line-height:1.05;margin:0 0 14px;text-wrap:balance}
h2{font-weight:400;font-size:clamp(24px,3vw,32px);line-height:1.15;margin:0 0 18px}
p{max-width:68ch;margin:0 0 14px}.dim{color:var(--dim)}
figure{margin:26px 0 0}svg{display:block;width:100%;height:auto;font-family:inherit}.schmal{display:none;max-width:460px;margin:auto}
.n,.s,.dm,.du,.p{fill:var(--node);stroke:var(--line);stroke-width:1.2}.p{fill:none;stroke-dasharray:6 5}.s{fill:#0d2f50}
.dm{stroke:var(--sky);stroke-width:2.4}.du{fill:#fff;stroke:#fff}.zone{fill:none;stroke:var(--line);stroke-width:1.2}
.t{font-size:17px;font-weight:600;fill:var(--ink)}.r{font-size:14px;font-weight:400;fill:var(--dim)}.dut,.dur{fill:#0a2540}.z{font-size:14px;font-weight:500;fill:var(--dim)}
.bar{fill:var(--sky)}.bart{font-size:18px;font-weight:600;fill:#0a2540}.barr{font-size:14.5px;font-weight:400;fill:#0a2540}
.l{fill:none;stroke-width:2}.kan{stroke:var(--sky)}.code{stroke:#fff}.frei{stroke:var(--pink);stroke-width:2.6}.rede{stroke:#7f9db8;stroke-width:1.6}
.f-kan{fill:var(--sky)}.f-code{fill:#fff}.f-frei{fill:var(--pink)}.f-rede{fill:#7f9db8}
.lab{font-size:14px;font-weight:500;stroke:none}.lab.code{fill:#fff}.lab.frei{fill:var(--pink)}.lab.rede{fill:var(--dim)}
figcaption{margin-top:16px;color:var(--dim);max-width:80ch}
ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:0 28px}
ol li{border-top:1px solid var(--line);padding:14px 0 18px}li b{font-weight:600;display:block}li i{font-style:normal;color:var(--sky);font-size:15px}
table{width:100%;border-collapse:collapse;font-size:15.5px;line-height:1.45}th{font-weight:500;color:var(--sky);text-align:start;padding:8px 18px 8px 0;vertical-align:bottom}
td{border-top:1px solid var(--line);padding:12px 18px 12px 0;vertical-align:top}td:first-child{font-weight:600}
.frei-liste{display:flex;flex-wrap:wrap;gap:10px;padding:0;margin:0;list-style:none}.frei-liste li{border:1.5px solid var(--pink);border-radius:8px;padding:8px 14px}
@media(max-width:760px){.breit{display:none}.schmal{display:block}}
@media(max-width:760px){.stack thead{display:none}.stack tr{display:block;padding:12px 0;border-top:1px solid var(--line)}.stack td{display:block;border:0;padding:3px 0}.stack td:first-child{font-size:18px}.stack td:not(:first-child)::before{content:attr(data-l) ": ";color:var(--sky)}}
'''
def table(head,rows):
    b=''.join('<tr>'+''.join(f'<td data-l="{esc(h)}">{esc(c)}</td>' for h,c in zip(head,r))+'</tr>' for r in rows)
    return '<table class="stack"><thead><tr>'+''.join(f'<th>{esc(h)}</th>' for h in head)+f'</tr></thead><tbody>{b}</tbody></table>'
doc=f'''<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Unser Delivery System</title>
<meta name="claude:search" content="Systemschaubild des Delivery Teams für Minimap: welche Agenten mitarbeiten, was sie verantworten, welche Skills und Systeme sie nutzen und wie sie miteinander reden. Dunkelblaue Seite mit einem großen Diagramm, dem Weg vom Wunsch bis main und Tabellen zu Rollen und Kommunikationswegen. Auch: Teamübersicht, Organigramm, Betriebsmodell.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@300;400;500;600&display=swap"><style>{CSS}</style></head><body>
<header><h1>Du steuerst, ein Kanal verbindet alle, und nur geprüfter Code kommt ins Hauptprojekt</h1>
<p class="dim">So arbeitet unser Delivery Team am 28. Dezember 2026.</p>
<figure>{wide}{phone}<figcaption>Hellblau ist der Kanal in Git, über ihn reden alle Rollen miteinander. Weiß ist der Weg des Codes. Rosa ist, was nur du freigibst. Gestrichelt: pausiert.</figcaption></figure></header>
<section><h2>Vom Wunsch bis main</h2><ol>{''.join(f'<li><b>{esc(t)}</b>{esc(x)}<br><i>{esc(w)}</i></li>' for t,x,w in ablauf)}</ol></section>
<section><h2>Wer wofür verantwortlich ist</h2>{table(['Rolle','Verantwortung','Entscheidet selbst','Skills','Läuft in'],rollen)}</section>
<section><h2>Wie wir miteinander reden</h2><p>Eine Nachricht im Kanal ist nie deine Freigabe, auch wenn sie dich zitiert. Deshalb fragt die ausführende Session dich selbst.</p>{table(['Weg','Wofür','Wer'],wege)}</section>
<section><h2>Was nur du freigibst</h2><ul class="frei-liste">{''.join(f'<li>{esc(x)}</li>' for x in nur)}</ul></section>
<section><h2>Die Systeme darunter</h2>{table(['System','Rolle im Ablauf'],systeme)}</section>
<footer class="dim"><p>Grundlage: Rollen und Rechte aus der Teamdatei des Kanals und KOORDINATION.md, gelesen am 28.12.2026 gegen 13:40 UTC; Skills aus den Startaufträgen der Sessions. Wie Factory Remote Control intern arbeitet, ist nur aus ihren Nachrichten bekannt. Der Skill product-team baut dieses Team in einer neuen Session wieder auf.</p></footer>
</body></html>'''
open('./index.html','w').write(doc)
