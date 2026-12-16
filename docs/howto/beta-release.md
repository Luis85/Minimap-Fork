# Beta-Release anlegen

Eine Beta ist ein GitHub-Release als Pre-release mit den Paketen für Windows x64, macOS arm64 und Linux x64, gebaut vom Workflow „Pakete“ (`.github/workflows/pakete.yml`, Ticket `release-workflow/06`, Entscheidungen 19 bis 25 in `.scratch/release-workflow/spec.md`). Der Workflow legt nur einen **Entwurf** an; veröffentlicht wird von Hand.

## Vorher

- Der Commit liegt in `main`, sonst bricht der Workflow ab. `package.json` bleibt bei der Version ohne Vorabteil (etwa `0.1.0`); kein Release-PR je Beta.
- Die Version entsteht aus der Laufnummer: `<package.json>-beta.<Lauf>`, etwa `0.1.0-beta.7`. Titel „Minimap 0.1.0 Beta 7 (9da0949)“, Tag `v0.1.0-beta.7`.

## Ablauf

1. **Starten:** Actions → Pakete → Run workflow, Branch `main`, Art `Beta-Release`.
2. **Warten:** Zuerst laufen `checks.yml` und `electron-e2e.yml` am selben Commit, auf allen drei Systemen (rund eine Stunde, macOS wartet oft auf einen Runner). Erst wenn beide grün sind, bauen, installieren und starten die drei Bau-Jobs die Pakete. Ist ein Job rot, entsteht kein Entwurf; nach der Korrektur auf `main` neu starten (neue Laufnummer).
3. **Entwurf prüfen:** Unter Releases steht der Entwurf mit allen Paketen, `SHA256SUMS.txt` und einem festen englischen Text. Mindestens ein Paket herunterladen, Prüfsumme und Herkunft nachrechnen (`gh attestation verify <Datei> --repo <Besitzer>/<Repository>`) und das Paket starten. Den Text um den Inhalt der Beta ergänzen: was neu ist, was bekannt nicht geht.
4. **Veröffentlichen:** Im Entwurf „Publish release“. „Set as a pre-release“ bleibt an. Erst jetzt legt GitHub den Tag `v<Version>` am Commit an.

Ein verworfener Entwurf wird gelöscht („Delete“); er hat noch keinen Tag. Gibt es Tag oder Release zu einer Version schon, bricht der letzte Job ab.

## Was eine Beta nicht hat

Keine Signatur (der Text erklärt SmartScreen und Gatekeeper), keinen Updater und keinen Update-Feed (`publish: null`). Volle Releases mit Updater kommen mit `release-workflow/04`.
