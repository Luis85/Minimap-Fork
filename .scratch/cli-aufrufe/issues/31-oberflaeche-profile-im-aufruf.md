# 31: Profile im Teil „Aufruf“ der Einstellungen

**What to build:** Der abgenommene Block „Profile“ als Teil der App, im Teil „Aufruf“ je Anbieter und Weg, mit dem Werkzeugangebot von Ollama lesend im Teil von Ollama; der Dialog „Neue Session“ und `agy -i` bieten Profile statt der Wörter der CLIs (Q16).

**Type:** task

**Blocked by:** 10, 29, 30

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Wie im abgenommenen Clickdummy; Texte nur aus `src/shared/i18n/de/` und `en/`.
  - Prüfung: review · Vergleich mit dem Clickdummy in der App · studio
- [ ] Ändern und Zurücksetzen einer Abbildung ändern die Vorschau sofort; der nächste Chat oder Turn mit dem Profil nimmt genau den gezeigten Aufruf.
  - Prüfung: standard · Komponententest und E2E-Journey mit Fake-CLI · manual
- [ ] Live geprüft bei 1280 und 1030 px.
  - Prüfung: standard · Screenshots im Ticket · studio

## Comments
