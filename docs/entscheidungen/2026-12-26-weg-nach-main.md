---
title: "Bringen wir den fertigen Zwischenstand jetzt nach main?"
status: entschieden
erstellt: 2026-12-26
entschieden: "2026-12-26"
---

# Bringen wir den fertigen Zwischenstand jetzt nach main?

**Entschieden:** Option C, der ganze Umbau in #369. **Empfohlen war:** Option A, in zwei Schritten mergen. **Fällig:** jetzt, weil jeder Tag den Abstand vergrößert und 26 von 27 offenen Pull Requests daran hängen.

## Lage

- 26 von 27 offenen Pull Requests kommen erst nach #369 nach `main` (`npm run lagebild`, 26.12.2026). Auf #369 baut #357 auf, darauf unter anderem #372 mit Remote Control.
- #369 enthält den Plan für sechs Meilensteine; gebaut ist der erste, mit 17 von 261 baubaren Tickets (Beschreibung des Pull Requests). Bleibt er offen, bis alles fertig ist, wartet der Rest mit.
- Der Konflikt von #369 mit `main` betrifft eine Datei, `docs/howto/entwicklungsbefehle.md`. #357 und #372 lassen sich ohne Konflikt mit `main` zusammenführen (Probelauf mit `git merge-tree`).
- Der Abstand wächst: Unter `src/` ändert #369 gegenüber `main` 241 Dateien, #357 353, #372 838, jeweils samt den Vorgängern.
- #369 und #357 laufen „neben der Roadmap“. Das Vorhaben „Von unterwegs weiterarbeiten“, zu dem #372 gehört, steht dort unter „Danach“ und ist noch ein Vorschlag.
- **Offen:** Die vollständige CI („CI grün“) lief auf keinem der drei zuletzt; Entwürfe bekommen nur „Entwurf grün“. Ob sie besteht, zeigt sich erst, wenn ein Pull Request kein Entwurf mehr ist.

## Optionen

| Option | Dafür | Dagegen |
| --- | --- | --- |
| **A · In Schritten mergen**: erst #369 mit Meilenstein 1, dann #357 | Kleinste prüfbare Schritte, der Stapel wird frei, spätere Meilensteine werden eigene Pull Requests | Zwei Abnahmen, bevor Remote Control folgt |
| **B · Alles auf einmal**: #372 direkt nach `main` | Ein Merge, #369 und #357 sind darin enthalten | 838 Dateien unter `src/` in einem Schritt; ein Fehler ist schwer zuzuordnen; Remote Control ist noch im Bau |
| **C · Weiter stapeln** | Keine Unterbrechung heute | Nichts davon erreicht `main` oder einen Release; Konflikte und Prüfaufwand wachsen |

**A als Nächstes:** Konflikt lösen, #369 auf Meilenstein 1 begrenzen und den Rest des Plans als Grundlage stehen lassen, vollständige CI, Abnahme, Merge. Danach dasselbe mit #357. Mit einem Merge-Commit, nicht als Squash, sonst passen die aufbauenden Branches nicht mehr. Zurück geht es, indem der Merge-Commit zurückgenommen wird.

**B als Nächstes:** Warten, bis die Reihenfolge von Remote Control abgearbeitet ist, dann einmal prüfen und mergen.

**C als Nächstes:** nichts; die Frage kommt mit jedem weiteren Pull Request größer zurück.

## Was die Empfehlung ändern würde

- Die vollständige CI zeigt in #369 Fehler, deren Behebung länger dauert als der Bau des nächsten Meilensteins.
- Meilenstein 1 verschlechtert die App ohne die folgenden Schritte. Laut Beschreibung ist das nicht so; geprüft ist es nicht.

## Entscheidung

**Option C**, am 26.12.2026 von Luis85: „Wir führen den kompletten umbau auf die zielarchitektur in diesem pr durch, alles danach baut darauf auf“. Sie ersetzt Option A, die am selben Tag zuerst galt („alles passt“ zur Empfehlung).

- #369 nimmt alle sechs Meilensteine auf und kommt erst danach nach `main`, nicht in Zwischenschritten.
- #357, #372 und alles Weitere bauen auf #369 auf und warten mit dem Merge so lange.
- Den Merge gibt der Nutzer selbst frei.
- „Von unterwegs weiterarbeiten“ steht seitdem in der Roadmap unter „Jetzt“, „Agenten und Mensch arbeiten über Minimap zusammen“ unter „Danach“.

Gegen den wachsenden Abstand, als Vorschlag des Produktmanagements: `main` regelmäßig in #369 holen, nach jedem Meilenstein die vollständige CI starten und den Stand in die aufbauenden Branches weitergeben.
