---
stage: verify
---

# 330: Wartende Nachricht geht nicht von selbst ab, wenn ein anderer Chat im selben Ordner arbeitet

**What to build:** Eine Nachricht, die der Nutzer während eines Laufs schickt, geht nach dessen Ende von selbst ab, auch wenn in demselben Ordner ein anderer Chat arbeitet.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-120 · Verwandt: 251 (gehen von selbst ab), 262 (Senden im Moment des Laufendes), 244, 245, ADR 0024 „Geteilter Ordner informiert, statt einen manuellen Start zu blockieren“

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 28.12.2026: „Das automatische senden von nachrichten im chat wenn der agent bereits arbeitet funktioniert nicht. Der prompt wird zwar in die warteschlange gegeben aber wenn er dann gesendet wird werde ich immer aufgefordert ihn selber abzuschicken weil es grad nicht möglich ist“

Über dem Eingabefeld steht „Angehalten, weil der Chat sie gerade nicht annimmt.“ mit dem Knopf „Jetzt senden“. Tippt er darauf, geht sie ab.

## Was passieren sollte

Endet der Lauf, geht die Nachricht ohne Zutun ab. Der Nutzer wird nur gefragt, wenn wirklich er etwas entscheiden muss.

## Schritte zum Nachstellen

Aus dem Code abgeleitet, nicht in der App nachgestellt:

1. Zwei Chats mit Schreibrecht im selben Ordner öffnen, etwa im Hauptordner.
2. In beiden einen Auftrag starten, der zweite läuft länger.
3. Im ersten vom Handy eine Nachricht schicken, solange er arbeitet.
4. Der erste wird fertig, der zweite arbeitet noch: Nach etwa fünf Sekunden erscheint die Meldung.

## Ursache

**Belegt** (Code auf #372 gelesen):

- Geht eine wartende Nachricht von selbst ab, startet sie als unbeaufsichtigt: `attended: after === undefined` in `waiting-start.ts`. „Jetzt senden“ startet ohne `after`, also beaufsichtigt.
- Ein unbeaufsichtigter Schreiber bekommt keinen Ordner, in dem schon jemand schreibt (`claimConversationFolder` in `native-writer.ts`, `reserve` in `native-folders.ts`). Die Antwort ist `busy`.
- `waiting-messages.ts` versucht es 20-mal im Abstand von 250 ms und hält dann mit `blocked` an. Danach fragt es alle 15 Sekunden nach, bis der Ordner frei ist. Die Seite sagt davon nichts und bietet nur „Jetzt senden“ an.
- Weckungen durch Ereignisse starten dagegen beaufsichtigt (`wakes.ts` übergibt kein `after`). Eine Weckung darf den Ordner also teilen, die Nachricht eines Menschen nicht.
- Die Tests zu 251 prüfen keinen zweiten Schreiber im selben Ordner.

**Passt zur Lage:** 12 von 25 Chats des Nutzers liegen im Hauptordner. Beim Nachsehen arbeiteten dort zwei gleichzeitig, beide mit Schreibrecht. Darum trifft es ihn fast immer.

**Ausgeschlossen:** Das Rechteprofil (`followsAlone`) ist es nicht, seine Chats laufen mit „Erst fragen“.

**Vermutet:** Dass genau dieser Weg jeden gemeldeten Fall erklärt. Das Protokoll hält den Grund einer angehaltenen Nachricht nicht fest.

## Vorschlag

Eine Nachricht vom Handy hat ein Mensch geschrieben und in diesen Chat geschickt. Sie gilt darum auch dann als beaufsichtigt, wenn sie erst nach dem Lauf abgeht, und teilt den Ordner nach denselben Regeln wie „Jetzt senden“. Ist der Ordner auch dafür zu, etwa weil der Autopilot dort schreibt, wartet sie ruhig weiter und nennt den Grund.

## Abnahmekriterien

- [x] Arbeitet im selben Ordner ein anderer beaufsichtigter Chat, geht die wartende Nachricht nach dem Ende ihres Laufs ohne Zutun ab. Der Test ist vor der Behebung rot.
  - Prüfung: critical · Unit-Test mit zwei Schreibern im selben Ordner · Nutzer
- [x] Hält ein unbeaufsichtigter Schreiber den Ordner (Autopilot, Workflow, Hintergrundauftrag) oder startet oder stoppt dort gerade eine Session, teilt sie ihn nicht. Sie wartet und geht ab, sobald er frei ist.
  - Prüfung: critical · Unit-Test je Fall
- [x] Solange sie nur auf den Ordner wartet, steht „Wartet“ mit dem Grund da, nicht „Pausiert“, und der Chat steht nicht auf „Braucht dich“. „Zurücknehmen“ geht weiter.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Rechte und Freigaben ändern sich nicht: Sie beginnt mit denselben Rechten wie bisher, und jede Aktion fragt wie zuvor.
  - Prüfung: critical · Unit-Test
- [x] Sie geht genau einmal ab, auch wenn der Nutzer im selben Moment „Jetzt senden“ tippt.
  - Prüfung: critical · Unit-Test
- [x] Hält Minimap eine wartende Nachricht an, steht der Grund ohne ihren Text im Protokoll.
  - Prüfung: standard · Unit-Test
- [x] Entschieden und in ADR 0024 festgehalten ist, dass eine hinterlassene Nachricht als beaufsichtigt gilt und ob das auch für Weckungen so bleiben soll.
  - Prüfung: review · Durchsicht

## Comments

- 28.12.2026, Feedback: Annahme: Mit „weil es grad nicht möglich ist“ ist die Meldung „Angehalten, weil der Chat sie gerade nicht annimmt.“ gemeint; es ist die einzige passende mit einem Knopf zum Senden.
- 28.12.2026, Feedback: Für die Projektleitung zu entscheiden: Der Vorschlag weicht ADR 0024 leicht auf, weil beim Absenden niemand zusehen muss. Das Risiko ist dasselbe wie heute bei „Jetzt senden“ und bei Weckungen. Die Warteschlange am Rechner startet Folgeaufträge vermutlich ebenso unbeaufsichtigt (`attended = !input.after` in `start-native.ts`); das habe ich nicht verfolgt.
- 28.12.2026, Projektleitung: Freigegeben, **vorgezogen vor alles Neue**. Entschieden:
  - **Eine vom Menschen geschriebene, wartende Nachricht gilt als beaufsichtigt** und teilt den Ordner nach denselben Regeln wie „Jetzt senden“. Der Mensch hat sie für genau diesen Chat geschrieben; Rechte und Freigaben bleiben gleich.
  - **Weckungen bleiben, wie sie sind.** Autopilot, Workflows und Hintergrundaufträge bleiben unbeaufsichtigt.
  - Beides als Nachtrag in ADR 0024. Die Warteschlange am Rechner bitte prüfen: Folgt sie derselben Logik, gilt dieselbe Regel, sonst nur den Befund notieren.
- 28.12.2026, Umsetzung: Gebaut, die CI steht aus. **Nachgestellt:** Der Test mit einem zweiten beaufsichtigten Chat im selben Ordner war vor der Behebung rot, die Ursache aus der Meldung stimmt.
  - Eine hinterlassene Nachricht teilt den Ordner jetzt wie „Jetzt senden“, mit denselben Rechten wie bisher.
  - Ist der Ordner auch dafür zu, steht „Wartet auf den Arbeitsordner“ da. Sie versucht es nach einer Sekunde wieder, dann in wachsendem Abstand bis 15 Sekunden. „Zurücknehmen“ geht weiter, der Chat steht auf „Arbeitet“, nicht auf „Braucht dich“.
  - **Warteschlange am Rechner geprüft:** Sie folgte derselben Logik und hatte denselben Fehler, es gilt dieselbe Regel. Dort stehen nur Aufträge, die ein Mensch am Fenster schrieb.
  - Weckungen, Autopilot, Workflows und Aufträge von Agenten sind unverändert.
  - Im Protokoll steht bei jeder angehaltenen Nachricht `remote-message.held` mit dem Grund, ohne ihren Text.
  - Entschieden im Nachtrag zu ADR 0024.
- 28.12.2026, Umsetzung: Grün auf `6900dcad23` (Lauf 52267816781) und in der App. Belege: `waiting-folder.test.ts` mit zwei Schreibern im selben Ordner, je Fall und mit gleichzeitigem Tipp, dazu Komponententests und der Nachtrag in ADR 0024. Die Warteschlange am Rechner folgte derselben Logik und hat jetzt dieselbe Regel. Nach der Freigabe des Ordners kann es bis zu 15 Sekunden dauern. Offen: Blick des Nutzers am iPhone.
