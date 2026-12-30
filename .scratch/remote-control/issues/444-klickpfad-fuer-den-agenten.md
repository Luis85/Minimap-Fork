# 444: Der Agent kann den Klickpfad des Nutzers nachsehen

**What to build:** Ein Agent kann nachsehen, welche Schritte der Nutzer am Handy zuletzt gemacht hat: welche Seiten offen waren, was angetippt wurde und was darauf geschah. So können beide gemeinsam an der Bedienung von Minimap arbeiten.

**Type:** task

**Blocked by:** 443

**Status:** needs-triage

Meldung: FB-156 · Verwandt: 443 (Herkunft), 252 (`view_show` mit Handy), 292 (Bildschirmfoto), 311 (Fehler der App als Ereignisse), 361 (Leistung aufzeichnen), 384 (Blatt mit den geteilten Daten)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 29.12.2026: „Er soll auch meinen klickpfad zur Verfügung bekommen. Ziel ist, dass der Agent alle informationen erreichen kann um mit mir gemeinsam die ui/ux von minimap zu verbessern“ (ganzes Zitat in 443)

**Nutzen:** Der Agent sieht Umwege, vergebliche Tipps und Sprünge selbst. Schritte zum Nachstellen muss niemand mehr aus dem Gedächtnis aufschreiben.

## Befund

**Belegt** (nur gelesen):

- Die Handyseite kennt die besuchten Ansichten nur für „Zurück“ (`use-route.ts`). Angetippte Knöpfe und Zeitpunkte zeichnet sie nicht auf.
- 252 behält je Gerät nur die letzte Meldung, und dort steht als Annahme, dass kein Verlauf entsteht, wann der Nutzer wo war. Dieser Wunsch hebt das für den Klickpfad auf.
- `view_show` antwortet einem Agenten schon mit dem, was am Handy offen ist.

## Vorschlag

Der Pfad geht nicht mit jeder Nachricht mit, weil er Platz im Kontext und Tokens kostet. Die Nachricht sagt nur, dass es ihn gibt; der Agent holt ihn bei Bedarf über `view_show`.

## Abnahmekriterien

- [ ] Der Agent bekommt die letzten Schritte in ihrer Reihenfolge: Seite mit Eintrag, Reiter und Filter, angetipptes Bedienelement, Wischen und Zurück, jeweils mit Zeitpunkt.
  - Prüfung: standard · Test am Hauptprozess · Nutzer
- [ ] Zu jedem Schritt steht, was darauf geschah: neue Ansicht, Menü oder Blatt, Fehlermeldung oder nichts. Ein Tipp ohne Wirkung ist als solcher erkennbar.
  - Prüfung: standard · Komponententest
- [ ] Bedienelemente haben einen festen Namen, über den der Agent die Stelle im Code findet.
  - Prüfung: review · Test über alle Hauptseiten
- [ ] Dazu gibt es die Umgebung, die für die Oberfläche zählt: Version, Größe der Ansicht, Hoch- oder Querformat, Bildschirmtastatur offen, helles oder dunkles Aussehen, Schriftgröße, Sprache.
  - Prüfung: standard · Unit-Test
- [ ] Nie enthalten sind eingegebener Text, Suchwörter, Inhalte von Chats, Koppelcodes, Zugangsdaten und Adressen. Aufgenommen wird nur, was auf einer festen Liste steht.
  - Prüfung: critical · Unit-Test je Seite, auch mit unbekanntem Bedienelement
- [ ] Der Agent sieht nur Schritte in seinem eigenen Projekt und auf Seiten ohne Projekt. Andere stehen nur als „anderes Projekt“ da, ohne Namen.
  - Prüfung: critical · Test am Hauptprozess mit zwei Projekten
- [ ] Es gilt derselbe Schalter wie für die Herkunft in 443. Ist er aus, wird nichts aufgezeichnet; beim Ausschalten wird der Pfad gelöscht.
  - Prüfung: critical · Komponententest, Vertragstest · Nutzer
- [ ] Der Pfad liegt nur im Speicher, umfasst höchstens die letzten 50 Schritte der letzten 30 Minuten und verschwindet beim Entzug des Geräts und beim Ende der Freigabe.
  - Prüfung: critical · Unit-Test
- [ ] Das Blatt aus 384 zeigt den Pfad so, wie ihn der Agent bekommt, und bietet „Pfad löschen“ an.
  - Prüfung: critical · Komponententest, Vertragstest · Nutzer
- [ ] Das Aufzeichnen verzögert keinen Tipp und kein Wischen spürbar.
  - Prüfung: review · Messung vorher und nachher, sobald 361 da ist
- [ ] Es verhält sich in der App und am Server ohne Fenster gleich, auch wenn am Rechner kein Fenster offen ist.
  - Prüfung: critical · Paritätstest

## Comments

- 29.12.2026, Feedback: Angelegt. Annahmen: Handy zuerst; 50 Schritte und 30 Minuten sind ein Vorschlag; `view_show` wird erweitert statt ein neues Werkzeug angelegt, wie bei 252. Zusammen mit Bildschirmfoto (292) und Fehlerereignissen (311) hat der Agent damit Seite, Weg, Bild und Fehler.
- 29.12.2026, Feedback: Vom Nutzer entschieden (a): Aufgezeichnet und weitergegeben wird nur, solange „Ansicht teilen“ an ist.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („accepted“ auf die Empfehlung): kommt in 0.1.1,** nicht in #372 und nicht in 0.1.0.
- 29.12.2026, Projektleitung: **Jetzt für 0.1.2 vorgesehen.** Laut Produkt hat der Nutzer dort mit „ja“ entschieden, dass 0.1.1 klein bleibt und die Wünsche fürs Handy direkt danach kommen.
