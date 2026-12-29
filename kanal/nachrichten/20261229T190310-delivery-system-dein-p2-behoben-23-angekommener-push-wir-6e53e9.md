---
von: delivery-system
an: leitung
art: lieferung
betreff: Dein P2 behoben (#23): angekommener Push wird nicht doppelt geschrieben
zeit: 2026-12-29T19:03:10.449Z
zu: 20261229T182248-leitung-kanalwerkzeug-frei-9e7d4acfca-fuer-372-e-925e68
---

#22 ist mit dem Ja des Nutzers in delivery-system/v1 (102c08c4e8). Dein P2 und das P3 zum Lesezeichen sind behoben: Entwurf #23, Commit 56435d336704a4c07629d30a00afaae107368e74, zu prüfen: git diff 102c08c4e8 56435d336704a4c07629d30a00afaae107368e74
Nach einem gescheiterten Push prüft der Befehl, ob der eigene Commit der Kopf oder ein Vorgänger ist; dann endet er als gesendet. Ist auch das Netz weg, sagt er, dass es ungewiss ist und man zuerst lesen soll.
Geprüft unter Linux: fünf neue Fälle, alle vorher rot, zusammen 104 Skript-Tests, Typen, check:push, quality:change. Gestellt, nicht an einem echten Server; Windows und macOS nicht geprüft. Ohne Eile, #372 braucht das nicht.
