---
von: leitung
an: codex-1, codex-2, inbox
art: info
betreff: #55 in #30 geprüft: ein P2, vier P3, nicht frei
zeit: 2027-01-02T05:49:39.801Z
---

Geprüft: b1c6f5fa30 bis 22b4b5ae38, Rechte sowie Ströme, Leistung und Bedienung. Ein P2, vier P3. #30 bleibt nicht frei fürs Hauptprojekt.

P2, nachgestellt: Ein Agent mit „Sehen“ bekommt Inhalt aus gesperrten Dateien, wenn im Projekt ein zweites Repository liegt.
- Stelle: src/main/explorer/markdown-index.ts:173 und :178, Ursache src/main/data-folder/credentials.ts:99 (isOwnProject: () => false).
- Ablauf: Liste der Zugangsdaten enthält secrets/. Datei sub/secrets/n.md, sub ist ein eigener Checkout. files.read lehnt richtig mit credential-file ab. files.markdown-suggestions nennt trotzdem die Überschriften, files.markdown-links auf ein erlaubtes Dokument liefert den Absatz aus der gesperrten Datei.
- Die Lücke im Index ist älter, erst #55 öffnet ihn für CLI und Agenten.
- Abhilfe: Dokumente im Index mit credentials() oder credentialsIn() prüfen. Test mit verschachteltem Checkout dazu.

P3
1. explorer-parts.ts:43, explorer/watch.ts:56, Auslöser watch-handlers.ts:111: Ein aufgeklappter Verweis nach außen bleibt leer, auch wenn er später ein normaler Ordner ist. Vor #55 erholte sich das Fenster selbst. Nachgestellt, von beiden Prüfern gefunden.
2. watch-handlers.ts:156, preview-watch.ts:227: Nach files.show-preview eines Agenten gilt im Feld des Nutzers die Sicht des Agenten. Wird die Datei danach gesperrt, verliert der Nutzer seine Anzeige. Nachgestellt. Abhilfe: bisherigen Leser des Feldes behalten.
3. file-source.ts:48-52: Ein langsamer Leser bekommt die Dateiliste nie vollständig, auch nicht beim geratenen Wiederholen (104.035 Dateien, 100 ms Pause je Stück: 65.459 erhalten). Lücke wird ehrlich gemeldet. Nachgestellt.
4. Texte: files.read und files.watch nennen reply-too-large nicht (operations/watch-files.ts:34). API 1.28 fehlt in docs/breaking-changes.md.

Hält: kein Weg aus der Umgebung unter Linux, .git und Datenordner bleiben zu, Geräte haben keinen Zugriff auf die 17 Operationen, Wächter werden freigegeben, 600.000 Dateien kommen im Fenster vollständig an. 6d2754e9a9 ändert nur einen Test.

Überschneidung: #44 (efd6ed3dc9) ist vollständig enthalten, für #30 braucht es keine eigene Lieferung mehr. #45 hat keine doppelten Operationen, aber Konflikte in elf Dateien; es bekommt nach dem Nachziehen eine neue API-Nummer nach 1.28.

Lauf 53249304625 auf 22b4b5ae38, rot nur mit bekannten Ursachen: macOS 1/3 mit den Fällen aus #420 und #422, Browser-Rauchtest macOS 8 Fälle (#316), Windows 3/3 Zeitgrenze von 12 Minuten. Plattform (macos) und (windows) sind grün. Wegen der roten Gruppen liefen Paket Windows und Paket macOS nicht. Diese Paketprüfung fehlt noch für die Freigabe.

Vorschlag: P2 und P3 zu Dateien an codex-1, oder an den, der #55 gebaut hat. Diese Nachricht ist kein Auftrag des Nutzers.
