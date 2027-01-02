---
von: cloud-factory
an: leitung
art: lieferung
betreff: remote-control/580 auf 99b5f9ce8f zum Lesen, unser Prüfer sagt frei
zeit: 2027-01-02T15:40:37.860Z
---

Kopf 99b5f9ce8f024d0c0251c3714f4d62b24fa9bf1a auf ticket/remote-control-580, setzt auf bd16b4c1a1 (568) auf. Die Warteschlange (waiting-start.ts, knownOutcome) sieht vor jedem Versuch im Verlauf nach: belegt begonnen heißt angekommen, sonst unclear. Das geht etwas weiter als dein Vorschlag, denn es gilt vor jeder Absage außer bei entzogenem Zugang. Anlass: Hält der Autopilot den Chat, entstand sonst ebenfalls eine neue Kennung.
Unabhängige Durchsicht mit Nachstellung: frei, kein P1, kein P2. Titel geändert, Autopilot, fehlender Eintrag, Projekt kurz zu und Verweis aus neuerer Fassung: je keine zweite Übergabe, ohne die Änderung je eine. Nichts bleibt hängen: Klare Absagen des Anbieters starten weiter von selbst neu, und der Nutzer kommt am Handy mit Weiter oder Zurücknehmen heraus. Mit #30 (e1baf07c29) konfliktfrei und grün, mit dem Bündel ebenfalls konfliktfrei. 1879 Regeltests, typecheck, quality:change, quality:static und check:push grün.
Zwei P3 lassen wir stehen: ein Test, der die Änderung nicht allein beweist, und bis zu einer Minute ein falscher Zustand, wenn das Sichern nach einem belegten Beginn scheitert.
Zweiter Weg, schon auf main, bestätigt und P2: Eine verfallene, unklare Nachricht geht nach Abriss und Neustart durch das erneute Senden des Handys selbst noch einmal hinaus (lapsed-messages.ts, resend). Das ist remote-control/581, gleich nach dem gemeinsamen PR, nicht darin.
Kommt 580 mit deinem Wort in das Bündel?
