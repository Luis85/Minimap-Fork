# 289: Für jede Art von Seite einen Standardagenten einstellen

**What to build:** In den Einstellungen legt man je Seitentyp fest, mit welchem Agenten ein neuer Chat von dort beginnt. Ohne eigene Wahl gilt der allgemeine Standardagent.

**Type:** task

**Blocked by:** 268

**Status:** needs-triage

Meldung: FB-096 · Verwandt: 45 (Vorgaben je Gerät), 52, 268 (Agent im neuen Chat), 269, 282, 283, 288

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „ich möchte für jeden seitentyp einen default agent für den composer konfigurieren können.“

**Nutzen:** Auf jeder Seite antwortet gleich der passende Agent, etwa am Pull Request einer für Reviews und im Backlog einer für die Planung, ohne ihn jedes Mal zu wählen.

## Befund

- Ein Eingabefeld für einen neuen Chat haben heute Backlog, Pull Request, Chats und Einstellungen. Unter der Inbox beginnt es eine Unterhaltung mit dem ersten Kontakt der Liste (`LetterStart.vue`). Startseite, Berichte, Tickets und Agenten haben keines, außer wenn eine Session verknüpft ist (269).
- Vorgaben für neue Chats liegen je Gerät in `defaults-store.ts`. Einen Agenten kennen sie noch nicht; das bringt 268, und 268 wartet auf den Start mit Rolle aus #395.

## Vorschlag

| Seite | Gilt für |
| --- | --- |
| Backlog | neuer Chat aus der Liste |
| Pull Request | neuer Chat zu diesem Pull Request |
| Chats | neuer Chat aus der Übersicht |
| Inbox | neue Unterhaltung |
| Übrige | alles andere, etwa Einstellungen |

Jede Zeile beginnt mit „Wie allgemein“.

## Abnahmekriterien

- [ ] In den Einstellungen steht unter dem allgemeinen Standardagenten je Seitentyp eine Auswahl. Voreingestellt ist überall „Wie allgemein“, und ohne Änderung verhält sich alles wie nach 268.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Das Eingabefeld zeigt auf jeder Seite vor dem Senden den Agenten, der dort gilt. Wechselt man die Seite, wechselt er mit.
  - Prüfung: critical · Komponententest je Seitentyp · Nutzer
- [ ] Wer im Feld selbst einen Agenten wählt, behält ihn für diese Nachricht; die Vorgabe der Seite bleibt.
  - Prüfung: standard · Komponententest
- [ ] Eine verknüpfte Session (269) und ein offener Chat gehen der Vorgabe vor.
  - Prüfung: critical · Komponententest
- [ ] Gibt es den Agenten im gewählten Projekt nicht oder geht er gerade nicht, gilt der allgemeine und sonst Minimap. Das Feld zeigt, wer es ist, und die Einstellung nennt den Grund.
  - Prüfung: critical · Komponententest je Fall
- [ ] Eine Vorgabe gibt keinem Agenten mehr Rechte und umgeht keine Freigabe; es gelten die Regeln aus 268.
  - Prüfung: critical · Test am Hauptprozess
- [ ] In der Inbox stehen auch Postfächer zur Wahl, auf den anderen Seiten nur Agenten, die Aufträge ausführen.
  - Prüfung: standard · Komponententest
- [ ] Ein neuer Seitentyp mit Eingabefeld erscheint von selbst in den Einstellungen.
  - Prüfung: review · Durchsicht, baut auf 288 auf

## Comments

- 27.12.2026, Feedback: Annahmen: Die Wahl gilt je Gerät wie die übrigen Vorgaben (45) und für alle Projekte. „Aktiv“ im Sinn von 283 heißt hier: Der Agent weicht von der Vorgabe der Seite ab. Damit der Agent der Seite trotzdem vor dem Senden zu erkennen ist, steht sein Bild aus 282 am Feld, bei Vorgabe ohne Namen.
- 27.12.2026, Projektleitung: Angenommen, wartet auf 268 und damit auf den Start mit Rolle aus #395. 282, 268 und 289 kommen zusammen.
