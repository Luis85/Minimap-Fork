---
stage: build
---

# 01: Vorlagen verwalten

**What to build:** Ein Board als Vorlage sichern, die Vorlage bearbeiten, umbenennen oder entfernen.

**Type:** task

**Blocked by:** whiteboards/03, whiteboard-canvas/02

**Status:** ready-for-agent

Plan: [whiteboard-vorlagen/spec.md](../spec.md), Entscheidungen 1–3, 8.

## Abnahmekriterien

- [ ] „Als Vorlage sichern“ speichert direkt das Layout. Laufende Sessions, persönliche Ausgaben und Freigaben werden nicht übernommen.
- [ ] Nach einem Git-Abgleich sieht ein zweites Profil die Projektvorlagen. Persönliche Vorlagen bleiben lokal.
- [ ] Änderungen an der Vorlage verändern weder Quelle noch bestehende Boards.
- [ ] Entfernen verlangt Bestätigung und lässt sich abbrechen.
- [ ] Zulässige Verweise bleiben beim Speichern erhalten. Für nicht auflösbare Verweise zeigt die Vorschau neutrale Platzhalter. Private Dateien und Profilpfade bleiben im Ursprung.

## Comments

[Clickdummy](../../whiteboards/prototype/bibliothek/clickdummy.html) · [Rundgang](../../whiteboards/prototype/bibliothek/README.md)

15.12.2026 · Übergabe an den Autopilot. Unabhängige Layouts je Speicherbereich.

18.12.2026 · Gebaut in Welle 5 des Umsetzungslaufs (`feature/whiteboards`), Commits 042d06c71,bae5a56e4,4e4d81716,ad31023c6,ab5bf423c. Prüfung am Ende.

25.12.2026 · Der Teil „ausführbare Regeln“ des ersten Kriteriums steht jetzt in [03](03-arbeitsablauf.md), das Abläufe an Vorlagen einführt (Entscheidung des Nutzers).
