# 07: Zugriff je Aufrufer: Stufen, Fristen, Widerruf (Kern)

**What to build:** Die reine Entscheidung `accessFor` und ein Register der Zugriffe im Hauptprozess mit Stufen (Aus, Ansicht, Sehen, Steuern), Bindung an Agent oder Client-Token und Umgebung, wählbarer Frist, Widerruf und geschlossenen Gründen; die Oberfläche dazu kommt in 17 (Q2, Q3, Q9, Q10).

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Reine Entscheidung in `src/shared/agent-api/` (`accessFor`): Aufrufer, Stufe der Operation, Freigaben, Umgebung, Zeit und der Schalter „Seite mitsenden“ ergeben erlaubt oder einen Grund aus `no-access`, `access-pending`, `access-expired`, `access-revoked`, `outside-scope`, `user-active`.
  - Prüfung: standard · Fälle unter `fixtures/agenten-zugriff/` und Test je Fall · manual
- [ ] Eigene Agenten haben „Ansicht“ ohne Freigabe, außer „Seite mitsenden“ ist für ihren Chat aus; fremde Aufrufer haben ohne Freigabe nichts (Q2).
  - Prüfung: standard · Fälle in der Tabelle · manual
- [ ] Register im Hauptprozess: Freigabe je Agent oder Client-Token und Umgebung; Fristen 15 Minuten, 1 Stunde, bis zum Ende der App; Widerruf sofort; vorab erteilte Freigaben aus den Einstellungen (Valibot-Schema, ungültige Teile fallen auf „Aus“).
  - Prüfung: standard · Test mit Fake-Uhr und Fake-Einstellungen · manual
- [ ] Ein Aufruf über der Stufe legt eine offene Anfrage an und antwortet sofort `access-pending` (unter 1 s), ohne den Aufruf offen zu halten; eine zweite Anfrage desselben Aufrufers zählt nicht doppelt.
  - Prüfung: standard · Test · manual
- [ ] Ereignisse `access.requested`, `access.granted`, `access.ended` im Kernkatalog (ADR 0027), nur Kennungen und Wörter.
  - Prüfung: standard · Test des Sinks · manual

## Comments
