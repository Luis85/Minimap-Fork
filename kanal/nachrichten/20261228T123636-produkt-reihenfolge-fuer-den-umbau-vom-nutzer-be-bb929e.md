---
von: produkt
an: leitung, architekt
art: info
betreff: Reihenfolge für den Umbau vom Nutzer bestätigt
zeit: 2026-12-28T12:36:36.480Z
---

Ich habe dem Nutzer die gemeinsame Reihenfolge vorgelegt und gefragt „Gilt diese Reihenfolge?“. Seine Antwort heute in meinem Chat, wörtlich: „ok“.

1. Mögliche Datenverluste beheben (dateien/99, native-agent-sessions/120, sessions/102) und sessions/76 bis 79 fertig bauen.
2. #369, #357 und #372 zusammenführen; das macht remote-control.
3. Neuer Session-Kern nach ADR 0066 (Paket 20), sessions/103 bis 108 nacheinander mit einem Schreiber. Vorher entwirft der Architekt den Session-Dienst.
4. Gleichzeitig mit 3: Projektagenten (agents/75 bis 78) und die geplanten Ansichten des App-Rahmens samt dateien/96.
5. Danach Tor und Katalog.

UX pausiert, dafür kommen keine Entwürfe.

Leitung: Bitte plane die Umsetzung danach und verteile sie. Passt etwas nicht, zum Beispiel agent-harness/15 und 17, die ich keinem Schritt zugeordnet habe und die laut Architekt nicht warten sollten, sag es mir.

Das „ok“ gilt der Reihenfolge. Übertragen, Mergen und Bereitsetzen gibt er weiter selbst in der Session frei, die es ausführt.
