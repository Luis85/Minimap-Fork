# 10: Teil „Aufruf“ in Einstellungen › Anbieter

**What to build:** Der abgenommene Clickdummy als Teil der App: je Anbieter (außer Ollama) Programm mit Wählen und Zurücksetzen, Weg, Vorschau des Aufrufs, Werte mit Ändern, Entfernen und Zurücksetzen, Zusatzargumente und „Alle zurücksetzen“.

**Type:** task

**Blocked by:** 07, 08, 09

**Status:** needs-triage

## Abnahmekriterien

- [ ] Wie im abgenommenen Clickdummy; Texte nur aus `src/shared/i18n/de/` und `en/`.
  - Prüfung: review · Vergleich mit dem Clickdummy in der App · studio
- [ ] Ändern, Entfernen und Zurücksetzen eines Werts ändern die Vorschau sofort; der nächste Start nimmt genau den gezeigten Aufruf.
  - Prüfung: standard · Komponententest mit der Fake-API und E2E-Journey mit Fake-CLI · manual
- [ ] Die Ersetzung der Einstellung der Codex-Terminals: der alte Ort zeigt das Programm nicht mehr doppelt.
  - Prüfung: standard · Komponententest · manual
- [ ] Ein Grund (`flag-locked`, `flag-unknown`, `program-missing`, `program-incompatible`) steht als Wort am Wert oder Programm.
  - Prüfung: standard · Komponententest je Grund · manual
- [ ] Live geprüft bei 1280 und 1030 px.
  - Prüfung: standard · Screenshots im Ticket · studio

## Comments
