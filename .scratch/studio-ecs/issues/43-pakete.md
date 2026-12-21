# 43: Pakete exportieren und isoliert erproben

**What to build:** Eine Erweiterung verpackt Definitionen, Varianten, Abhängigkeiten, Beispiele, Lizenz, Rechtebedarf und Prüffälle als versioniertes Paket.

**Type:** task

**Plan:** [Studio für interaktive Produktmodelle](../spec.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 12, 23, 34, 39

**Status:** needs-triage

## Abnahmekriterien

- [ ] Vor dem Export sind alle Dateien sichtbar. Private Quellen, Instanzen, Tokens und lokale Freigaben fehlen auch in verschachtelten Referenzen.
  - Prüfung: critical · Die Vorschau enthält keine private Referenz · manual
- [ ] Ein zweites Profil prüft und simuliert das Paket ohne Aktivierung. Kollisionen, unbekannte Schemas und fehlende Abhängigkeiten zeigen konkrete Gründe.
  - Prüfung: critical · Vor Zustimmung läuft kein Code aus dem Paket · manual
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Export und Import der Prüfungserweiterung zwischen zwei Profilen mit privater Referenz und deaktiviertem Anbieter · manual

## Comments
