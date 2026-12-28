---
stage: refine
---

# 85: Die Frage einer Session erscheint dort, wo der Nutzer gerade hinsieht

**What to build:** Fragt eine laufende Session den Nutzer, während er eine andere Session desselben Projekts ansieht, zeigt Minimap die Frage dort als Karte. Er beantwortet sie direkt, und die Antwort geht an die Session, die gefragt hat.

**Type:** task

**Blocked by:** –

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Entscheidung 340

Heute steht eine Frage nur in der Session, die sie stellte, und in der Inbox. Eine Session kann mit der Stufe Ansicht schon lesen, welche Session der Nutzer sieht (`view.show`, `src/shared/agent-api/operations/see-what-the-human-sees.ts`). Die Karte im Chat gibt es (`NativeInteractionCard.vue`), die Fragen führt das Buch der Fragen (`src/main/interaction-mcp/`). Neu ist nur der Ort: Es bleibt eine Frage mit einem Stand, in jeder Ansicht dieselbe.

## Abnahmekriterien

- [ ] Sieht der Nutzer Session B an und fragt Session A desselben Projekts, erscheint in B eine Karte mit Namen und Anbieter von A als Absender. Den Absender setzt Minimap aus dem Aufrufer.
  - Prüfung: critical · Test mit gefälschtem Absender in der Frage; Komponententest · manual
- [ ] Die Antwort geht unverändert an A. Der Agent von B bekommt weder Frage noch Antwort, im Verlauf von B steht nichts davon, und B arbeitet ungestört weiter.
  - Prüfung: critical · Test: Anbieter und Verlauf von B vorher und nachher gleich · manual
- [ ] Die Karte nimmt nie den Fokus, verdeckt keine Eingabe und keine Frage von B, und hat „Später“. Danach steht die Frage nur noch bei A und in der Inbox.
  - Prüfung: review · Komponententest für Tastatur und Fokus; Sichtprüfung breit und schmal · manual
- [ ] Je Fenster steht höchstens eine solche Karte; weitere warten in der Folge ihres Eingangs, mit ihrer Zahl als Wort.
  - Prüfung: standard · Test mit drei Fragen · manual
- [ ] Wird die Frage an anderer Stelle beantwortet, zurückgezogen oder läuft ihre Frist ab (E332), verschwindet die Karte. Zwei Fenster geben nie zwei Antworten.
  - Prüfung: critical · Test mit zwei Fenstern und mit Frist · manual
- [ ] Sieht der Nutzer keine Session an, eine andere Umgebung, oder liegt das Fenster im Tray, bleibt es wie heute.
  - Prüfung: standard · Test je Lage · manual
- [ ] Session B kann auch ein Terminal sein: Die Karte steht dann neben der Ausgabe, und nichts davon wird in das Terminal geschrieben.
  - Prüfung: critical · Test: keine Eingabe an die PTY · manual

## Comments

- 27.12.2026 · Vom Nutzer entschieden (im Chat der Leitung): als Karte von Minimap, nicht über den Agenten der angesehenen Session.
