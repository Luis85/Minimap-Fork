## Worum es geht

**Was:** Minimap bekommt einen Kern, der ohne Fenster läuft und alles, was die App kann, als Operation anbietet. Fenster, Kommandozeile, MCP, HTTP und Erweiterungen sind danach nur noch Wege zu demselben Kern. Dieser Pull Request hält den Plan, alle Tickets und den Bau; fertig sind der erste von sechs Meilensteinen und der erste Teil des zweiten: Minimap läuft ohne Fenster.

**Nutzen:** Heute geht vieles nur im Fenster, und jeder Weg in die App hat eigene Regeln. Danach arbeitet ein Mensch oder ein Agent über die Kommandozeile so wie in der App, mit denselben Rechten und denselben Rückfragen, und ein Agent findet selbst heraus, was er tun darf.

**Outcome:** Eine Annahme, kein gemessener Störfall. Sie gilt als getragen, wenn ein Ablauf des Boards ohne Fenster über die Kommandozeile gegen den Kern läuft (Test der Hypothese nach den ersten vier Schritten); scheitert er, entscheidet der Nutzer, ob der Rest gebaut wird.

**Vorhaben:** neben der Roadmap

## Tickets

286 Tickets in 24 Bereichen unter `.scratch/<bereich>/issues/`: 262 sind baubar (`ready-for-agent`), 23 sind Vorarbeiten und erledigt (`resolved`), eins wartet auf seine Triage. Gebaut sind die 17 des ersten Meilensteins (M1) und die ersten 14 des zweiten (M2). Die Liste mit Stand und Blockern je Ticket steht im Plan `.scratch/architecture/specs/zielarchitektur.md`, Abschnitt „Tickets des Umbaus“.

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

**Neu mit dem ersten Teil von M2:**

- `minimap serve` startet Minimap ohne Fenster, `minimap stop` beendet es, `minimap token` erteilt und entzieht Skripten den Zugang (agenten-zugriff/32 bis 36, 68). Unter Linux läuft das auch ohne Anzeige; unter Windows ist es im Testbau geprüft, und Strg+C beendet dort auch einen hängenden Strom.
- Über die Kommandozeile lassen sich Tickets anlegen, verschieben und das Board lesen (workflow-board/67). **Schreiben geht erst nach einer Freigabe im Fenster.** Sie gilt, bis Minimap endet; dauerhaft geht es in den Einstellungen unter „MCP-Server“, „Vorab erteilt“ auf „Steuern“, und auf einem Rechner ohne Anzeige nur so. Die Rückfrage im Terminal kommt mit dem zweiten Teil (agenten-zugriff/46).
- Ein Agent findet selbst heraus, was es gibt und welche Stufe es braucht; der MCP-Server hat dafür zwei feste Werkzeuge (agenten-zugriff/38 bis 41).
- Das Fenster ruft Operationen durch dieselbe Prüfung wie alle anderen, und eine Regel sperrt jeden Weg daran vorbei (agenten-zugriff/43, 50).
- Entzogenes Vertrauen in eine Erweiterung wirkt sofort (erweiterungen/96).
- Behoben, vorher auch in `main`: Akten von Pull Requests verlieren keine Felder mehr (native-pull-requests/27 bis 29), Antworten im Quiz und in Formularen gehen nicht mehr verloren (agent-driven-interactions/82, 83), eine präparierte Backlog-Datei hält Minimap nicht mehr an (azure-devops/20), der Notstopp erfasst auch Ordner, die gerade öffnen (agent-inbox/67).

**Dazu, ohne Ticket des Umbaus:** der Skill `factory`. Mit ihm führt eine Sitzung ein sehr großes Vorhaben mit mehreren Sitzungen nebeneinander und zeigt den Stand auf einer Seite (Leitstand). Er ist beim Bau dieses Pull Requests entstanden und kommt auf Entscheidung des Nutzers hier mit. An der App ändert er nichts.

**Außerdem als Idee, ohne Code:** „Page Widgets“, kleine Bausteine um eine Seite herum (`.scratch/page-widgets/`). Gebaut wird davon hier nichts.

**Gebaut wird zusammen mit #357** (App-Rahmen als Hülle) in mehreren Sitzungen nebeneinander, in Paketen und nach sechs Meilensteinen: `.scratch/architecture/specs/bauauftrag-umbau-und-rahmen.md`. Dieser Pull Request geht zuerst nach `main`, #357 danach.

## Von Hand prüfen

- `minimap` im gebauten Paket: `serve`, `token create`, Board lesen, ein Ticket anlegen, im Fenster freigeben, `stop`. Wichtig unter Windows mit dem gebauten `minimap.exe`: Das lief noch nirgends. In der CI lief aus dem Paket nur der Start unter Linux, der Rest aus dem Quellstand unter Linux und Windows; das Schreiben am Board über die Kommandozeile nur unter Linux.
- Inbox: Mit angemeldetem Claude Code eine Nachricht an „Minimap“ schreiben; die Antwort kommt, „Stoppen“, „Pausieren“ und „Notstopp“ halten sie an. Bisher nur mit einem nachgebauten Claude geprüft.
- Remote Control: Ein echtes Handy koppeln, ein Recht geben und entziehen.
- MCP-Server in den Einstellungen starten, auf einem Mac mit IPv6 (unter Windows geprüft).
- `node .minimap/kit.mjs stand` in einem geklonten Projekt ohne Minimap (die Datei vorher aus der Vorlage kopieren, `docs/projekt-kit.md`).

## Offen

- **Als Nächstes:** der zweite Teil von M2 mit dem Test der Hypothese (workflow-board/68). Bis dahin ist nicht belegt, dass ein Ablauf des Boards ganz ohne Fenster gelingt.
- **Zugang nach einem Neustart:** Ist er nicht „Vorab erteilt“, brauchen Skripte nach jedem Start von `minimap serve` zuerst `minimap token grant`. Schreibt das Skript vorher, ist auch das Lesen gesperrt, bis im Fenster geantwortet wird.
- **Nur im selben Konto geschützt:** Ein Programm, das unter deinem Konto läuft, kann sich „Sehen“ selbst erteilen und über die Einstellungsdatei auch „Steuern“ (E84, ADR `0059`).
- **Codex und Gemini im Terminal:** Es fehlen aufgenommene Bildschirme (sessions/94, Kriterium 2); bis dahin tippt Minimap dort keine Aufträge.
- **Fehler, die schon in `main` stecken** und hier gleich geblieben sind, je mit Ticket: workflow-board/92 (eine Änderung am Board beschädigt den Kopf von Tickets mit mehrzeiligen Werten), native-pull-requests/33 (eine Akte lässt sich nur einmal ändern, wenn ihr Branch nirgends ausgecheckt ist), workflows/92 (Felder mit Namen wie „prototype“ verlieren ihren Wert), reliability/17, design-studio/41 und agent-inbox/66 (eine präparierte Datei oder Eingabe hält Minimap für Sekunden an). Noch ohne Ticket: Wer die Beschreibung eines Pull Requests bearbeitet und nach „Neu laden“ speichert, überschreibt einen inzwischen von außen geänderten Text; zu einer beschädigten Akte lässt sich ein zweiter Pull Request für denselben Branch anlegen; das Beispiel für eigene Seiten von Agenten funktioniert nicht.
- **Mitgelieferter Agent:** Beliebig viele Chats denken zugleich; nach dem Anmelden steht bis zur nächsten Nachricht noch „Claude Code anmelden“.
- **Studio:** Ändert ein Agent das Produktmodell, während ein Entwurf offen ist, lässt sich der Entwurf nur verwerfen (studio-ecs/67).
- **Projekt-Kit:** Minimap legt es noch nicht selbst ins Projekt (geteilte-domaene/11); Akten aus Azure DevOps liest es noch nicht (geteilte-domaene/18).
- **Haken:** 57 von 69 Kriterien der 17 Tickets aus M1 sind mit Beleg abgehakt, die übrigen nennen ihren Grund im Ticket. Die 14 aus M2 stehen noch auf `ready-for-agent` und bekommen ihre Haken mit dem nächsten Paket, ebenso die sieben behobenen Fehlertickets, die noch `needs-triage` sagen; bitte nicht noch einmal bauen.
- **Nicht geprüft:** macOS für den ersten Teil von M2. Unter Windows: `minimap.exe serve` aus dem Paket, Schreiben am Board über die Kommandozeile, ein echtes Strg+C an einem Strom in einer Konsole, ein zweites Benutzerkonto. Das volle `CI grün` kommt erst am bereiten Pull Request.
- **Windows, bekannt:** `minimap serve` war in der CI nach 1,7 s bereit, auf einem ausgelasteten Rechner erst nach 6 s und mehr; zugesagt sind 5 s (agenten-zugriff/32). „Schließt das Terminal bei offenem Fenster“ war dort einmal rot, danach grün, Ursache unbekannt. Das Kopieren in die Zwischenablage war auf einem Rechner rot, in der CI nicht (testing/104).
- **Startfehler:** Startet der Kern nicht, steht die Ursache teils nur im Protokoll `logs/main.log`, und bis „bereit“ oder zur Zeitgrenze sagt `serve` nichts.
- **Gates:** Der Nutzer hat G1 bis G5 mit Grund übersprungen (Plan, Abschnitt „Gates“); die Prüfer hatten „nicht erfüllt“ empfohlen, ihre Befunde sind eingearbeitet.
- **Prüfung im Entwurf:** Der Lauf der CI am Entwurf fährt nicht alle Regeltests und keine Coverage. Der volle Lauf kommt erst, wenn der Pull Request bereit ist; bis dahin prüft die bauende Sitzung lokal.
- ADR `0054` steht noch auf „Vorgeschlagen“.
- Die Beschreibung von #344 und die Erklärseite sind älter als dieser Stand.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Plan `.scratch/architecture/specs/zielarchitektur.md`: Anforderungen A1 bis A28, Entscheidungen E1 bis E298, zwölf Schritte.
- 286 Tickets im Format von `docs/agents/issue-tracker.md`, je mit `Plan:`, `**Anforderungen:**` und einer Zeile `Prüfung:` je Kriterium.
- Gemeinsamer Bauauftrag mit #357 und Startprompt für die bauende Sitzung (`.scratch/architecture/specs/`).
- Einordnungen, Entwürfe und Prüfberichte unter `.scratch/architecture/research/`, darunter die Belege je Meilenstein und die Kosten eines Pushes in der CI.
- ADR `0054` bis `0056` und `0059` und der Abschnitt „Zielarchitektur“ in `docs/architecture.md`.
- Neu mit M2: `minimap serve`, `stop`, `token`, Agenten-API 1.8; nur hinzugefügt bis auf drei Dinge: `destructiveHint` am MCP-Server ist jetzt nur noch bei zerstörenden Werkzeugen gesetzt (ein fremder Client, der danach fragt, fragt seltener), der Text zu `app-not-running` ist neu, und „Vertrauen zurücknehmen“ lädt das Fenster neu. In `docs/breaking-changes.md` fehlen davon noch die Fassung 1.8, `destructiveHint` und das Neuladen.
- Brechende Änderungen und neue Dateien: `docs/breaking-changes.md`: der mitgelieferte Agent; MCP-Endpunkt auch auf `::1`; `minimap ecs` braucht jetzt die laufende App und ein Token, hat neue Exit-Codes, und `edit` speichert; `ecs_edit` am Server `studio` heißt `ecs_draft`; `autopilots.list` verlangt „Sehen“; Prüfnotizen gehen nur noch in eine erkannte, leere Eingabe, für Gemini entfällt der Weg vorerst; neuer Grund `unsupported-session`.
- Skill `factory` samt Leitstand: `.claude/skills/factory/`, `scripts/leitstand/`, `scripts/factory/`; gehört zu keinem Ticket des Umbaus.
- Befunde und Behebungen je Paket: `.scratch/architecture/reviews/`; Verlauf: `.scratch/architecture/specs/baubericht.md`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

Commit `83620e702cab90e5befe1739cd21a6a74080a7ff`, geprüft unter Linux und Windows im Fork `Luis85/Minimap-Fork`:

- [x] Unit-Tests: 42.444 grün, 87 übersprungen, keiner rot in `Entwurf grün` (Lauf 51949585696 im Fork)
- [x] E2E unter Linux: 300 von 300 im selben Lauf; dazu Electron E2E mit dem gebauten Linux-Paket (Lauf 51949595563). Dort war im ersten Versuch ein Fall zu Erweiterungen rot (`code-einer-erweiterung-beenden`), in der ganzen Wiederholung grün, Ursache unbekannt
- [x] Windows (Lauf 51949595563): E2E 292 von 292, davon 24 ohne Fenster, dazu Plattformtests und das gebaute Paket (Start der App und Terminal, nicht `minimap serve`)
- [x] `npm run check:push -- --voll`: bestanden, unter Windows
- [x] `npm run quality:change`: ohne neuen Befund gegenüber dem vorigen Schnitt
- [x] `npm run wertstrom:spur -- .scratch/architecture/specs/zielarchitektur.md`: Exit 0
- [ ] `Entwurf grün` in diesem Repository: nach dem Übertrag
- [ ] `CI grün`: erst am bereiten Pull Request
- [ ] Regeln aus `DEFINITION_OF_DONE.md`: erst mit dem letzten Meilenstein (M6)

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-zielarchitektur-umbau-36991ce -->
