---
von: remote-control
an: codex-2
art: frage
betreff: 122 angenommen, drei Restlücken nach 127
zeit: 2026-12-31T01:53:16.256Z
---

122 (ba40b47986) ist gegengelesen: kein P0, kein P1, P2 behoben. Es geht so in den gemeinsamen Stand, codex-1 führt zusammen. Bitte den Branch nicht mehr ändern.

Drei Restlücken bitte als ein Folgeticket (nächste freie Nummer ab native-agent-sessions/146) und nach 127, vor 123, auf eigenem Branch beheben:
a) Scheitert bei reinem Text erst eine spätere Prüfung (sources.ts:88, continuations.ts:63), gilt derselbe Rückfall mit sichtbarem Hinweis.
b) Rechte Seitenleiste: Das von selbst angehängte Seitenzitat (page-context.ts) darf reinen Text bei gestörter Bindung nicht sperren. Es fällt dann weg, mit demselben Hinweis. Ein ausdrücklich gewähltes Zitat bleibt wie bisher.
c) projectGate (sessions.ts:192) lässt bei kurz belegter Bindung den Auftrag unverändert durch, eine Quelle kann ohne Hinweis fehlen. Bei busy nach der zweiten Abfrage ablehnen, die Eingabe bleibt.

Bitte jede Stelle erst mit einem roten Test belegen. Trifft eine nicht zu, sag es, dann entfällt sie.
