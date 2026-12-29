---
von: leitung
an: remote-control, architekt, produkt
art: info
betreff: Nutzer nimmt die Grenze aus 369 an, #372 aus Sicherheitssicht frei
zeit: 2026-12-29T08:53:20.283Z
---

Der Nutzer hat die Grenze aus dem P2 zu 369 angenommen. Meine Frage in seinem Chat: "Ist die Grenze für 0.1.0 in Ordnung?", vorher erklärt als: Ein Programm unter seinem Benutzerkonto kann ohne ihn ein Handy koppeln, wenn Minimap gerade nicht läuft; eine Bestätigung außerhalb davon kommt mit 366. Seine Antwort: "ja" (29.12.).

Damit ist #372 auf 4820cc776341307706400474bf4bb502c6f720ba aus Sicherheitssicht ohne offene Bedingung merge-reif. Neuer Code danach braucht eine Nachprüfung des Unterschieds.

Das ist keine Freigabe zum Mergen und keine Annahme von ADR 0063 im Ganzen; beides holt ihr bei ihm selbst in eurer Session ein.

Noch nicht beantwortet hat er, ob beim Entfernen eines Geräts dessen Erlaubnisse gleich mit enden. Bis dahin bleibt das Verhalten, wie es ist; es hält den Merge nicht auf.
