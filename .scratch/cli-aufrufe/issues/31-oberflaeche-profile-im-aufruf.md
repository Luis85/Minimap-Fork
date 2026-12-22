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
- [ ] Keine Rückfrage vor einer Abweichung, die ein Profil lockert; nur die Zeile mit der Folge. Die Bestätigung von `full` bleibt bei der Wahl des Profils (Q36, Q11).
  - Prüfung: standard · Komponententest · manual
- [ ] Die Vorschau im Teil „Aufruf“ bietet die Wahl „Profil“ auf jedem Weg mit Profil-Abbildung (Claude, Codex, `agy`), nicht nur bei Codex; Vorgabe kein Profil, Platzhalter (Q37).
  - Prüfung: standard · Komponententest je Weg · manual
- [ ] Übrige Entscheidungen aus Q41: Modi je Weg als Feld der Abbildung in `src/shared/cli-calls/` und ein Name für `default` im Katalog; feste Profile zugeklappt, einstellbare offen; Ollama nur lesend; beim Bau prüfen, ob die Abweichung je Zeile mit `shell: true` nötig ist und ob `thread/start.sandbox` dem Profil folgt.
  - Prüfung: review · Vergleich mit dem Clickdummy · studio

## Comments
- 2026-12-22 (Abnahme Clickdummy, Orchestrator): Clickdummy 30 abgenommen (Q33); Bau erst nach 10 (Q38). Neue Kriterien aus Q36, Q37, Q41 ergänzt; „Wie im abgenommenen Clickdummy“ gilt mit der Änderung Q37 (Wahl „Profil“ auf jedem Weg).
