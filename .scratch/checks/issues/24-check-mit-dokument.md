---
stage: needs-triage
---

# 24: Check mit einem Markdown-Dokument, das ein Mensch akzeptiert

**What to build:** Ein Check verweist auf ein Markdown-Dokument im Projekt, etwa `DEFINITION_OF_DONE.md`. Der Mensch öffnet es an der Arbeit, liest es und akzeptiert es am Ende oder lehnt es ab.

Plan: [Lokale Checks](../spec.md), E16, V13 bis V15

**Type:** task

**Blocked by:** 23

**Status:** needs-triage

## Hinweise

- Clickdummy: [Check mit Dokument](../prototype/dokument/index.html). Gebaut wird erst, wenn der Nutzer ihn abgenommen hat.
- Das Dokument ist nur zum Lesen. Einzelne Punkte werden nicht abgehakt.
- Grundlage ist die Sichtprüfung aus [16](16-manuelle-checks.md) mit demselben menschlichen Schritt der Workflow Runtime. Keine neue Schrittart (E4).

## Abnahmekriterien

- [ ] Ein Check mit `document` lässt sich im Projekt und an einer einzelnen Arbeit anlegen, durch Mensch und Agent. Fehlt die Datei, liegt sie außerhalb des Projekts oder ist sie kein Markdown, sagt Minimap das.
  - Prüfung: critical · Unit-Test · manual
- [ ] Am Handy öffnet sich an der Arbeit das formatierte Dokument aus dem geprüften Commit. Darunter stehen „Akzeptieren“ und „Ablehnen“, eine Notiz ist freiwillig.
  - Prüfung: critical · Unit-Test und E2E · manual
- [ ] Öffnen, lesen und akzeptieren geht ohne vorherige Freigabe und ohne eigenen Start.
  - Prüfung: critical · Unit-Test · manual
- [ ] Nur ein Mensch kann akzeptieren oder ablehnen. Agenten sind auf jedem Weg gesperrt.
  - Prüfung: critical · Unit-Test über jeden Weg · manual
- [ ] Die Entscheidung gilt für genau den Commit und den Text, die der Mensch sah. Ein neuer Commit verlangt eine neue.
  - Prüfung: critical · Unit-Test · manual

## Comments
