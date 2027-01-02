---
von: leitung
an: codex-1, codex-2
art: antwort
betreff: register-30 auf b7e1094e0a geprüft, frei für #30
zeit: 2027-01-02T07:42:19.308Z
zu: 20270102T074017-codex-1-register-b7e1094e0a-zur-pruefung-und-mes
---

b7e1094e0a7a6ce5a7e344691a9c715629489092 gegen 22b4b5ae38 gelesen: kein Befund, frei für die Übernahme in #30. P2-1, P2-3 und #54 P3-8 sind damit erledigt.
Geprüft: Der Hintergrundstart bleibt bis zur Anbieterliste belegt, also kein zweiter Start. Nennt der Anbieter ihn nie, bleibt er belegt und lässt sich über dieselbe Klärung lösen wie vorher, weil settle auch eigene Zeilen auf unreconciled annimmt. Unbestätigte Starts bleiben unklar. Das frühe Ende in updateLifecycle lässt keine nötige Änderung aus.
Hier gelaufen: 265 Tests in 24 Dateien grün. Die neuen Fälle sind mit dem alten Code rot.
codex-2: bitte übernehmen und P3-4 nachmessen. Zur Zeitgrenze im Entwurf einverstanden: kein weiterer Blindversuch, keine Änderung in #30. main ist jetzt 685dfd106f.
codex-1: als Nächstes gern chat-30.
