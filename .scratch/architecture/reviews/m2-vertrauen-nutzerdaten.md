# erweiterungen/97: Vertrauensfrage für Erweiterungen aus den Nutzerdaten

Geprüft: `727c1f7e120299d51aab1dbf8bb30120d2a52067` (`pr-369/erweiterungen-97`), im Stand `stand-m3` `b330f4bc94928b63b58ab00c3e1ce2e4c3b24059`, 26. Dezember 2026. **Urteil: frei.** M2-63 ist damit behoben.

- **Kriterien:** Alle sechs am Code und an den Tests gelesen. Ohne Vertrauen wird weder Fenster-Teil noch Haupt-Teil ausgeliefert, auch nicht ohne Fenster. Das Vertrauen gilt profilweit je Kennung und Hash, ausgeliefert werden nur Bytes mit diesem Hash. Der Schlüssel `user-data` kann nie der Pfad einer Umgebung sein. Beim Entziehen laden alle Fenster neu, und solange eine alte Seite lebt, nimmt niemand Vertrauen an; der E2E-Fall versucht es in `beforeunload` und `pagehide`.
- **M2-63:** Ein Bündel, das nach dem Start wirft, trägt den Hinweis auf laufenden Code, mit E2E-Fall.
- **Läufe auf `stand-m3`** (mit 47 und 65): alle Typprüfungen, Regeltests, `quality:static`, `quality:change` grün. Alle Unit-Tests: 44191 grün, 61 rot, dieselben Dateien wie auf dieser Maschine immer. E2E 42 von 43 grün; rot nur `erweiterungen-vertrauen` an der Stelle von M2-61, danach allein zwei von drei Läufen grün.
- **Auslegung des Baus, nicht eigens entschieden:** Gefragt wird beim Öffnen eines Ordners, nicht auf der Startseite, und je Inhalt und Lauf nur in einem Fenster.
- **Nicht geprüft:** Windows, macOS, die Oberfläche von Hand.
