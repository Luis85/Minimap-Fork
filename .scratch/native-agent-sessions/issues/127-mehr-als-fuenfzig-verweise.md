# 127: Eine Nachricht mit mehr als 50 Verweisen geht hinaus, danach fehlt die Runde im Verlauf

**What to build:** Minimap zählt die Verweise einer Nachricht erst, wenn alles ergänzt ist. Sind es mehr als 50, sagt es das vor dem Start, und nichts geht hinaus.

**Type:** bug

**Status:** ready-for-agent

**Blocked by:** None

Phase B von [0.1.0](../../releases/plan/0.1.0.md): Nichts geht verloren.

## Was passiert

Gefunden von codex-2, dessen Gegenprobe nur dort lag. **Noch nicht nachgestellt.**

1. 49 Projektdateien und ein Zitat an eine Nachricht hängen: 50 Verweise.
2. Der Chat hat einen Arbeitsstand, dessen Grundkontext mitgeht. Beim Senden kommt er als 51. Verweis dazu.
3. Alle 51 gehen hinaus und gelten als gesendet.
4. Nach dem Wiederöffnen fehlt die Runde, und der Chat meldet `incomplete`.

## Was passieren sollte

Gezählt wird nach allen Ergänzungen. Über 50 lehnt Minimap vor dem Start ab, mit der Zahl und der Grenze. Text und Auswahl bleiben, der Nutzer entfernt etwas und sendet neu.

## Ursache

Vermutet. Belegt durch Lesen: `nativeMessage.references` (`src/shared/sessions/native-provider.ts`) erlaubt höchstens 50. Grundkontext und Wissensquellen kommen erst danach dazu (`src/main/ipc/routes/native.ts`, „Grundkontext (58), dann Wissensquellen (63)“). Zu prüfen: ob das Schreiben der Runde die Grenze übergeht und erst das Lesen daran scheitert.

## Abnahmekriterien

- [ ] Über 50 Verweise nach allen Ergänzungen startet kein Anbieter, und nichts gilt als gesendet. Die Meldung nennt die Zahl und die Grenze.
  - Prüfung: critical · Test mit 49 Dateien, Zitat und Grundkontext, dazu einer mit Wissensquellen; rot auf dem heutigen Stand
- [ ] Text, Verweise und Optionen bleiben im Eingabefeld. Vormerkungen des Grundkontexts und der Quellen werden wieder frei, ein zweiter Versuch mit weniger Verweisen geht durch.
  - Prüfung: critical · Test bis zum zweiten Senden, Bestand der Vormerkungen vorher und nachher
- [ ] Genau 50 nach allen Ergänzungen gehen hinaus, und die Runde steht nach dem Wiederöffnen vollständig da.
  - Prüfung: critical · Senden, Schreiben und neu Lesen mit echten Dateien
- [ ] Vom Handy, aus der Warteschlange und am Rechner gilt dieselbe Grenze mit derselben Meldung.
  - Prüfung: standard · je Weg ein Test
- [ ] Geklärt und hier festgehalten: Steht eine schon gesendete Runde mit mehr als 50 Verweisen noch lesbar in der Datei des Chats? Wenn ja, zeigt Minimap sie wieder an.
  - Prüfung: critical · Datei einer nachgestellten Runde lesen; die Datei des Nutzers wird dafür nicht verändert

## Comments

- 30.12.2026, Umsetzung: Angelegt im Auftrag der Projektleitung nach dem Fund von codex-2. Nummer 127, weil 126 im Fork vergeben ist.
