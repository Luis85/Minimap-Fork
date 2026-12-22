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
- [ ] Gesperrte Teile und Platzhalter stehen als Marken unter dem Feld und zeigen beim Tippen „fehlt“ oder „unbekannt“; „Speichern“ weist mit dem Grund ab; `block.untrusted` ist ganz schreibgeschützt (Q34).
  - Prüfung: standard · Komponententest je Grund und für `block.untrusted` · manual
- [ ] Übrige Entscheidungen aus Q39: ausdrückliches „Speichern“ je Text und Sprache, Kennungen statt Namen, `ollama.result.*` als eigene Gruppe „Ollama: Werkzeugergebnisse“, Geltung „Dieser Rechner“, Sprache nicht merken.
  - Prüfung: review · Vergleich mit dem Clickdummy · studio
- [ ] Der Reiter „Prompt-Texte“ bleibt in der Reiterleiste versteckt, bis dieses Ticket ihn füllt; die Leiste baut 38 (Q38, Q39).
  - Prüfung: standard · Komponententest der Leiste · manual

## Comments
- 2026-12-22 (Abnahme Clickdummy, Orchestrator): Clickdummy 24 abgenommen (Q33); Baureihenfolge: 25 jetzt, zusammen mit 38 (Q38). Kriterium „sichtbar, aber nicht bearbeitbar“ aus 24 gilt als Marken mit Abweisung beim Speichern (Q34); neue Kriterien oben ergänzt.
