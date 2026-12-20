# 05: Ansicht im Hauptprozess

**What to build:** Die Oberfläche meldet ihre Ansicht je Fenster an den Hauptprozess (`view.changed`, entprellt), der Hauptprozess hält den letzten Stand mit Sichtbarkeit, und eine reine Funktion `whichWindow` wählt das gemeinte Fenster.

**Type:** task

**Blocked by:** 02

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Vertragseintrag `view.changed` (Valibot) mit `PageContext`, nur Kennungen und kurze Texte; die Oberfläche sendet ihn bei jeder Änderung von `usePageContextStore().context`, höchstens alle 250 ms.
  - Prüfung: standard · Unit-Test der Entprellung, Schema weist Fremdes ab · manual
- [ ] Mit der Ansicht meldet die Oberfläche den Schalter „Seite mitsenden“ des Fensters (`included`); `accessFor` aus 07 liest ihn je Fenster (Q2).
  - Prüfung: standard · Test: Schalter aus, eigener Agent bekommt `no-access` für dieses Fenster · manual
- [ ] Der Hauptprozess hält je Fensterverbindung den letzten Stand und die Sichtbarkeit `shown`, `minimized`, `tray`, `unfocused`; mit dem Fenster-Bereich endet der Stand.
  - Prüfung: standard · Test mit Fake-Fenster: Schließen entfernt den Stand · manual
- [ ] `whichWindow` in `src/shared/` nach E6, Fälle als Tabelle: genannte Kennung, zuletzt fokussiertes der Umgebung, keine (`no-window`).
  - Prüfung: standard · `*.node.test.ts` deckt jede Zeile der Tabelle · manual
- [ ] Die Oberfläche meldet typisierte Angaben für `ViewSubject` (Datei mit Zeile und Auswahl, Session mit Kennung und Status als Wort, Board mit Feature und Ticket, Raster mit Zahl je Status), nicht nur die Art der Seite.
  - Prüfung: review · Text der Ansicht nennt die Angaben · studio

## Comments
