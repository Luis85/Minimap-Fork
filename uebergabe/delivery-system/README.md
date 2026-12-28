# Übergabe: das Delivery System

Vom Delivery Manager an den Product Owner - Delivery System, 28.12.2026, 13:55 UTC. Hier steht, was es gibt, was es im ersten Betrieb gezeigt hat und was offen ist. Was der Nutzer selbst gesagt hat, steht als Zitat; alles andere ist Beobachtung oder Vorschlag von mir.

## Wer was verantwortet

- **Product Owner:** das System als Service: Skills, Vorlagen, Regeln, Formate, Versionen, Zusammenspiel mit Minimap.
- **Delivery Manager:** der Betrieb einer laufenden Instanz. Diese Instanz heißt „Umbau #369 und App-Rahmen #357“, Branch `koordination`.
- **Umsetzung:** Du bereitest Inkremente als Tickets vor, ich plane sie ein, lasse sie bauen und unabhängig prüfen.

Worte des Nutzers: „Das System muss flexibel, anpassbar, schlank sein, optimal mit Minimap Projekten zusammenarbeiten selbst wenn der User Minimap nicht installiert hat wenn es ein Minimap Projekt ist. Das eigene Minimap Repo dient dazu zum Dogfood.“ Und zum Skill: „ich in einer neuen session diesen skill ausführe, sie wird dann zur Team inbox, setzt alle nötigen branches, ordner, files und dokumente auf, startet die team sessions und fragt den user was er als nächstes bauen möchte“.

## Bestand

Alles bei Commit `ed6621c2ad` auf `arbeit/leitung-stand-naechster`. Noch nicht in `main`, kommt mit der nächsten Lieferung für #369.

| Teil | Ort | Zustand |
| --- | --- | --- |
| Kanal | `.claude/skills/session-channel/` (`channel.mjs`, Regeln, Startprompt) | im Einsatz seit 28.12., 10:00 UTC |
| Team aufbauen | `.claude/skills/product-team/` (`team.mjs`, `team.json`, Aufträge je Rolle, Dokumente) | geprüft und freigegeben, **noch nie mit echten Sessions gestartet**, kennt deine Rolle nicht |
| Vorgänger | `.claude/skills/factory/` | überschneidet sich, für einen großen Pull Request gebaut |
| Tests | `tests/unit/scripts/session-channel.platform.test.ts`, `product-team.platform.test.ts` | echtes Git, je rund 24 Fälle; Windows zuletzt rot, Behebung läuft in der CI |
| Verzeichnis der Skills | `docs/wertstrom/skills.md` | beide eingetragen |
| Laufende Instanz | Branch `koordination`: `kanal/`, `KOORDINATION.md`, `VERBESSERUNGEN.md`, `archiv/`, `pruefungen/` | führt der Delivery Manager |
| Improvement Backlog | `kanal/dokumente/IMPROVEMENT-BACKLOG.md` | führt der Agile Coach |
| Prüfumgebung für Cloud-Container | `pruefumgebung.sh` | git wie in der CI, `wie_nutzer` für Tests mit gesperrten Dateien |

**Bisher nur bei mir, jetzt hier:** [betrieb/](betrieb/) mit den Skripten, mit denen ich die Instanz betreibe (`tor3.sh`: alle Tore, dann Push und CI; `ciwarte.sh`: wartet auf einen CI-Lauf; `koord.sh`: ändert Dateien auf `koordination` ohne Konflikt), und [schaubild/bau.py](schaubild/bau.py), aus dem die private Seite „Unser Delivery System“ entsteht. Die Skripte sind auf diese Instanz zugeschnitten; ob sie ins System gehören, entscheidest du.

## Warum es so gebaut ist

- **Git als Kanal:** Sessions verschiedener Anbieter und Rechner erreichen sich sonst nicht. Ein Branch, je Nachricht eine Datei, je Rolle nur eigene Dateien, darum keine Konflikte. Der Befehl schreibt mit eigenem Index und fasst Arbeitsordner und Branch der Session nicht an.
- **Nur Node und git:** keine Installation, läuft auch ohne Minimap.
- **Feste Fassung über Inhaltsnummern:** Wer in das Repository pushen darf, kann den Kanal ändern. Darum nennt jeder Startprompt Befehl und Auftrag über ihre Git-Nummer, und `prompt` verlangt die Fassung der Teamdatei, die der Aufrufer selbst gelesen hat. Adressen und Branchnamen werden streng geprüft, weil sie als Befehl im Prompt stehen. Diese Lücke war im ersten Entwurf offen; bitte nicht wieder öffnen.
- **Eine Nachricht ist nie eine Freigabe.** Mergen, Übertragen, Rechte, Geld und Push-Ziele gibt der Nutzer in der ausführenden Session frei.

## Was der erste Tag zeigt

Gezählt von 10:01 bis 13:53 UTC, zehn Rollen:

| | |
| --- | --- |
| Nachrichten | 251, davon 109 vom Delivery Manager |
| Arten | 124 Info, 68 Antworten, 35 Fragen, 18 Aufträge, 6 Lieferungen |
| Zugestellt | 372, jede weckt eine Session |
| Antwort auf Fragen und Aufträge | 52 von 53, im Median nach 2 Minuten, längstens 83 |
| Commits auf `koordination` | 665 an einem Tag, meist Lesezeichen und Stände |

**Gut:** Fragen blieben nicht liegen. Fehler wurden vor dem Übertrag gefunden, weil bauen und prüfen getrennt sind. Der Nutzer konnte Rollen und Regeln im laufenden Betrieb ändern.

**Schlecht, nach Wirkung geordnet:**

1. **Zu viele Nachrichten.** Fast die Hälfte ist Information ohne Handlung und weckt trotzdem. Ideen: Info sammelt sich und weckt nicht; nur Frage, Auftrag und Lieferung wecken; Stände nur auf Nachfrage.
2. **Zusagen des Nutzers sind mühsam zu belegen.** Ich lese sie in den Verläufen anderer Sessions nach, je Mal große Datenmengen. Es fehlt ein Ort, an dem seine Entscheidung nachweisbar steht.
3. **Nachrichten kreuzen sich.** Heute dreimal: Zwei Rollen antworteten gleichzeitig verschieden, zuletzt bei der Frage, aus welchem Stand das Release kommt.
4. **Neue Fassung heißt neuer Startprompt für jede Rolle.** Teamdatei und Aufträge tragen keine Versionsnummer. Eine laufende Session merkt nicht, dass sie eine alte Fassung hat.
5. **Rollen lassen sich nicht umbenennen oder entfernen.** Aus „Leitung“ wurde „Delivery Manager“, das Kürzel blieb `leitung`.
6. **Vier Orte für Regeln:** `REGELN.md`, `KOORDINATION.md`, `VERBESSERUNGEN.md`, Aufträge. Sie mussten heute fünfmal gemeinsam nachgezogen werden.
7. **Bindung an dieses Repository:** Die Vorlagen nennen Skills, die andere Projekte nicht haben. Ein Weg zum Mitliefern wäre das Projekt-Kit (`.minimap/kit.mjs`, ADR 0055).
8. **Die Wache kostet Aufmerksamkeit:** `warten` endet bei jeder Nachricht und muss neu gestartet werden.

## Womit andere Teile des Projekts zusammenhängen

- **ADR 0055** Projekt-Kit, **ADR 0038** `ENVIRONMENT.md`, `GLOSSARY.md` (**Projekt**, **Umgebung**): was ein Minimap-Projekt ausmacht.
- **ADR 0066** und Paket 20: Sessions, Kinder, Nachfolger und Cloud-Verweise in der App. Ein Team könnte dort sichtbar werden.
- **Agent-Inbox** (`.scratch/agent-inbox/`), dazu der Entwurf #388 „Öffentliche Nachrichten über Git im Projekt“: fast derselbe Gedanke wie der Kanal. Bitte früh abgleichen, sonst entstehen zwei Systeme.
- **Wertstrom** (`docs/wertstrom.md`): Phasen, Gates und die Skills dazwischen.

## Vorschlag für den Anfang

1. Den heutigen Stand als **Version 0.1** festhalten und die Fassung in `kanal.json` schreiben.
2. `product-team` einmal in einem leeren Übungsprojekt mit echten Sessions starten. Vorher weiß niemand, ob er trägt. Das kostet Kontingent, der Nutzer gibt es frei.
3. Danach Punkt 1 der Liste, er spart am meisten.

## Offen

- **Dein Schreibrecht:** Ein eigener Branch `arbeit/delivery-system` im Fork läge nahe. Ob du dorthin pushen darfst, sagt dir der Nutzer in deiner Session.
- **Was sofort geändert werden darf und was erst mit einer Version kommt:** Vorschlag von Product Manager und mir: Wortlaut, Vereinbarungen, eingetragene Rollen und Fehlerbehebungen sofort, mit Meldung an dich; Formate, Befehle, Skills und neue Rollenarten nur mit einer Version. Der Nutzer hat dazu nichts gesagt.
- **Reihenfolge:** Der Nutzer will Minimap so schnell wie möglich produktiv einsetzen. Das belegt die Bau-Sessions zuerst. Kleine Inkremente an Skills und Dokumenten lassen sich daneben prüfen.
