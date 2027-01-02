# 371: Das Sichern der Chats hält Minimap an

**What to build:** Chats werden gesichert, ohne dass Handy oder Fenster etwas davon merken.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 313, 350 (Last), 375 (jeder Chat einzeln)

Plan: [Eigene Daten zuerst](../specs/eigene-daten-zuerst.md)

## Ursache

**Gemessen** (29.12.2026, am Profil des Nutzers, nur Größen gelesen):

- Alle 26 Chats stehen in einer Datei mit 48,9 MB. Am 26.12. waren es 7,7 MB. Drei Chats machen drei Viertel davon aus.
- Ein vollständiges Sichern hielt den Hauptthread am laufenden Server bis zu 783 ms an, der längste Stillstand der Messung.
- **Einrückung:** 14,8 MB der Datei sind nur Leerraum (`JSON.stringify(value, null, 2)` in `json-file.ts`).
- **Textstücke:** Rund 81.000 von 98.000 Ereignissen sind Schnipsel laufender Antworten, im Mittel 15 Zeichen, jeder mit Session, Lauf und Nummer. Fasst man aufeinanderfolgende zusammen, bleiben rund 25.000 Ereignisse.
- **Beides zusammen:** 23,4 statt 48,9 MB (berechnet im Speicher, nicht an der App).

**Belegt im Code:** Zwischen zwei vollständigen Sicherungen schreibt Minimap nur das Neue (`native-history-tail.ts`). Alles schreibt es nach fünf Minuten, nach 40 Runden und bei jedem Aufruf von `save()` ohne Angabe des Chats; davon gibt es in `src/main/sessions` rund zwanzig. Das Schreiben läuft synchron im Hauptthread und wartet auf die Platte.

## Abnahmekriterien

- [ ] Kein Sichern hält den Hauptthread länger als 100 ms an, gemessen mit einem Bestand von mindestens 50 MB.
  - Prüfung: critical · Aufzeichnung (361) mit nachgebautem Bestand, danach am laufenden Server · standard
- [x] Ändert sich ein Chat, wird nur dieser geschrieben. Jede Stelle, die weiter alles schreibt, ist im Ticket begründet.
  - Prüfung: critical · Unit-Test
- [x] Zusammenhängende Textstücke einer fertigen Runde stehen als ein Ereignis in der Datei. Angezeigter Verlauf, Nummern für das Handy, Suche und Berichte bleiben gleich.
  - Prüfung: critical · Vertragstest alt gegen neu
- [ ] Ein Abbruch mitten im Schreiben verliert nichts, was bis heute auch nicht verloren ginge. Ältere Bestände bleiben lesbar, und die vorige App liest den neuen Bestand.
  - Prüfung: critical · Tests mit Abbruch an jeder Stufe · standard

## Comments

- 29.12.2026, Projektleitung: Angelegt für #372, weil es zur Merge-Bedingung „performance probleme gelöst“ gehört. Vorschlag für die Reihenfolge: Einrückung weg, `save()` mit Angabe des Chats, Textstücke zusammenfassen, dann das Schreiben aus dem Hauptthread. Reichen die ersten Schritte für das Ziel, genügt das hier; der Rest gehört in 375.
- 29.12.2026, Projektleitung: Das ist nicht die ganze Last. Der größte Teil hat noch keinen Namen, vermutlich die ständigen Durchgänge über alle Verläufe (313).
- 29.12.2026, Projektleitung: 375 kommt nun auch in #372. Hier darum nur bauen, was 375 behält: Textstücke zusammenfassen, `save()` mit Angabe des Chats, dazu die Einrückung als sofortige Entlastung. Kein eigener Umbau des Schreibens an der alten großen Datei.
- 29.12.2026, Projektleitung: Die Bedingungen des Architekten aus 375 (Start erst nach bestätigtem Speichern, keine Überholung, nichts verloren beim Beenden und Update) gelten auch hier.
- 29.12.2026, Umsetzung: Kleine Form gebaut, noch nicht gepusht. Gemessen am Bestand des Nutzers, nur gelesen: 49,0 → 24,2 MB, 98.573 → 29.318 Ereignisse, Text gleich. Einen Chat zu sichern kostet 1 ms.
  - **Weiter alles geschrieben wird** beim Löschen eines Chats, beim Verschieben oder Vergessen eines Ordners und beim Aufräumen der Protokolle, weil mehrere Einträge betroffen sind oder verschwinden; dazu alle fünf Minuten, ab 40 Runden im Ende und beim Beenden, damit die vorige App alles liest.
  - **Noch nicht erfüllt:** Ein vollständiges Sichern hält 140 bis 167 ms an, ohne das Schreiben auf die Platte. Das löst erst 375.
  - **Textstücke:** Je fertiger Antwort bleiben das erste Stück (Zeile, Zeit) und das letzte (Ungelesen). Setzt ein Gerät mitten in einer zusammengefassten Antwort fort, lädt es den Chat neu.
- 29.12.2026, Umsetzung: Das erste Kriterium (unter 100 ms) wartet nach Absprache mit der Projektleitung auf 375. Die kleine Form hier bleibt.
