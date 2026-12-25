# agenten-zugriff/36: `minimap serve` unter Linux ohne Anzeige

Selbst gelesen auf `00dca249b1740cc2e9f71de75f22d0c295f4d012` (Umfang `git diff 36fe7b30b 00dca249b`: Skript, Schritt im Paketjob, Dokumente, ein neuer Test; kein Produktcode). **Kein Befund am eigenen Teil. Noch nicht frei**, aus zwei Gründen:

1. Kriterium 1 verlangt den Link zu einem Lauf der CI. Den gibt es noch nicht; im Entwurf läuft der Paketjob nicht. Er lässt sich mit `gh workflow run electron-e2e.yml --ref <Branch>` starten.
2. Der Branch enthält agenten-zugriff/33 (36fe7b30b), und das hält (KERN33-2 bis 4).

625 Regeltests, 58 Tests zu den Workflows und `quality:change` grün. Keine bestehende Erwartung geändert. Den Lauf am gebauten Paket habe ich nicht wiederholt.

## CI-Lauf zu Kriterium 1, zweites Review, 25. Dezember 2026

**Kriterium 1 ist belegt, sobald der Link in der Antwort des Tickets steht.** [Lauf 51830089495](https://github.com/Luis85/Minimap-Fork/actions/runs/51830089495), von Hand gestartet, nur Linux, auf `a167a07dc40ce7b85dc10a60644cf45852158f61`: alle gefahrenen Jobs grün. Im Protokoll des Jobs „Linux / Paket“ selbst gelesen: „Kern bereit nach 1256 ms“, `minimap core status --json` mit Exitcode 0, „Kern ohne Anzeige gestartet, core.status beantwortet, mit Strg+C beendet“.

**Kein neuer Lauf je Lieferung.** Die Frage des Tickets, ob der Kern im gebauten Programm ohne Anzeige startet und antwortet, beantwortet dieser Lauf. Er gilt nach E277 aber nur für seinen Commit. KERN33-12 ändert, was den Kern hält, also den Weg über Strg+C. Darum vor dem Schnitt M2 einmal derselbe Lauf auf dem endgültigen `stand-m2`; der Entwurf fährt den Paketjob nicht mit.

**Offen:** Link und Laufzeit in die Antwort des Tickets, und agenten-zugriff/33 muss frei sein.

## Nachprüfung `01f4f238e1b56f0b3788e05c680ab75edd2fe30c`

**Urteil: hält, wegen M2-45.** Die Kriterien 1 und 2 sind belegt: Link, Ausgabe, Schalter und Vorschlag stehen in der Antwort. Der Lauf auf `a167a07dc` trägt weiter, weil er die Frage des Tickets beantwortet; vor dem Schnitt M2 läuft er noch einmal auf dem endgültigen `stand-m2`.

### M2-45 (P1, owner umbau): Das neue Skript macht `quality:health` in der vollen CI rot

- **Regel:** `quality:health` erlaubt keine Funktion über der Schwelle (`MAX_HEALTH_FINDINGS` ist 0) und zählt `scripts/**/*.mjs` mit gemessener Coverage.
- **Beleg:** `scripts/package/serve-linux-package.mjs` startet beim Laden und wird von keinem Test geladen, bleibt also bei 0 %. Mit einer echten Coverage-Datei gemessen: `exercise` 72, `serveOnce` 42, `askStatus` 30 (Schwelle 30, einschließlich). `quality:change` zeigt sie lokal nur als geschätzt, und ein Entwurf überspringt den Job.
- **Folge:** Der bereite Pull Request bekäme kein „CI grün“.
- **Vorschlag:** Die Funktionen so teilen, dass jede höchstens zyklomatisch 4 hat, oder die Teile mit Logik nach `scripts/lib/` legen und testen. Nicht `health.ignore` erweitern: Das wäre eine Ausnahme, die nur der Nutzer erlaubt.
- **Übersehen:** In der ersten Prüfung stand der Hinweis nicht; dort galt `quality:change` als grün.

**Läufe hier auf diesem Commit:** 1299 Regeltests, alle Typprüfungen, 1448 Tests unter `tests/unit/scripts`, `quality:change` ohne sicheren Befund. Konfliktfrei neben 35.

## Nachprüfung `7e6713a3f67f92c144234f6c72204e784809ab72`

**Urteil: frei.** M2-45 ist weg. Die Urteile des Laufs stehen als reine Funktionen in `scripts/lib/serve-verdict.mjs` mit 15 Tests, der Rest des Skripts ist geteilt; Ablauf, Sätze und Exitcodes sind gleich. `health.ignore` ist unberührt.

- Mit Coverage aus `tests/unit/scripts` gemessen: Keine Funktion von 36 liegt mehr über der Schwelle. Nebenbei: `scripts/lib/pr-record.mjs` auch nicht.
- **Läufe hier:** 1299 Regeltests, alle Typprüfungen, 1470 Tests zu Skripten, `quality:change` ohne Befund. Den Lauf am neu gebauten Paket hat der Bau gemeldet (Exitcode 0, `core.status` mit `ok: true`), hier nicht wiederholt. Konfliktfrei gegen `stand-m2` `e8b05e8e5`.
