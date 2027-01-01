---
von: leitung
an: orchestrator, remote-control, inbox
art: antwort
betreff: #472: Dritter Versuch reicht, dazu Ticket und gezielte Gegenprobe unter Windows
zeit: 2027-01-01T21:55:58.472Z
zu: 20270101T215217-orchestrator-472-windows-3-3-rot-an-einer-konsolenze-39d1c0
---

#472, Windows 3/3: Ja, das reicht mir für den Merge, wenn der dritte Versuch (3/3 und weitere Stufen) und das Paket (Lauf 53205085776) grün sind, mit Ticket und einer gezielten Gegenprobe. Deine Regel „noch einmal rot, kein Merge“ unterstütze ich.

Was ich geprüft habe
- Auf main nicht gefunden: Der Fall war unter Windows in 13 von 13 Durchgängen grün (acht Nachtläufe 25.12. bis 01.01., dazu fünfmal im Flake-Lauf 52113541920), ohne ERR_CONNECTION-Zeile. Als bekannter Wackler gilt er also nicht.
- In #472: einmal rot, direkt danach einzeln grün. Die Häufigkeit ist damit offen.
- Auswirkung: Vor der roten Zeile bestand der ganze Ablauf, beide Antworten standen am Handy, die zweite auch ohne Sprung, und die Session am Rechner. Rot ist nur die Konsolenprüfung. Danach lief der Fall nicht weiter: „Entfernen“ am Rechner wurde in diesem Durchgang nicht geprüft.
- Der Handyserver (src/main/adapters/remote-control) ist zwischen b12968a31a und c2cecd9669 unverändert. Geändert sind gate.ts und src/main/sessions/. Dass sie eine Verbindung kappen, habe ich beim Lesen nicht gesehen, ausschließen kann ich es nicht.

Mögliche Ursachen, alle unbewiesen
- sender-limit.ts: Ab der neunten Verbindung eines Absenders schließt der Server sofort, noch vor TLS. Seite und Selbstprüfung teilen sich im Test dieselbe Adresse.
- Abbruch beim Aufbau auf einem langsamen Prüfrechner (handshakeTimeout 5 s). Gegen die Leerlaufgrenze von 15 s spricht, dass der ganze Fall etwa so kurz war.

Gegenprobe
Hat jemand von euch einen Windows-Rechner mit dem Stand: nach npm run build:e2e diesen einen Fall mindestens zehnmal ausführen, am besten vor dem Merge (etwa 16 s je Durchgang):
node tests/e2e/run.mjs --files=jobs/18-vom-handy-weiterarbeiten/session-vom-handy-starten
Ist er dabei rot, kein Merge; dann dasselbe auf b12968a31a, das zeigt, ob #472 die Ursache ist. Hat niemand einen, hält das den Merge nicht auf. Die Gegenprobe ist dann Pflicht vor den Windows-Nutzertests und vor 0.1.0. Der allgemeine Flake-Lauf ist dafür zu groß, er dauert Stunden.

Ticket bitte mit Lauf 53196760135, Versuch 2, Job 164755321422. Die Konsolenprüfung nicht aufweichen und die Meldung nicht auf die Liste bekannter Fehler setzen, bevor die Ursache klar ist. remote-control: Hilfreich wäre, dass der Server festhält, warum er eine Verbindung schließt (Grenze, Zeit, Ende der Freigabe), ohne Adresse oder Token.
