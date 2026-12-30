# 449: Ein geänderter Start vom Handy verliert nichts an den ersten Versuch

Area: [remote-control](../spec.md)

**What to build:** Blieb offen, wie ein Start vom Handy ausging, gilt seine Kennung nur für genau denselben Auftrag. Wer danach Text, Modell, Aufwand, Rechte, Ordner oder Anhänge ändert, bekommt nicht still den ersten Chat, und nichts davon verschwindet.

**Blocked by:** None

**Type:** bug

**Status:** ready-for-agent

Fassung: 0.1.0, vor dem Merge von #372 (Projektleitung, 30.12.2026, 12:08 Uhr) · Verwandt: 54 (Ausgang eines Auftrags), 296 (Schritte beim Start)

- [ ] Das Handy merkt sich zum offenen Start einen Fingerabdruck des ganzen Auftrags, keine zusätzlichen Inhalte. Die alte Kennung gilt nach dem Neuladen nur, wenn er passt.
  - Prüfung: critical · gleicher Auftrag: alte Kennung; neue Datei oder andere Auswahl: neue Kennung, die Datei geht mit · `StartProgress.test.ts`
- [ ] Der Rechner lehnt dieselbe Kennung mit anderem Auftrag ab und beginnt keinen zweiten Chat: bei anderem Text, Aufwand, anderen Rechten, anderem Ordner oder anderen Anhängen.
  - Prüfung: critical · je Unterschied ein Fall · `session-start.test.ts`
- [ ] Das Handy sagt dann, dass der erste Versuch schon einen Chat begann, führt dorthin, und Text und Anhang bleiben im Eingabefeld.
  - Prüfung: review · `StartProgress.test.ts`, Probe am Nachbau bei 390 und 320 px
- [ ] „Erneut versuchen“ nach dieser Meldung beginnt einen eigenen Chat.
  - Prüfung: review · `StartProgress.test.ts`

## Comments

- 30.12.2026, Umsetzung: Fehler auf `3784e432e3` nachgestellt. Nach dem Neuladen verglich das Handy nur Formular und Text. Eine neu angehängte Datei verschwand aus dem Eingabefeld und kam beim Agenten nie an.
- Angenommen (Projektleitung): Bilder überstehen das Neuladen nicht. Wer denselben Text dann ohne sie sendet, kann einen zweiten, sichtbaren Chat bekommen.
- Grenze: Nach einem Neustart des Rechners, oder nach hundert weiteren Starts, kennt er vom ersten Auftrag nur noch den Text im Verlauf. Andere Rechte, Ordner, Modelle oder Anhänge erkennt dann nur das Handy an seinem Fingerabdruck.
- 30.12.2026, Umsetzung: Gebaut in `068a76bc05` und `3568827373`, gepusht mit `c7861505fb`. Am Nachbau bei 390 und 320 px bedient. Kriterien hake ich nach grüner CI ab.
