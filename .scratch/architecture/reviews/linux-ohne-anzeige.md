# agenten-zugriff/36: `minimap serve` unter Linux ohne Anzeige

Selbst gelesen auf `00dca249b1740cc2e9f71de75f22d0c295f4d012` (Umfang `git diff 36fe7b30b 00dca249b`: Skript, Schritt im Paketjob, Dokumente, ein neuer Test; kein Produktcode). **Kein Befund am eigenen Teil. Noch nicht frei**, aus zwei Gründen:

1. Kriterium 1 verlangt den Link zu einem Lauf der CI. Den gibt es noch nicht; im Entwurf läuft der Paketjob nicht. Er lässt sich mit `gh workflow run electron-e2e.yml --ref <Branch>` starten.
2. Der Branch enthält agenten-zugriff/33 (36fe7b30b), und das hält (KERN33-2 bis 4).

625 Regeltests, 58 Tests zu den Workflows und `quality:change` grün. Keine bestehende Erwartung geändert. Den Lauf am gebauten Paket habe ich nicht wiederholt.

## CI-Lauf zu Kriterium 1, zweites Review, 25. Dezember 2026

**Kriterium 1 ist belegt, sobald der Link in der Antwort des Tickets steht.** [Lauf 51830089495](https://github.com/Luis85/Minimap-Fork/actions/runs/51830089495), von Hand gestartet, nur Linux, auf `a167a07dc40ce7b85dc10a60644cf45852158f61`: alle gefahrenen Jobs grün. Im Protokoll des Jobs „Linux / Paket“ selbst gelesen: „Kern bereit nach 1256 ms“, `minimap core status --json` mit Exitcode 0, „Kern ohne Anzeige gestartet, core.status beantwortet, mit Strg+C beendet“.

**Kein neuer Lauf je Lieferung.** Die Frage des Tickets, ob der Kern im gebauten Programm ohne Anzeige startet und antwortet, beantwortet dieser Lauf. Er gilt nach E277 aber nur für seinen Commit. KERN33-12 ändert, was den Kern hält, also den Weg über Strg+C. Darum vor dem Schnitt M2 einmal derselbe Lauf auf dem endgültigen `stand-m2`; der Entwurf fährt den Paketjob nicht mit.

**Offen:** Link und Laufzeit in die Antwort des Tickets, und agenten-zugriff/33 muss frei sein.
