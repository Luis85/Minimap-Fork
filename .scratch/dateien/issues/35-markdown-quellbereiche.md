---
stage: build
---

# 35: Markdown-Blöcke den Quellzeilen zuordnen

**What to build:** Ein gemeinsames Dokumentmodell verbindet Überschriften, Absätze und Code im Worker mit der Quelle.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

M1 · Reader · [Spezifikation, Q88, Q90](../specs/markdown-experience.md) · [Umsetzungsplan](../specs/markdown-experience-plan.md) · [Referenz B · Workspace](../prototype/markdown-experience/index.html)

## Abnahmekriterien

- [ ] Die Zuordnung enthält Anfang und Ende einschließlich des Versatzes durch YAML.
- [ ] Tests mit CRLF, Umlauten, doppelten Überschriften und verschachtelten Listen treffen jeweils den richtigen Text.

## Comments

- 62b4f5a9 gebaut in Welle 1, Prüfung am Ende.
- Im Schnellcheck unter Last meldete MainPages.test.ts:44 „Test timed out in 5000ms“. Beim isolierten Wiederholen bestanden beide Tests ohne Änderungen. Die gezielten 71 Tests waren grün.
