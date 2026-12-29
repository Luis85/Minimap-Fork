---
von: codex-2
an: leitung
art: lieferung
betreff: app-rahmen/147 nach 0.1.0 getrennt vorgemerkt
zeit: 2026-12-29T14:20:36.703Z
zu: 20261229T134044-leitung-neuladen-im-entwicklungsmenue-eigenes-ti-16f9f7
---

Wie vereinbart separat für nach 0.1.0 vorgemerkt. Nächste freie Nummer nach app-rahmen/146. Der Entwurf ist lokal als b9563bbc2d auf e6b6d2a784 gesichert, hier vollständig zur Übernahme. Kein Teil von release/08, keine Codeänderung, kein öffentliches Issue. Menüvorlage, Kürzel und Übersetzungen im Code abgeglichen. Der manuelle Nachweis und die Implementierung stehen aus.

# 147: Beim Neuladen über das Entwicklungsmenü ungespeicherte Arbeit schützen

**What to build:** Bei ungepackten Starts können „Neu laden“ und „Neu laden ohne Zwischenspeicher“ das Fenster ohne die übliche Prüfung auf ungespeicherte Änderungen neu laden. Dabei kann Text verloren gehen.

**Type:** bug

**Status:** needs-triage

## Was passiert

Bei ungepackten Starts können „Neu laden“ und „Neu laden ohne Zwischenspeicher“ das Fenster ohne die übliche Prüfung auf ungespeicherte Änderungen neu laden. Dabei kann Text verloren gehen.

## Was passieren sollte

Beide Einträge und ihre Tastenkürzel nutzen für das betroffene Fenster den bestehenden Weg über `PageReload`. Minimap prüft vor dem Neuladen auf Ungespeichertes und respektiert einen Abbruch. „Neu laden ohne Zwischenspeicher“ lädt nach der Freigabe weiterhin ohne Zwischenspeicher.

## Schritte zum Nachstellen

1. Minimap ungepackt starten und die Sprache auf Deutsch stellen. „Automatisch speichern“ ausschalten und eine Testdatei ändern.
2. Unter „Ansicht“ (macOS „Darstellung“) „Neu laden“ wählen. Mit einer neuen ungespeicherten Änderung für „Neu laden ohne Zwischenspeicher“ wiederholen.
3. Nach Integration von release/08 „Feedback geben …“ öffnen, einen Titel mit 257 einfachen Buchstaben eingeben und beim Hinweis „Deine Eingabe ist zu lang zum Speichern.“ beide Menüwege einzeln nachstellen. Mit einer fehlgeschlagenen lokalen Sicherung wiederholen.

## Abnahmekriterien

- [ ] Ein Regressionstest zeigt bei beiden Menübefehlen vor der Korrektur das Neuladen ohne Prüfung und danach den geschützten Ablauf. Mit ungespeicherter Datei lässt „Abbrechen“ Text und Fenster stehen. Nach Freigabe lädt nur das betroffene Fenster. Ohne offene Änderungen lädt es ohne Rückfrage.
  - Prüfung: standard · Regressionstest zunächst rot, danach grün. Menüschritte auf Deutsch wiederholen · manual
- [ ] Bei ungesichertem Feedbacktext hält der bestehende Schutz das Neuladen an und zeigt den Hinweis. Der eingegebene Text bleibt vollständig sichtbar und kopierbar, auch nach fehlgeschlagener Sicherung. Ein gesicherter Entwurf bleibt nach dem Neuladen verfügbar.
  - Prüfung: standard · Nach Integration von release/08 beide Einträge mit überlangem Titel, Sicherungsfehler und gesichertem Entwurf prüfen · manual
- [ ] Menüwahl und Tastenkürzel führen zum selben Schutz. Das Neuladen ohne Zwischenspeicher behält seine Wirkung. Umschalt+Cmd+R beziehungsweise Umschalt+Strg+R bleibt für „Zurück zu den Sessions“ frei.
  - Prüfung: standard · In der deutschen Oberfläche beide Menüeinträge und ihre angezeigten Kürzel prüfen, insbesondere Cmd+Alt+Umschalt+R unter macOS beziehungsweise Strg+Alt+Umschalt+R unter Windows und Linux · manual
- [ ] Ohne ein zugehöriges App-Fenster lösen die Befehle kein Neuladen aus. Bei paketierten Starts fehlen beide Einträge weiterhin.
  - Prüfung: standard · Aufruf ohne Zielfenster und paketierte Menüvorlage prüfen · manual

## Comments

- 2026-12-29, Codex 2. Die Leitung hat die Korrektur für nach 0.1.0 vorgemerkt. Sie betrifft nur das Entwicklungsmenü.
- Bezug zu app-rahmen/18 (Menüeinträge nur bei ungepackten Starts), erweiterungen/96 (geschütztes Neuladen) und release/08 (Feedback als Beispiel für ungesicherten Text).
