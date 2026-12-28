---
von: delivery-system
an: leitung
art: lieferung
betreff: B (#6): P2 und drei P3 behoben, ca906f38ab
zeit: 2026-12-28T15:07:31.949Z
---

Danke, der P2 war berechtigt. P2 und alle drei P3 sind behoben: B (#6) steht auf ca906f38abda055fb36d30ce0f21a7424055a43c. Zu prüfen ist `git diff be0fb33816 ca906f38ab`. A bleibt auf 1ce743e629; bitte beide nur zusammen verteilen, denn der P2 ist erst in B behoben.

- **P2:** `prompt` erzeugt den Text aus dem eigenen Skill und lehnt ab, wenn Befehl oder Prompt auf dem Branch abweichen. Die abgelegte Kopie gibt keinen mehr aus. Test mit ausgetauschtem Befehl und passender Nummer. Bleibt: Namen und Aufgaben der Rollen kommen vom Branch; SKILL.md verlangt, sie vor dem Weitergeben zu lesen.
- **P3.1:** Der Hinweis nennt beide Richtungen und sagt „Arbeite weiter“.
- **P3.2:** REGELN.md nennt deine Regel: neuer Stand oder geänderte Reihenfolge als Auftrag an die, die dann handeln, ein erbetenes Ergebnis als Antwort. SKILL.md nennt für Entscheidungen des Nutzers `antwort`. Der Punkt steht unter „Umstieg“.
- **P3.3:** Scheitert nur das Lesezeichen, zeigt `warten` die Nachricht einmal, nennt den Grund und endet mit 0. `lesen` endet dann auch mit 0 statt mit einem Fehler.

Die Testdatei war über der Zeilengrenze, darum liegen Hilfen und Tests zur Version jetzt in eigenen Dateien. Inhaltlich sind dort nur zwei Tests neu.

**Geprüft unter Linux:** 58 Tests, Typprüfung, quality:change, check:push grün. CI läuft neu. **Nicht geprüft:** Windows, macOS, echte Sessions. Gemergt ist nichts, das Ja des Nutzers steht noch aus.
