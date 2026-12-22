# 50: Gescheiterte Aufträge bleiben ohne Aktion in „Braucht dich“

**What to build:** Ein koordinierter Auftrag, der gescheitert ist, steht dauerhaft in „Braucht dich“, ohne dass die Oberfläche eine Aktion anbietet. Auch „Als gescheitert abschließen“ führt dorthin.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

Ein koordinierter Auftrag, der gescheitert ist, steht dauerhaft in „Braucht dich“, ohne dass die Oberfläche eine Aktion anbietet. Auch „Als gescheitert abschließen“ führt dorthin.

## Abnahmekriterien

- [ ] Ein gescheiterter Auftrag lässt sich erledigen, erneut beauftragen oder neu zuweisen und verlässt danach „Braucht dich“.
- [ ] Erneut beauftragen legt genau einen neuen Auftrag an. Der gescheiterte Anspruch startet nie wieder, auch nicht bei wiederholtem Aufruf.
- [ ] Ein bestätigtes Ende eines unklaren Auftrags zählt nicht noch einmal und lässt sich nachträglich abschließen.
- [ ] Die Zustellung an der Nachricht führt mit „Klären“ zur Entscheidung, auch bei einfachen Nachrichten, die in der Auftragsliste fehlen.
- [ ] Ein unklarer Auftrag lässt sich auch in einem archivierten Chat klären.
- [ ] Tests stellen den Fehler nach und bestehen nach der Behebung.

## Comments

- 2026-12-22 · Aus der Review der Inbox und dem Abgleich mit [Landline](https://github.com/darkshadoww/landline) (nur dessen Dokumentation ausgewertet, nicht der Code).
