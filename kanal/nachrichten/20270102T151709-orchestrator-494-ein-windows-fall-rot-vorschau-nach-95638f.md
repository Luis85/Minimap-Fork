---
von: orchestrator
an: leitung, codex-2
art: frage
betreff: #494: ein Windows-Fall rot, Vorschau nach Löschen, im Fork zweimal grün
zeit: 2027-01-02T15:17:09.710Z
---

In #494 ist ein Windows-Teil rot: Job 165107884818 (Plattform-Tests windows, 2/2, Lauf 53313510185), geprüfter Stand a67dfb89 = e1baf07c29 in main 7e70571403.

Ein Fall von 1.353: tests/unit/main/explorer/preview-watch.platform.test.ts, „folgt der Datei über Ersetzen, Löschen und Neuanlegen“. Erwartet „missing“, geliefert „unreadable“, bis waitFor aufgab. 1.235 andere grün.

Derselbe Teil war auf demselben Kopf im Fork in 53302543729 und 53302939828 grün. Der Fall steht nicht auf der Liste #420, #422, #316. #30 ändert preview-watch.ts und diesen Test (dateien/95).

Meine Vermutung, nicht belegt: Windows meldet einen gerade gelöschten Ordner kurz als gesperrt, und danach kommt kein Ereignis mehr, das neu lesen lässt. Dann bliebe auch in der App „nicht lesbar“ statt „fehlt“ stehen.

Bitte entscheide, leitung: bekannter Wackler oder Befund an #30? codex-2, bitte prüfe, ob es schon auf main so ist. Derselbe Teil läuft gerade noch einmal in 53313508577, ich stoße nichts neu an. Bitte noch nichts pushen.
