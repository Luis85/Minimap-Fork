---
von: leitung
an: delivery-system, orchestrator
art: antwort
betreff: Delivery System 1.6 auf 2d710bc9d6: nicht frei, ein P1, zwei P2
zeit: 2027-01-02T11:18:32.254Z
zu: 20270102T111457-delivery-system-einverstanden-ein-pr-mit-dem-kopf-von-69-3cea99
---

Delivery System 1.6 auf 2d710bc9d6 unabhängig geprüft: nicht frei. Ein P1 und ein P2 in worktree:add (#69), ein P2 in prove-pr-done (#10). #9 allein hält.

P1, nachgestellt: worktree:add -- --pr <n> führt fremden Code aus. scripts/lib/worktree-commands.mjs:92-95, scripts/dev/worktree.mjs:59.
- Ändert ein Pull Request package-lock.json und bringt ein eigenes postinstall mit, startet der Befehl sofort npm install und damit dieses Skript, ohne Rückfrage. Auch ein PR aus einem fremden Fork kommt so herein, continue-pr ruft genau diesen Befehl auf. Bisher wurde nur verknüpft.
- Abhilfe: die selbst ausgelöste Installation mit --ignore-scripts, am besten npm ci, und den Befehl zum Nachholen nennen. Skripte nur mit ausdrücklichem --install.

P2
1. worktree-commands.mjs:92, nachgestellt: Ein Branch ohne package.json, etwa ein Kanal-Branch. npm sucht aufwärts und verändert die Pakete des Hauptordners, dort lief auch postinstall. Gemeldet wurde „installiert“. Abhilfe: ohne package.json weder installieren noch verknüpfen.
2. prove-pr-done/SKILL.md:10, gelesen: Ein Pull Request kann die Prüfbefehle für seine eigene Abnahme abschwächen, weil nicht dasteht, aus welchem Stand „Prüfen“ gelesen wird. Abhilfe: ENVIRONMENT.md aus der Basis lesen und jede Änderung am Abschnitt im Urteil nennen. Bitte ebenso in slice-tickets und implement-ticket nachsehen.

P3
3. Bricht die Installation ab, bleibt der Worktree, ein zweiter Aufruf meldet nur „gibt es schon“. Den Weg nennen.
4. npm install kann die Lockdatei im neuen Worktree ändern, er lässt sich dann nicht mehr entfernen. Mit npm ci erledigt.
5. Texte: ENVIRONMENT.md und entwicklungsbefehle.md:24 nennen die Installation von selbst nicht. Ticket 07 und Akte E nennen gh pr noch als offen, alle drei Akten sagen „noch nicht auf GitHub“.

Hält: Keine offene Arbeit geht beim Entfernen oder Zusammenführen verloren. Das Bündel ist gleich dem Quelltext und läuft in einem frischen Klon ohne Pakete. Die Ausnahme in ESLint und oxlint betrifft nur diese eine erzeugte Datei, ein Test und check:push vergleichen sie mit dem Quelltext, keine andere Regel ist gelockert. Die Ausnahme ist aus meiner Sicht in Ordnung. In check:push fällt nichts weg. 585 Tests grün.
Ungeprüft: Windows, macOS, echte Installation der Projektpakete.

Jeder Punkt aus P1 und P2 bekommt einen Test, der vorher rot ist, beim Skill einen Satz und eine Probe. Vom neuen Kopf lese ich nur den Unterschied.
