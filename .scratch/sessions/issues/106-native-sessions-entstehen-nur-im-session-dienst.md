# 106: Native Sessions entstehen nur im Session-Dienst

**What to build:** Jede native Session legt derselbe Weg im Session-Dienst an, gleich ob sie aus dem Fenster, vom Handy, aus CLI oder MCP, aus einer Abzweigung, Übergabe, Unter-Session, Post, Automation oder einem Workflow kommt.

**Type:** task

**Blocked by:** 105

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 2 · Entscheidungen 367, 381, 383

**Anforderungen:** A3, A9, A24

Heute legen neun Stellen native Sessions an: über `open` oder `openLinked` in `src/main/sessions/native-sessions.ts` und danach jede mit eigenem Aufräumen. `session-start.ts`, `workflow-native-delivery.ts` und `catalog-session-commands.ts` schließen und löschen eine leere Session selbst, `native-team.ts` merkt sich stattdessen einen Fehler am Verweis.

`open`, `fork` und `openLinked` werden Helfer des Dienstes. Das Fenster ruft ihn über `sessions.start` (Art `owner`). Der leere Chat beim Öffnen bleibt bis 112 möglich, geht aber schon durch den Dienst.

## Abnahmekriterien

- [ ] Der Dienst hat einen Weg „nativ anlegen“ mit Ordner, Anbieter und Konto, Herkunft, optionalem Verweis und optionalem Auftrag. `openBound` ruft nur noch er.
  - Prüfung: critical · Die Einträge zu nativen Starts in der Liste aus 103 sind weg; Regeltest · manual
- [ ] Das Aufräumen steht einmal: Nimmt der Anbieter den Auftrag sicher nicht an, bleibt keine Session, kein Eintrag und kein Gespräch bei ihm. Ist der Ausgang ungewiss, bleibt die Session.
  - Prüfung: critical · Test je Aufrufer mit sicherer Ablehnung, mit Fehler nach der Übergabe und mit gescheitertem Speichern · manual
- [ ] Der Schreiber ist vor dem ersten `await` reserviert. Zwei gleichzeitige Starts mit derselben Anfragekennung ergeben eine Session.
  - Prüfung: critical · Test mit zwei gleichzeitigen Aufrufen je Gesicht · manual
- [ ] Wer den Ordner teilen darf, bleibt je Aufrufer wie heute: nur eine Handlung am Fenster (`attended`).
  - Prüfung: critical · Test je Aufrufer mit belegtem Ordner · manual
- [ ] Handy: Die Rechte des Geräts, das Profil („Nur lesen“, „Mit Freigabe“), die Prüfung kurz vor der Übergabe und der genannte Branch nach einem gescheiterten Start bleiben (E329).
  - Prüfung: critical · Bestehende Tests unter `tests/unit/main/device-sessions/` laufen; Test über die Art `device` · manual
- [ ] Für den Nutzer ändert sich nichts.
  - Prüfung: standard · Betroffene E2E-Journeys · manual

## Comments
