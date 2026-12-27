# Paket 07: Harness und Agenten

**Branch:** `paket/07-harness-und-agenten` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Jeder Lauf zu einem Modell geht durch den Harness, kein Weg führt daran vorbei. Agenten werden aus `.minimap/agents/` gelesen und haben am Tor eine eigene Kennung.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows, 05 Einstellungen, 06 Session-Kern. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

15 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [agent-harness/10](../../agent-harness/issues/10-harness-laufzeit-als-port-ueber-den-heutigen-adaptern.md) | Harness-Laufzeit als Port über den heutigen Adaptern | Paket 06 |
| [agent-harness/11](../../agent-harness/issues/11-sessions-send-steer-interrupt-und-timeline-im-katalog.md) | `sessions.send`, `steer`, `interrupt` und `timeline` im Katalog | 10, Paket 06 |
| [agent-harness/12](../../agent-harness/issues/12-sessions-answer-freigaben-als-gespeicherte-unterbrechung.md) | `sessions.answer`: Freigaben als gespeicherte Unterbrechung | 11 |
| [agent-harness/13](../../agent-harness/issues/13-laeufe-mit-einem-turn-gehen-durch-den-harness.md) | Läufe mit einem Turn gehen durch den Harness | 10 |
| [agent-harness/14](../../agent-harness/issues/14-commit-vorschlaege-als-lauf-mit-einem-turn-ueber-den-harness.md) | Commit-Vorschläge als Lauf mit einem Turn über den Harness | 13 |
| [agent-harness/15](../../agent-harness/issues/15-auswertung-je-lauf-im-journal-und-als-ereignis.md) | Auswertung je Lauf im Journal und als Ereignis | 10 |
| [agent-harness/17](../../agent-harness/issues/17-eingriffspunkte-des-harness-als-interzeptoren.md) | Eingriffspunkte des Harness als Interzeptoren | 10, Paket 05 |
| [agent-harness/18](../../agent-harness/issues/18-regel-kein-lauf-zum-modell-am-harness-vorbei.md) | Regel: Kein Lauf zum Modell am Harness vorbei | 13, 14 |
| [agents-actors-and-personas/75](../../agents-actors-and-personas/issues/75-agenten-aus-minimap-agents-lesen.md) | Agenten aus `.minimap/agents/` lesen | nichts |
| [agents-actors-and-personas/76](../../agents-actors-and-personas/issues/76-eigene-kennung-je-agent-am-tor.md) | Eigene Kennung je Agent am Tor | 75 |
| [agents-actors-and-personas/77](../../agents-actors-and-personas/issues/77-aktivierung-eines-agenten-auf-diesem-rechner.md) | Aktivierung eines Agenten auf diesem Rechner | 76, Paket 03 |
| [agents-actors-and-personas/78](../../agents-actors-and-personas/issues/78-laeufe-des-mitgelieferten-agenten-gehen-durch-harness-und-se.md) | Läufe des mitgelieferten Agenten gehen durch Harness und Session-Kern | 77, agent-harness/11, Paket 03 |
| [agent-providers/44](../../agent-providers/issues/44-port-modelapi-die-schleife-von-minimap-fuer-jedes-modell-bac.md) | Port `ModelApi`: die Schleife von Minimap für jedes Modell-Backend | agent-harness/10 |
| [agent-providers/45](../../agent-providers/issues/45-openai-kompatibler-adapter-ueber-api-schluessel-als-modell-b.md) | OpenAI-kompatibler Adapter über API-Schlüssel als Modell-Backend | 44, Paket 05 |
| [agent-providers/46](../../agent-providers/issues/46-messages-api-von-anthropic-als-zweites-modell-backend.md) | Messages-API von Anthropic als zweites Modell-Backend | 45 |

## Auftrag

Setze das ganze Paket um. Wie du vorgehst, womit du arbeitest und in welchen Schritten, entscheidest du. Der Skill `factory` wird dafür nicht verwendet.

1. Hole `pr-369/stand-m3` und merge ihn in diesen Branch.
2. Lies `AGENTS.md`, `docs/architecture.md`, den Plan ([Zielarchitektur](../../architecture/specs/zielarchitektur.md)) und die Tickets. Für Codex gilt zusätzlich `docs/agents/codex.md`.
3. Baue die Tickets mit Tests und Dokumentation.
4. Lass das Ergebnis unabhängig gegenprüfen, etwa in einem frischen Kontext, und behebe, was dabei auffällt, auch Kleineres.
5. Hake belegte Kriterien ab und stelle fertige Tickets in die Prüfspalte (siehe `docs/agents/issue-tracker.md`).

## Grenzen

- Gearbeitet wird nur im Fork `Luis85/Minimap-Fork` und nur auf diesem Branch. Den Übertrag ins Hauptprojekt macht eine andere Sitzung.
- Keinen Pull Request öffnen, bereit setzen oder mergen, nichts nach `main` pushen, kein Ticket schließen, keine Geschichte umschreiben. Verlangt eine Projektregel oder ein Skill einen Pull Request, gilt diese Datei.
- Keine Regel lockern, keine Erlaubnisliste verlängern und keinen Test abschalten, um grün zu werden.
- Eine Entscheidung, die Plan und Ticket nicht tragen, triffst du nicht. Schreibe die Frage mit deiner Empfehlung ins Ticket, lass es offen und arbeite am Rest weiter.
- Alle Operationen des Katalogs laufen über denselben Weg. Bräuchte eine Operation eigenen Code nur für CLI oder MCP, halte bei diesem Ticket an und frage.

## Fertig

- Jedes Ticket steht mit belegten Kriterien in der Prüfspalte oder ist mit einer genannten Frage offen.
- `npm run check`, `npm run quality:change -- --base origin/pr-369/stand-m3` (oder wie dein Remote für den Fork heißt) und die betroffenen E2E-Tests (`node tests/e2e/run.mjs --affected`) sind grün. Was du nicht prüfen konntest, etwa ein anderes System, steht dabei.
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/07-harness-und-agenten` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

Teillieferung 10–12. Laufzeitport, Zeitgrenze, Senden, Nachsteuern, Abbruch, Zeitleiste und Freigaben mit Wiederanlauf. Die Tests unter Linux verwenden Ersatzteile. Der Composer und die Freigabekarte nutzen das Tor. Offene Nachweise stehen in den Tickets. Die weitere Arbeit liegt bei Codex 1.

- agent-harness/13 · Einzelturns mit Herkunft und Ergebnis im Session-Register einschließlich unabhängiger Prüfung. Der Anschluss für Interaktionsseiten ist geprüft. Die produktive Erlaubnis aus #343 fehlt noch. Der Modellvorschlag im Studio ist unter /18 erfasst.
- agent-harness/14 · Commit-Vorschläge laufen als eigener Turn mit Zeitgrenze, Kontoprüfung vor der Eingabe und Registereintrag. Die Tests verwenden Ersatzteile und CLI-Aufzeichnungen unter Linux.
- agent-harness/18 · Der Grenztest prüft Adapterimporte und Modellaufrufe. Das Studio behält seinen Einwilligungsdialog und bindet seinen isolierten Vorschlag über den Harness an das gewählte Konto.
- agent-harness/15 · Das Journal hält die letzten 100 Auswertungen je Session. Über `sessions.evaluations` liest ein Aufrufer mit Stufe Sehen die Werte seiner Umgebung. `session.run-evaluated` meldet je Messwert nur, ob er bekannt ist.
- agent-harness/17 · Grenzen für Zeit, Schritte und Kosten und die Schwärzung gelten an der Modellübergabe. Die Laufansicht zeigt die Grenze bei Herstellerprogrammen gemäß E359. Terminal-Sessions bleiben außerhalb.
- agents-actors-and-personas/75 · Beide Profilformen erscheinen in der Agentenverwaltung. Neue Profile erhalten eigene Ordner. Bestehende Dateien bleiben an ihrem Ort. Ohne Aktivierung läuft kein Agent aus dem Projekt.
- agents-actors-and-personas/76 · Profilgebundene Zugriffe sind von Sessions ohne Agent getrennt. Der mitgelieferte Agent heißt „Minimap“ und verwendet die Kennung `assistant`.
- agents-actors-and-personas/77 · Der Besitzer aktiviert Projektagenten je Ordner und Inhalt im Fenster. Eine Änderung von Profil, Baum oder Werkzeugliste lässt die Aktivierung ruhen. Der Umzug E102 ist in `docs/breaking-changes.md` beschrieben.
