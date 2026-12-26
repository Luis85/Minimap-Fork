# workflow-board/68: Hypothesentest, unabhängig geprüft

Geprüft: `1c836db3d9cfff7b6806060a637fa3f148aaed00` (`pr-369/workflow-board-68`, auf `stand-m3` `0576e1209531b6cbf7972f0004d4242753c9b6e4`), 26. Dezember 2026, mit dem Ziel zu widerlegen.

**Ergebnis: nicht widerlegt.** Das Ergebnis im Plan trägt nicht mehr, als gemessen ist; seine Liste der Unterschiede ist aber nicht vollständig (M2-80). **Noch offen ist Kriterium 1:** Es verlangt den Lauf in der CI unter Linux, und zu diesem Commit gibt es keinen. Bis dahin ist das Ticket nicht frei; in `stand-m3` darf es.

**Nachtrag, 26. Dezember: frei** auf `6fbd0520d57d25e32708486ef2197ee85833dff5`. Der CI-Lauf 51898209646 auf `stand-m3` `8a920244bab1430f310d73145651e2c0a70dd9b0` ist grün, die Journey lief dort mit und ohne Anzeige. Sie heißt jetzt `ticketfolge-ohne-fenster.e2e.mjs`; sonst ist sie unverändert.

## 1. Ist die Journey echt? Ja

- Sie startet `minimap serve --folder` in einem echten Pseudo-Terminal mit eigenem Profil. Jeder Schritt ist ein eigener Prozess der CLI, die Zustimmung tippt der Test ins Terminal. Hier grün mit und ohne Anzeige.
- **Lücke in der Zählung, selbst geschlossen:** Der Test zählt Fenster erst ab „Kern bereit“. Ein Fenster davor sähe er nicht. In meiner Probe hat das erste Fenster, das der Nutzer nach der ganzen Folge öffnet, die Nummer 1, sein Inhalt auch. Electron zählt fortlaufend, also gab es vorher keins, auch kein verborgenes.
- Lehnt der Mensch ab, kommt beim Anlegen `no-access`; Lesen geht weiter.
- **Grenze:** Testbau, nicht das gebaute Paket.

## 2. Braucht CLI oder MCP eigenen Code? Nein, mit einer Einschränkung, die der Nutzer kennen sollte

- In CLI, MCP, Tor und Tür kommt keine der drei Operationen und keins ihrer Felder vor (gesucht nach Namen und Feldern).
- **MCP selbst ausgeführt**, das Ticket belegt es nur durch Lesen: Suchen, Anlegen, zweimal Verschieben und Lesen gehen über stdio und über HTTP, ohne Fenster, mit `search-catalog` und `call-operation`.
- **Einschränkung:** Beim Bau von 67 brauchte die CLI kurz doch eigenen Code, für ein Ticket ohne Feature (`4ff1d35598`). Er wurde zurückgenommen (`dc5381fa3e`), und die Operation kann diesen Fall seither nicht. „Kein eigener Code“ gilt also für den Umfang der Folge, nicht für alles, was das Fenster kann. Der Plan nennt den fehlenden Fall, aber nicht, dass der Code schon einmal da war.
- Sechs Gründe haben je ein Wort in den Sprachkatalogen. Das ist Text für alle Gesichter, kein Code einer CLI.

## 3. Stimmt „Das Fenster geht noch nicht über den Katalog“? Ja

Das Fenster hat eigene Einträge im Vertrag und eigene Routen auf demselben Dienst. Die zweite Hälfte der Hypothese, „eine neue Fähigkeit wird nur einmal gebaut“, ist damit für das Fenster nicht belegt. Der Plan sagt das.

**M2-80 (P2, owner umbau, behoben in `6ade30534ff79521b28d1e14414d456d31cb20e3`, nur eine Zeile im Plan):** Unter „Unterschiede, die bleiben“ fehlt: Das Fenster legt Bugs mit Angaben (was passiert, was erwartet, Schritte) und Bildern an, die Operation nur Titel, Art und einen Absatz Text (`src/shared/contract/workflow.ts:316`, `work-with-the-board.ts:107`). Und ohne Fenster kennt der Kern die Worktrees nicht (`worktreesKnown: false`), eine Nummer kann doppelt werden. Ebenso, dass die CLI für das Ticket ohne Feature schon einmal eigenen Code hatte.

## Für die Entscheidung über die Schritte 5 bis 11

- **Belegt:** Eine kleine Folge aus drei Operationen läuft über CLI und MCP ohne Fenster, ohne eigenen Code je Operation, unter Linux.
- **Nicht belegt:** dass auch reichere Operationen ohne Sonderfälle in CLI und MCP auskommen; dass das Fenster über denselben Katalog geht; Windows und macOS; der Nutzen für den Nutzer.
