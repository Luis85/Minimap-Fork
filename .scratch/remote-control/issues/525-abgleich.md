# 525: Verträge für Hauptchat und gemeinsame Gespräche abgleichen

**What to build:** Stand 09 mit den offenen Tickets 268, 282, 325, 332 und 333 sowie ADR 0066 auf einen gemeinsamen Implementierungsweg bringen.

**Type:** review

**Blocked by:** None

**Status:** needs-triage

Plan: [Agentenzentrierte Chats](../specs/zielbild/system-design/stand-09/implementierungsplan.md)

[Stand 09](../specs/zielbild/system-design/stand-09/README.md) · [Prüfwege](../specs/zielbild/system-design/stand-09/abnahme.md)

**Anforderungen:** A1, A3, A4, A7

## Umsetzung

Remote Control 29, 332 und 333 mit den Sessions-Tickets 103, 105, 106 und 126 vergleichen. Die Zuständigkeiten vor paralleler Arbeit klären.

## Abnahmekriterien

- [ ] Die Entscheidungsmatrix nennt pro abweichendem Kriterium die gewünschte Regel, das zuständige Ticket, den Nachweis und verbleibende Blocker. Der Stand von #395 und der Agentenwahl ist belegt.
  - Prüfung: critical · Review der Matrix mit den aktuellen Tickets · manual
- [ ] Ein Sequenzbild zeigt Direktnachricht, Gruppenbeitrag und @-Ansprache mit je einer Zustellung, lesenden Teilnehmern, stabiler Gesprächskennung und getrennten Ausführungen.
  - Prüfung: critical · Architekturreview gegen ADR 0066 und 333 · manual
- [ ] Der iPhone-Durchlauf prüft den Wechsel Agenten/Sessions, Mia, den Gruppenchat und den Rückweg. Abweichungen zwischen Demo und App sind vor dem Bau entschieden oder ausdrücklich blockiert.
  - Prüfung: critical · Protokoll am Gerät mit Produktverantwortlichem · manual

## Comments

- [Umsetzungscheck zu Stand 09](../specs/zielbild/system-design/stand-09/bereitschaft.md) · Quellenabgleich und Nachrichtenwege für main bei `61919af35c`. Der gemeinsame Gerätetest und das Architekturreview sind offen.
