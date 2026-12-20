# 06: Einstellungen › Konten

**What to build:** Unter Einstellungen › Anbieter steht eine Kontenliste, in der man Claude-Konten hinzufügt, umbenennt, entfernt und ihren Zustand sieht.

**Type:** task

**Blocked by:** 02, 05

**Status:** needs-info

**Plan:** [Entwurf](../specs/konten.md) Q1, Q2, Q7, Q9, Q13, Kontozustände · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Je Konto zeigt die Liste Namen, Anbieter, Kontozustand als Wort und Kontingentfenster. Eine E-Mail-Adresse zeigt sie nie (Q7).
  - Prüfung: standard · Komponententest, Live-Prüfung · studio
- [ ] „Konto hinzufügen“ fragt nach Namen und Ordner, vorgeschlagen ist `~/.claude-<name>`. Einen fehlenden Ordner legt Minimap erst nach Bestätigung leer an. Ein Ordner mit Inhalt wird so übernommen, wie er ist (Q2, Q9).
  - Prüfung: review · Test neuer und vorhandener Ordner · manual
- [ ] Namen sind je Anbieter eindeutig und lassen sich umbenennen.
  - Prüfung: standard · Unit-Test · manual
- [ ] Solange eine Session des Kontos läuft, lehnt Minimap das Entfernen mit Grund ab. Das erste Konto lässt sich nur umbenennen. Der Ordner bleibt nach dem Entfernen bestehen (Q13).
  - Prüfung: review · Test laufende Session, erstes Konto · manual
- [ ] Alle Texte kommen aus dem Katalog, auf Deutsch und Englisch.
  - Prüfung: standard · Katalogtest · manual

## Comments

2026-12-20: Wartet auf den Clickdummy (05). Nach dessen Abnahme Kriterien abgleichen und an den Autopilot übergeben.
