---
stage: verify
---

# 449: Ein geänderter Start vom Handy verliert nichts an den ersten Versuch

Area: [remote-control](../spec.md)

**What to build:** Blieb offen, wie ein Start vom Handy ausging, gilt seine Kennung nur für genau denselben Auftrag. Wer danach Text, Modell, Aufwand, Rechte, Ordner oder Anhänge ändert, bekommt nicht still den ersten Chat, und nichts davon verschwindet.

**Blocked by:** None

**Type:** bug

**Status:** ready-for-agent

Fassung: 0.1.0, vor dem Merge von #372 (Projektleitung, 30.12.2026, 12:08 Uhr) · Verwandt: 54 (Ausgang eines Auftrags), 296 (Schritte beim Start)

- [x] Das Handy merkt sich zum offenen Start einen Fingerabdruck des ganzen Auftrags, keine zusätzlichen Inhalte. Die alte Kennung gilt nach dem Neuladen nur, wenn er passt.
  - Prüfung: critical · gleicher Auftrag: alte Kennung; neue Datei oder andere Auswahl: neue Kennung, die Datei geht mit · `StartProgress.test.ts`
- [x] Der Rechner lehnt dieselbe Kennung mit anderem Auftrag ab und beginnt keinen zweiten Chat: bei anderem Text, Aufwand, anderen Rechten, anderem Ordner oder anderen Anhängen.
  - Prüfung: critical · je Unterschied ein Fall · `session-start.test.ts`
- [x] Das Handy sagt dann, dass der erste Versuch schon einen Chat begann, führt dorthin, und Text und Anhang bleiben im Eingabefeld.
  - Prüfung: review · `StartProgress.test.ts`, Probe am Nachbau bei 390 und 320 px
- [x] „Erneut versuchen“ nach dieser Meldung beginnt einen eigenen Chat.
  - Prüfung: review · `StartProgress.test.ts`
- [x] Die Wahl (Rechte, Modell, Aufwand, Ordner) bleibt mit dem Text stehen, auch nach dem Neuladen und wenn iOS die App beendete. Fehlt etwas davon im Angebot, nennt es das Formular und sendet erst nach einer neuen Wahl oder nach „So übernehmen“.
  - Prüfung: critical · nie mehr Rechte als gewählt · `KeptChoice.test.ts`, Probe am Nachbau bei 390 und 320 px
- [x] Die Wahl gilt nur in dem Projekt und dem Formular, in dem sie getroffen wurde; der Text wandert weiter mit. Ändert der Nutzer danach eine Einstellung, gilt sie für alles, was er hier nicht selbst wählte.
  - Prüfung: critical · keine Rechte aus einem anderen Projekt · `KeptChoice.test.ts`, Probe am Nachbau bei 390 und 320 px
- [x] Ging ein Bild oder eine Datei beim Neuladen verloren, sagt es ein Satz am Formular, bis ein neuer Anhang da ist.
  - Prüfung: review · `KeptChoice.test.ts`

## Comments

- 30.12.2026, Umsetzung: Fehler auf `3784e432e3` nachgestellt. Nach dem Neuladen verglich das Handy nur Formular und Text. Eine neu angehängte Datei verschwand aus dem Eingabefeld und kam beim Agenten nie an.
- Angenommen (Projektleitung): Bilder überstehen das Neuladen nicht. Wer denselben Text dann ohne sie sendet, kann einen zweiten, sichtbaren Chat bekommen.
- Grenze: Nach einem Neustart des Rechners, oder nach hundert weiteren Starts, kennt er vom ersten Auftrag nur noch den Text im Verlauf. Andere Rechte, Ordner, Modelle oder Anhänge erkennt dann nur das Handy an seinem Fingerabdruck.
- 30.12.2026, Umsetzung: Gebaut in `068a76bc05` und `3568827373`, gepusht mit `c7861505fb`. Am Nachbau bei 390 und 320 px bedient. Kriterien hake ich nach grüner CI ab.
- 30.12.2026, Umsetzung: Die ersten vier Kriterien abgehakt, CI zu `c7861505fb` grün (Lauf 52744113077), auch Windows und macOS.
- 30.12.2026, codex-1: P2, die gewählten Rechte gingen beim Neuladen verloren. Behoben in `2a8216e681`; die letzten zwei Kriterien hake ich nach grüner CI ab.
- P3 von codex-1, für später: Nach einem Neuaufbau, abweichendem Text unter der alten Kennung und dann wieder dem ersten Auftrag meldet der Rechner „geändert“ statt des ersten Chats (`session-start.ts:348-360`). Es bleibt bei einem Chat, das neue Handy kommt dort nicht hin.
- 30.12.2026, codex-1 zu `3cd0719c72`: zwei P2. Die Wahl wanderte in ein anderes Projekt und in „Neue Idee“, und ein fehlender Worktree wurde nach dem Neuladen still zum Hauptordner. Beides behoben, Spitze `a399c329d8`.
- 30.12.2026, Umsetzung: CI zu `06b3d944c4` ganz grün (38 Prüfungen, Lauf 52767556826), auch Windows und macOS. Die letzten Kriterien abgehakt; die Nachprüfung durch codex-1 steht noch aus. Findet sie wieder einen P2 am Merken der Wahl, gilt der Rückfall der Projektleitung von 15:04 Uhr.
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
