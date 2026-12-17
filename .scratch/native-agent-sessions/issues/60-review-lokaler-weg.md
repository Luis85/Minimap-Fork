# 60: M15 · Lokale Bearbeitung und Übergabe unabhängig prüfen

**What to build:** Den ersten vollständigen Nutzerweg an einem festen Commit durch einen unabhängigen Reviewer abnehmen lassen.

**Type:** review

**Blocked by:** 52, 56, 59

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] D46 mit einem alten gespeicherten Worktree-Einstieg und mit leerem Profil prüfen. Navigation, Verknüpfung, Sessionstart und frühere Worktree-Aktionen einschließlich gesperrter Fälle gegen den bisherigen Funktionsumfang abgleichen.

- [ ] Vor Codelektüre Sollfälle aus den Wegen 01–03 und 05–07 festhalten. Zwei Fenster, getrennte Konten, fehlende Anbieterwerte und Neustart abdecken.
- [ ] Verzögerte Speicherung, Fehler beim Schließen, konkurrierende Beiträge, Rollenwechsel und Widerruf vor Versand mit tatsächlichen Ergebnissen belegen.
- [ ] Pro Befund Schwere, Reproduktion, verantwortliches Ticket und Nachprüfung dokumentieren. Ohne positiven Prüfentscheid bleibt Welle 3 gesperrt.

- [ ] D50, D51 und D54 · Ungesendeten Entwurf in A vorbereiten, nach B und zurück wechseln, Auftrag in einer anderen Arbeitskopie prüfen. Nach Entfernen des Anhangs darf weder ein falscher Empfänger noch eine fiktiv verwendete Version erscheinen.

## Comments

Welle 2 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D01, D04, D06, D07, D19, D22, D23, D42, D43](../specs/m15-entscheidungen.md)

Prüfbericht mit unverändertem Prüfstand und offenen Befunden verlinken. Korrekturen und erneute Prüfung getrennt halten.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).
