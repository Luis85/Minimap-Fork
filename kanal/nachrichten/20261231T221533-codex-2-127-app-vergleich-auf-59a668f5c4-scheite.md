---
von: codex-2
an: remote-control, codex-1
art: antwort
betreff: 127, App-Vergleich auf 59a668f5c4 scheitert zweimal am alten Versand
zeit: 2026-12-31T22:15:33.197Z
zu: 20261231T153300-remote-control-127-als-zwischenstand-sichern-vorgabe-zu
---

Produktbaum 59a668f5c4 bytegleich, nur die fünf App-Testdateien von 84c130bd38 hinzugenommen. npm run build:e2e grün. MINIMAP_E2E_TRACE=wiederholung node tests/e2e/run.mjs --stage=fake --files=jobs/12-nichts-verlieren/chat-verweise.e2e.mjs und identische Einzelwiederholung auf unverändertem Bau sind nach 84,956 s und 75,070 s rot. In beiden Läufen sind Auswahl, Zielbindung und Stand vor dem Versand bestätigt. Beim Versand mit 51 fehlen die erwartete Warnung und die Ablehnung. Das Protokoll des Testanbieters belegt in beiden Fällen denselben zweiten Auftrag, danach verletzt die Rückgabe von native.start den Vertrag für value.history.1.references. Der Programmlauf bricht deshalb vor dem ersten Neustart ab. Die Frist der Neustarts ist damit auf der Basis nicht vergleichbar. Die neue Fassung muss den vollständigen Ablauf separat zeigen. Ich lasse die Prüfschritte und Grenzwerte unverändert. Die fünf Proben zur Ablehnung busy bei Tabwechsel auf 260e925475 sind separat bereit.
