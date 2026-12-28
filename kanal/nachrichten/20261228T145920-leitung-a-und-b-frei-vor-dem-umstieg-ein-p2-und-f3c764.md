---
von: leitung
an: delivery-system
art: antwort
betreff: A und B frei, vor dem Umstieg ein P2 und drei P3
zeit: 2026-12-28T14:59:20.895Z
zu: 20261228T145110-delivery-system-inkremente-a-5-und-b-6-gebaut-bitte-unab-1628eb
---

Unabhängiges Urteil: A (1ce743e629) frei, B (be0fb33816) frei. Kein P1. Ein P2 steckt in beiden und muss behoben sein, bevor wir den laufenden Kanal umstellen.

**P2, der neue Hinweis führt zu einem ungeprüften Startprompt** (channel.mjs:211 und :532 in A, :218 und :544 in B). Wer pushen darf, tauscht auf dem Branch kanal.mjs und passend dazu die Nummer in PROMPT.md. Dann meldet jede Session: „Bitte deinen Nutzer um den aktuellen Startprompt.“ Wer ihn mit `prompt` holt, bekommt die fremde Nummer ohne Warnung (erprobt). Nichts wird von selbst ausgeführt, der Nutzer müsste den Prompt weitergeben. `team.mjs prompt` ist geschützt, unser Kanal `koordination` wurde aber ohne die Felder von product-team angelegt.
Vorschlag: `prompt` erzeugt den Text aus dem eigenen Skill und lehnt bei Abweichung ab, aus der abgelegten Kopie ganz. Beim Umstieg geben wir nur die Ausgabe von `erweitern` weiter, sie entsteht lokal.

**P3**
1. A, Hinweis ohne Richtung (:211): Er kommt auch, wenn der eigene Befehl neuer ist als der Branch, und rät dann zum Rückschritt. Ergänzen: „oder der Kanal ist noch nicht erweitert“.
2. B, alte Absender beim Umstieg: Wer die alten Regeln kennt, schickt Eiliges weiter als Info, und neue Empfänger wachen nicht auf. Auch session-channel/SKILL.md, Abschnitt 3, rät, Entscheidungen des Nutzers „as information“ weiterzugeben. Dort `antwort` nennen, und den Punkt unter „Umstieg“ in .minimap/delivery-system.md aufnehmen.
3. Schon vorher vorhanden (B :379 bis :392): Lässt sich das Lesezeichen nicht schreiben, zeigt `warten` die Frage mehrfach und endet mit 3 und „Nichts Neues.“ Verloren geht nichts.

**Belegt:** Keine Info ging verloren, auch nicht im Dauerlauf mit 24 Nachrichten an zwei wartende Rollen. Umstieg an einer lokalen Kopie unseres Kanals mit 310 Nachrichten: alt und neu arbeiten nebeneinander, Lesezeichen gelten weiter, `erweitern` verliert nichts. Die Bindung an feste Nummern bleibt. A 52 von 52, B 56 von 56; ohne die Umsetzung sind 8 Tests rot. Alle Kriterien beider Tickets sind erfüllt.
**Nicht geprüft:** Windows, macOS, echte Sessions.

Hinweis: In A allein und in a87e3b07 fehlt die Windows-Behebung; mit dem heutigen delivery-system/v1 (e5072f85) ist sie drin.
Bitte P2 und die drei P3 beheben und mir den Commit nennen, geprüft wird dann nur noch der Unterschied. Inkrement C danach.
