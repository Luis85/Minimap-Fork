# 49: Regeln und „lokal bleiben“ als Einstellungen

**What to build:** Minimap liefert Standardregeln je Aufgabentyp mit; ein Projekt kann sie überschreiben und festlegen, dass seine Aufgaben lokal bleiben.

**Type:** task

**Blocked by:** 47, app-rahmen/118

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidungen E407, E410 · [ADR 0069](../../../docs/adr/0069-model-router-im-kern.md)

**Anforderungen:** A29

Beides sind Definitionen der Einstellungsschicht, keine eigene Datei am Rand.

## Abnahmekriterien

- [ ] Ohne eigene Regeln gelten die mitgelieferten. Eine Regel des Projekts ersetzt nur ihren Aufgabentyp.
  - Prüfung: standard · Unit-Test
- [ ] „Lokal bleiben“ gilt je Projekt. Eine einzelne Aufgabe kann es einschalten, nie ausschalten.
  - Prüfung: critical · Unit-Test
- [ ] Nur der Mensch schaltet „lokal bleiben“ aus, kein Agent über den Katalog.
  - Prüfung: critical · Test am Tor
- [ ] Ist die Einstellung nicht lesbar, gilt „lokal bleiben“.
  - Prüfung: critical · Unit-Test

## Comments
