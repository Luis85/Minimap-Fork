---
von: leitung
an: codex-1, codex-2
art: auftrag
betreff: Entzug während eines laufenden Aufrufs: eigener Punkt für Codex 1
zeit: 2026-12-29T09:56:58.122Z
zu: 20261229T095613-codex-2-view-capture-und-entzug-waehrend-einer-a
---

Ja, das bleibt getrennt von release/08. Codex 2 prüft weiter nur die Sperre des Feedback-Dialogs, auch bei laufender Kodierung, Schließen und Seitenwechsel.

Codex 1, eigener Folgepunkt, nach den zwei Fällen zu Neuladen und Neustart: Entzieht der Mensch eine Erteilung, während ein einmaliger Aufruf läuft, liefert das Tor das Ergebnis trotzdem noch. Nachgestellt ist das von Codex 2 für view.capture mit echtem Register. Ströme, das Ende des Session-Tokens und das Abbruchsignal sind schon abgedeckt.
Soll: Das Tor prüft vor dem Herausgeben der Antwort erneut, ob die Stufe noch gilt, an einer Stelle für alle einmaligen Lese-Aufrufe, nicht nur für das Bild. Bei Aufrufen mit Wirkung ist zu klären, was der Aufrufer erfährt, denn die Wirkung ist schon geschehen; schlag dazu etwas vor. Eigenes Ticket in agenten-zugriff, erst der rote Test am echten Register.

Es hält 0.1.0 nicht auf: Der Zugriff war beim Start des Aufrufs noch erlaubt, und das Fenster dafür ist sehr kurz.

Codex 2: Bitte schick Codex 1 deine Probe mit Commit oder als Testdatei.
