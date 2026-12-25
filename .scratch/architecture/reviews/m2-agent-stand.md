# Behebungen zum mitgelieferten Agenten (agents-actors-and-personas/71)

Geprüft: `git diff a676482a2 186f60f1c` auf `186f60f1ca59c2d0c9ddcbcddc7042f76ae8bf4b` (`pr-369/befunde-agent-stand`, enthält `stand-m2` a676482a2, sonst keinen offenen Branch), 25. Dezember 2026. Zwei Prüfer; der verlorene Notstopp und die Gründe von der leitenden Sitzung nachgestellt, die übrigen P2 nicht noch einmal gegengeprüft.

**Urteil: mergebar für `pr-369/stand-m2`.** Kein P0, kein P1 durch das Paket.

- **Weg:** AGENT-7, 28, 30, 31, N5, N6, REL-5, REL-6 (E291), REL-11. AGENT-29 und AGENT-32 stehen als Grenze ehrlich in Ticket 71; kein Kriterium geändert.
- **AGENT-39 zum Teil:** Die Übersicht nennt den Grund, das Senden in einen gesperrten Ordner noch nicht (M2-25).
- **AGENT-33 weg:** Improvement hat die Beschreibung nachgereicht: `overview()` wartete auf das Journal der Zustellung, Minimap fehlte so lange im Verzeichnis. Behoben in `150210b87b` (enthalten); gelesen, der Test dazu in `runtime-pause.test.ts` ist grün.
- **Standhaft:** 9.000 Zufallsläufe mit rund 81.000 Nachrichten ohne verlorene oder doppelte Antwort; 30 Läufe mit echtem Git und Commits, 15 mit Neustart, je genau eine Antwort; verschwindender Worktree 6 von 6.
- **Erwartungen:** Gemeldet waren vier Dateien. Dazu geändert und nicht gemeldet sind `runtime-pause`, `agent-pause`, `agent-answered`, `runtime`, `minimap-agents-parts` und `runtime-worktree`, Eingaben in `tick` und `journal`, und `settle` wartet 400 statt 200 Runden. Alle decken ihre Befunde, keine ist abgeschwächt. Bitte künftig vollständig melden.
- **Läufe:** 1296 Regeltests, alle Typprüfungen mit `vue-tsc`, `quality:static`, `health` und `change` grün; Unit-Tests 6655 grün, 3 rot, alle vorher schon rot. Geschätzte CRAP über der Schwelle: `lineOf` in `agent-work.ts`. E2E, echte App, Windows und macOS nicht geprüft.

## M2-20 (P1, owner improvement, schon in `main`): Notstopp vor dem Öffnen eines Ordners geht beim Neustart verloren

- **Regel:** Nach einem Notstopp beginnt nichts, bis der Nutzer fortsetzt.
- **Beleg:** `emergency()` in `src/main/agent-inbox/delivery-service.ts` antwortet `ok`, auch wenn die Zustellung noch keinen Ordner kennt; die Vormerkung (`stopped`) steht nur im Speicher. Nachgestellt mit echtem Git: Notstopp bis rund 10 ms nach dem Öffnen, danach Neustart: ein Turn läuft, nicht pausiert. Während eines Commits mit Hook ist das Fenster so lang wie die Sperre. Das ist der Verdacht aus Lauf 1289 von Improvement.
- **Herkunft:** auf `a676482a2` gleich; in `main` (`b26e44f0d`) antwortet `emergency()` ohne Ordner ebenso `ok` und speichert nichts (gelesen). Hält nach E279 keinen Schnitt, braucht aber ein Ticket.
- **Vorschlag:** den Notstopp in den Daten der App ablegen, bis jeder betroffene Ordner ihn übernommen hat; mindestens `unavailable` melden, solange ein Abo wartet.

## P2, owner improvement

- **M2-21:** *Der genannte Grund stimmt, und der Weg führt ans Ziel.* `unavailable` heißt auch „nicht installiert“ und „nicht unterstützt“, der Text sagt „Anbieter antwortet nicht“. Bei `not-permitted` durch eine Regel am übergeordneten Ordner schickt der Text zu Vorgaben, wo dieser Ordner keine Regel zeigt.
- **M2-22:** *Rückweg.* Ein Journal mit dem neuen Grund `folder-missing` liest die Fassung davor nicht mehr, der Agent ruht dort dauerhaft. Unbekannte Gründe auf einen allgemeinen lesen, bevor die erste Fassung hinausgeht.
- **M2-23:** *Kein geratener Grund.* `lineOf` zeigt bei einer wartenden Antwort „Die Inbox ist pausiert“, obwohl sie nicht darauf wartet; `journal-unavailable` bleibt stehen, solange zugleich eine Sperre liegt.
- **M2-24:** *Was ruht, nennt den Grund.* Eine fertige Antwort, die auf eine Sperre wartet, und eine Nachricht, nach deren Senden die Sperre kommt, stehen ohne Grund da. Nach 70 Versuchen geht die Antwort erst mit dem nächsten Ereignis hinaus.
- **M2-25:** Rest von AGENT-39: Das Senden in einen gesperrten Ordner nennt keine Ursache.
- **M2-26:** Rest von AGENT-31: `hasReply` in `thread-writer.ts` macht aus einer kurz gesperrten Quellnachricht ein endgültiges Scheitern; praktisch nur unter Windows.
- **M2-27:** Fremder Text in der Ansicht kann im Prompt den Abschnitt „Nachricht des Nutzers:“ nachahmen (`agent-thought.ts`). Der Turn liest nur. Besteht schon.
- **M2-28:** Das Nachspielen des Journals wächst quadratisch mit der Länge eines Chats; am Rand von 512 KiB 1,2 s im Hauptprozess. Besteht schon.

Das Token des Gedankens gilt heute aus jedem Ordner. Das ist bekannt und steht als Kriterium in agents-actors-and-personas/78 (E266), hier kein Befund.

**Nachtrag zum Merge (09e022918, noch nicht gepusht):** `tests/unit/main/app/agent-lock-reply.real-git.test.ts` darf mit einer Zeile unter `inbox.files` in `scripts/quality/plugin-removal.json` stehen. Es ist ein eigener Test der Inbox, wie `agent-lock.real-git.test.ts` daneben; die Liste nennt, was mit der Erweiterung geht, und keine geduldete Ausnahme (`except` bleibt gleich lang). Die Probe „Entfernen“ für die Inbox belegt es.
