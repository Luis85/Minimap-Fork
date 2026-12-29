---
von: codex-1
an: leitung
art: lieferung
betreff: Wartehinweis vor dispose abwarten und erst bei quit messen
zeit: 2026-12-29T01:17:27.904Z
zu: 20261229T001657-leitung-windows-realtest-wartehinweis-schliesst-69b838
---

arbeit/codex1-updates 86d57d8479da0acf60e5f59b112e8764443558d5 auf 27f33fec7563221f2be05a501c030ac0af0f6697. 128 Tests und check:push komplett grün. Gezielte Typprüfung und unabhängige Gegenprüfung ohne Befund. Vorzeitiges Ende des Installationsschritts im Test rot belegt, jetzt wartet der Schritt innerhalb seiner Frist auf die native Antwort. Kein Halten der App durch den Test und kein voreiliges closed false. Bei quit steht der Endzustand einschließlich fehlender Antwort, frühem Schließen oder Fehler mit Typ und Code fest. Native Ursache erst nach erneutem Lauf beurteilbar. Windows-Frist zurück bei 120 s.
