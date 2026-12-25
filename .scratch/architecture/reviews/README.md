# Befunde der Paket-Reviews

Je Paket eine Datei mit den gegengeprüften Befunden. Die Zeile **Behebung** sagt, wer daran arbeitet: `offen`, `in Arbeit` mit Branch, `behoben` mit Commit oder `widerlegt` mit Grund. Wer welchen Befund behebt und wie weit er ist, steht gesammelt in `belegung.md`. P0 und P1 sind behoben, bevor das Paket auf den Prüfstand geht.

Entscheidungen zu einzelnen Befunden:

- **Sichere Türen, Protokoll der Kopplung:** Nach dem Wortlaut des Kriteriums bauen. Bei offener Einladung steht jeder Fehlversuch im Protokoll, ohne Drossel; jedes Ende (falsche Codes, Kopplung, Ablauf, Ersetzen, Entfernen) steht darin, ohne Absender, wo es keinen gibt.

## Arbeitsweise ab 25. Dezember 2026, 15:22 UTC

- **CI statt Wiederholung (E277, vom Nutzer bejaht):** Ein grüner CI-Lauf auf genau demselben Commit belegt, was er wirklich gelaufen ist; das Urteil nennt den Lauf. Lokal bleiben `quality:change`, nicht gefahrene Regel- und Dokumenttests und Gegenproben, je Meilenstein einmal die volle Prüfung.
- **Reihenfolge:** P0 allein, dann P1, die den nächsten Schnitt halten, dann neue Merges, dann P2.
- **Wörter:** „frei“ gilt einem Paket, „mergebar“ dem Commit einer Behebung, „freigegeben“ einem Schnitt, immer mit vollem Hash und nach den Regeltests auf diesem Commit. Ein Paket mit einem teilweise oder nicht belegten Kriterium ist nicht frei.
- **Gegenprüfung** auch ohne Befunde: dann an den als belegt gemeldeten Kriterien mit dem schwächsten Beleg.
- **Je Lieferung** steht im Urteil, welche offenen Branches sie enthält.
- **Alle bestätigten Befunde** stehen in der Datei des Pakets, auch jeder P2; in die Nachricht kommen höchstens fünf P2.
- `belegung.md` endet mit diesem Stand; offene P0 und P1 stehen in `.scratch/architecture/factory/review.json`.
- **E279 (Nutzer, 15:24 UTC):** Ein P0 oder P1, der schon in `main` steckt, hält keinen Schnitt auf; er bekommt ein Ticket und steht in der Freigabe als offen. Was der Umbau verursacht oder verschlimmert, hält.
- **E280 (Nutzer, 15:24 UTC):** Kleine Behebungen und reine Dokumente dürfen mit grünen Prüfungen vor dem Urteil in den Stand, nicht während eines Schnitts und nie bei geänderten Kriterien oder Entscheidungen. Geprüft wird danach.

## App-Rahmen: gültige Fassung für Pakete ab Ticket 21

Der Nutzer hat den App-Rahmen für die Stufen 1 bis 3 freigegeben (25. Dezember 2026, „gib den apprahmen frei“, im Original gelesen). Maßstab ist der Plan auf `pr-357/entwurf-g5` `f5520c3c078044e93daee6d53306aeefa27ac37b` mit den Entscheidungen 95 bis 120, dem Vertrag aus Ticket 13 und der festen Liste der Testerwartungen (Entscheidungen 95 und 116). Eine geänderte `expect(`-Zeile oder Testeingabe außerhalb dieser Liste ist ein Befund.
