# App-Rahmen: Abgleich mit #284, #336 und Entwurf G5

Geprüft am 25. Dezember 2026 auf `345d7c771483ad52b3a1e4e6ed9babae851bec3d` (`pr-357/main-336-entwurf`), Basis `dc9ed45f5`. Zwei Prüfer, ein Gegenprüfer. **Hält wegen RAHMEN336-1 (P1).** Alle Befunde: owner rahmen, keiner steckt in `main`.

- **RAHMEN336-1 (P1):** *Regel: Ein Dialog gibt ohne Angabe den Fokus an seinen Auslöser zurück (oberflaechen-architektur/74, Kriterium 2, abgehakt).* `src/renderer/src/components/workflow/WorkflowDialog.vue:28, 69` gegen `components/ui/ModalDialog.vue:35–37`. #284 reicht in `WorkflowDialog` ein `returnFocus?: boolean` ohne Vorgabe durch. Vue macht daraus `false`, und das schlägt die Vorgabe `true`, die der Rahmen in `ModalDialog` gesetzt hat. Kein Merge-Konflikt, auf `main` harmlos. Zweimal unabhängig nachgestellt: Auslöser fokussieren, Dialog öffnen und schließen, Fokus auf `body`; mit `WorkflowDialog.vue` aus `dc9ed45f5` auf dem Auslöser. Betroffen sind 19 der 23 Aufrufer (neues Ticket, neues Feature, Epic, Vorlagen …). Kein vorhandener Test fällt um. Vorschlag: `withDefaults(…, { returnFocus: true })` in `WorkflowDialog`, Kommentar anpassen, Komponententest ohne Angabe; vom Gegenprüfer als wirksam bestätigt.
- **RAHMEN336-2 (P2):** *Ein Kriterium wird nicht umgedeutet.* Ticket 27:46 sagt zum Kriterium der Entscheidung 126 „schon erfüllt“. Die Zeile fehlt auf der Liste, aber „die Zahl ist mitgesunken“ kann nicht eintreten, weil sie nie gehoben wurde. Richtig: gegenstandslos, wenn der Nutzer zustimmt.
- **RAHMEN336-3 (P2):** *`docs/architecture.md` nennt den Stand des Codes.* Zeile 214: „höchstens 29 Glieder je Store“, `view` gibt jetzt 30 zurück (27 auf dem Stand, 28 auf `main`).
- **RAHMEN336-4 (P2):** *Eine Angabe unter „heute“ stimmt.* Ticket 28:52 nennt drei Bereiche in `ribbon-order.ts`, die Zeile darüber und der Code vier.

**Frage an den Nutzer** (über Rahmen und Art-Director): Entscheidung 126 verlangt „Wer `main` mergt, trägt die Zeile ein und hebt die Zahl der Liste um eins.“ Der Schreiber hat den Import stattdessen gelöst, keine Liste wächst. Gilt das, und ist das Kriterium in Ticket 27 damit gegenstandslos?

**Hält stand:** Die Release-Seite antwortet wie auf `main` (zwölf Schritte und 7200 zufällige Vergleiche: Neustart, gelöscht, umbenannt, Wechsel der Umgebung, veraltete Antwort). Entscheidungen 125 bis 128 und die Kriterien in 23, 25 und 27 im Wortlaut von `aceba676f`. 357 von 357 Importen, 539 Importe der Rahmen-Stores (498 gelistet, 41 gemeldet), keine Liste durch das Paket gewachsen, keine `expect`-Zeile entfernt. Gegenproben zu den Listen und zu R-A13 werden rot. Nicht bestätigt: fehlender Weg für `answerReleases` in der Tabelle, weitere alte Zahlen (nennen ihren Stand).

**Nicht geprüft:** laufende App, Windows, macOS, mehrere Fenster nur gelesen.

## Nachprüfung auf `0c931073cbbbe1d33c4141b666a27ed2e333ae03`: mergebar

Ein Commit auf `345d7c771`; geändert sind `WorkflowDialog.vue`, sein Test, drei Tickets und eine Zeile in `docs/architecture.md`.

- **RAHMEN336-1 (P1) erledigt:** `WorkflowDialog` hat dieselbe Vorgabe `true` wie `ModalDialog`. Zwei neue Fälle, 22 Tests grün; mit der alten Fassung der Komponente wird der Fall „ohne Angabe“ rot. `returnFocus` als eigene Angabe reicht sonst kein Rahmen weiter; `DocumentRail` gibt `undefined`, dort gilt die Vorgabe.
- **RAHMEN336-2, 3, 4 erledigt:** Kommentare in 27 und 28 und die Zahl 30 berichtigt. Entscheidung 126 und ihr Kriterium stehen unverändert; ob das Kriterium gegenstandslos ist, entscheidet der Nutzer. Bis dahin ist es nicht erfüllt.
- **Selbst grün:** alle 1378 Regeltests, `quality:static`, `quality:change` gegen `b26e44f0d` ohne neuen Befund und ohne geschätzte CRAP-Treffer (357 Importe, 357 erlaubt), Typen der Oberfläche und der E2E.
- **Nicht belegt:** CI auf diesem Commit. Der Lauf 51829941624 gilt für `43b358e91`, ohne diese Behebung. Nach `pr-357/stand` kommt der Stand erst mit grünem Lauf auf dem Prüfstand.

**Prüfstand und Stand:** `f7c8777407efe8dea5b488f7d3a9218f4d10453a` hat denselben Baum wie `0c931073c`, Lauf 51833186241 „Entwurf grün“ samt E2E. Er ist jetzt `pr-357/stand`.

**Entscheidungen 129 bis 131, `c288b464f23ea03c07e93905acaffbf9f7774897`: mergebar.** Nur Dokumente. Die drei Antworten des Nutzers im Leitstand im Original gelesen (`ausnahme-126-unnoetig`, `stand-der-dateiansicht`, `gleiche-namen-erweiterung`). Die Frage zu Entscheidung 126 ist damit beantwortet, das Kriterium in Ticket 27 entfällt mit Zustimmung. Die sechs Stände aus 130 sind `PaneViewMode` der Erweiterungs-API. 622 Regeltests grün.
