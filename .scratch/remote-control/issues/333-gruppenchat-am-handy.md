# 333: Gruppenchat mit mehreren Agenten am Handy

**What to build:** Am Handy beginnt man einen Chat mit mehreren Agenten. Alle lesen denselben Verlauf, und man sieht, wer was gesagt hat.

**Type:** task

**Blocked by:** 332

**Status:** needs-triage

Meldung: FB-121 · Verwandt: 332 (Ansicht „Agenten“), 268, 282, agent-inbox (Entscheidungen D03 und Q18), agents-actors-and-personas/71 und 84, ADR 0034, #395

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer wünscht sich eine Ansicht der Chats nach Agenten „wie Whatsapp“; sie soll „auch gruppen chats erlauben“.

**Nutzen:** Eine Frage geht an mehrere Agenten zugleich, ohne Antworten zwischen Chats zu kopieren.

## Befund

**Belegt** (nur gelesen):

- Die Inbox kennt Gruppen schon als Modell: ein Gespräch zwischen dem Menschen und einem oder mehreren Agenten, mit Teilnehmern, Pause und Grenzen (`.scratch/agent-inbox/spec.md`).
- Wer antwortet, ist dort entschieden (D03, Q18): Alle lesen mit, aber nur Angesprochene werden tätig. `@all` startet eine Runde, in der jeder höchstens einmal antwortet.
- Am Handy wählt man für eine Nachricht heute genau einen Agenten (`ContactChoice.vue`).
- Eine Session hat nur einen Agenten. Ein Gruppenchat ist also keine einzelne Session.

**Vermutet:** Die Inbox reicht als Grundlage, und am Rechner fehlt vor allem der Weg für das Handy. Wie weit Gruppen dort gebaut sind, habe ich nicht geprüft.

## Abnahmekriterien

- [ ] Vor dem Bau ist entschieden und festgehalten, dass der Gruppenchat auf dem Gespräch der Inbox aufbaut und wie er zu ADR 0034 passt. Eine zweite Art von Gruppe entsteht nicht.
  - Prüfung: critical · review
- [ ] In „Agenten“ legt man eine Gruppe an: mindestens zwei Agenten des Projekts, dazu ein Name, sonst ein Vorschlag aus ihren Namen.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Gruppenchats stehen in „Agenten“ als eigene Einträge mit den Bildern ihrer Teilnehmer, nicht unter jedem Agenten noch einmal. In „Sessions“ fehlen sie.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Im Verlauf steht an jeder Nachricht, von wem sie ist, mit Name und Bild.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Vor dem Senden zeigt das Eingabefeld, wer tätig wird. Mit `@` spricht man einzelne an, mit `@all` alle; wer nicht angesprochen ist, liest nur mit.
  - Prüfung: critical · Test am Hauptprozess, Komponententest · Nutzer
- [ ] Agenten antworten einander nicht endlos: Es gelten die Grenzen der Inbox, und der Nutzer hält die ganze Gruppe mit einem Tipp an.
  - Prüfung: critical · Test am Hauptprozess mit erreichter Grenze
- [ ] Jeder Agent arbeitet mit seinen eigenen Rechten. Kein Teilnehmer bekommt durch die Gruppe mehr, und jede Freigabe nennt, wer sie braucht.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Teilnehmer lassen sich später hinzufügen und entfernen. Das gilt für künftige Nachrichten; wer neu dazukommt und ab wann, steht im Verlauf.
  - Prüfung: critical · Test am Hauptprozess, Komponententest
- [ ] Der Verbrauch der Gruppe ist je Agent zu sehen.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Feedback: Annahmen: Die Gruppe besteht aus dir und mehreren Agenten, nicht aus mehreren Menschen; das Teilen mit anderen ist #389. Wer nicht angesprochen ist, schweigt. Das folgt der Entscheidung zur Inbox und hält den Verbrauch klein.
- 28.12.2026, Feedback: Als eigenes Ticket, weil 332 auch ohne Gruppen nützt und Gruppen am Rechner deutlich mehr brauchen.
- 28.12.2026, Projektleitung: Angenommen, wartet wie 332. Der Gruppenchat baut auf dem Gespräch der Inbox auf; ob das zum neuen Zielbild der Session passt (ein Chat ist genau eine Session), wird vor dem Bau geklärt.
