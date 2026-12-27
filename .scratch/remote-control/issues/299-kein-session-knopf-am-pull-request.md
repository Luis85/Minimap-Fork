---
stage: verify
---

# 299: Am Pull Request entfällt der große Knopf „Zur Session“

**What to build:** Am unteren Rand eines Pull Requests steht nur noch das Eingabefeld. Der große blaue Knopf „Zur Session“ („Go to session“) ist weg, ebenso „Session starten“ an derselben Stelle.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-108 · Verwandt: 30 (führte den Knopf ein), 13, 269 (Eingabefeld mit Session verknüpfen), 279, 284, 296

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „der große blaue goto session button auf der pr detailseite ist nicht nötig. Oben sind bereits verfügbare sessions unten habe ich den composer. Der button kann also weg“

**Nutzen:** Mehr Platz für den Inhalt und ein eindeutiger Weg je Aufgabe: oben eine Session öffnen, unten eine Nachricht schreiben.

## Befund

**Belegt** (nur gelesen):

- Der Knopf steht in `PullActions.vue` (`t.pulls.enter`). Er öffnet einen Chat, der in der Übersicht schon oben in der Liste steht (`PullSessions.vue`).
- Gibt es keinen Chat, steht dort „Session starten“ (`t.pulls.start`), direkt über dem Eingabefeld, das dasselbe tut.
- Im Reiter „Prüfungen“ erscheint der Knopf nur bei roten Prüfungen. Dort steht die Liste der Sessions nicht, und der Knopf bringt einen fertigen Vorschlag mit („fixChecks“). Dieser Vorschlag ginge ersatzlos verloren.
- Neben dem Knopf steht, wo möglich, die Übergabe an den Autopiloten. Sie gibt es nur hier.

## Abnahmekriterien

- [ ] In keinem Reiter eines Pull Requests steht am unteren Rand „Zur Session“ oder „Session starten“.
  - Prüfung: standard · Komponententest je Reiter · Nutzer
- [x] Jede Session, zu der der Knopf führte, lässt sich in der Übersicht oben öffnen.
  - Prüfung: standard · Komponententest
- [ ] Bei roten Prüfungen gibt es den Vorschlag weiter: Ein schlichter Knopf bei den gescheiterten Prüfungen setzt ihn in das Eingabefeld des vorhandenen Chats, sonst in das des Pull Requests. Gesendet wird nichts von selbst, und angefangener Text wird nicht überschrieben.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Die Übergabe an den Autopiloten bleibt erreichbar und bleibt der schlichte Knopf, der sie heute ist. Ist sie nicht möglich, bleibt über dem Eingabefeld keine leere Leiste.
  - Prüfung: standard · Komponententest · Nutzer
- [x] „Antworten“ auf eine Frage des Autopiloten bleibt unverändert.
  - Prüfung: standard · vorhandene Tests
- [ ] Texte und Code, die nur diesen Knöpfen dienten, sind entfernt.
  - Prüfung: standard · review

## Comments

- 27.12.2026, Feedback: Annahme: „Session starten“ entfällt mit, aus demselben Grund. Der Nutzer nannte nur „Go to session“.
- 27.12.2026, Projektleitung: Freigegeben, mit dem kleinen Push aus 287, 284 und 293 statt mit 279: 279 kann sich durch das Backlog-Konzept noch ändern, das hier nicht. „Session starten“ entfällt mit. Der Vorschlag bei roten Prüfungen muss bleiben.
- 27.12.2026, Umsetzung: Gebaut. Bilder: `../bilder/299-vorher-uebersicht.png`, `299-nachher-uebersicht.png` und `299-nachher-pruefungen.png` mit dem Knopf „Auftrag vorschlagen“.
- 27.12.2026, Umsetzung: Gepusht mit `9ae1fc5d24`, Lauf 52170182108 im zweiten Versuch grün, die App läuft darauf. Im ersten Versuch scheiterten zwei Fälle zu Workspaces, die einzeln wiederholt grün waren. Offen: der Blick des Nutzers und die Durchsicht, ob Texte und Code nur für diese Knöpfe übrig sind.
