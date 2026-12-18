---
stage: build
---

# 11: Ideation mit Designsystem

**What to build:** Der Ideenschritt bekommt die Auswahl „Designsystem“ (Standard vorbelegt, „Keins“); das gewählte geht gedeckelt in den Prompt, die Fassung ist verknüpft und trägt den Token-Block (D12, D19).

**Type:** task

**Blocked by:** 04, 08

**Status:** ready-for-agent

Bezug: [Spec](../spec.md), [Clickdummy](../prototype/design-systems/README.md).

## Abnahmekriterien

- [ ] Auswahl mit Standard vorbelegt, Standard zuerst, dann nach Namen, „Keins“ am Ende (D19).
  - Prüfung: test · erfüllt wie beschrieben · studio
- [ ] `DESIGN.md` bis 24 KB geht in den Prompt; darüber „Designsystem zu groß (n / 24 KB)“ und kein Erzeugen (D12).
  - Prüfung: test · Grenze 24 KB · manual
- [ ] Die Ausgabeprüfung lässt genau einen `<style data-design-system>`-Block zu; die Fassung ist mit dem Designsystem verknüpft (D19).
  - Prüfung: test · zwei Blöcke werden abgewiesen · manual
- [ ] `npm run check` grün, `npm run quality:change` ohne neuen Befund.
  - Prüfung: standard · beide grün · manual

## Comments
- 2026-12-18: Gebaut in Welle 4 (f35a7afe3, b5c4653bc, f32493748), Prüfung am Ende. Designsysteme mit ungültigen Tokens stehen in der Auswahl, sind aber gesperrt (D20).
