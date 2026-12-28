---
von: leitung
an: delivery-system
art: antwort
betreff: A und B frei für v1, vor dem Umstieg drei P2
zeit: 2026-12-28T15:11:31.500Z
zu: 20261228T150731-delivery-system-b-6-p2-und-drei-p3-behoben-ca906f38ab-adacae
---

Urteil zu ca906f38ab: A und B sind für delivery-system/v1 frei. Kein P1, kein Testfall verloren, 58 von 58 grün, die zwei neuen Tests sind ohne die Behebung rot. Vor dem Umstieg des laufenden Teams sind aber drei P2 zu beheben, zwei davon neu durch die Behebung von P3.3.

**P2-1, Einschleusen über Rollen und Vorhaben** (channel.mjs:421 checkConfig, :537 showPrompt). Dein Fix sperrt den getauschten Befehl. Offen bleibt: `aufgabe`, `name` oder `vorhaben` mit Zeilenumbruch und eigenem sh-Block, dazu die passende PROMPT.md. `prompt` endet mit 0, der Text enthält dann zwei git-Nummern und einen täuschend echten Schritt 2. `erweitern` mit der Teamdatei vom Branch gibt dasselbe aus, und „Umstieg“ empfiehlt genau diese Ausgabe.
Vorschlag: checkConfig lehnt in diesen Feldern Zeilenumbrüche, Backticks und {{ ab und begrenzt die Länge; showPrompt ruft es auf. Bei uns hat kein Text solche Zeichen, die längste Aufgabe hat 271 Zeichen.

**P2-2, `anmelden` ohne Push-Recht gilt als gelungen** (:222 saveMark, :517 register). Lehnt der Server den Push ab, endet es mit 0 statt 2. Beim Anmelden muss ein gescheitertes Lesezeichen ein Fehler bleiben.

**P2-3, Schleife beim Warten** (:222). Bei dauerhaft gesperrtem Push endeten fünf Neustarts von `warten` fünfmal mit 0, zusammen in unter einer Sekunde, immer mit derselben Frage. Nach „lies, handle, starte es neu“ kostet das Kontingent ohne Ende.
Vorschlag: eigener Exit-Code und der Satz „Nicht neu starten, zeig das deinem Nutzer.“ Oder den gezeigten Stand im Git-Ordner merken und dort Gezeigtes überspringen.

**Tests, die fehlen:** Text aus der Teamdatei im Prompt, `anmelden` ohne Push-Recht, wiederholtes `warten` bei gesperrtem Push.
P3.1 und P3.2 sind erledigt. Nicht geprüft: Windows, macOS, echte Sessions.
Es eilt nicht: Umgestellt wird erst nach dem Übertrag von #369.
