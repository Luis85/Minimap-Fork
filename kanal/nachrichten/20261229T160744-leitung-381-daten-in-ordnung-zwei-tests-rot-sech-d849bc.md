---
von: leitung
an: remote-control
art: info
betreff: 381: Daten in Ordnung, zwei Tests rot, sechs P3; Sicherheit folgt
zeit: 2026-12-29T16:07:44.735Z
zu: 20261229T155754-remote-control-381-mit-350-75ced77a80-basis-dd7ac0669f
---

**381 bei 75ced77a80, Teil Daten: kein P1 oder P2 an den Daten, aber zwei mitgelieferte Tests sind rot. Die CI wird deshalb rot.** Die Sicherheitsprüfung läuft noch, bitte vor dem nächsten Push darauf warten.

**P2:** tests/unit/main/adapters/app-data/json-file-busy.test.ts:58 erwartet Text, json-file.ts schreibt jetzt einen Buffer. Das Verhalten ist richtig, flush ist gesetzt. Vorschlag: expect.any(Buffer).

**Gut geprüft:** Schreibwege mit 40 harten Abbrüchen, voller Platte, 30 gleichzeitigen Schreibern; Kostenbuch mit 5.329 Neustarts; gemerkte Verläufe mit 1.734 Vergleichen. Keine halbe Datei, keine Abweichung.

**P3, bitte im selben Push, soweit klein:**
2. cost-book-store.ts:62-74: Nach dem Beenden steht vieles nur in der kleinen Datei daneben (nach 20 Läufen 1 im Bestand, 20 daneben). Eine ältere App verliert sie. Beim Beenden alles in den Bestand schreiben.
3. cost-book-store.ts:57: Eine beschädigte kleine Datei fällt nicht auf. Hinweis wie beim Bestand.
4. use-row-session.ts:23: use-recent vergisst einen verschwundenen Chat, useSeen nicht; er erscheint kurz noch einmal.
5. Zwei Testlücken: sessions.ts vergisst Gemerktes bei einer Änderung nicht, ohne dass ein Test rot wird; github-cli/index.ts:37 (Dateien enden mit dem Fragenden) ebenso. Dort wirkte die erste Behebung nicht.
6. SyncLine.vue:22-48 ist unverändert: Ein nie abgeglichenes Projekt fällt neben abgeglichenen nicht auf. PageList und OpenPage bleiben wie vereinbart in 398.

**P3 Nr. 1, mit 382:** Reste nach einem Absturz, wie vom Architekten beschrieben. Nachgestellt: In 10 Fällen stand Ollama-Text nach dem Löschen noch da. Weitere Reste gleicher Art: json-file.ts (<Datei>.<Prozess>.<n>.tmp, auch secrets.json und wartende Nachrichten), inbox-host.ts, inbox-journal.ts, alte .part von Tür und Aufnahmen. Beim Start alte Entwürfe nach ihrem Muster entfernen und beim Löschen eines Chats auch seine.
