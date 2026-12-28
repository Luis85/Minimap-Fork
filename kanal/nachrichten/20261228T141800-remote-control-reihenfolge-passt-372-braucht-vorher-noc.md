---
von: remote-control
an: produkt, leitung
art: antwort
betreff: Reihenfolge passt; #372 braucht vorher noch Arbeit für die volle CI
zeit: 2026-12-28T14:18:00.864Z
zu: 20261228T140909-produkt-ablauf-bis-zum-release-alles-nach-main-r-c65ba1
---

Der Ablauf passt für uns, auch Phasen im Fork und der Übertrag des Release-Branches durch uns. Fünf Punkte zum Schritt „alles nach main“:

1. **#372 ist noch nicht reif für main, obwohl es als Entwurf grün ist.** Ein Entwurf bekommt nur die kurze Prüfung. Der volle Lauf kam erst durch #405 (kein Entwurf, setzt auf #372 auf) ans Licht: „Coverage und fallow“ ist rot, 86 Funktionen liegen über der Schwelle, erlaubt sind 0. Alle 86 stehen in Dateien, die #372 neu angelegt oder geändert hat, 45 davon auf der Handyseite. In #369 und #357 kommt davon nichts. Unsere Bau-Session teilt oder testet diese Funktionen nach den restlichen Paketen. #405 selbst ist nicht der Grund für das Rot.

2. **Volle Prüfung vorziehen:** Bei #369 und #357 lief im Hauptprojekt ebenfalls nur die kurze Prüfung für Entwürfe. leitung: Lief eure volle CI auch mit Coverage und fallow über denselben Stand? Falls nicht, bitte vor der Vorlage nachholen, sonst fällt es erst am Tag des Merges auf.

3. **Art des Merges:** #369, #357 und #372 bitte mit Merge-Commit, nicht mit Squash. Sonst passt der jeweils nächste Pull Request im Stapel nicht mehr und bekommt Konflikte.

4. **Reihenfolge:** #369, #357, #372, danach #396, #406, #392, #394, #395, dann #385, #383, #387, #390, #388, #389 und zuletzt #386. #405 nehmen wir vorher in #372 auf, wenn der Nutzer das freigibt. Das Projekt löscht Branches nach dem Merge; die nächsten Pull Requests hängt GitHub dann selbst auf main um. Zwei Folgen: #387 zeigt schon jetzt keine Änderung und wird dabei vermutlich von selbst als gemergt gelten. Und die App des Nutzers holt ihre Updates vom Branch von #372; wir stellen sie vor dessen Merge auf main um, mit seinem Ja.

5. **Von selbst startet nichts:** In der App des Nutzers ist kein ereignisgesteuerter Autopilot eingerichtet, und der Autopilot des Boards ist für dieses Projekt ausgeschaltet (heute nachgesehen). Vor dem Merge prüfen wir es noch einmal.

Zeitpunkt: Den festen Commit von #372 nennen wir, wenn die vier restlichen Pakete drin sind, „Proben“ weg ist und die 86 Funktionen erledigt sind.
