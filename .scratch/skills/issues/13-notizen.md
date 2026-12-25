# 13: Notizen aus der Session im Editor abarbeiten

**What to build:** In der Session hält der Nutzer fest, was an einem Skill hakt; der Editor sammelt die Notizen zum Abarbeiten.

**Type:** task

**Blocked by:** 06

**Status:** needs-triage

Plan: [Spezifikation](../spec.md) · D12, D13

## Abnahmekriterien

- [ ] Das Menü einer Session bietet „Notiz zum Skill …“; der zuletzt aufgerufene Skill ist vorgewählt, der Fokus steht im Text.
  - Prüfung: standard · Session mit und ohne Skill-Aufruf · studio
- [ ] Die Notiz liegt als Markdown unter `.minimap/` mit Text, Datum, Fassung des Skills und Verweis auf die Session, ohne Auszug aus dem Gespräch.
  - Prüfung: critical · Datei ansehen · manual
- [ ] Übersicht und Editor zeigen offene Notizen; der Verweis führt in die Session, fehlt sie, steht das da.
  - Prüfung: standard · vorhandene und gelöschte Session · studio
- [ ] Erledigte Notizen bleiben einsehbar und lassen sich wieder öffnen.
  - Prüfung: standard · erledigen, wieder öffnen · studio
- [ ] Beim Umbenennen und Löschen eines Skills gehen seine Notizen nicht unbemerkt verloren.
  - Prüfung: review · beide Fälle · manual

## Comments

25.12.2026 · Offen: Dateiname und Ordner unter `.minimap/`.
