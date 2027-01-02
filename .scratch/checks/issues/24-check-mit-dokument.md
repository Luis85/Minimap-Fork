---
stage: verify
---

# 24: Check mit einem Markdown-Dokument, das ein Mensch akzeptiert

**What to build:** Ein Check verweist auf ein Markdown-Dokument im Projekt, etwa `DEFINITION_OF_DONE.md`. Der Mensch öffnet es an der Arbeit, liest es und akzeptiert es am Ende oder lehnt es ab.

Plan: [Lokale Checks](../spec.md), E16, V13 bis V15

**Type:** task

**Blocked by:** 23

**Status:** ready-for-agent

## Hinweise

- Clickdummy: [Check mit Dokument](../prototype/dokument/index.html). Vom Nutzer abgenommen am 2026-12-30.
- Das Dokument ist nur zum Lesen. Einzelne Punkte werden nicht abgehakt.
- Grundlage ist die Sichtprüfung aus [16](16-manuelle-checks.md) mit demselben menschlichen Schritt der Workflow Runtime. Keine neue Schrittart (E4).

## Abnahmekriterien

- [x] Ein Check mit `document` lässt sich im Projekt und an einer einzelnen Arbeit anlegen, durch Mensch und Agent. Fehlt die Datei, liegt sie außerhalb des Projekts oder ist sie kein Markdown, sagt Minimap das.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/shared/checks/definitions.test.ts`, `tests/unit/main/ipc/plugins/checks/pull-changes.real-git.test.ts`, `tests/unit/renderer/src/phone/PullChecks.test.ts`
- [x] Am Handy öffnet sich an der Arbeit das formatierte Dokument aus dem geprüften Commit. Darunter stehen „Akzeptieren“ und „Ablehnen“, eine Notiz ist freiwillig.
  - Prüfung: critical · Unit-Test und E2E · manual
  - Beleg: test · `tests/unit/main/ipc/plugins/checks/phone-document.test.ts`, `tests/unit/renderer/src/phone/PullChecks.test.ts`; der Durchgang als E2E steht aus
- [x] Öffnen, lesen und akzeptieren geht ohne vorherige Freigabe und ohne eigenen Start.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/ipc/plugins/checks/phone-document.test.ts`, `tests/unit/renderer/src/phone/PullChecks.test.ts`
- [x] Nur ein Mensch kann akzeptieren oder ablehnen. Agenten sind auf jedem Weg gesperrt.
  - Prüfung: critical · Unit-Test über jeden Weg · manual
  - Beleg: test · `tests/unit/main/ipc/plugins/checks/phone-document.test.ts`, `tests/unit/main/remote-control/checks.test.ts`
- [x] Die Entscheidung gilt für genau den Commit und den Text, die der Mensch sah. Ein neuer Commit verlangt eine neue.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/ipc/plugins/checks/phone-document.test.ts`, `tests/unit/main/ipc/plugins/checks/standing.real-git.test.ts`

## Comments

- 2026-12-30 · Vom Nutzer angenommen, mit dem Clickdummy.
- 2026-12-30 · Gebaut. Ein Tipp auf „Akzeptieren“ geht denselben Weg wie eine Sichtprüfung: freigeben, starten, urteilen. Freigegeben wird dabei nur der Schritt für den Menschen. Grenzen: Entscheiden geht nur am Handy, nicht im Fenster am Rechner. Ein Dokument steht nicht in einer Gruppe. Der Commit muss auf dem Rechner vorliegen. Der Durchgang in der gebauten App steht noch aus.
