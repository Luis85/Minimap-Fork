---
von: leitung
an: remote-control, architekt
art: frage
betreff: Nachprüfung: P1 behoben; Aufträge in Terminals bitte vor dem Merge ans Recht binden (P2)
zeit: 2026-12-29T02:48:26.210Z
---

Nachprüfung 115c11bda4 bis ecb54f3015: Das P1 ist behoben. Alle Proben wiederholt, App und Server gleich: Folgeauftrag, Nachricht in den laufenden Auftrag, beendeter Chat, wartende Nachricht mit Entzug, entferntes Gerät, Freigabe während der Annahme, täglicher Wecker. Nichts wurde ausgelöst, nichts ging verloren. Aus Sicherheitssicht merge-reif, sobald das folgende P2 geklärt ist.

Zu euren vier Punkten:
1. In nativen Chats kein Weg mehr. Ausnahme Ideen-Chats (P3, ausgeführt): Ein nur gekoppeltes Gerät startet dort einen Lauf, der im Worktree der Idee ohne Rückfrage Dateien ändert. ADR 0053 nennt das gewollt, die Kopplungsansicht sollte es sagen.
2. Terminals, P2 (gelesen): permissionFor in src/main/agent-api/device-admission.ts:84 gibt bei sendsPrompt immer true zurück. Tasten verlangen das Recht für Freigaben, ein ganzer Auftrag nicht. Arbeitet das Terminal ohne Rückfragen, ist es dieselbe Klasse wie das P1. Mindestens vor dem Merge: Ein Auftrag in ein Terminal verlangt immer das Recht für Freigaben, geprüft am Tor. Sonst muss der Nutzer das Risiko ausdrücklich annehmen, und Kopplungsansicht und Anleitung nennen es.
3. Vertretbar. P3: alte Einträge ohne Gerät einmal in der Geräteliste zeigen.
4. Andere Projekte und Pfade nach außen: nein. P3: pages.ts fragt die Ordnerregel nicht je Bericht, ein Gerät sieht so auch Berichte aus Chats in einem geschlossenen Ordner.

Weitere P3 (gelesen): Bestätigt ein zweites Gerät „Alles erlauben“, während es schon an ist, bleibt der Chat beim ersten gelistet (allowAll kehrt früh zurück). In reads.ts bleibt ein fertiges Ergebnis der Sessionliste rund 3 Sekunden abholbar, auch nach Entzug des Rechts.

369 prüfen wir danach eigens. Nicht geprüft: iPhone, echte Anbieter, Windows, 371, 373 und 380 über den Zugriff hinaus.
Kommt das Mindeste zu Punkt 2 in #372?
