---
stage: build
---

# 33: Ein ausgewähltes Interviewzitat bewusst ergänzen

**What to build:** Einen markierten Teil einer Interviewaussage samt Zielversion prüfen und ausdrücklich ins Feedback übernehmen.

**Type:** task

**Blocked by:** 32

**Status:** ready-for-agent

Plan: [Research im Studio](../specs/research-im-studio.md) · [Entscheidungen](../spec.md) A7, A8 · R4, R5, R6 · [Klickweg](../prototype/akteure/clickdummy.html#notizen)

Der Clickdummy zeigt die Quelle. Für den neuen Auswahldialog ist R5 maßgeblich. Den Übergabeweg aus Ticket 32 wiederverwenden.

## Abnahmekriterien

- [ ] Die Aktion ist nur bei einer nicht leeren Textauswahl innerhalb einer einzelnen Interviewnotiz verfügbar. Leerzeichen, Beobachtungen und simulierte Aussagen ergeben kein Originalzitat.
- [ ] Die Vorschau nennt Zielidee und Version, zeigt genau den gewählten Wortlaut und macht sichtbar, dass dieser bei späterer Freigabe an den Anbieter gelangt und mit der Version im Projekt gespeichert wird.
- [ ] Abbrechen ändert nichts. Bestätigen ergänzt den Ausschnitt ohne Nachbartext, Quellenkürzel oder Persona-Daten im editierbaren Feedback und sendet nichts.
- [ ] Bei geänderter Quelle, gewechseltem Ziel oder zu wenig Platz wird keine veraltete oder gekürzte Auswahl übernommen. Die bisherige Eingabe bleibt erhalten.
- [ ] Vor dem Senden kann die Person das Zitat löschen. Ein Test belegt, dass dann weder Anfrage noch neue Versionsdatei den entfernten Text enthalten.
- [ ] Ein zweiter Test verwendet einen Ausschnitt mit Umlaut und Zeilenumbruch zwischen eindeutigen Markern. Nur der bestätigte Ausschnitt erreicht das freigegebene Feedback. Der Originaleintrag bleibt lokal und unverändert.

## Comments

15.12.2026 · Übergabe an den Autopilot nach Prüfung von Umfang, Abhängigkeiten und Abnahmekriterien. Referenz für den Entwurf ist der Clickdummy bei `a092c22d9`.

15.12.2026 · `097ead54b`, `deaea9099`. 25 gezielte Tests bestanden. · gebaut in Welle 4, Prüfung am Ende.
