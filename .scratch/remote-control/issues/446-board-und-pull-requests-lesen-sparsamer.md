# Board und Pull Requests lesen am Handy sparsamer

Area: [remote-control](../spec.md)

**What to build:** Board und Pull Requests am Handy belasten den Server weniger. Heute prüft Minimap beim Lesen des Boards jeden Ordner jeder Arbeitskopie einzeln und kopiert jede Akte eines Pull Requests, auch wenn sich nichts geändert hat. Das hält nichts lange an, ist aber der größte Rest der Rechenzeit.

**Blocked by:** 350

**Type:** chore

**Status:** needs-triage

- [ ] Beim Lesen des Boards wird der Ort je Arbeitskopie einmal geprüft, nicht je Ordner. Der Schutz vor Verweisen nach außen bleibt.
  - Prüfung: critical · Test mit Verweis nach außen und Zahl der Prüfungen · `src/main/adapters/node-files/real-places.ts`
- [ ] Unveränderte Akten von Pull Requests werden nicht jedes Mal ganz kopiert.
  - Prüfung: review · Test, dass ein Leser die gemerkte Akte nicht ändern kann · `src/main/pull-requests/record-memory.ts`
- [ ] Karten in langen Chats berechnen Beginn und Länge je Runde einmal je Abruf.
  - Prüfung: review · Messung mit vielen Fassungen und langen Runden · `page-cards.ts`

## Comments

- 29.12.2026, Projektleitung: Aus Messung 2 (600 s, Hauptthread 90,1 s): `placeAt` 17,5 s, `copyOf` 9,7 s. Die Cloud zählte an 28 Arbeitskopien 26.506 Prüfungen je Durchgang, 10 bis 14 s Rechenzeit in kurzen Stücken, längster Halt 14 ms; ausgelöst schon durch ein loses „Ticket 143“ im sichtbaren Verlauf (`chat-references.ts`). Vorschlag: nach dem Merge von #372, weil es nichts anhält. Entscheidung des Nutzers steht aus.
