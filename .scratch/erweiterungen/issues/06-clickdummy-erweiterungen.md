# 06: Clickdummy: Einstellungsseite, Liste der Erweiterungen, Vertrauensfrage, Fehlermeldung

**What to build:** Clickdummy im echten Stil der App für die app-weite Einstellungsseite mit der Liste der Erweiterungen (Kern und Nutzer, Ein/Aus, Status als Wort, Abschnitt je Erweiterung), die Vertrauensfrage je Ordner, die leise Meldung einer abgeschalteten Erweiterung und den abgesicherten Start.

**Type:** prototype

**Status:** ready-for-human

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Clickdummy unter `prototype/erweiterungen/` mit dem Skill `ui-clickdummy`.
- [ ] Zeigt: Liste mit Ein/Aus für optionale Kern-Erweiterungen, feste Kernteile nicht schaltbar (Q11); Status je Erweiterung als Wort (an, aus, braucht X, fehlgeschlagen, nicht vertraut); Einstellungen aus Schema.
- [ ] Zeigt die Vertrauensfrage beim Öffnen eines Ordners mit Erweiterungen und erneut nach einer Änderung (Q7).
- [ ] Zeigt die leise Meldung nach dem Abschalten einer abgestürzten Erweiterung und den Einstieg in den abgesicherten Start (Q23).
- [ ] Vom Product Owner abgenommen; Texte de/en festgelegt.

## Comments

Minimap hat noch keine app-weite Einstellungsseite; sie entsteht hier und in 07.

**2026-12-17, Clickdummy gebaut** ([README](../prototype/einstellungen/README.md)): `npm run clickdummy -- erweiterungen/einstellungen` (statisch: `npm run clickdummy:build -- erweiterungen/einstellungen`). Ort ist `prototype/einstellungen/` statt `prototype/erweiterungen/` (Thema statt Bereich, wie beim Piloten). Die Gruppe „Erweiterungen“ steht am Ende der echten Seite Einstellungen; Texte de/en im lokalen Katalog `texte.ts`.

- Zustände: `#liste` (Einstellungen › Erweiterungen), `#einstellungen` (Felder aus dem Schema aufgeklappt), `#vertrauen` (Frage beim ersten Öffnen), `#vertrauen-erneut` (nach einer Änderung, „neu“/„geändert“), `#abgestuerzt` (leise Meldung im Hinweisstapel, Liste „fehlgeschlagen · abgestürzt“), `#abgesichert` (abgesicherter Start), `#entwickler` (Entwicklermodus).
- Randfälle: `&nur-eingebaut`, `&jeder-grund` (abgestürzt, lädt nicht, zu neu, braucht, nicht vertraut), `&lange-namen`; Lastdaten `&last` (20 Nutzer-Erweiterungen); `&lang=en`.
- Status als Wort: an, aus, braucht „X“, fehlgeschlagen · Grund, nicht vertraut. Nur „fehlgeschlagen“ ist rot (Fehler), alle anderen grau: keine Sitzungsfarbe für Erweiterungen.

Offene Fragen an den Product Owner:

1. **Ort der Gruppe:** am Ende der Seite (nach „Dieser Ordner“), wie gebaut, oder vor „Dieser Ordner“?
2. **Feste Kernteile:** eine Zeile „Immer an: Sessions · Terminal · Dateien · Feature Backlog · Fenster · Einrichtung“ (gebaut) oder je eine Zeile ohne Schalter? Heißen „Rahmen“ und „Einrichtung“ in der Oberfläche so?
3. **Vertrauensfrage ohne Satz:** Der Dialog nennt nur Erweiterungen und ihre Teile („nur Dateien“, „Oberfläche“, „Oberfläche und Node“), keinen Satz zum Risiko. Reicht das, oder braucht es eine Zeile wie „Code aus diesem Ordner läuft mit deinen Rechten“?
4. **Meldung nach dem Absturz:** Der Hinweisstapel hat heute nur „Schließen“. Soll die Meldung einen Knopf „Erweiterungen“ bekommen, der zur Gruppe springt (braucht eine Aktion an Fensterhinweisen)?
5. **Abgesicherter Start:** reicht der einmalige Hinweis plus Zeile in der Gruppe, oder soll er dauerhaft sichtbar sein (Titelzeile, Statusleiste)? Soll es in der Gruppe auch einen Knopf „Ohne Erweiterungen neu starten“ geben, oder nur Menü und Schalter (Q23)?
6. **Viele Erweiterungen:** Mit `&last` steht ein Fehlschlag aus dem Ordner unter dem ersten Bild. Eine ruhige Summenzeile unter der Überschrift („1 fehlgeschlagen“)?
7. **Entwicklermodus:** „Neu laden“ an jeder Nutzer-Erweiterung, oder nur an denen im Entwicklungsordner (Q36), die dann als eigener Abschnitt erscheinen?
8. **Texte:** „zu neu für diese Version“ für `incompatible-version`, „lädt nicht“ für `load-failed`, „Vertrauen und starten“ / „Nicht starten“, „Ohne Erweiterungen neu starten“: so festlegen?
