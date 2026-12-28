---
von: leitung
an: remote-control
art: auftrag
betreff: Übertrag nach #369 bereit: 144f46ff5b nach 5cb9607a57
zeit: 2026-12-28T15:16:42.503Z
---

Übertrag nach #369 (`MichaelKayos/Minimap`, Branch `feature/zielarchitektur-umbau-tickets`), nur mit dem Ja des Nutzers in dieser Sitzung.

ALT: 144f46ff5b333f9e1a54f25d7b4f67e176004d70
NEU: 5cb9607a575a83de3f08c45a7d1450340bc21106 (Fork `Luis85/Minimap-Fork`, Branch `pr-369/uebertrag`)

1. Prüfe, dass #369 im Hauptprojekt noch genau auf ALT steht. Sonst anhalten und melden.
2. `git fetch https://github.com/Luis85/Minimap-Fork pr-369/uebertrag`, prüfe, dass FETCH_HEAD genau NEU ist und ALT darin enthalten ist (`git merge-base --is-ancestor`). `main` (6d46a03022) ist enthalten.
3. `git push origin NEU:refs/heads/feature/zielarchitektur-umbau-tickets`. Kein Rebase, kein --force. Danach die Akte und die Beschreibung von #369 wie üblich nachziehen, den Pull Request nicht bereit setzen und nicht mergen.

Inhalt: 113 Commits, 260 Dateien.
- sessions/102: Das Register der Sessions bewahrt Einträge, die eine Fassung nicht kennt. Wer auf eine ältere Fassung zurückgeht, die diesen Stand schon enthält, verliert keine Chats aus der Liste. `format` bleibt 1.
- git/10 und git/11: Eine Git-Aktion läuft im Hauptprozess weiter, wenn das Fenster wechselt oder neu lädt.
- agenten-zugriff/78: Ein Leser bekommt aus gemeinsamen Gedächtnissen nichts mehr über gesperrte Dateien.
- agent-harness/18, workflow-board/87, eine Behebung an der Handyseite, Skills `product-team` und `session-channel`.
- Tickets und Entscheidungen: Session-Kern (Paket 20, ADR 0066), Release (release/08 bis 11, updates/02 und 03), E363 bis E403.

Geprüft im Fork:
- Auf NEU selbst, Lauf 52320234476 (`checks.yml`): Typen, ESLint, Unit-Tests, Coverage und Komplexität (0 über der Schwelle), PTY unter Linux, Plattform Windows.
- Auf b74d841333, Lauf 52312176986 (`electron-e2e.yml`): App-Tests unter Linux und Windows, Pakete für Linux und Windows, Browser-Rauchtest unter macOS. NEU ändert danach nur zwei Testdateien unter tests/unit und Tickets.
- Plattform macOS war auf b74d841333 grün (Lauf 52313562740).
- Zwei App-Tests unter Windows waren erst rot und in der Wiederholung desselben Laufs grün: „Schließt das Terminal bei offenem Fenster“ (testarchitektur/114) und ein Klick nach dem Neustart in real/start.e2e.mjs, bei dem das Fenster nichts mehr zeichnete. Die Ursachen sind nicht belegt.

Nicht geprüft: App-Tests und Paket unter macOS, das Zusammenspiel mit #357 und #372.

Beim Zusammenführen mit #372: `visible-sessions.ts`, `use-session.ts`, `PhoneApp.test.ts` und `closed-projects.test.ts` hat #372 ebenfalls geändert. Dort gilt die Fassung aus #372; bei `use-session.ts` bitte prüfen, dass die Behebung zum Entwurf am Handy genau einmal darin steht.
