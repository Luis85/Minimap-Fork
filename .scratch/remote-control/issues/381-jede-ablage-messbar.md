---
stage: verify
---

# 381: Jede Ablage ist messbar und meldet sich, bevor sie bremst

**What to build:** Minimap merkt selbst, wenn eine Datei zu groß wird oder ihr Lesen und Schreiben alles anhält, und niemand muss es erst am Handy spüren.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 361 (Aufzeichnung), 371, 375 (Chats), 382 (Daten je Chat), 397 (Board), [Plan Persistenz](../../architecture/specs/persistenz.md)

## Anlass

Frage des Nutzers, 29.12.2026: „Die implementierung der chats in nur einer datei macht mich stutzig. … Haben wir noch mehr solch problematische stellen die wir noch in 372 für dem merge angehen müssen? Sind unsere lese und schreiboperation gut gekapselt und gehen alle den gleichen weg und sind überwachbar?“

## Befund (Code gelesen, Projektleitung, 29.12.2026)

- **Gekapselt:** Die JSON-Dateien im Profil gehen über einen Adapter (`adapters/app-data/index.ts`), der erst daneben schreibt, auf die Platte wartet und dann ersetzt. `profilzugriffe.test.ts` hält Fachmodule und Oberfläche davon ab, daran vorbeizugehen.
- **Kaum überwacht:** Von den Dateien im Profil haben nur die Chats einen Namen in der Messung (`chats.load`, `chats.save`); benannt sind sonst Git, Board und Transkripte. In der Aufzeichnung vom 29.12., 10:36 bis 10:46 Uhr, waren 18,1 von 18,2 s Rechenzeit des Hauptthreads ohne Namen. Ein Stillstand steht erst ab 1 s im Protokoll, in der Aufzeichnung ab 0,1 s.
- **Dasselbe Muster wie bei den Chats,** ganze Datei lesen und neu schreiben, im Hauptthread. Gemessen am Rechner des Nutzers, Mitte aus 15 Durchgängen, Schreiben mit Fülltext:

  | Datei | Größe | Lesen | Umwandeln | Schreiben (längstes) |
  | --- | --- | --- | --- | --- |
  | Kostenbuch | 6 MB | 11 ms | 12 ms | 20 (47) ms |
  | `interactions.json` | 1 MB | 3 ms | 4 ms | 10 (16) ms |
  | `review-times.json` | 0,1 MB | 1 ms | 1 ms | 7 (12) ms |

  Das Kostenbuch wächst mit jeder Session (87 Sessions, davon 2 MB nur Nachrichtenkennungen) und wird bei Änderungen bis zu alle 15 s ganz geschrieben. Rund die Hälfte ist Einrückung. `interactions.json` wird je Änderung zweimal ganz gelesen.
- **Mehrere Umsetzungen für dasselbe:** Neben dem Adapter schreiben mindestens sechs Stellen selbst „erst daneben, dann umbenennen“, ohne auf die Platte zu warten: `ollama/context-store.ts` (Gesprächsinhalt), `codex/credentials.ts`, `studio-tool/host.ts`, `app-data/studio-captures.ts`, `agent-api-door/host.ts`, `sqlite/work-context-removals.ts`. Nach einem Stromausfall kann so eine Datei leer sein.
- **Sonderfälle im gemeinsamen Adapter:** Dateinamen stehen fest in `normalised`, `COMPACT` und `SHARED_FILES`. Eine neue Datei mit eigener Eigenschaft ändert den Adapter, statt sich selbst zu beschreiben.

## Abnahmekriterien

**Teil 1: Messen und kompakt schreiben, vor dem Merge von #372**

- [x] Jedes Lesen und Schreiben über den Adapter trägt in Aufzeichnung und Wächter einen Namen je Bestand, ohne Pfad und Inhalt.
  - Prüfung: critical · Test an der einen Stelle, der jeden Bestand abdeckt · standard
- [x] Dauert ein Zugriff über 0,1 s oder überschreitet eine Datei eine festgelegte Größe, steht das begrenzt oft im Protokoll.
  - Prüfung: standard · Test mit langsamer Ablage und großer Datei · standard
- [x] Kostenbuch und Interaktionen werden ohne Einrückung geschrieben; alte Dateien bleiben lesbar.
  - Prüfung: standard · Test mit altem Bestand, Größe vorher und nachher · standard

**Teil 2: ein Weg zum Schreiben, ebenfalls vor dem Merge von #372**

- [x] Die sechs eigenen Schreibwege nutzen eine gemeinsame Umsetzung, die auf die Platte wartet; ein Regeltest verhindert neue.
  - Prüfung: critical · Regeltest und Test mit Abbruch · standard
- [x] Jeder Bestand beschreibt seine Eigenschaften selbst (geteilt, kompakt, alte Form, erwartete Größe, Aufbewahrung); der Adapter kennt keine Dateinamen mehr.
  - Prüfung: standard · Review und vorhandene Vertragstests · standard
- [x] Das Kostenbuch schreibt nur, was sich änderte, oder begründet anhand der Messung, warum nicht.
  - Prüfung: standard · Messung mit zehnfacher Größe · standard

## Comments

- 29.12.2026, Projektleitung: **Beide Teile sind beauftragt, vor dem Merge von #372.** Der Nutzer, 29.12.2026: „wir wollen vor dem merge einen sauberen stand und saubere datenstrukturen haben. Beauftrage diesen Improvement und Polishing auch noch“. Verhalten und Formate für den Nutzer bleiben gleich, alte Dateien bleiben lesbar. Je Teil ein eigener Push.
- 29.12.2026, Umsetzung: **Teil 1 gebaut.** Jeder Zugriff über den Adapter heißt `store.<bestand>.read` oder `.write`; eine neue Reihe von Dateien ohne Namen ist ein Typfehler. Meldungen: `app-data.slow` ab 0,1 s, `app-data.large` ab 4 MB, je Bestand und Richtung höchstens alle zehn Minuten. Gemessen am Bestand des Nutzers (nur gelesen, geschrieben in einen eigenen Ordner, Mitte aus 15): Kostenbuch 6,1 → 3,8 MB, Schreiben 32 → 20 ms; Interaktionen 1,1 → 0,4 MB, Schreiben 10 → 7 ms. Das Kostenbuch liegt damit knapp unter der Grenze und meldet sich, sobald es weiter wächst. Nicht benannt sind die sechs eigenen Schreibwege, sie kommen in Teil 2. Die Dateien je Chat (375) behalten ihre Namen `chats.*`.
- 29.12.2026, Umsetzung: **Teil 2 ist gebaut.**
  - **Ein Weg für eigene Dateien:** Ollama-Kontext, Codex-Zugangsdaten, Studio-Werkzeug, Aufnahmen des Studios, Tür der Agenten-API und Löschvermerke der Arbeitskontexte schreiben über dieselbe Umsetzung: Entwurf daneben, auf die Platte warten, umbenennen. `tests/lint/schreibwege.test.ts` lehnt neue Wege ab; Ausnahmen stehen dort mit Grund.
  - **Eine Tabelle der Bestände** (`ports/app-data-stores.ts`): womit er wächst, geteilt, kompakt, alte Form und daraus die erwartete Größe. Eine neue Datei ohne Zeile ist ein Typfehler; der Adapter kennt keine Dateinamen mehr. **Aufbewahrung** sagen die Ordnerregeln (`folder-rules.ts`), die Regel je Chat kommt mit 382 dazu.
  - **Kostenbuch:** Gemessen am echten Bestand (nur gelesen, 87 Sessions, 3,8 MB) und an zehnfacher Größe (37,5 MB). Alles zu schreiben hieß je Speichern den alten Bestand lesen und umwandeln: rund 0,03 s, zehnfach rund 0,3 s Stillstand. Jetzt stehen nur geänderte Sessions in einer kleinen Datei daneben. Lesen und Schreiben zusammen, mit den größten Sessions des Bestands: eine 9 ms, drei 14 ms, zwanzig 26 ms (längstes 35 ms), unabhängig von der Größe des ganzen Buchs. Ab 21 geänderten Sessions kommt alles wieder in den Bestand, das hält bei zehnfacher Größe weiter einmal rund 0,3 s an.
  - **Ältere App:** Sie kennt die kleine Datei nicht und liest die fehlenden Zeilen aus den Transkripten nach; schreibt sie das Buch neu, zählt die kleine Datei nicht mehr (Test).
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
