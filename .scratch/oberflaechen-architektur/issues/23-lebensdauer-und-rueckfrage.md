# 23: Lebensdauer und Rückfrage im Ansichts-Vertrag

**What to build:** Eine Ansicht erklärt, ob sie verdeckt montiert bleiben und ohne Neuaufbau umziehen will, beantwortet die Rückfrage für jeden ihrer Inhalte und kann „braucht dich“ melden.

**Type:** task

**Blocked by:** 22

**Status:** ready-for-agent

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Stufe 1 · Entscheidungen 12, 16, 17, 49, 103, 105, 107

**Anforderungen:** A15, A16, A21

## Abnahmekriterien

- [ ] Die Erklärung „verdeckt montiert bleiben“ ist ein Wunsch innerhalb von ADR 0049: Gezeichnet sind höchstens der vordere Tab und der zuletzt gezeigte Workspace-Tab; was heute montiert bleibt, bleibt es.
  - Prüfung: standard · Unit-Test der Regel mit drei Tabs · test
- [ ] Einmalig ist der Inhalt aus `identity`, auch über Typen hinweg: Öffnen führt zum bestehenden Feld oder Tab. Steht der Inhalt in der rechten Leiste, holt ihn das Öffnen im Arbeitsbereich dort heraus, wie heute (Entscheidung 112). Melden sich mehrere Plätze zugleich, gilt rechte Leiste vor Feld vor Kachel.
  - Prüfung: standard · Unit-Test mit zweimal demselben Inhalt, mit zwei Typen derselben Session und mit drei gleichzeitigen Plätzen; `sidebar-follow.node.test.ts` unverändert grün · test
- [ ] Ein Wechsel des Tabs fragt nie; Schließen fragt über `unsaved` und `leave` des Renderer-Teils, auch für einen Inhalt, den gerade niemand zeichnet.
  - Prüfung: critical · Unit-Test: Wechsel ohne Frage; Schließen eines Tabs dahinter mit Entwurf fragt · test
- [ ] Dieselbe Rückfrage gilt beim Ersetzen einer Seite im selben Tab (mit Kenntnis des Ziels), beim Schließen des Fensters und beim Beenden. Mehrere Inhalte einer Ansicht ergeben eine Frage; das erste „bleiben“ hält alles an.
  - Prüfung: critical · Unit-Test je Anlass und mit zwei Ansichten · test
- [ ] Speichern und Verwerfen laufen erst, wenn alle Antworten feststehen (Entscheidung 113).
  - Prüfung: critical · Unit-Test: Verwerfen bei der ersten Ansicht, Abbrechen bei der zweiten, beide Entwürfe sind noch da · test
- [ ] Beim Fensterschluss werden auch Ansichten ohne offenen Inhalt gefragt; eine neue Eingabe nach der Zustimmung hält das Fenster offen; `checkingLeave` und die `drafts` gehen wie heute an den Hauptprozess.
  - Prüfung: critical · Unit-Test je Fall; bestehende Tests von `editing` und `leave-guards` grün · test
- [ ] Meldet eine Ansicht „braucht dich“, zeigt der Rahmen es am Tab als Wort, in beiden Sprachen.
  - Prüfung: standard · Komponententest liest das Wort aus dem Katalog · test
- [ ] Gegenüber `main` ist keine `expect(`-Zeile in bestehenden Tests entfernt oder geändert, in Unit-Tests und E2E; erlaubt sind Importpfade und Mocks der Listen.
  - Prüfung: standard · `git diff main -- tests` zeigt keine entfernte oder geänderte `expect(`-Zeile · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-25, aus Ticket 13: Die Rückfrage heißt im Vertrag `leave`. Der Typ `LeaveDecision` aus `explorer/edit-guard` zieht in den Vertrag; damit fallen die Importe von `frame/view-transitions.ts` und `stores/leave-guards.ts` ([Importe ohne klare Stufe](../research/importe-ohne-stufe.md)).
- 2026-12-25, nachgezogen mit den Entscheidungen 95 bis 110 (dritte Prüfung, Ticket 15).
- 2026-12-25, nachgezogen mit den Entscheidungen 112 bis 118 (Nachprüfung, Ticket 15).
