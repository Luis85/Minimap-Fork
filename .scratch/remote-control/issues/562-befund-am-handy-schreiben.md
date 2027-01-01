# 562: Einen Befund am Handy schreiben, beantworten und erledigen

**What to build:** Der Nutzer hält am Handy fest, was ihm an einem Pull Request auffällt, antwortet auf Befunde und erledigt sie.

**Type:** task

**Blocked by:** 561

**Status:** needs-triage

**Anforderungen:** A2, A5, A6

Plan: [Reviews und Mergen am Handy](../specs/reviews-und-mergen.md) · Verwandt: native-pull-requests/08, 10 (Review an eine Session übergeben), 62 (Nachricht übersteht das Neuladen)

**Nutzen:** Eine Auffälligkeit geht nicht verloren, bis man wieder am Rechner sitzt.

## Befund

- Die Aktionen `note`, `reply` und `resolve` gibt es im Hauptprozess, das Fenster benutzt sie.
- Ein offener Befund verhindert Freigabe und Übernahme (`hasBlockers` in `src/main/pull-requests/rules.ts`).

## Abnahmekriterien

- [ ] Ein Befund lässt sich zum ganzen Pull Request und zu einer Stelle in den Änderungen schreiben. Der Ausschnitt geht mit.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Er gehört zu dem Commit, den das Handy gezeigt hat. Ist der Branch inzwischen weiter, sagt das Handy es, und der Text bleibt erhalten.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Antworten und Erledigen wirken auf genau den Befund, der zu sehen war, auch wenn sich die Liste am Rechner inzwischen geändert hat.
  - Prüfung: critical · Test am Hauptprozess mit gleichzeitiger Änderung
- [ ] Reißt die Verbindung ab, entsteht beim erneuten Senden kein zweiter Befund, und der Text geht nicht verloren.
  - Prüfung: critical · Test am Hauptprozess, Komponententest
- [ ] Vor dem Senden steht da, dass ein offener Befund die Übernahme aufhält.
  - Prüfung: standard · Komponententest
- [ ] Ohne das Recht „Sessions starten“ ist die Eingabe gesperrt und nennt den Grund.
  - Prüfung: critical · Test je Recht
- [ ] Der Befund steht am Rechner im selben Pull Request mit derselben Herkunft wie ein dort geschriebener, dazu das Gerät im Protokoll der Aktionen.
  - Prüfung: standard · Test am Hauptprozess
- [ ] Ohne ausdrücklichen Auftrag geht nichts davon an GitHub.
  - Prüfung: critical · Test am Hauptprozess

## Comments

- 01.01.2027, Product Manager: Angelegt auf Auftrag des Nutzers. Dass „Sessions starten“ dafür reicht, ist ein Vorschlag (Regel 3 im Plan).
