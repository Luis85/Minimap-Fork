# Architektur am Whiteboard abstimmen

> Zeig mir am Beispiel „Vom Chat zum Whiteboard“, welche Systeme beteiligt sind und wie ein Diagramm gespeichert wird. Lass den Solution Architect den Entwurf prüfen. Zeige mir zuerst die wichtigste offene Frage.

Das [bearbeitbare Board](../../fixtures/whiteboards/architektur.canvas) lässt sich direkt in den Whiteboard-Ordner eines Projekts kopieren. Die [Beispieldatei](../diagramme/whiteboard.architecture.json) verbindet drei C4-Sichten und eine UML-Sequenz. Der Mensch und der Ablauf im Chat sind Annahmen. Die Codebelege betreffen den Weg des Modells durch Minimap. Die Frage D1 ist ein Beispiel und bleibt offen.

## Eine Runde gemeinsam durchspielen

1. **Agent** klärt eine konkrete Architekturfrage. Er beschreibt den Ist-Zustand mit Belegen, zeigt den Vorschlag als eigene Sicht und markiert die Annahmen. Bei mehreren Alternativen benennt er die Kosten seiner Empfehlung.
2. **Solution Architect** prüft Grenzen, Zuständigkeiten und einen Fehlerfall. Im Beispiel ist das ein bereits vergebener Dateiname. Er verschiebt Karten oder hinterlässt eine Textkarte mit der Kennung D1 und einer konkreten Beobachtung.
3. **Agent** liest den gespeicherten Stand erneut. Er zeigt nur das betroffene Detail, die geänderten Karten und eine offene Frage. Eine Notiz ist noch keine Freigabe.
4. **Entscheider** wählt eine Alternative oder fordert eine weitere an. Der Agent ergänzt bei ausdrücklicher Entscheidung `decision` mit `choice`, `reason` und `by`. Als Urheber genügt die Rolle. Über die Zielarchitektur und die Annahme eines ADR entscheidet der Mensch.
5. **Agent** prüft die nächste Fassung ohne Schreiben, legt ein neues Board an und meldet die Unterschiede. Für die Übergabe nennt er Board, Stand, Codefassung, offene IDs, Konflikte und die nächste zu prüfende Annahme. Der Solution Architect kann daraus einen ADR-Entwurf und einen überprüfbaren Umsetzungsschritt ableiten.

## In Minimap

Über MCP `call-operation` aufrufen. Namen sind Dateinamen im konfigurierten Projektordner ohne Endung. Die persönliche Sammlung bleibt außen vor.

| Schritt | Operation | Eingabe und Ergebnis |
|---|---|---|
| Anlegen | `canvas.draw-architecture` | `name` und `model` aus dem Beispiel. Liefert den Pfad und die Nummer der Runde. |
| Übernehmen | `canvas.review-architecture` | `{"name":"Entwurf 01"}` liefert Fragen, Annahmen, manuelle Änderungen und die Dateiversion. |
| Bearbeiten | `canvas.review-architecture` | Mit `includeModel: true` das Modell anfordern. Manuelle Änderungen stehen getrennt in `edits`. |
| Vorschau | `canvas.review-architecture` | Mit `proposal` das geänderte Modell senden. `preview` nennt geänderte IDs und Konflikte. Das Board bleibt unverändert. |
| Fortsetzen | `canvas.draw-architecture` | Neuen Namen, geändertes `model` und `from` mit `name` und `version` der geprüften Fassung mitgeben. |

Bei `revision-changed` erneut lesen und den neuen Stand mit der geprüften Fassung vergleichen. Bei `conflict` die Vorschau auswerten. Bei `exists` einen neuen Namen wählen. Ein fehlendes `from` beginnt eine unabhängige erste Runde.

## Im Klon ohne laufende App

Node genügt. Die folgenden Befehle verwenden den Standardordner. Bei einem anderen Speicherort die Pfade anpassen.

```sh
D=.claude/skills/explain-system/diagrams.mjs
M=docs/diagramme/whiteboard.architecture.json
node "$D" architecture "$M" --root .
node "$D" architecture "$M" --out Whiteboards/Entwurf-01.canvas
node "$D" review Whiteboards/Entwurf-01.canvas --out entwurf-02.json
```

Jetzt im exportierten Modell **eine** Änderung vornehmen, etwa in der Sequenz den letzten Schritt als „Pfad zum Öffnen zurückgeben“ präzisieren. Die Entscheidung bleibt offen.

```sh
node "$D" architecture entwurf-02.json --from Whiteboards/Entwurf-01.canvas --root .
node "$D" architecture entwurf-02.json --from Whiteboards/Entwurf-01.canvas --out Whiteboards/Entwurf-02.canvas
node "$D" review Whiteboards/Entwurf-02.canvas
```

Ohne `--out` wird nichts geschrieben. Mit `--root` prüft das Kommando die C4-Belege am angegebenen Code-Stand und zeigt Ausschnitte lokal an. Fehlende oder veraltete Stellen und unbekannte Revisionen nachprüfen. Ein Treffer belegt nur, dass die Zeile existiert. Keine vertraulichen Inhalte in Boards übernehmen.

## Vertrag und Grenzen

- `id` bezeichnet den Entwurf. `c4.revision` ist der Code-Stand, `round` die Entwurfsrunde und `version` die gelesene Dateifassung. Die Kennungen der Sichten und ihrer Elemente bleiben beim Umbenennen gleich.
- `c4` folgt dem vorhandenen Modell aus `node "$D" docs c4`. Maximal acht statische Sichten mit je zwölf Mitgliedern. Kurze Texte in Lesereihenfolge anordnen. Gestrichelte Beziehungen haben keinen Codebeleg. Am Board stehen die Kurzbelege, im Modell die vollständigen Pfade.
- `uml` enthält bis zu sechs Einträge mit `id` und `model` aus dem [UML-Katalog](uml-whiteboard.md). Für zeitliche Abläufe eine Sequenz verwenden. Bei neu geordneten Nachrichten die Zuordnung manueller Anmerkungen prüfen. Selbstverbindungen und die dynamische C4-Sicht sind im kombinierten Board nicht unterstützt.
- Bis zu zehn Fragen sind mit `view` an jeweils eine C4- oder UML-Sicht gebunden. Empfehlung und Wahl müssen unter den zwei bis vier Alternativen stehen. Vorhandene Entscheidungen lassen sich beim Fortsetzen nicht still entfernen.
- Das Board enthält das Eingabemodell. Text, Position und Verbindungen werden beim Fortsetzen mit dem Modellstand verglichen. Eine manuelle Textänderung bleibt als Bearbeitung erhalten, bis sie in das Modell übernommen wird. Bei widersprüchlichen Feldern den Text gemeinsam klären und beide Fassungen angleichen. Freihandstriche bleiben erhalten, ihre Bedeutung erkennt der Agent nicht.
- Nur gespeicherte Stände werden gelesen. Das ist keine Live-Synchronisation. Bei paralleler Arbeit die Vorlage nach dem Schreiben noch einmal kontrollieren. Die App prüft die Version beim Lesen, die Offline-Befehle arbeiten mit der angegebenen Datei. Für jede Runde einen neuen Namen verwenden.
