# 25: Prompttexte bearbeiten und zurücksetzen in den Einstellungen

**What to build:** Der abgenommene Clickdummy als Reiter „Prompt-Texte“ in Einstellungen › Workflow › Vorlagen: jeder Prompttext je Sprache sichtbar, überschreibbar und zurücksetzbar, mit Gründen als Wort.

**Type:** task

**Blocked by:** 15, 24

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Wie im abgenommenen Clickdummy; Texte der Oberfläche nur aus `src/shared/i18n/de/` und `en/`.
  - Prüfung: review · Vergleich mit dem Clickdummy in der App · studio
- [ ] Speichern, Zurücksetzen je Text und je Sprache; der nächste Prompt nimmt den gespeicherten Text.
  - Prüfung: standard · Komponententest mit der Fake-API und E2E-Journey mit Fake-CLI: geänderter Text erscheint im stdin · manual
- [ ] Jeder Grund steht als Wort am Text.
  - Prüfung: standard · Komponententest je Grund · manual
- [ ] Live geprüft bei 1280 und 1030 px.
  - Prüfung: standard · Screenshots im Ticket · studio

## Comments
