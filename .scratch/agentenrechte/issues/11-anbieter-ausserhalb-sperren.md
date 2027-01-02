# 11: Schalter: Rechte auch in den Einstellungen der Anbieter setzen

**What to build:** Auf Wunsch schreibt Minimap je Projekt in die Einstellungen der Anbieter, dass Agenten auch außerhalb von Minimap nichts dürfen.

Plan: [Rechte und Werkzeuge der Agenten](../spec.md)

**Type:** task

**Blocked by:** 06

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein ADR ändert vorher die Regel aus `PRODUCT.md` und ADR 0028, dass Minimap Einstellungen der Anbieter nicht ändert. Der Nutzer hat es angenommen.
  - Prüfung: review · Entscheidung des Nutzers · Nutzer
- [ ] Der Schalter ist aus. Vor dem Schreiben zeigt Minimap den Diff.
  - Prüfung: critical · Test · manual
- [ ] Zurücknehmen stellt genau den Stand davor her und lässt spätere Änderungen des Nutzers stehen.
  - Prüfung: critical · Tests mit fremden Einträgen · manual
- [ ] Je Anbieter steht da, was die Einstellung verhindert und was nicht.
  - Prüfung: review · Texte · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
