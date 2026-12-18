---
stage: build
---

# 66: M15 · Native Werkzeuge und Textübergabe angleichen

**What to build:** Freigegebene Operationen über Anbieteradapter hinter derselben Berechtigungsprüfung verfügbar machen.

**Type:** task

**Blocked by:** 64

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Je qualifiziertem Adapter auflisten, lesen, gezielt nachladen, vorschlagen, Fortschritt melden und Historie abrufen. Technische Fähigkeiten separat ausweisen.
- [ ] Falsches Konto, unbekannte Session, widerrufener Zugriff und Schreiben auf weitere Quellen werden über jeden Adapter abgewiesen. Konflikte wie im Editor behandeln.
- [ ] Bei fehlender Fähigkeit bleibt der überprüfbare Textweg erhalten. Er verleiht keine Schreibrechte und startet keinen zusätzlichen Auftrag.

## Comments

Welle 3 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D18, D19, D28, D29](../specs/m15-entscheidungen.md) · Dachkriterien 39.46, 39.49

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 9 (4d322cd09 bis 4e52c372a, Merge ab4124505), Prüfung am Ende. Anbieterneutrale Werkzeugschicht `createAgentTools` (list, read, load, suggest, progress, history) nur über `as(recipient)`, Identität aus der Bindung. Kein echter Adapter qualifiziert (Forschung 46): Claude und Codex melden `work-context-tools: unsupported` und bleiben beim Textweg. Noch nicht in compose/all.ts erzeugt (Anschluss mit 69). Offen: Werkzeuglesen ohne Quellverwendung (D14?); vorläufige Zielfreigabe des Textwegs schreibbar.
