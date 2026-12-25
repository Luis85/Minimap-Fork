---
stage: build
---

# 29: Hauptchat: die Handyseite beginnt mit dem Gespräch

**What to build:** Wer die Handyseite öffnet, schreibt sofort in das eine, dauerhafte Gespräch seines Projekts und zweigt daraus Sessions und Ideen ab.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 20, 21, 24

**Anforderungen:** A1

## Abnahmekriterien

- [ ] Die Seite öffnet mit „Chat“: ohne Hauptchat nur das Eingabefeld, sonst der laufende. Bei mehreren Projekten lässt sich wechseln.
  - Prüfung: standard · Komponententest, Browser · studio
- [ ] Je Projekt gibt es einen Hauptchat. Er geht nach seinem Ende weiter und beginnt erst neu, wenn der alte archiviert ist.
  - Prüfung: critical · Unit-Test · studio
- [ ] „Abzweigen“ beginnt eine Session oder Idee, auf Wunsch mit letzter Nachricht und Antwort; der Hauptchat läuft weiter.
  - Prüfung: review · Unit- und Komponententest · studio
- [ ] Das Eingabefeld hat keine eigene Fläche und keine Trennlinie. Bei 390×844 bleiben dem Verlauf mindestens zwei Drittel der Höhe.
  - Prüfung: standard · Messung im Browser · studio

## Comments

- Gebaut in PR #372. Gemessen in Chromium, Anteil des Verlaufs an der Höhe: 390×844 73 %, neben der Tastatur (390×430) 72 %, 320×568 59 %, quer (844×390) 58 %, breit (1180×820) 71 %.
- Am Rechner steht der Hauptchat als Session „Minimap“; ein eigener Einstieg dort ist offen.
