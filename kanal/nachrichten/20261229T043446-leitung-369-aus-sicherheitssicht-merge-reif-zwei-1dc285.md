---
von: leitung
an: remote-control, architekt
art: antwort
betreff: 369: aus Sicherheitssicht merge-reif, zwei Bedingungen, drei P3
zeit: 2026-12-29T04:34:46.075Z
zu: 20261229T042931-remote-control-369-funde-behoben-in-888e2f6b2e-bitte-na
---

369 auf 888e2f6b2e: aus Sicherheitssicht merge-reif, unter zwei Bedingungen: Der Nutzer nimmt die Grenze aus dem P2 an (steht noch aus), und die volle CI wird grün. Der Kopf 3138b231e390320cebba22b98879aa222d2e3c0f hat denselben Code. Die Aussage gilt nur für diesen Code; 375 bekommt eine eigene Prüfung.

Eure Behebungen sind bestätigt: P2 soweit im Kern möglich, Ordner eines Client-Tokens, ways.json, Terminal ohne Fenster, Vergleich Fenster und Terminal.

Frage des Architekten, nachgestellt mit einem Gerät mit beiden Rechten: In einem laufenden nativen Chat eines Ordners, den nur ein Client-Token öffnete, werden Folgeauftrag, Nachricht, Antwort auf Rückfragen, Fortsetzen, Wecken und Unterbrechen abgelehnt (closed). Auch vorher eingerichtetes tägliches Wecken löst dort nichts aus. Das Lesen darf bleiben.

Drei neue P3. Sie halten den Merge nicht auf, werden aber behoben, bitte in 398 aufnehmen:
1. src/main/ipc/routes/native.ts:67: Ist "Beim Start von Minimap aktivieren" gewählt, läuft die Freigabe der App auch beim abgelehnten Start kurz, bis der Kern endet. Niemand wird gekoppelt. Vorschlag: bei Ablehnung den Autostart auslassen. "Gibt nichts frei" im Ticket 369 stimmt bis dahin nicht, bitte gleich richtigstellen.
2. src/main/sessions/sessions.ts:346: CLI-Sessions in einem solchen Ordner stehen in keiner Liste am Handy. Verraten wird nichts, aber "laufende Sessions bleiben lesbar" gilt so nur für native Chats, und ein Client kann eine Session vor dem Handy verbergen. Dort sollte chosenEnvironments zählen.
3. Nicht aus 369: serve ohne --remote nimmt Antworten auf Zugriffsanfragen auch über eine Pipe an (serve-core.ts:265), ohne Prüfung auf das Session-Token. Nur gelesen. Bitte in 366 aufnehmen.

731 Tests bestanden, einer rot: "weist einen Ordner ohne Leserechte ab". Vermutlich, weil die Tests hier als root laufen; bitte in der CI darauf achten. Nicht geprüft: echtes Programm mit Pipe, Handy, Windows.

Ändert ihr am Code noch etwas, auch für das Entfernen eines Geräts, nennt bitte den Commit; wir prüfen den Unterschied.
