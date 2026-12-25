## Worum es geht

**Was:** Minimap bekommt einen Kern, der ohne Fenster läuft und alles, was die App kann, als Operation anbietet. Fenster, Kommandozeile, MCP, HTTP und Erweiterungen sind danach nur noch Wege zu demselben Kern. Dieser Pull Request hält den Plan, alle Tickets und den Bau; fertig ist der erste von sechs Meilensteinen.

**Nutzen:** Heute geht vieles nur im Fenster, und jeder Weg in die App hat eigene Regeln. Danach arbeitet ein Mensch oder ein Agent über die Kommandozeile so wie in der App, mit denselben Rechten und denselben Rückfragen, und ein Agent findet selbst heraus, was er tun darf.

**Outcome:** Eine Annahme, kein gemessener Störfall. Sie gilt als getragen, wenn ein Ablauf des Boards ohne Fenster über die Kommandozeile gegen den Kern läuft (Test der Hypothese nach den ersten vier Schritten); scheitert er, entscheidet der Nutzer, ob der Rest gebaut wird.

**Vorhaben:** neben der Roadmap

## Tickets

285 Tickets in 24 Bereichen unter `.scratch/<bereich>/issues/`: 261 sind baubar (`ready-for-agent`), 23 sind Vorarbeiten und erledigt (`resolved`), eins wartet auf seine Triage. Gebaut sind die 17 des ersten Meilensteins (M1). Die Liste mit Stand und Blockern je Ticket steht im Plan `.scratch/architecture/specs/zielarchitektur.md`, Abschnitt „Tickets des Umbaus“.

| Schritt | Was |
| --- | --- |
| 1 bis 3 | Katalog der Operationen, Kern ohne Fenster mit Türen, Aufrufer und Rückfrage |
| 4 | Board im Katalog; Test der Hypothese |
| 5 bis 7 | Session-Kern, Harness (Teile 1 und 2), Einstellungen als Schicht |
| 8 und 9 | Harness (Teile 3 bis 7); die übrigen Bereiche in den Katalog, auch Releases (#284) und Azure DevOps (#336) |
| 10 und 11 | Sonderrechte der Kern-Erweiterungen abbauen; HTTP und Remote Control als Gesicht |
| 12 | Projekt-Kit für geklonte Projekte ohne Minimap |

**Mit M1 da:**

- Ein geklontes Projekt lässt sich ohne Minimap abfragen: Board, Tickets, Blocker, Pull Requests, Workflows, Agenten und die Spur von Anforderung zu Ticket (geteilte-domaene/10, 12 bis 17). Minimap legt das Skript noch nicht selbst ins Projekt.
- Der mitgelieferte Agent antwortet in der Inbox und zeigt, warum er etwas tat (agents-actors-and-personas/71, agenten-zugriff/22).
- Der MCP-Server und die Kopplung des Handys sind strenger abgesichert (mcp-server/18, agenten-zugriff/58, kosten/23).
- Minimap tippt einen Auftrag nur in ein Terminal, dessen leere Eingabe es erkennt (sessions/94); Regeln sichern den Kern ohne Fenster (erweiterungen/63, agenten-zugriff/37).
- Das Produktmodell des Studios ist bei laufender App über Kommandozeile und MCP erreichbar (studio-ecs/33, 35).

**Dazu, ohne Ticket des Umbaus:** der Skill `factory`. Mit ihm führt eine Sitzung ein sehr großes Vorhaben mit mehreren Sitzungen nebeneinander und zeigt den Stand auf einer Seite (Leitstand). Er ist beim Bau dieses Pull Requests entstanden und kommt auf Entscheidung des Nutzers hier mit. An der App ändert er nichts.

**Außerdem als Idee, ohne Code:** „Page Widgets“, kleine Bausteine um eine Seite herum (`.scratch/page-widgets/`). Gebaut wird davon hier nichts.

**Gebaut wird zusammen mit #357** (App-Rahmen als Hülle) in mehreren Sitzungen nebeneinander, in Paketen und nach sechs Meilensteinen: `.scratch/architecture/specs/bauauftrag-umbau-und-rahmen.md`. Dieser Pull Request geht zuerst nach `main`, #357 danach.

## Von Hand prüfen

- Inbox: Mit angemeldetem Claude Code eine Nachricht an „Minimap“ schreiben; die Antwort kommt, „Stoppen“, „Pausieren“ und „Notstopp“ halten sie an. Bisher nur mit einem nachgebauten Claude geprüft.
- Remote Control: Ein echtes Handy koppeln, ein Recht geben und entziehen.
- MCP-Server in den Einstellungen starten, auf einem Mac mit IPv6 (unter Windows geprüft).
- Dokumentvorschau: „Agent fragen“ an eine laufende Claude-Code-Session mit leerer und mit halb getippter Eingabe.
- `node .minimap/kit.mjs stand` in einem geklonten Projekt ohne Minimap (die Datei vorher aus der Vorlage kopieren, `docs/projekt-kit.md`).

## Offen

- **Als Nächstes:** der zweite Meilenstein (Schritte 1 bis 4) mit dem Test der Hypothese. #333, #351 und #352, auf die er wartete, sind in `main`.
- **Codex und Gemini im Terminal:** Es fehlen aufgenommene Bildschirme (sessions/94, Kriterium 2); bis dahin tippt Minimap dort keine Aufträge.
- **Fehler, die schon in `main` stecken** und hier gleich geblieben sind, je mit Ticket. Drei verlieren Daten: native-pull-requests/27 (Skript verliert Felder einer Akte), 28 (Skript stuft eine neuere Akte zurück), 29 (App speichert eine beschädigte Akte und verliert Felder). Fünf weitere schwere: azure-devops/20, reliability/17, design-studio/41 und agent-inbox/66 (eine präparierte Datei hält Minimap für Sekunden an), agent-driven-interactions/82 (Quiz verliert Antworten).
- **Mitgelieferter Agent:** Beliebig viele Chats denken zugleich; nach dem Anmelden steht bis zur nächsten Nachricht noch „Claude Code anmelden“.
- **Studio:** Ändert ein Agent das Produktmodell, während ein Entwurf offen ist, lässt sich der Entwurf nur verwerfen (studio-ecs/67).
- **Projekt-Kit:** Minimap legt es noch nicht selbst ins Projekt (geteilte-domaene/11); Akten aus Azure DevOps liest es noch nicht (geteilte-domaene/18).
- **Haken der 17 Tickets:** Sie stehen noch auf `ready-for-agent` und bekommen Haken und Prüfspalte mit dem nächsten Paket. Bitte nicht noch einmal bauen. Auch die Akte des Pull Requests sagt noch „kein Code“.
- **Nicht geprüft:** macOS. Unter Windows liefen die Plattform-Tests und die E2E-Fälle zu Dateien und Backlog; rot ist dort nur das Kopieren aus der Dateivorschau, bekannt als testing/104. Das volle `CI grün` kommt erst am bereiten Pull Request.
- **Gates:** Der Nutzer hat G1 bis G5 mit Grund übersprungen (Plan, Abschnitt „Gates“); die Prüfer hatten „nicht erfüllt“ empfohlen, ihre Befunde sind eingearbeitet.
- **Prüfung im Entwurf:** Der Lauf der CI am Entwurf fährt nicht alle Regeltests und keine Coverage. Der volle Lauf kommt erst, wenn der Pull Request bereit ist; bis dahin prüft die bauende Sitzung lokal.
- ADR `0054` steht noch auf „Vorgeschlagen“.
- Die Beschreibung von #344 und die Erklärseite sind älter als dieser Stand.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Plan `.scratch/architecture/specs/zielarchitektur.md`: Anforderungen A1 bis A28, Entscheidungen E1 bis E290, zwölf Schritte.
- 285 Tickets im Format von `docs/agents/issue-tracker.md`, je mit `Plan:`, `**Anforderungen:**` und einer Zeile `Prüfung:` je Kriterium.
- Gemeinsamer Bauauftrag mit #357 und Startprompt für die bauende Sitzung (`.scratch/architecture/specs/`).
- Einordnungen, Entwürfe und Prüfberichte unter `.scratch/architecture/research/`, darunter die Belege je Meilenstein und die Kosten eines Pushes in der CI.
- ADR `0054` bis `0056` und `0059` und der Abschnitt „Zielarchitektur“ in `docs/architecture.md`.
- Brechende Änderungen und neue Dateien: `docs/breaking-changes.md`: der mitgelieferte Agent; MCP-Endpunkt auch auf `::1`; `minimap ecs` braucht jetzt die laufende App und ein Token, hat neue Exit-Codes, und `edit` speichert; `ecs_edit` am Server `studio` heißt `ecs_draft`; `autopilots.list` verlangt „Sehen“; Prüfnotizen gehen nur noch in eine erkannte, leere Eingabe, für Gemini entfällt der Weg vorerst; neuer Grund `unsupported-session`.
- Skill `factory` samt Leitstand: `.claude/skills/factory/`; gehört zu keinem Ticket des Umbaus.
- Befunde und Behebungen je Paket: `.scratch/architecture/reviews/`; Verlauf: `.scratch/architecture/specs/baubericht.md`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

Commit `4576046ce26124dd54c3928e0c73a1d461f89d09`, geprüft unter Linux im Fork `Luis85/Minimap-Fork`:

- [x] `npm run check:fast -- d8695a76f`: 813 Tests zum letzten Unterschied bestanden
- [x] E2E: alle Fälle der ersten Stufe in `Entwurf grün` (Lauf 51837270091 im Fork)
- [x] `npm run check:push -- --voll`: bestanden; `oxlint` wegen des Speichers allein gefahren
- [x] `npm run check` (volle Suite, auf einem Stand mit gleichem Produktcode): 40.712 Tests grün, 13 rot. Die 13 scheitern an der Cloud-Maschine (root, Git-Variablen)
- [x] `npm run wertstrom:spur -- .scratch/architecture/specs/zielarchitektur.md`: Exit 0
- [x] `Entwurf grün` in diesem Repository: Lauf 51844927900
- [ ] `CI grün`: erst am bereiten Pull Request
- [ ] Regeln aus `DEFINITION_OF_DONE.md`: erst mit dem letzten Meilenstein (M6)

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-zielarchitektur-umbau-36991ce -->


