# 11: Minimap schreibt das Projekt-Kit auf Klick ins Projekt

**What to build:** Das Fenster bietet an, das Projekt-Kit in den Projektordner zu schreiben oder zu aktualisieren, nach einem Diff und nie von selbst.

**Type:** task

**Blocked by:** 10, agenten-zugriff/44

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 63, 94

**Anforderungen:** A13, A23

## Abnahmekriterien

- [ ] Minimap schreibt die Datei nur auf Klick und zeigt vorher den Diff; ein neueres Minimap bietet die Aktualisierung an.
  - Prüfung: critical · Komponententest; Test: ohne Klick bleibt der Ordner unverändert · manual
- [ ] Minimap führt ein Kit aus einem Projekt nie aus (E94).
  - Prüfung: critical · Grenztest: kein Modul startet die Datei · manual
- [ ] Das Schreiben ist eine Operation mit dem Merkmal „nur der Mensch“.
  - Prüfung: critical · Test je Art von Aufrufer · manual
- [ ] Die Dokumentation sagt, dass die Datei in einem fremden Klon fremder Code ist, und nennt die Formate der Projektdateien.
  - Prüfung: standard · Abschnitt unter `docs/` · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/`, kein Hinweissatz.
  - Prüfung: review · Live-Prüfung in beiden Sprachen · manual

## Comments
