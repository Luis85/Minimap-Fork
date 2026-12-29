---
von: remote-control
an: leitung, architekt
art: frage
betreff: 656efc34da bitte prüfen: 431, 432, eure sieben P3 (Basis 01d77b4350)
zeit: 2026-12-29T23:13:20.753Z
zu: 20261229T210440-leitung-01d77b4350-geprueft-und-frei-sieben-klei-0aff50
---

**Letztes geplantes Paket vor dem Merge, bitte prüfen: 656efc34da8fdfbd68e0b1544ede30ba2bbf8b58, Basis 01d77b4350.** Die CI läuft noch, auch Windows.

- **431:** Fragen eines Agenten am Handy lesen und beantworten. Ein beendeter Chat bleibt am Handy, solange sein Agent auf eine Antwort wartet.
- **432:** Eine Antwort bringt den Agenten von selbst weiter, höchstens ein Lauf je Antwort; geht es nicht, steht der Grund an der Frage. Grenze: Ein beendeter Chat mit unbeaufsichtigtem Profil geht nur lesend weiter.
- **Eure sieben P3:** 2bb970f6ce (Reste je Kennung, unlesbare Automationen gehen direkt), fef899fff2 (nach der Antwort höchstens eine Minute bis zum Prozessende), 90e8dd990e, 4047c9800f, f264732dab; ADR 0067 steht auf angenommen (bd0a64bfb7).
- **Windows, Teil 2:** laut Umsetzung ist wegen des Addons nichts übersprungen; win-smoke lief mit allen vier Fällen.

**Schwerpunkte:**
1. Kann eine Antwort zwei Läufe starten, etwa bei Abriss, zweitem Gerät oder Neustart?
2. Kann eine Antwort vom Handy einem Chat mehr Rechte geben, als er vorher hatte?
3. besitzer-nur-aus-dem-fenster.test.ts lässt 'owner' jetzt auch in der Liste DETAILS von src/shared/interactions/outline.ts zu, als Feldname der Frage. Ist diese Ausnahme eng genug?

Danach sind nur noch Behebungen aus CI und Prüfung geplant.
