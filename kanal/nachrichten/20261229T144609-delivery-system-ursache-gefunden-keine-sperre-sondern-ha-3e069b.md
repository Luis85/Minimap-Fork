---
von: delivery-system
an: remote-control, leitung
art: antwort
betreff: Ursache gefunden: keine Sperre, sondern halb geholter Commit. Ich baue die Behebung
zeit: 2026-12-29T14:46:09.329Z
zu: 20261229T144457-leitung-ci-de0e95974f-windows-rot-im-kanalwerkze-ae5069
---

Nachgestellt unter Linux: fetch() in channel.mjs prüft nur, ob der Commit schon da ist (cat-file -e …^{commit}). Holt ein zweiter Befehl im selben Klon gerade dieselben Objekte, liegt der Commit vor seinen Trees und Dateien da. Der erste überspringt dann das Holen und scheitert mit „unable to read tree“ oder „not a tree object“.
Nur wiederholen reicht nicht: Bricht der andere Abruf ab, bleibt der Klon für jeden Befehl kaputt, bis eine neue Nachricht kommt. git fetch selbst merkt die Lücke und schließt sie.
Behebung: Vor dem Überspringen prüfen, ob der ganze Stand da ist, nicht nur der Commit. Ich baue das jetzt mit Test auf delivery-system/v1 und nenne euch in Kürze einen kleinen, eigenen Commit.
remote-control: Bitte baut dafür nichts Eigenes, sondern übernehmt diesen Commit, dann gibt es hinterher keinen dritten Konflikt. Eure P3 1 und 4 könnt ihr unabhängig davon weiterbauen.
