# Freigabe: Auftrag in jedes Terminal, Kern abgesichert

Geprüfter Commit: `683a70344` (25. Dezember 2026). Drei eigene, nur lesende Prüfer. Bilder liegen nur auf der Prüfmaschine. IDs mit `REL-` sind neu, die übrigen stehen in den Befunden der Review-Sitzung.

**Urteil:** Produkt nicht frei · UX nicht frei · Architektur nicht frei. Das Paket ist **nicht frei**.

## Produkt: nicht frei

TERMINAL-1 (P1) ist an 683a70344 offen und nachgestellt: „Notizen an laufende Session weitergeben“ fügt den Auftrag ohne Rücksicht auf Anbieter und Bildschirm ein, gegen Kriterium 3 von sessions/94 und die Nutzerentscheidung E251. Die Behebung 48a4d9c1e liegt nur auf pr-369/paket-terminal-befunde und gehört vor dem Push in das Paket. Workflow, Studio und Remote Control, die Erlaubnisliste (130 Einträge) und der Kern unter Node sind aus Produktsicht in Ordnung; die übrigen Befunde sind P2 und halten nicht auf.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Löst das Paket das Problem aus dem Plan | nein | Für seinen Teil nur teilweise. Vorarbeit ist da: electron-Regel und Lauf `kern` (E15), Erlaubnisliste berichtigt (Zählung: Summe 130, git 14, interactions 22). E205/E251 (zielarchitektur.md:315, :361) sind nicht erfüllt: src/renderer/src/composables/use-session-terminal.ts:189-193 fügt ohne Muster ein. |
| 2. Für sich nutzbar, auch ohne die späteren Meilensteine | ja | Claude Code funktioniert weiter: 9 Testdateien, 160 Tests grün (prompt-screen, prompt-patterns, prompt-recordings, workflow-existing-session, remote-control/terminal, handoff-queue, core-glieder, node-core, git-Route). Andere Anbieter bekommen in Workflow, Studio und Remote Control einen geschlossenen Grund (workflow-session-delivery.ts:90-91, handoff-queue.ts:289 und :394, remote-control/terminal.ts:157 und :179). Nichts davon braucht ein späteres Ticket. |
| 3. Zurückhaltend gegenüber den Agenten-Werkzeugen | ja | `git diff --name-only` der drei Bau-Merges, gefiltert auf hook, settings.json, .mcp.json, .codex, .gemini: kein Treffer. scripts/fixtures/record-prompt-screen.mjs tippt selbst nichts und schreibt nur die Aufnahme. Der Lauf `kern` nutzt eigenes HOME und nachgebautes Claude (tests/autopilot-cli/environment.mjs). |
| 4. Vorsichtig mit laufender Arbeit | nein | Workflow, Studio und Remote Control prüfen vor dem Tippen Status, leere Eingabe und Sperre (deliver-prompt.ts `ready`, handoff-queue.ts `typeReference`). Die Weitergabe von Prüfnotizen prüft das nicht: In einer Kopie von 683a70344 mit den Tests aus 48a4d9c1e liefert insertPrompt bei halb getipptem Entwurf `true` (TerminalPane.input.test.ts:207, 2 von 9 rot). |
| 5. Ruhig: nichts drängt sich auf, keine unerwarteten Kosten oder Starts | ja | Keine neue Oberfläche, Meldung oder Einstellung: Die Merges ändern unter src/ nur neun Dateien, keine unter src/renderer. Ohne Muster fragt der Workflow nicht nach und weckt die Session nicht (workflow-session-delivery.ts:89-91), das ist ruhiger als vorher. Bei der Weitergabe folgt kein Enter. |
| 6. Status auch als Wort | ja | Studio: ganzer Satz am gesperrten Ziel (StudioAssignDialog.vue:77-79, sessionDialogs.ts:13 de und :11 en). Remote Control: „Das nimmt die Session gerade nicht an.“ (i18n/de/remote.ts:85). Workflow: „Fehler“ (workflow-monitor.ts:115), allerdings ohne Ursache, siehe Befund. |
| 7. Brechende Änderungen in docs/breaking-changes.md | entfällt | Das Paket ändert keinen gespeicherten Namen, Schlüssel, Pfad oder Vertrag; `fail`, `unsupported-session` und `unsuited` gab es schon (interactive/index.ts:46, studio/model.ts:66, remote/index.ts:122). Neu ist nur das Skript `test:kern` für Entwickler. Die Änderung an breaking-changes.md seit der Basis gehört zu mcp-server/18. |
| 8. Grenzen und offene Kriterien ehrlich dokumentiert | nein | Gut: Kriterium 2 (Aufnahmen von Codex und Gemini) steht offen im Ticket, im Rezept und in baubericht.md:43; die CI-Dauer steht offen in agenten-zugriff/37 und baubericht.md:51; kein Kriterium ist vorzeitig abgehakt. Falsch an diesem Commit: baubericht.md:43 sagt „Bis dahin tippt Minimap dort keine Aufträge“, und der Kommentar „Der Grund je Weg“ in sessions/94 nennt die Weitergabe von Prüfnotizen nicht. |
| 9. Daten bestehender Nutzer vorwärts und rückwärts verträglich | ja | Kein Format auf der Platte geändert. Ein alter Studio-Auftrag an eine Session ohne Muster bleibt lesbar; „Senden“ antwortet `unsupported-session`, statt ihn endlos warten zu lassen (handoff-queue.ts:389-394). Sessions ohne `providerId` gelten weiter als Claude Code (prompt-screen.ts, `promptReaderOf`). |

### TERMINAL-1 · P1 · hält auf: Prüfnotizen und Fragen zu einem Dokument werden ohne Muster und ohne Prüfung der Eingabe in ein laufendes Terminal eingefügt

- **Stelle:** src/renderer/src/composables/use-session-terminal.ts:189-193; src/renderer/src/stores/entry-menu.ts:62-73; src/renderer/src/composables/use-review-handoff.ts:146-151
- **Grund:** Am Commit selbst nachgestellt: Eine Session eines Anbieters ohne Muster steht als Ziel in der Liste, und bei halb getipptem Entwurf liefert insertPrompt `true`. Der Auftrag landet hinter fremdem Text oder in einer Rückfrage. Enter folgt nicht, darum kein P0. Kriterium 3 von sessions/94 („Jeder Weg …“) und E251 sind verfehlt.
- **Vorschlag:** 48a4d9c1e (remotes/fork/pr-369/paket-terminal-befunde) prüfen, in den Umbau mergen und das Paket am neuen Commit erneut prüfen lassen.

### REL-35 · P2 · hält nicht auf: Baubericht und Ticket sagen zu, dass Minimap bei Codex und Gemini keine Aufträge tippt; an diesem Commit stimmt das nicht

- **Stelle:** .scratch/architecture/specs/baubericht.md:43; .scratch/sessions/issues/94-eingabezeile-eines-terminals-erkennen-daten-je-anbieter-mit.md, „## Comments“, zweiter Eintrag
- **Grund:** Folge von TERMINAL-1: Die Weitergabe von Prüfnotizen fügt dort weiter ein, und das Ticket nennt diesen Weg nicht. Mit dem Merge von 48a4d9c1e wird die Aussage richtig, und der Kommentar kommt dazu. Für sich hält das nicht auf.
- **Vorschlag:** Mit der Behebung mergen. Den Satz im Baubericht danach am neuen Commit bestätigen.

### TERMINAL-2 · P2 · hält nicht auf: `commandStarts` und `listedAs` wirken nur auf einem Teil der Wege

- **Stelle:** src/shared/prompts/guards.ts (`/^\s*[!/]/u`); src/main/studio/handoff-queue.ts:168-169; src/main/app/workflow-session-delivery.ts:90
- **Grund:** Offen. Heute ohne Wirkung für den Nutzer, weil es nur den Eintrag für Claude Code gibt.
- **Vorschlag:** Mit 48a4d9c1e übernehmen.

### TERMINAL-3 · P2 · hält nicht auf: Das Aufnahmeskript lässt sich beim Kitty-Tastaturprotokoll nicht mit Strg+] beenden

- **Stelle:** scripts/fixtures/record-prompt-screen.mjs:14 und :53
- **Grund:** Offen, das Skript sucht nur 0x1d. Es ist ein Entwicklerwerkzeug, aber das offene Kriterium 2 hängt daran.
- **Vorschlag:** Mit 48a4d9c1e übernehmen, vor den Aufnahmen.

### TERMINAL-4 · P2 · hält nicht auf: Ein Eintrag für Codex oder Gemini nach Rezept macht vier Testdateien rot, die das Rezept nicht nennt

- **Stelle:** docs/howto/eingabe-eines-anbieters.md, Schritt 4
- **Grund:** Offen; betrifft nur, wer einen Anbieter ergänzt, und die CI fängt es.
- **Vorschlag:** Mit 48a4d9c1e übernehmen.

### TERMINAL-5 · P2 · hält nicht auf: `deliverPrompt` fällt ohne Leser still auf Claude Code zurück

- **Stelle:** src/main/terminal/deliver-prompt.ts:12-13 und :56
- **Grund:** Offen. Beide heutigen Aufrufer übergeben den Leser, der Nutzer merkt nichts.
- **Vorschlag:** Mit 48a4d9c1e übernehmen.

### REL-36 · P2 · hält nicht auf: Ein Workflow an eine laufende Session ohne Muster endet mit „Fehler“, ohne die Ursache zu nennen

- **Stelle:** src/main/app/workflow-session-delivery.ts:90-91; src/main/workflows/interactive/index.ts:140; src/shared/i18n/de/workflow-monitor.ts:115; docs/workflows.md:89
- **Grund:** Aus dem Code gelesen: `fail` wird ohne weiteren Grund weitergegeben, und der Monitor hat dafür nur das Wort „Fehler“. Ein Nutzer mit einer Gemini-Session erfährt nicht, dass der Weg dort noch fehlt; auch docs/workflows.md sagt es nicht. Hält nicht auf: Es wird nichts getippt, und vorher endete derselbe Fall nach langem Warten als „Ungeklärt“.
- **Vorschlag:** Einen Satz in docs/workflows.md ergänzen (Zustellung an laufende Terminal-Sessions heute nur bei Claude Code). Einen eigenen Grund im Laufmonitor als Folgearbeit.

### KERN-N1, KERN-N2, GLIEDER-N1 · P2 · hält nicht auf: Kleine offene Reste an Prüfregeln und Einordnung

- **Stelle:** tests/node-core/register.mjs:30; eslint.config.js:640-642; .scratch/architecture/research/einordnung/e-host-dienste.md, „Stand nach #352“
- **Grund:** Alle drei stehen am Commit noch so da. Sie betreffen nur Entwickler; im Bestand gibt es laut Review keinen Fall. KERN-1 bis 3 und GLIEDER-1 und 2 sind mit ihren Behebungen im Stand, die zugehörigen Tests, soweit ausgeführt, grün.
- **Vorschlag:** Als Folgearbeit nach den Vorschlägen der Review.

### REL-37 · P2 · hält nicht auf: Der Baubericht nennt einen Widerspruch in ADR 0033, der schon behoben ist

- **Stelle:** .scratch/architecture/specs/baubericht.md:44 gegen docs/adr/0033-ereignisse-gehoeren-ihrer-erweiterung.md:37
- **Grund:** Seit Merge 300bab218 verweist ADR 0033 auf ADR 0040. Dieselbe Zeile führt auch die Frage zu `#` weiter als offen, die laut Review beantwortet ist (bleibt bei Workflows frei).
- **Vorschlag:** Zeile berichtigen.

### REL-38 · P2 · hält nicht auf: Der Paketname „Auftrag in jedes Terminal“ verspricht mehr, als das Paket liefert

- **Stelle:** .scratch/architecture/specs/baubericht.md:33; src/shared/rename/prompt-patterns.ts:47
- **Grund:** Es gibt nur den Eintrag für Claude Code. Für Codex und Gemini bringt das Paket die geschlossene Ablehnung, keinen Auftrag; mit E251 entfällt für Gemini sogar die Weitergabe der Prüfnotizen. PRODUCT.md:54 verlangt, dass nichts vorgetäuscht wird. Der Name steht nur im Baubericht, darum kein Halt.
- **Vorschlag:** In Pull Request und Meldung an den Nutzer etwa: „Aufträge nur in eine erkannte leere Eingabe (heute Claude Code)“, und den Wegfall für Gemini nennen.
- **Frage an den Nutzer:** Soll das Paket ohne die Aufnahmen von Codex und Gemini ins Hauptprojekt, mit sessions/94 weiter offen? Empfehlung: ja, sobald TERMINAL-1 behoben ist. E205 sieht den geschlossenen Grund als Zwischenstand vor; das Ticket bleibt bis zu den Aufnahmen offen.

**Nicht geprüft:**

- Dauer und Ergebnis des Laufs `kern` in der CI (agenten-zugriff/37, Kriterium 4): Es gibt noch keinen Lauf. Lokal grün am vorhandenen Build out/main vom 25.12., 11:47 UTC, in einer Kopie (Exit 0, bereit nach 2,4 s, Lauf 7,4 s); das Git meldete dabei über einen Ersatz 2.47, weil hier 2.43 installiert ist.
- Betroffene E2E-Journeys und die laufende App im Fenster („Das Verhalten im Fenster ist unverändert“, erweiterungen/63): nicht gefahren, belegt nur über Unit-Tests und den Code.
- Echte CLIs von Claude Code, Codex und Gemini, echtes Handy und echtes Studio: nicht ausprobiert.
- Die Behebung 48a4d9c1e selbst: nur im Diff gelesen und ihre Tests gegen den alten Stand laufen lassen, nicht als Teil des Pakets geprüft.
- macOS und Windows, auch die Behebung KERN-3 auf einem Mac.
- Neue Zählung der Erlaubnisliste gegen den heutigen Stand von `main`; geprüft ist nur, dass die Summen im Ticket zur Liste am Commit passen.

## UX: nicht frei

TERMINAL-1 ist am Commit 683a70344 offen und in der laufenden App nachgestellt: „Agent fragen“ fügt den Auftrag in eine Gemini-Session ein, die gerade „Allow command?“ zeigt, und meldet Erfolg; bei Claude Code geschieht dasselbe hinter halb getipptem Text und an einer Rückfrage. Workflow, Studio und Remote Control tippen für Gemini nichts und stellen für Claude Code richtig zu. Workflow und Studio nennen dem Nutzer dabei aber keinen Grund (zwei neue P2, halten nicht auf).

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1. Ablauf | nein | Erfüllt für drei Wege, mit nachgebauten CLIs `claude` und `agy` in der laufenden App. Workflow an Claude Code: Rückfrage, Auftrag eingefügt, Enter, Lauf „Waiting“ (Bild terminal/53-en-wf-claude.png). Studio: wartet hinter einem Entwurf und sendet, sobald die Eingabe leer ist (Bild terminal/35-studio-senden-claude-entwurf.png, Bild terminal/36-studio-senden-claude-leer.png). Handy: gesendet (Bild terminal/27-handy-claude-gesendet.png). Verfehlt beim vierten Weg, der Weitergabe aus einem Dokument (TERMINAL-1): Bild terminal/12-notiz-gemini-eingefuegt.png. |
| 2. Zustände leer, lädt, Fehler, gesperrt | nein | Gesperrt gut: Die Gemini-Session ist im Dialog „Session zuordnen“ nicht wählbar und nennt den Grund (Bild terminal/32-studio-zuordnen.png). Handy ohne Recht: „Nur lesen, Gerät nicht freigeschaltet“ (Bild terminal/23-handy-gemini.png). Fehler schlecht: Die Weitergabe meldet Erfolg statt einer Ablehnung (Bild terminal/14-notiz-claude-rueckfrage.png). Workflow und Studio lehnen ohne sichtbaren Grund ab (Bild terminal/43-wf-lauf-gemini-fehler.png, Bild terminal/34-studio-senden-gemini.png). |
| 3. Tastatur und Fokus | ja | Dialog „Assign session“ mit Enter geöffnet. Tab läuft Schließen, Auswahl, Cancel im Kreis, die Pfeiltasten überspringen die gesperrte Session, Fokusrahmen sichtbar (Bild terminal/52-en-zuordnen-300.png). „Ask an agent“: Tab geht Ziel, Kopieren, Start, Schließen; Esc schließt. Die Merges ändern keine Datei unter src/renderer. Der verlorene Fokus nach Esc steht als eigener P2. |
| 4. schmale Breite | ja | Dialog bei 300 px: Bild terminal/52-en-zuordnen-300.png. Weitergabe bei 320 px: Bild terminal/70-en-notiz-320.png. Handyseite bei 390 px samt Ablehnung: Bild terminal/26-handy-claude-raute.png. Nichts abgeschnitten oder überlappt. |
| 5. hell und dunkel | entfällt | `git diff --name-only <merge>^1 <merge> -- src` nennt für alle fünf Merges nur Dateien unter src/main und src/shared, keine Komponente und kein CSS. Die Oberfläche ist nur dunkel (src/renderer/src/styles/tokens.css:55); hell gilt allein für die Lesedarstellung von Dokumenten (tokens.css:237). Dunkel ist auf allen Bildern belegt. |
| 6. Texte Deutsch und Englisch nach DESIGN.md, nur aus dem Katalog | ja | Der Diff enthält keinen neuen Text der Oberfläche und keine Datei unter src/shared/i18n. Benutzte Texte in beiden Sprachen: `unsupportedStudio` (src/shared/i18n/de/sessionDialogs.ts:13, en/sessionDialogs.ts:11) und `unsuited` (de/remote.ts:85, en/remote.ts:84). In der App deutsch und englisch gesehen: Bild terminal/32-studio-zuordnen.png, Bild terminal/52-en-zuordnen-300.png. |
| 7. Status auch als Wort | ja | „frei“ und „ready“ neben jedem Punkt, „Wartet“, „Zurückgehalten“ und „Gesendet“ am Auftrag im Studio, „Blockiert“ und „Fehlgeschlagen“ am Lauf: Bild terminal/32-studio-zuordnen.png, Bild terminal/35-studio-senden-claude-entwurf.png, Bild terminal/42-wf-lauf-gemini.png. |
| 8. Befehle: Hilfe, Fehlertexte, Exitcodes, Verständlichkeit | nein | scripts/fixtures/record-prompt-screen.mjs: ohne Argumente Aufrufzeile und Exit 2 (gut); mit Strg+] gespeichert, Exit 0 und Hinweis zum Anonymisieren (gut). `--help`, unbekannter Schalter und fehlendes Programm enden mit Node-Stacktrace und Exit 1. Mit Kitty-Tastatur wird nicht gespeichert (TERMINAL-3). `npm run test:kern` nennt „Der Kern wurde nicht bereit.“ und „Der Kern endete mit Exit 3 statt mit Exit 0.“, Exit 1. Die Mängel sind P2 an Entwicklerwerkzeugen und halten nicht auf. |

### TERMINAL-1 · P1 · hält auf: Die Weitergabe aus einem Dokument fügt den Auftrag in jedes freie Terminal ein, auch bei Gemini, an einer Rückfrage und hinter halb getipptem Text, und meldet Erfolg

- **Stelle:** src/renderer/src/composables/use-session-terminal.ts:189 (pastePrompt); src/renderer/src/stores/entry-menu.ts:62-73
- **Grund:** Kriterium 3 von sessions/94 gilt für „jeden Weg, der einen Auftrag in ein Terminal tippt“, und E205 verlangt für andere Anbieter einen geschlossenen Grund. In der laufenden App nachgestellt über „Agent fragen“, das dieselbe Komponente ReviewHandoff nutzt wie die Notizen. Die Session „Legende zeichnen“ (Gemini) steht als Ziel in der Liste, ihr Bildschirm zeigt „Allow command: npm install? 1. Yes 2. No“. Nach „Im Terminal einfügen“ kam der ganze Auftrag als ESC[200~…ESC[201~ in der PTY an, und der Dialog sagte „Frage eingefügt. Sende sie selbst im Terminal ab.“ Bei Claude Code dasselbe hinter dem Entwurf „halb getippter Entwurf“ und an der Rückfrage. Belege: Bild terminal/12-notiz-gemini-eingefuegt.png, Bild terminal/13-notiz-claude-entwurf-danach.png, Bild terminal/14-notiz-claude-rueckfrage-danach.png. Enter folgt nicht, darum kein P0.
- **Vorschlag:** In pastePrompt den Leser des Anbieters holen und vor dem Einfügen die leere Eingabe prüfen, sonst ablehnen. Sessions ohne Muster nicht oder gesperrt mit Grund anbieten, wie im Dialog „Session zuordnen“. Der heutige Text „Die Session ist nicht verfügbar. Prüfe das Ziel.“ passt dafür nicht: je ein Satz für „Eingabe nicht leer oder Rückfrage offen“ und für „Anbieter nicht unterstützt“, deutsch und englisch.
- **Frage an den Nutzer:** Darf die Weitergabe aus einem Dokument von der Regel ausgenommen sein, weil der Mensch selbst klickt und selbst sendet? Empfehlung: nein, nach dem Kriterium bauen. Ein Auftrag mitten in einer Rückfrage überrascht auch dann, wenn Enter fehlt.

### REL-39 · P2 · hält nicht auf: Workflow bietet Gemini-Sessions als Ziel an und scheitert dann ohne Grund

- **Stelle:** src/main/app/workflow-session-delivery.ts:91; src/renderer/src/components/workflows/inspector/WorkflowSession.vue:26; src/main/workflows/interactive/index.ts:140
- **Grund:** In der App ausgeführt: Der Lauf „An Gemini“ tippt nichts und fragt nicht nach (richtig), zeigt aber nur „Fehlgeschlagen“, „Fehler · Auftrag“ und „Keine bestätigte Session. Ausgang offen, kein automatischer Neustart.“ Der Ausgang ist nicht offen, es wurde sicher nichts gesendet. „Erneut versuchen“ führt immer wieder dahin. Laufen im Ordner andere Sessions, steht vorher sogar „Wiederhole den Schritt, sobald der Ordner frei ist“. Die Auswahl im Inspektor listet laut Code alle Sessions ohne Hinweis. Beleg: Bild terminal/43-wf-lauf-gemini-fehler.png. Hält nicht auf: Es geschieht nichts Falsches, vorher lief derselbe Fall in Nachfrage, Warten und „ungeklärt“, und `fail` ist im Ticket so angegeben.
- **Vorschlag:** Eigener Grund, etwa `unsupported-session`, mit Satz im Laufmonitor. Im Inspektor Sessions ohne Muster sperren und den Grund dahinter nennen.

### REL-40 · P2 · hält nicht auf: Studio: „Senden“ an einem zurückgehaltenen Auftrag zeigt bei einer Ablehnung nichts an

- **Stelle:** src/renderer/src/components/studio/StudioHandoffStrip.vue:45-50; src/renderer/src/components/studio/StudioHandoffPreview.vue:29-34; src/main/studio/handoff-queue.ts:394
- **Grund:** Das Paket fügt `deliver` den Grund `unsupported-session` hinzu. Die API liefert ihn, die Zeile bleibt nach dem Klick aber unverändert auf „Zurückgehalten“, ohne Meldung (Bild terminal/34-studio-senden-gemini.png). `store.problem` liest nur die Vorschau, und dort fällt der Grund auf den allgemeinen Text. Dasselbe gilt laut Code für `queued`, `gone` und `failed`; das ist älter. Hält nicht auf: Neue Aufträge an andere Anbieter lehnt schon `recipient` ab; für die Probe lag der Eintrag von Hand im Journal.
- **Vorschlag:** In der Zeile `store.problem` als Satz mit role="alert" zeigen und `unsupported-session` auf den vorhandenen Katalogtext abbilden, auch in der Vorschau.

### REL-41 · P2 · hält nicht auf: Handy: Ein Auftrag mit „#“ am Anfang wird mit „Das nimmt die Session gerade nicht an.“ abgelehnt

- **Stelle:** src/main/remote-control/terminal.ts:179; src/shared/i18n/de/remote.ts:85
- **Grund:** Die Session ist frei und nimmt den nächsten Auftrag sofort an; der Grund ist das erste Zeichen. „gerade“ legt nahe zu warten, das hilft nie. Der eingegebene Text bleibt stehen (gut). Verhalten und Text bestanden vor dem Paket. Beleg: Bild terminal/26-handy-claude-raute.png.
- **Vorschlag:** Eigener Grund mit Satz, etwa „Ein Auftrag darf nicht mit !, / oder # beginnen.“, die Zeichen aus `commandStarts`.

### REL-42 · P2 · hält nicht auf: Aufnahmeskript: `--help`, falscher Schalter und fehlendes Programm enden mit Stacktrace

- **Stelle:** scripts/fixtures/record-prompt-screen.mjs:20-38
- **Grund:** Ausgeführt: `--help` und `--falsch=1` ergeben ERR_PARSE_ARGS_UNKNOWN_OPTION, `-- gibtsnicht` den Fehler von execFileSync, je mit Stacktrace und Exit 1. Kriterium 2 hängt an diesem Werkzeug, und ein Mensch soll es bedienen. Es ist nur ein Entwicklerwerkzeug, und ohne Argumente steht die richtige Aufrufzeile da.
- **Vorschlag:** `--help` unterstützen, falsche Schalter mit Aufrufzeile und Exit 2 beantworten, ein fehlendes Programm in einem Satz nennen.

### TERMINAL-3 · P2 · hält nicht auf: Aufnahmeskript lässt sich mit Kitty-Tastatur nicht mit Strg+] beenden

- **Stelle:** scripts/fixtures/record-prompt-screen.mjs:14 und :53
- **Grund:** Noch offen, in einer PTY erneut nachgestellt: Eingabe 0x1d ergibt „gespeichert true“, ESC[93;5u ergibt „gespeichert false“, die Aufnahme ist verloren. Betrifft nur manche Terminals; ein anderes Terminal hilft.
- **Vorschlag:** Auch CSI 93 ; 5 u als Stopp erkennen.

### TERMINAL-2 · P2 · hält nicht auf: `commandStarts` und `listedAs` wirken nur auf einem Teil der Wege

- **Stelle:** src/shared/rename/prompt-screen.ts; src/main/app/workflow-session-delivery.ts:46-49; src/main/studio/handoff-queue.ts:168-170
- **Grund:** Am Code noch offen: `readsAsCommand` hat im Produkt nur den Aufrufer in Remote Control, `typeReference` prüft allein den Status. Sichtbar nur daran, dass „#“ am Handy abgelehnt wird und im Workflow durchgeht; für den Workflow ist das so entschieden. Heute ohne weitere Wirkung.
- **Vorschlag:** Mit dem zweiten Eintrag in den Daten angleichen.

### REL-43 · P2 · hält nicht auf: Nach Esc im Dialog „Session zuordnen“ geht der Fokus verloren

- **Stelle:** src/renderer/src/components/studio/StudioAssignDialog.vue
- **Grund:** Nach Esc ist document.activeElement auch nach 2 s BODY statt des Knopfs „Session zuordnen …“. Dreimal gesehen, mit Maus und mit Tastatur geöffnet. Von diesem Paket nicht berührt, darum hält es nicht auf.
- **Vorschlag:** Fokus an den auslösenden Knopf zurückgeben.

**Nicht geprüft:**

- Echte CLIs von Claude Code, Codex und Gemini: fehlen hier. Alles lief mit nachgebauten Programmen; ob die echte Gemini-CLI Bracketed Paste einschaltet, ist offen.
- Codex: hat im Terminal keine Session, die diese Wege erreichen (Angabe des Tickets), darum nicht live probiert.
- Der native Bestätigungsdialog des Workflows wurde nicht angesehen: Die Probe beantwortete ihn im Prozess und schrieb nur seinen Text mit (vollständig, Vorgabe „Cancel“).
- Remote Control lief mit vorgetäuschter privater Adresse auf der Schleife, weil dieser Rechner keine hat. Handyseite, Kopplung und Server waren die der App.
- `npm run test:kern` wurde hier nicht grün: Ausgabe „event: git“, Exit 3, vermutlich das Git 2.43 der VM. Für mein Gebiet nur auf Verständlichkeit gelesen.
- „Das Verhalten im Fenster ist unverändert“ (erweiterungen/63): nur die Git-Leiste angesehen (Bild terminal/60-en-git.png), „Vorbereiten“ und Worktrees nicht. Die betroffenen Journeys wurden nicht gefahren.
- TERMINAL-4 und TERMINAL-5 sowie GLIEDER-N1, KERN-N1 und KERN-N2 betreffen Tests, Dokumente und Regeln ohne sichtbare Wirkung und wurden nicht nachgestellt.
- macOS und Windows.

## Architektur: nicht frei

Am Commit 683a70344 fügt „Notizen an laufende Session weitergeben“ weiter jeden Auftrag ungeprüft in jedes Terminal ein (TERMINAL-1, gegen E251). Außerdem ist `quality:static`, Teil des ersten Tors der CI, durch dieses Paket rot. Der Stand kollidiert in 23 Dateien mit `origin/main` (#333 und #378 sind gemergt), und die CI ist an ihm nie gelaufen; Schichten, `core`-Liste, `electron`-Regel und die 15 ausgeführten Regeltests sind in Ordnung.

| Punkt | Erfüllt | Beleg |
| --- | --- | --- |
| 1a. L1 Headless zuerst | ja | Lauf kern am vorhandenen Build (out/main/index.js, 11:47 UTC) selbst gefahren: „ready“ nach 1279 ms, problems [], Abbau sauber. Git meldete dabei per Ersatz 2.47, weil die VM 2.43 hat; ohne Ersatz endet der Lauf mit Exit 3. Regel: eslint.config.js electronExceptions, sechs Dateien, gleich dem Bestand. |
| 1b. L2 bis L4 API zuerst, Agent zuerst, ein Katalog und ein Tor | ja | Die fünf Merges legen keine Operation und keinen Vertragseintrag an (Diffs je Merge gelesen); das Tor ist unberührt. sessions.typePrompt (E194) ist späterer Umfang. |
| 1c. L5 Eine Plugin-API | ja | git verliert `terminals` und `sessions` in src/main/ipc/plugins/git/index.ts und routes/git.ts; tests/lint/core-glieder.test.ts 37/37 grün, vergleicht `fields` zur Laufzeit mit der Liste. |
| 1d. L6 Ein Weg zum Modell | entfällt | Kein neuer Lauf zum Modell in den fünf Merges. |
| 1e. L7 Terminal bleibt Pro-Modus | ja | Tasten und freier Text laufen unverändert weiter: src/main/remote-control/terminal.ts:156, 175, use-session-terminal.ts paste(). Gesperrt sind nur automatische Aufträge ohne Muster. |
| 1f. L8 Zurückhaltung und ein Schreiber | nein | Keine Hooks und keine fremde Konfiguration. use-session-terminal.ts:189-193 pastePrompt fügt aber einen ganzen Auftrag ein, ohne Anbieter oder leere Eingabe zu prüfen; er kann hinter einem Entwurf oder an einer Rückfrage landen (TERMINAL-1). |
| 2a. A1 (M1-Anteil: agenten-zugriff/37, E15) | nein | Regel und Lauf kern sind gebaut und lokal grün (grenzen 61/61, luecken-der-regeln 67/67, node-core.platform 13/13). E15 verlangt den Lauf als Prüfung in der CI: Er steht in checks.yml:260, lief dort aber an keinem Stand dieses Pakets. gh api check-runs auf Luis85/Minimap-Fork für 683a70344, 1d625b1fe, b64833644 und 1780e4b0a ist leer. Kriterium 4 (Dauer in der CI) ist offen. |
| 2b. A8 Terminal-Sessions bleiben uneingeschränkt | ja | Keine Harness-Laufzeit in den Merges; tests/lint/ein-weg-in-die-terminals.test.ts 13/13 grün. |
| 2c. A10 (Teilbeleg M1, Ziel erst M5) | ja | tests/lint/core-glieder-erlaubt.ts: zwei Einträge fallen, neun von erweiterungen/63 ausdrücklich verlangte kommen dazu. Jeder Eintrag hat ein Ziel (E249 für inboxBundling). |
| 2d. A24 Nie zwei Schreiber, nichts still verworfen | nein | Workflow, Studio und Remote Control reservieren vor dem Tippen (beginPrompt, beginTyping) und antworten mit geschlossenem Grund. Der vierte Weg, die Weitergabe von Prüfnotizen (entry-menu.ts:62-73, use-review-handoff.ts:148), prüft weder Muster noch leere Eingabe; E251 stellt ihn unter dieselbe Regel. |
| 3.1 Abweichung 1: Vertragseintrag ohne Operation | ja | Diffs der fünf Merges: keine Änderung in src/shared/contract. |
| 3.2 Abweichung 2: Gesicht am Tor vorbei | ja | Remote Control tauscht nur den Leser der Eingabe (terminal.ts:52, 157); kein neuer Aufruf eines Handlers. |
| 3.3 Abweichung 3: Schreiben unter control, Merkmal „nur der Mensch“ | ja | Keine Operation in diesen Merges. |
| 3.4 Abweichung 4: zweiter Schreiber, PtyHandle außerhalb, still verworfen | ja | ein-weg-in-die-terminals 13/13; keine neue Reservierung. Studio meldet `unsupported-session` (handoff-queue.ts:394), Workflow `fail`, Remote Control `unsuited`. Die ungeprüfte Notizweitergabe zählt unter A24 und TERMINAL-1. |
| 3.5 Abweichung 5: Lauf am Harness vorbei, Hook oder Konfiguration im Terminalweg | ja | Diffs gelesen: keiner. konfigurationsordner 4/4, provider-grenzen 11/11. |
| 3.6 Abweichung 6: neues core-Sonderrecht | ja | Nur die neun Ports aus InteractionPorts, von Kriterium 2 in erweiterungen/63 und vom Bauauftrag ausdrücklich verlangt. |
| 3.7 Abweichung 7: Einstellung an der Schicht vorbei | ja | Keine Einstellung berührt. |
| 3.8 Abweichung 8: electron außerhalb des Adapters, Fenster im Handler | ja | git grep in src/main: genau die sechs Dateien aus electronExceptions; origin/main hat dieselben sechs. grenzen 61/61. |
| 3.9 Abweichung 9: neuer Import des Rahmens in einen Bereich | ja | Die fünf Merges ändern keine Datei in src/renderer; git diff --stat bd8fa8bdc HEAD über frame, App.vue, start, setup und ui ist leer. |
| 3.10 Abweichung 10: neuer Wert in fester Rahmenliste | ja | Keine Datei in src/renderer berührt. |
| 3.11 Abweichung 11: still geänderte expect-Zeile oder Gespeichertes | ja | git diff je Merge, Zeilen „-…expect(“: sechs, alle in grenzen und luecken-der-regeln. Fünf verschärfen von [] auf einen gemeldeten Import, eine ist nur neu eingerückt. Nichts Gespeichertes geändert. |
| 4. Schichten und Tor | nein | Richtungen halten: richtungen 46/46, ordner-des-hauptprozesses 35/35, zone-der-erweiterungen 46/46, interaktionen-eigenstaendig 3/3. `npm run quality:static` endet aber mit Exit 1, auch wegen tests/node-core/register.mjs:10-11 aus diesem Paket. |
| 5a. Ausnahmelisten geschrumpft, Zuwachs nur nach Kriterium | ja | eslint-suppressions.json 6 auf 4 Dateien, 7 auf 5 Unterdrückungen (unterdrueckungen 3/3). electron erlaubt vorher in ganz src/main/app/**, jetzt nur fünf genannte Dateien und pty.ts. core-Liste: plus neun nach Kriterium, minus zwei. .fallowrc.jsonc: zwei Einstiege für den Lauf kern; die agents-Zonen gehören zu einem anderen Paket. |
| 5b. Kein Regeltest abgeschwächt | ja | Diffs von core-glieder, grenzen, luecken-der-regeln und unterdrueckungen gelesen: nur strengere Erwartungen und niedrigere Deckel. |
| 6. Keine Doppelwege, auch zu anderen M1-Paketen | nein | Workflow und Remote Control teilen deliverPrompt und promptReaderOf, das Studio promptReaderOf. Daneben besteht der eigene, ungeprüfte Weg der Prüfnotizen (TERMINAL-1). Regeln für Befehlsanfänge liegen doppelt: prompt-patterns.ts commandStarts und fest in src/shared/prompts/guards.ts:49 (TERMINAL-2). Kein Doppelweg zu anderen M1-Paketen gefunden. |
| 7a. Zusammenspiel mit dem App-Rahmen (#357) | ja | git merge-tree HEAD fork/pr-357/stand (931bd6965): Konflikt nur in docs/architecture.md (ein Absatz zu ESLint und fallow) und docs/howto/entwicklungsbefehle.md. Beides löst nach dem Auftrag der Abgleich im Rahmen-Branch; Code und Regeltests mergen ohne Konflikt. |
| 7b. Mergebar mit main vor dem Push (Bauauftrag, Paket Schritte 3 und 6) | nein | git merge-tree HEAD origin/main (ddaeddabf): 23 Konfliktdateien, darunter docs/architecture.md, agent-api/catalog.ts und routes/all.ts. Bei Konflikt startet GitHub keinen Lauf (Bauauftrag, Schritt 7). |
| 8. docs/architecture.md und ADRs sagen, was gebaut ist | ja | docs/architecture.md:55, 213, 489 (electron-Regel, Lauf kern) und „130 Freigaben“ stimmen mit Code und Liste. ADR 0033:37, docs/ereignisse.md:267 und erweiterungs-api.md:283 nennen die Freigabe je Lauf. adr-nummern 11/11. Dass die Muster je Anbieter dort fehlen, steht als P2. |
| Berührte Regeltests einzeln ausgeführt | ja | npx vitest run --project lint, 15 Dateien grün: core-glieder, unterdrueckungen, grenzen, luecken-der-regeln, richtungen, ein-weg-in-die-terminals, konfigurationsordner, ordner-des-hauptprozesses, adr-nummern, provider-grenzen, interaktionen-eigenstaendig, entscheidungen, doc-kommentare, zone-der-erweiterungen, logik-neben-komponenten. Dazu 101 Unit-Tests in 7 Dateien des Pakets grün. |

### TERMINAL-1 · P1 · hält auf: Die Weitergabe von Prüfnotizen fügt einen Auftrag in jedes Terminal ein, ohne Muster und ohne geschlossenen Grund

- **Stelle:** src/renderer/src/composables/use-session-terminal.ts:189-193; src/renderer/src/stores/entry-menu.ts:62-73; src/renderer/src/composables/use-review-handoff.ts:148
- **Grund:** Am Code dieses Commits bestätigt: pastePrompt prüft nur shown, operable, currentMount und bracketedPasteMode; handoffTargets filtert nicht nach Anbieter. Damit ist Kriterium 3 von sessions/94 („jeder Weg“, Prüfung critical) verfehlt. Der Nutzer hat mit E251 entschieden, dass dieser Weg unter die Regel fällt und für Gemini entfällt. Die Behebung liegt erst auf pr-369/stand (3f5019993), nicht an diesem Commit.
- **Vorschlag:** Den Merge 3f5019993 in den freizugebenden Stand nehmen und ihn dort nachprüfen.

### REL-44 · P1 · hält auf: quality:static ist rot: fallow sucht zwei Module des Laufs kern, die es nicht als Datei gibt

- **Stelle:** tests/node-core/register.mjs:10-11
- **Grund:** Selbst ausgeführt: `npm run quality:static` endet mit Exit 1 und nennt „Unresolved imports (2)“ für ./electron-members.mjs und ./electron-whole.mjs. Sie kamen mit der Behebung von KERN-1 bis 3 (b64833644) und stehen nicht in STATIK-1. Der Befehl ist Schritt der Schnellprüfung (schnellpruefung.yml:36), des ersten Tors; damit wird kein Lauf „Entwurf grün“.
- **Vorschlag:** ca6163cff vom Stand übernehmen (beide Namen aus `stub` abgeleitet), dann quality:static erneut fahren.

### STATIK-1 · P1 · hält auf: quality:static meldet weiter neun Punkte aus anderen M1-Paketen im selben Baum

- **Stelle:** src/shared/agents/model.ts:17; src/shared/contract/minimap-agents.ts:18; src/main/agents/thought.ts:20, 38; src/main/agents/index.ts:3; src/main/agents/runtime.ts:52; src/main/ports/agent-chats.ts:24; src/shared/agents/world.ts:28; scripts/lib/pr-record.mjs (parseRecord doppelt)
- **Grund:** Zwei ungenutzte Exporte, sechs ungenutzte Typen und ein doppelter Export. Sie stammen nicht aus diesem Paket. Gepusht wird aber der ganze Baum, und die Schnellprüfung bricht daran ab. Laut Review ist `main` (bd8fa8bdc) hier grün.
- **Vorschlag:** STATIK-1 ganz abschließen, bevor ein Stand mit diesen Dateien gepusht wird.

### REL-45 · P1 · hält auf: Der Stand kollidiert mit origin/main in 23 Dateien

- **Stelle:** git merge-tree HEAD origin/main (ddaeddabf), u. a. docs/architecture.md, src/main/app/agent-api-wiring.ts, src/shared/agent-api/catalog.ts, src/main/ipc/routes/all.ts
- **Grund:** #333 ist seit 11:16 UTC gemergt, danach #378; der Baubericht führt #333 noch als offen. Bei Konflikt startet GitHub keinen Lauf, und der Bauauftrag verlangt `main` vor den Prüfungen und direkt vor dem Push. workflow-session-delivery.ts mergt sauber, die Prüfung auf das Muster bleibt dabei erhalten. main bringt keinen neuen electron-Import außerhalb der Liste, aber zwei core-Einträge für pull-requests (`machine`, `settings`).
- **Vorschlag:** origin/main mergen und die Konflikte im Umbau-Branch lösen. Danach die Zahl 130 in docs/architecture.md und die Zählung neu setzen und beiden neuen Einträgen in der Einordnung ein Ziel geben (E209). Dann diesen Stand prüfen.

### REL-46 · P1 · hält auf: Der Lauf kern lief noch nie in der CI, die Dauer fehlt im Ticket

- **Stelle:** .github/workflows/checks.yml:260; .scratch/agenten-zugriff/issues/37-sicherungen-fuer-den-node-kern.md, Kriterien 2 und 4
- **Grund:** E15 und Kriterium 2 verlangen den Lauf in der CI, Kriterium 4 die Dauer daraus. Die Prüfläufe im Fork sind für 683a70344 und drei Merges davor leer; der Prüfstand #2 steht auf 652613ca4, und dessen Lauf war rot. Die Reviews nennen 4b als offen, ohne ID. Ohne Lauf ist der Beleg für A1 an M1 nicht erbracht.
- **Vorschlag:** Den bereinigten Stand zuerst auf den Prüfstand im Fork schieben, „Entwurf grün“ abwarten, die Dauer eintragen und erst dann ins Hauptprojekt pushen.

### TERMINAL-2 · P2 · hält nicht auf: Befehlsanfänge und gemeldeter Ort aus den Daten wirken nur auf einem Teil der Wege

- **Stelle:** src/shared/prompts/guards.ts:49; src/main/studio/handoff-queue.ts:169
- **Grund:** Noch offen: Der Workflow sperrt fest `!` und `/`, das Studio vergleicht nur den Status. Heute ohne Wirkung, weil es nur den Eintrag für Claude Code gibt; `#` bleibt nach Antwort der Umbau-Sitzung im Workflow frei.
- **Vorschlag:** Mit 3f5019993 übernehmen.

### TERMINAL-3 · P2 · hält nicht auf: Das Aufnahmeskript erkennt Strg+] im Kitty-Tastaturprotokoll nicht

- **Stelle:** scripts/fixtures/record-prompt-screen.mjs:14, 53
- **Grund:** Noch offen: STOP ist nur das Byte 0x1d. Betrifft nur ein Entwicklerwerkzeug.
- **Vorschlag:** Mit 3f5019993 übernehmen.

### TERMINAL-4 · P2 · hält nicht auf: Ein Eintrag für Codex oder Gemini nach Rezept bricht vier Testdateien, die das Rezept nicht nennt

- **Stelle:** docs/howto/eingabe-eines-anbieters.md; tests/unit/shared/rename/prompt-patterns.test.ts:33
- **Grund:** Rezept und die Tests des Pakets sind an diesem Commit unverändert. Kein Fehler im Produkt, die CI finge es.
- **Vorschlag:** Mit 3f5019993 übernehmen.

### TERMINAL-5 · P2 · hält nicht auf: deliverPrompt fällt ohne Leser still auf Claude Code zurück

- **Stelle:** src/main/terminal/deliver-prompt.ts:12-13, 56
- **Grund:** Noch offen: `input` ist optional mit der Vorgabe claudeReader. Beide Aufrufer übergeben ihn, heute also ohne Folge.
- **Vorschlag:** `input` zur Pflicht machen (3f5019993).

### KERN-N1 · P2 · hält nicht auf: Lauf kern verschluckt electron, wenn createRequire keinen lesbaren Anker hat

- **Stelle:** tests/node-core/register.mjs:30
- **Grund:** Noch offen: readFileSync des Importeurs steht ohne Absicherung. Im Bestand kommt der Fall laut Review nicht vor.
- **Vorschlag:** ca6163cff übernehmen.

### KERN-N2 · P2 · hält nicht auf: Die Regel zu createRequire meldet auch Aufrufe, die nichts laden

- **Stelle:** eslint.config.js:640-642
- **Grund:** Noch offen: Der Selektor trifft jede CallExpression in einer Datei, die createRequire nennt. Zu streng statt zu locker, laut Review im Bestand ohne Treffer.
- **Vorschlag:** ca6163cff übernehmen.

### GLIEDER-N1 · P2 · hält nicht auf: „Stand nach #352“ trennt die Liste zu #351 von ihrem Abschnitt

- **Stelle:** .scratch/architecture/research/einordnung/e-host-dienste.md:319-327
- **Grund:** Am Commit bestätigt. Betrifft nur die Lesbarkeit einer Arbeitsunterlage.
- **Vorschlag:** c58a2588e übernehmen.

### REL-47 · P2 · hält nicht auf: Die Muster je Anbieter fehlen in docs/architecture.md und im Rezept für einen neuen Anbieter

- **Stelle:** docs/architecture.md, „Was einen Anbieter ausmacht, steht einmal in der Tabelle der Anbieter“; docs/howto/agent-provider.md; src/shared/rename/prompt-patterns.ts:30
- **Grund:** grep in docs/ findet prompt-patterns nur im neuen Rezept, verlinkt nur aus docs/howto/README.md. Es ist eine zweite Tabelle je Anbieter neben src/shared/cli-calls/providers.ts, mit freiem Text als Schlüssel. Wer einen Anbieter nach agent-provider.md ergänzt, erfährt nichts davon; ein Tippfehler im Schlüssel fällt nicht auf. Die Folge ist sicher: Es wird nichts getippt.
- **Vorschlag:** Einen Satz unter „Was wohin gehört“ und einen Verweis in agent-provider.md ergänzen, den Schlüssel als AgentProviderId typisieren.

**Nicht geprüft:**

- Lauf kern in der CI und seine Dauer: Es gibt keinen Lauf an diesem Stand.
- Verhalten unter macOS und Windows, auch KERN-3 auf einem Mac.
- Bildschirme von Codex und Gemini (sessions/94, Kriterium 2): Beide CLIs und die Aufnahmen fehlen.
- E2E-Journeys zu „Das Verhalten im Fenster ist unverändert“ (erweiterungen/63, Kriterium 4).
- quality:change, ganze Testsuite, ganzes ESLint und Typprüfung (Vorgabe zur Last, nur einzelne Dateien).
- Der gemergte Stand mit origin/main und mit dem App-Rahmen: nur Konflikte über merge-tree gelesen, nichts gebaut oder getestet.
- Die Behebungen auf pr-369/stand (3f5019993, ca6163cff) sind nur gesichtet, nicht geprüft; sie liegen nicht an diesem Commit.
- TERMINAL-1 habe ich am Code bestätigt, nicht erneut in der laufenden App nachgestellt.
- Ob der Build in out/ genau von 683a70344 stammt (Zeitstempel 25.12., 11:47 UTC); neu gebaut habe ich nicht.
