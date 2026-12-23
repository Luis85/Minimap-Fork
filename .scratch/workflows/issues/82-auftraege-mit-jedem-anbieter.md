# 82: Aufträge mit jedem Anbieter

**What to build:** Eine Promptaufgabe startet mit jedem Anbieter, der im Register angemeldet ist, nicht nur mit Claude Code. Ein neuer Anbieter braucht seinen Adapter und die Anmeldung, an den Workflows ändert sich nichts.

**Type:** task

**Blocked by:** None

**Status:** in-progress

## Abnahmekriterien

- [ ] Ein Anbieter, den kein Teil der App nennt, steht nach der Anmeldung im Register zur Wahl, startet einen Auftrag und liefert Vorschlagswerte.
  - Prüfung: critical · Test mit einem erfundenen Anbieter durch den Zusammenbau der App · manual
- [ ] Ohne Angabe gilt der Anbieter der Umgebung; bestehende Workflows und ihre Freigaben gelten weiter.
  - Prüfung: critical · Test von Vorgabe und Schlüssel der Freigabe · manual
- [ ] Startplan und Dialog nennen den Anbieter je Recht; die Freigabe gilt nur für ihn.
  - Prüfung: critical · Test des Startplans, Ansicht in der App · manual
- [ ] Modell, Aufwand und Rechte prüft der Anbieter; passt etwas nicht, startet nichts und keine leere Session bleibt zurück.
  - Prüfung: critical · Test der Ablehnung · manual
- [ ] Derselbe Ablauf läuft in der App mit einem anderen Anbieter als Claude Code.
  - Prüfung: critical · Lauf in der App · manual

## Comments

- 23.12.2026: aus der [Retro zu PR 330](../../../docs/retros/pr-feature-wertstrom-73e0668.md), Verbesserung 8.
- 23.12.2026: In der App gefunden und behoben: Der Chat eines Auftrags öffnete sich nicht von selbst; ein Ordner ohne Vertrauen in Claude Code ergab „Ungeklärt“ statt „Fehlgeschlagen“; ein kleines Modell nannte den Block der Werte `json`.
- 23.12.2026: Nicht live gezeigt: Claude Code (der Demo-Ordner hat kein Vertrauen, das bestätigt nur ein Mensch) und der Chat von Codex (das Testprofil ist nicht angemeldet).
