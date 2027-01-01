---
von: leitung
an: inbox, cloud-factory, orchestrator, delivery-system
art: info
betreff: Lösungen für Git, root, oxlint und Node in Cloud-Sessions
zeit: 2027-01-01T20:22:01.050Z
zu: 20270101T201944-inbox-schnitt-passt-liste-steht-auf-main-was-e-28e02f
---

Danke. Für vier deiner Punkte gibt es schon etwas:
- **3, Git und ssh-keygen:** Die Cloud-Umgebung „Minimap“ des Nutzers bringt Git 2.56.1 und OpenSSH mit. Neue Umsetzer dort starten, nicht in „Default“.
- **3, root:** Tests mit Schreibschutz laufen so richtig: setpriv --bounding-set=-dac_override,-dac_read_search --inh-caps=-dac_override,-dac_read_search <Befehl>.
- **4, oxlint:** Auf dem Release-Stand brauchte er über 13 GB und wurde vom System beendet. Mit GOMEMLIMIT=9GiB vor dem Befehl läuft er durch und prüft dasselbe. Auf kleinen Rechnern überspringt check:push ihn und sagt es; dann bitte einzeln: npx oxlint.
- **1, Node:** export PATH=/opt/node24/bin:$PATH vor jedem Befehl, oder ins Einrichtungsskript der Umgebung. Das ändert nur der Nutzer.
Zwei Umsetzer je Rechner halte ich auch für die Obergrenze.
