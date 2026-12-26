# erweiterungen/96: Entzogenes Vertrauen wirkt sofort

Geprüft: `daa54968e1bbe3a0e640319f5b2934693dbb2cd3` (`pr-369/erweiterungen-96`), 26. Dezember 2026. **Urteil: hält** wegen M2-62.

- **Läufe:** alle Typprüfungen, Regeltests, `quality:static` und `quality:change` grün. Unit-Tests 6790 grün, 3 rot, alle vorher bekannt. E2E: die vier neuen Fälle grün, die übrigen Journeys zu Erweiterungen grün bis auf `erweiterungen-vertrauen`: 4 von 6 Läufen rot, an derselben Stelle wie M2-61 („Beendet“ nach dem Neustart), auch ohne dieses Paket.
- **Gelesen und in Ordnung:** erst fragen, dann speichern, dann neu laden; Abbruch und gescheitertes Speichern lassen alles, wie es war; Zeichnungen, Shell und Session; Fenster anderer Umgebungen; Hinweis beim Abschalten; Texte in beiden Sprachen.

## M2-62 (P1, owner umbau): Eine Erweiterung holt sich das Vertrauen beim Neuladen zurück

- **Regel:** Kriterium 1 (critical): Nach „Vertrauen zurücknehmen“ läuft kein Code einer Erweiterung dieses Ordners mehr. Das Kriterium rechnet ausdrücklich mit einer, die sich wehrt (`beforeunload`).
- **Beleg, zweimal von zweimal nachgestellt** in der echten App (E2E-Build, Linux): Die Probe ruft in `beforeunload` und `pagehide` erst `window.minimap.userExtensions.list()`, dann `trust()` mit ihrem Hash. Danach steht sie wieder in `extension-trust.json`, die Vertrauensfrage kommt nicht, und die Erweiterung gilt als vertraut.
- **Ursache:** `reloadPages` in `src/main/windows/reload-pages.ts` speichert den Entzug und lädt dann neu. Bis die alte Seite weg ist, nimmt die Route `trust` in `src/main/ipc/routes/user-extensions.ts` weiter Aufrufe von ihr an.
- **Einordnung:** Vorher hatte die Erweiterung schon die Rechte des Besitzers (E86), darum P1 und nicht P0. Der Entzug bleibt aber ohne Wirkung, und niemand sagt es dem Nutzer.
- **Vorschlag:** Vom Entzug an bis die neue Seite steht, lehnt die Route `trust` für diesen Ordner ab. Dazu die Probe als E2E-Fall oder ein Test an Route und Neuladen.
- **Grenze der Probe:** Sie hielt die alte Seite je Ereignis 80 ms fest. Ein einfacher Aufruf in Schleife ohne diese Ereignisse kam einmal nicht durch.

## M2-63 (P2, owner umbau): Kein Hinweis, wenn das Bündel beim Laden wirft

`loadedCode` in `src/renderer/src/stores/user-extensions.ts` merkt sich ein Bündel erst, wenn `loadBundle` gelungen ist. Wirft es, nachdem es schon einen Timer gestartet hat, läuft dieser weiter, und die Liste zeigt „fehlgeschlagen“ ohne den Hinweis. `docs/erweiterungs-api.md` verspricht ihn auch nach einem Fehlschlag. Nur gelesen. Vorschlag: vor dem Laden merken.

## Nachprüfung `ce446ad4e362820061c6cf12b6481a9e124c6e4c`

**Urteil: mergebar.** Geprüft ist der Unterschied, als Probe-Merge auf `stand-m2` `692dfe717a5fe7138ea610fd4a0a1d94d791d14d`.

- **M2-62 behoben:** Vom Entzug an, bis jede alte Seite des Ordners weg ist, lehnt der Hauptprozess `trust` ab. Dieselbe Probe, vorher zweimal von zweimal erfolgreich, kommt jetzt fünfmal von fünfmal nicht durch: Kein Vertrauen steht mehr in `extension-trust.json`. Eine Fassung davon steht nun als E2E-Fall im Repository.
- **M2-65 behoben (E297):** Das neu geladene Fenster fragt nicht gleich wieder; „Vertrauen…“ und das nächste Öffnen des Ordners fragen weiter. Ohne Auskunft fragt es wie bisher.
- **Läufe:** alle Typprüfungen, Regeltests, `quality:static` und `quality:change` grün. Unit-Tests 7411 grün, 3 rot, alle auf dieser Maschine bekannt. E2E zu Erweiterungen 10 von 10 grün.
- **Offen:** M2-63 (P2) kommt mit erweiterungen/97. REL-138 hält erst den nächsten Schnitt des App-Rahmens.
