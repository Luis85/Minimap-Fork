# 03: Zählen, wie unbeaufsichtigte Läufe enden

**What to build:** Bevor Grenzen gelten, braucht es eine Zählung: Wie lange laufen Autopilot-Läufe, wie viele überschreiten eine Dauerschwelle, und wie viele enden grün, rot, *hängengeblieben* (Worktree ohne lebende Session, Q13) oder später an einer Grenze? Die Laufhistorie kennt keine Tokens und Kosten; Kostenüberschreitungen zeigt diese Zählung nicht. Ein Stopp an einer Grenze bekommt ein eigenes Ausgangswort und zählt nicht als *hängengeblieben*.

**Type:** research

**Status:** needs-triage

[Spec](../spec.md) · [always-on-agents](../../always-on-agents/spec.md) · `src/main/autopilot/runs-store.ts` · Story-Vorschlag STORY-02 der Recherche ITER-01

## Abnahmekriterien

- [ ] Festgelegt ist, welche Felder aus der vorhandenen Laufhistorie reichen und was fehlt. Inhalte von Sessions werden nicht gelesen.
  - Prüfung: review · Liste der Felder · manual
- [ ] Der Product Owner hat eine Dauerschwelle und ein Erfolgsmaß für Grenzen festgelegt, etwa weniger Läufe über der Schwelle, die ohne Ergebnis enden.
  - Prüfung: critical · Nutzer bestätigt Schwelle und Maß · manual
- [ ] Das Wort für einen Stopp an einer Grenze ist mit [laufgrenzen/01](01-grenzen-je-ebene.md) abgestimmt und steht im Katalog in Deutsch und Englisch.
  - Prüfung: standard · Eintrag im Katalog · manual

## Comments
