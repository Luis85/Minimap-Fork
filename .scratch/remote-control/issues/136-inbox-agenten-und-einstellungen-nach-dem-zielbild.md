# 136: Inbox, Agenten und Einstellungen nach dem Zielbild

**What to build:** Die Einstellungen trennen „Projekt“ von „Dieses Gerät“; Inbox und Agenten benutzen dieselben Bausteine wie der Rest.

**Type:** task

**Blocked by:** 132

**Status:** ready-for-agent

Plan: [Informationsarchitektur](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/informationsarchitektur.md), I1, I2, E1 bis E3 · [Design-System](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/design-system.md), „Formular“

**Nutzen:** Man weiß, ob eine Einstellung für das Projekt oder nur für dieses Handy gilt.

## Hinweise zum Bau

- Watcher (#383), Teilen über Git (#388) und Feedback (#390) kommen mit ihren Pull Requests. Hier entsteht kein leerer Platz dafür.

## Abnahmekriterien

- [ ] Inbox, Unterhaltung, Agenten und Einstellungen sehen aus wie in `#I1`, `#I2`, `#E1`, `#E2` und `#E3`.
  - Prüfung: review · Bilder · manual
- [ ] Unter „Projekt“ stehen die Agenten, unter „Dieses Gerät“ Vorgaben für neue Chats, Benachrichtigen, Verbindung, Rechte, Fassung samt Update-Hinweisen (122), Installieren und Abmelden.
  - Prüfung: standard · Komponententest · manual
- [x] Beschriftungen stehen immer über dem Feld; Fehler erscheinen erst nach dem Versuch und am Feld.
  - Prüfung: standard · Komponententest
- [ ] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [ ] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [ ] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
- 27.12.2026, Umsetzung: **Örtlich gebaut, noch nicht gepusht.** Kriterien hake ich erst nach grüner CI an.
  - **Gebaut:** Einstellungen in „Projekt“ (Agenten) und „Dieses Gerät“ (alles übrige). Inbox, Unterhaltung und Agenten nutzen die Bausteine aus 133. Neu sind `FormField` (Beschriftung darüber, Fehler darunter), `SelectField` und `FactRow`; `FieldRow.vue` ist weg, ebenso die Stile für Zeilen und Angaben in `phone.css`.
  - **Neu gegenüber vorher:** „Speichern“ ist ohne Namen nicht mehr gesperrt; der Versuch sagt am Feld „Name fehlt.“ und führt dorthin. Ein vergebener Name und ein zu langer Rollenprompt stehen ebenfalls am Feld statt oben. Ist ein Projekt gewählt, nennt der Kopf der Inbox, wie viele in anderen auf dich warten.
  - **Geprüft:** 562 Komponententests der Handyseite, ESLint, statische Prüfung, Bau. Im Browser mit Beispieldaten bei 390 und 320 px, Deutsch und Englisch: Ziele ab 44 px, nichts Bedienbares abgeschnitten, Kontrast dunkel ab 6,71 zu 1. Dabei gefunden und behoben: „Allowed“ brach bei 320 px mitten im Wort.
  - **Abweichungen vom Zielbild:** Die Möglichkeiten einer Entscheidung stehen in der Nachricht statt über dem Eingabefeld, dort haben auch lange Platz. Agenten mehrerer Projekte stehen je Projekt mit eigenem Plus. „Lokal“ und „Veröffentlicht“ kommen mit #388. Der Satz, dass der Rechner die Rechte vergibt, fehlt, weil die Oberfläche keine Erklärungen trägt; ebenso der Satz über Zeichen, Farbe und Löschen.
  - **Geänderte Testerwartungen:** „Speichern“ ohne Namen ist bedienbar und meldet den Fehler, statt gesperrt zu sein. Die Angaben zum Gerät enthalten jetzt auch Rechner und Verbindung in derselben Liste. Der Weg zu den Rechten prüft „Sessions starten“, die Überschrift „Rechte dieses Geräts“ gibt es nicht mehr. Sonst nur Selektoren.
  - **Offen:** E2E, helles Farbschema, iPhone, der Schalter „Benachrichtigen“ im Browser (die Vorlage hat kein vertrauenswürdiges Zertifikat).
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 3 belegt. Offen: 2: Test für Vorgaben, Benachrichtigen und Fassung. 4: E2E. 5: am Gerät. 1, 6: Bilder, Durchsicht.
