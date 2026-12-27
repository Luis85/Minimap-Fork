# Paket 05: Einstellungen

**Branch:** `paket/05-einstellungen` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Es gibt eine Einstellungsschicht im Kern: ein Format für alle Definitionen, eine Quelle für Seite und Suche, und Einstellungen, die Rechte tragen, ändert nur der Mensch.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

21 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [app-rahmen/117](../../app-rahmen/issues/117-ein-format-fuer-definitionen-von-einstellungen.md) | Ein Format für Definitionen von Einstellungen | nichts |
| [app-rahmen/118](../../app-rahmen/issues/118-die-einstellungsschicht-im-kern.md) | Die Einstellungsschicht im Kern | 117 |
| [app-rahmen/119](../../app-rahmen/issues/119-einstellungen-die-rechte-tragen.md) | Einstellungen, die Rechte tragen | 118 |
| [app-rahmen/120](../../app-rahmen/issues/120-kern-einstellungen-ohne-rechte-als-definitionen-mit-dem-umzu.md) | Kern-Einstellungen ohne Rechte als Definitionen, mit dem Umzug der alten Schlüssel | 118 |
| [app-rahmen/121](../../app-rahmen/issues/121-einstellungsseite-und-suche-aus-den-definitionen.md) | Einstellungsseite und Suche aus den Definitionen | 120, 133, 137, 138, 139, 140, erweiterungen/94 |
| [app-rahmen/122](../../app-rahmen/issues/122-settings-list-describe-get-set-und-watch-im-katalog.md) | `settings.list`, `describe`, `get`, `set` und `watch` im Katalog | 120, 133, Paket 03 |
| [app-rahmen/123](../../app-rahmen/issues/123-schluesselbund-port-und-die-art-secret.md) | Schlüsselbund-Port und die Art `secret` | 118 |
| [app-rahmen/124](../../app-rahmen/issues/124-regel-einstellungen-nur-ueber-die-schicht.md) | Regel: Einstellungen nur über die Schicht | 120, erweiterungen/52, 133, 134, 135, 137, 138, 139, 140, erweiterungen/94 |
| [app-rahmen/133](../../app-rahmen/issues/133-kern-einstellungen-die-rechte-tragen-als-definitionen.md) | Kern-Einstellungen, die Rechte tragen, als Definitionen | 120, 119, 123 |
| [app-rahmen/134](../../app-rahmen/issues/134-zustand-der-oberflaeche-je-ordner-verlaesst-settings-json.md) | Zustand der Oberfläche je Ordner verlässt `settings.json` | 120 |
| [app-rahmen/135](../../app-rahmen/issues/135-zustand-der-oberflaeche-je-profil-verlaesst-settings-json.md) | Zustand der Oberfläche je Profil verlässt `settings.json` | 134 |
| [app-rahmen/136](../../app-rahmen/issues/136-einstellungen-die-vom-profil-ins-projekt-wandern.md) | Einstellungen, die vom Profil ins Projekt wandern | 120, erweiterungen/94 |
| [app-rahmen/137](../../app-rahmen/issues/137-anbieter-konten-und-rechnerbezeichnung-als-definitionen.md) | Anbieter, Konten und Rechnerbezeichnung als Definitionen | 120, 119 |
| [app-rahmen/138](../../app-rahmen/issues/138-cli-aufrufe-als-einstellungen-mit-rechten-programmpfad-abwei.md) | CLI-Aufrufe als Einstellungen mit Rechten: Programmpfad, Abweichungen und Variablen | 120, 119, 123 |
| [app-rahmen/139](../../app-rahmen/issues/139-laeufe-ohne-klick-und-pruefverlauf-werte-je-ordner-im-profil.md) | Läufe ohne Klick und Prüfverlauf: Werte je Ordner im Profil | 120, 119 |
| [app-rahmen/140](../../app-rahmen/issues/140-vertrauen-und-freigaben-je-ordner-als-definitionen-die-recht.md) | Vertrauen und Freigaben je Ordner als Definitionen, die Rechte tragen | 120, 119, erweiterungen/94 |
| [app-rahmen/141](../../app-rahmen/issues/141-fuenf-einstellungen-der-inbox-des-studios-und-der-anbieter-g.md) | Fünf Einstellungen der Inbox, des Studios und der Anbieter: Geltung und Schreibregel | 120, 119 |
| [app-rahmen/142](../../app-rahmen/issues/142-vier-dateien-des-projekts-mit-eigenem-format-an-der-einstell.md) | Vier Dateien des Projekts mit eigenem Format an der Einstellungsschicht | 120 |
| [app-rahmen/143](../../app-rahmen/issues/143-register-von-erteilungen-nur-im-profil-nur-der-besitzer-erte.md) | Register von Erteilungen: nur im Profil, nur der Besitzer erteilt, unlesbar heißt nichts erteilt | nichts |
| [erweiterungen/52](../../erweiterungen/issues/52-einstellungen-der-erweiterungen-im-selben-format-geprueft-im.md) | Einstellungen der Erweiterungen im selben Format, geprüft im Kern | app-rahmen/117, app-rahmen/118, app-rahmen/123 |
| [erweiterungen/94](../../erweiterungen/issues/94-einstellungen-der-kern-erweiterungen-als-definitionen-der-sc.md) | Einstellungen der Kern-Erweiterungen als Definitionen der Schicht | 52, app-rahmen/120, app-rahmen/119, app-rahmen/133 |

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/05-einstellungen` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

Teillieferung, Stand 27. Dezember 2026.

**Gebaut, unabhängig geprüft, in der Prüfspalte:** app-rahmen/117 (Format der Definitionen), 118 (Schicht im Kern), 119 (Einstellungen, die Rechte tragen), 120 (22 Einstellungen des Kerns mit dem Umzug der alten Schlüssel), 133 (neun Einstellungen mit Rechten, vier Prüfungen).

**Gebaut, unabhängig geprüft, Befunde behoben, Kriterien offen:**

- app-rahmen/123 (Schlüsselbund und Art `secret`): Den echten Schlüsselbund unter Windows, macOS und Linux mit Anzeige hat niemand geprüft; das Wort im Fenster fehlt noch bei den CLI-Aufrufen (138).
- app-rahmen/143 (Register von Erteilungen): `settings.list` gibt es erst mit 122.
- erweiterungen/52 (Einstellungen der Erweiterungen, geprüft im Kern): Das Manifest nimmt `pattern` nicht an, siehe Fragen.

**Jetzt wirksam in der App:** Die 22 Schlüssel aus 120 und die neun aus 133 liegen in `setting-values.json` und `folder-settings.json`, die Variablen der MCP-Server von Ollama im Schlüsselbund. Eine ältere App am selben Profil zeigt dafür die Werte von vor dem Umzug, und was sie daran ändert, übernimmt die neuere nicht ([breaking-changes](../../../docs/breaking-changes.md)).

**Vom Nutzer entschieden:** E324 (ein Worktree erbt vom Hauptordner, gebaut mit 133) und E325 (`set` weist auch den Kern ab, zwei benannte Wege in 120 und 140).

**Fragen, je mit Empfehlung im Ticket:**

- 133: Was gilt, wenn zwei Prozesse Gegenteiliges festhielten (vorläufig die Sperre)? Dazu drei Fragen zum Zugriff im Hauptordner und Worktree.
- erweiterungen/52: `pattern` im Manifest weglassen? Darf eine Erweiterung ihr eigenes Geheimnis lesen? Was gilt, wenn ein Wert aus dem Projekt später Rechte trägt?
- 123: fünf Punkte zu Geheimnissen vor 138.
- 143: erster Token des MCP-Endpunkts ohne Klick; Archivieren eines eingeschalteten Autopiloten.

**Offen im Paket:** app-rahmen/121, 122, 124, 134 bis 142, erweiterungen/94, danach agenten-zugriff/73. Bug-Tickets aus der Prüfung: agenten-zugriff/76, erweiterungen/98.

**Nicht geprüft:** echter Schlüsselbund, Windows, macOS, `npm run check` als Ganzes.
