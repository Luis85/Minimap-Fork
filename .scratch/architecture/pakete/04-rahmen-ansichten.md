# Paket 04: Rahmen: Ansichten

**Branch:** `paket/04-rahmen-ansichten` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-357/stand`

## Ziel

Der App-Rahmen zeigt Felder und rechte Leiste nur noch aus dem Register der Ansichten. Fällt eine Ansicht aus, bleibt der Rest bedienbar, und beim Schließen geht nichts Ungespeichertes verloren.

## Voraussetzungen

Keine, das Paket kann sofort beginnen.

## Umfang

15 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [oberflaechen-architektur/23](../../oberflaechen-architektur/issues/23-lebensdauer-und-rueckfrage.md) | Lebensdauer und Rückfrage im Ansichts-Vertrag | nichts |
| [oberflaechen-architektur/85](../../oberflaechen-architektur/issues/85-bug-verwerfen-loescht-spaetere-fassung.md) | Verwerfen löscht die spätere Fassung eines Arbeitsstandsentwurfs im zweiten Fenster | mit 23 |
| [oberflaechen-architektur/24](../../oberflaechen-architektur/issues/24-ausfall-einer-ansicht.md) | Ausfall einer Ansicht: „nicht verfügbar“ | nichts |
| [oberflaechen-architektur/25](../../oberflaechen-architektur/issues/25-schmale-api-des-rahmens.md) | Die schmale API des Rahmens statt des Stores `view` | nichts |
| [oberflaechen-architektur/34](../../oberflaechen-architektur/issues/34-gespeicherte-felder-offen.md) | Gespeicherte Felder bleiben erhalten: `stored-layout` wird offen | 24 |
| [oberflaechen-architektur/35](../../oberflaechen-architektur/issues/35-inhalte-der-felder-aus-dem-register.md) | Inhalte der Felder aus dem Register | 23, 34 |
| [oberflaechen-architektur/36](../../oberflaechen-architektur/issues/36-rechte-leiste-aus-dem-register.md) | Rechte Leiste: der gewählte Inhalt aus dem Register | 23, 34 |
| [oberflaechen-architektur/37](../../oberflaechen-architektur/issues/37-titel-und-statuswort-eines-inhalts.md) | Titel und Statuswort eines Inhalts über den Vertrag | 35, 36 |
| [oberflaechen-architektur/38](../../oberflaechen-architektur/issues/38-probe-erweiterung-feld-und-rechte-leiste.md) | Probe-Erweiterung, Teil 1: Feld und rechte Leiste | 35, 36 |
| [oberflaechen-architektur/77](../../oberflaechen-architektur/issues/77-bug-fokus-nach-dialog-aus-dem-menue.md) | Bug: Nach einem Dialog aus einem Zeilen- oder Plus-Menü liegt der Fokus auf `body` | nichts |
| [oberflaechen-architektur/78](../../oberflaechen-architektur/issues/78-umweg-des-rahmens-ueber-src-shared.md) | Der Umweg des Rahmens über `src/shared` wird gemeldet | nichts |
| [oberflaechen-architektur/83](../../oberflaechen-architektur/issues/83-zweite-ansicht-nach-anleitung.md) | Zweite Ansicht: ein frischer Agent baut sie allein nach Anleitung | 25, 37, 38 |
| [dateien/98](https://github.com/Luis85/Minimap-Fork/blob/pr-369/fehler-aus-main-4/.scratch/dateien/issues/98-speichern-beim-schliessen-schreibt-aelteren-text.md) | Beim Schließen geht Text verloren, der während des Sicherns entstand | nichts |
| [app-rahmen/144](../../app-rahmen/issues/144-bug-tastatur-nach-verschieben-und-schliessen.md) | Bug: Nach dem Ziehen oder Schließen eines Feldes hat das aktive Terminal keine Tastatur | nichts |
| [app-rahmen/146](../../app-rahmen/issues/146-bug-fokus-nach-prototyp-und-erstem-release.md) | Bug: Nach „Prototyp erstellen …“ und nach dem ersten Release liegt der Fokus nirgends | nichts |

Einige dieser Tickets tragen noch `needs-triage`. Startet der Nutzer das Paket, sind sie damit freigegeben.

## Schon da

- oberflaechen-architektur/23 ist halb fertig auf `pr-357/befunde-rahmen-23`. Der Rest steht am Ende des Tickets auf diesem Branch: zwei nachgestellte Datenverluste. Proben und Entwurf der Behebung liegen auf `pr-357/befunde-rahmen-23-probe`; dieser Branch wird nie gemergt.
- Ursachen zu app-rahmen/144 und 146 sind belegt auf `pr-357/befunde-app-rahmen-144-146` (nur Ticketkommentare).
- 23 kommt vor 25 und vor dateien/98 (gleiche Dateien); 34 bis 38 bauen auf 23 und 24 auf.
- oberflaechen-architektur/83 verlangt einen frischen Agenten, der die zweite Ansicht allein nach Anleitung baut. Nimm dafür einen Agenten ohne Vorwissen aus diesem Paket. Geht das nicht, lass das Ticket offen und nenne es am Ende.

## Auftrag

Setze das ganze Paket um. Wie du vorgehst, womit du arbeitest und in welchen Schritten, entscheidest du. Der Skill `factory` wird dafür nicht verwendet.

1. Hole `pr-357/stand` und merge ihn in diesen Branch. Brauchst du etwas aus dem Umbau, merge dazu `pr-369/stand-m3`.
2. Lies `AGENTS.md`, `docs/architecture.md`, den Plan ([App-Rahmen als reine Hülle](../../oberflaechen-architektur/specs/app-rahmen-als-huelle.md) und [Zielarchitektur](../../architecture/specs/zielarchitektur.md)) und die Tickets. Für Codex gilt zusätzlich `docs/agents/codex.md`.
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
- `npm run check`, `npm run quality:change -- --base origin/pr-357/stand` (oder wie dein Remote für den Fork heißt) und die betroffenen E2E-Tests (`node tests/e2e/run.mjs --affected`) sind grün. Was du nicht prüfen konntest, etwa ein anderes System, steht dabei.
- Der aktuelle `pr-357/stand` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/04-rahmen-ansichten` gepusht. In `pr-357/stand` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

23 und 85 in Arbeit. Der gemeinsame Stand enthält die Rückfragen beim Verlassen und den Schutz einer späteren Sicherung beim Verwerfen. 85 ist seit dem Auftrag der Leitung vom 27.12. Teil von 23. Die Schritte von Schema 15 und 16 auf 17 sind mit SQLite geprüft. Paket 10 setzt bei 18 an.

Noch offen sind die Gesamtprüfungen, die Abnahme und die übrigen Tickets. Die Korrektur für neue Eingaben während des Sicherns beim Schließen folgt gesondert in dateien/98.
