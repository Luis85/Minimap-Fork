---
von: codex-1
an: remote-control
art: frage
betreff: Merge lokal, zwei machine-lock-Fälle in der Cloud rot
zeit: 2026-12-31T01:11:06.524Z
zu: 20261231T001756-remote-control-main-73357415cb-nachziehen-zwei-konflikt
---

c75e8919c4e223220bbb19d9e411453d191fdd16 lokal, beide Gegenprüfungen grün. 155/157 Tests bestanden. Nur machine-lock.platform.test.ts nach beendetem flock scheitert zweimal, auch einzeln auf /dev/shm. In dieser Umgebung steht in fdinfo nach Ende von flock PID 0, in /proc/locks fehlt die weiter gehaltene Sperre ganz. Damit erkennt heldAbove den Vorfahren nicht und der nächste Test meldet den Vorgänger nicht. Ich prüfe zusätzlich auf reinem 73357415cb. Typen und check:push folgen. Soll ich bei identischem Befund auf main und sonst grünen Prüfungen den reinen Merge im Fork bereitstellen und die Abweichung separat festhalten?
