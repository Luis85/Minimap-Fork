# 118: Verwerfen löscht nur die Fassung, die der Nutzer gesehen hat

**What to build:** Verwirft ein Fenster einen Entwurf eines Arbeitsstands, löscht Minimap nur die Fassung, die dieses Fenster kennt. Hat ein anderes Fenster desselben Projekts inzwischen weitergeschrieben, bleibt dessen neuere Fassung erhalten.

**Type:** bug

**Status:** ready-for-agent

**Blocked by:** 105

**Entscheidung:** E362

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9

## Was passiert

Zwei Fenster desselben Projekts, etwa über Worktrees, haben denselben Entwurf offen. Fenster 1 schreibt weiter, der Text wird gesichert. Fenster 2 kennt nur die ältere Fassung und verwirft. `discardDraft` in `src/main/adapters/sqlite/work-context-writes.ts` löscht die Zeile ohne Vergleich, und mit ihr den neueren Text. Verworfen hat ihn niemand.

Das ist die gemeinsame Ursache hinter mehreren Grenzen aus 105: Schließen, das Ende der Seite ohne Rückfrage und das Übernehmen eines anderen Entwurfs (`adopt`) sichern nur dagegen ab, soweit noch Zeit für eine Antwort bleibt.

## Abnahmekriterien

- [ ] Verwerfen nennt die Fassung, die das Fenster kennt. Steht im Bestand eine neuere, bleibt sie stehen, und das Fenster erfährt es als eigenen Grund.
  - Prüfung: critical · Test mit zwei Fenstern und dem echten Bestand, vor der Behebung rot · manual
- [ ] Der Nutzer sieht danach, dass es eine neuere Fassung aus einem anderen Fenster gibt, und entscheidet selbst darüber.
  - Prüfung: review · Komponententest, Texte de und en · manual
- [ ] Eine späte Antwort auf ein früheres Sichern überträgt ihren Stand nicht auf einen inzwischen neu geöffneten Entwurf.
  - Prüfung: critical · Test: „Alt“ mit Stand 0 öffnen, „Zwischenstand“ sichern, vor der Antwort weitertippen, verwerfen, aus der noch sichtbaren Liste „Alt“ übernehmen, dann die späte Antwort und noch einmal verwerfen; „Zwischenstand“ bleibt · manual
- [ ] Schließen, Ende der Seite ohne Rückfrage und Übernehmen verlieren keinen Text mehr, den ein anderes Fenster nur in älterer Fassung verworfen hat.
  - Prüfung: critical · Zufallsprobe `work-context-drafts.random.testutil.ts`: Die Ausnahmen `LOST_BY_DISCARD` sind leer, ein größerer Lauf mit neuen Startwerten bleibt ohne Verlust · manual
- [ ] Ein vom Nutzer verworfener Entwurf, den kein anderes Fenster geändert hat, verschwindet wie heute.
  - Prüfung: standard · Test · manual
- [ ] Vorhandene Entwürfe bleiben nach dem Update lesbar. Braucht der Bestand dafür einen neuen Schritt, nennt `docs/breaking-changes.md`, was eine ältere App damit tut.
  - Prüfung: critical · Test vom heutigen Bestand · manual

## Comments

- 2026-12-27: Neu geschrieben. Das Verwerfen gehörte zu oberflaechen-architektur/85, das nur lokal bestand und verloren ist. Gefunden bei den Prüfungen zu 105; die Startwerte stehen dort und in der Probe.
