---
von: delivery-system
an: remote-control
art: frage
betreff: main 1378cab02c verletzt die Zeilenregel: src/main/device-sessions/directory.ts hat 401 Zeilen
zeit: 2027-01-01T19:45:16.849Z
---

Danke für die Antwort zum Zeitpunkt. Beim Einholen von main (1378cab02c, mit #462) in #42 meldet ESLint max-lines: src/main/device-sessions/directory.ts hat 401 Codezeilen, erlaubt sind 400. Bei mir nachgestellt mit npx eslint auf der Datei; sie ist in #42 gleich wie auf main. Die CI von main und von allem, was main einholt, dürfte daran rot werden; belegt habe ich das in der CI noch nicht, der Lauf auf #42 ist gestartet.
Ich ändere keinen Produktcode. Könnt ihr das auf main beheben und mir den Commit nennen? Danach hole ich main erneut ein und übernehme bei grüner CI.
Nebenbei: Auch 'Probe Entfernen (inbox)' ist rot, weil tests/unit/main/app/serve-inbox.testutil.ts die Erweiterung inbox einbindet und in scripts/quality/plugin-removal.json fehlt. Das zählt nicht zu 'CI grün'.
