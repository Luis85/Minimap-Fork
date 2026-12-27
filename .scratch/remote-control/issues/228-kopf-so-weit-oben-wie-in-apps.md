# 228: Der Kopf sitzt so weit oben wie in einer installierten App

**What to build:** In der Homescreen-App beginnt der Kopf direkt unter der Uhr und ist scharf, statt mit Abstand unter dem unscharfen Streifen von iOS.

**Type:** task

**Status:** wontfix

Meldung: FB-032, FB-076 · Verwandt: 39 (Rand oben), 209 (Kopf unter dem unscharfen Streifen), 219 (Kopf bleibt ruhig), 132 (neuer Kopf)

## Anlass

Der Nutzer am 26.12.2026, nachdem 209 am iPhone lief: „wieso kann der header nicht weiter oben sein? Können wir den header nicht über dem blur haben? Bei apps sehe ich auch, dass sie wesentlich weiter oben anschlagen“.

**Nutzen:** Eine Zeile mehr Verlauf, und die Seite wirkt wie eine App.

## Befund

**Gemessen an zwei Bildschirmfotos des Nutzers** (iPhone 14, iOS 27.2, umgerechnet auf 390 × 844 Punkte, vom oberen Bildschirmrand):

| Was | Minimap | andere App |
| --- | --- | --- |
| Mitte der Knöpfe im Kopf | etwa 100 | etwa 69 |

Der Kopf von Minimap sitzt also rund 31 Punkte tiefer.

**Belegt** (nur gelesen):

- Die Seite beginnt nach der Messung in 209 erst unter der Statusleiste (47 Punkte). Darunter hält sie weitere 28 Punkte frei, weil iOS diesen Streifen unscharf zeichnet (`BLUR` in `status-bar.ts`). Mit 16 Punkten lag der Titel im unscharfen Bereich.
- `index.html` setzt nur `theme-color`. Die Angabe `apple-mobile-web-app-status-bar-style` fehlt; sie ist im ganzen Projekt noch nicht versucht worden.

**Vermutet, am Gerät zu prüfen:** Mit dem Wert `black-translucent` beginnt die Seite ganz oben hinter der Uhr und bestimmt den Platz selbst. Ob iOS 27 dann trotzdem einen unscharfen Streifen über den Kopf legt, ist offen. Den Streifen zeichnet iOS über der Seite; mit einer höheren Ebene im Stil der Seite kommt der Kopf nicht darüber.

**Risiko:** iOS liest solche Angaben möglicherweise nur beim Hinzufügen zum Homescreen. Dann müsste der Nutzer die Seite neu hinzufügen und vielleicht neu koppeln, denn die neue Kopie kann einen eigenen Speicher haben.

## Neu am 27.12.2026 (FB-076)

Der Nutzer: „Untersuche nochmal ob der header nicht höher gesetzt werden kann ohne unter den ios blur zu kommen“.

**Belegt:**

- `black-translucent` nimmt den unscharfen Streifen nicht weg. Ein Bericht vom 28.11.2026 in [WebKit 301994](https://bugs.webkit.org/show_bug.cgi?id=301994) zeigt ihn mit dieser Angabe auf einem iPhone 13 Pro mit iOS 27.2.1 (Rand oben 47 Punkte wie beim iPhone 14 des Nutzers); noch 67 Punkte unter dem Bildschirmrand ist eine Überschrift weich. Ein Kommentar vom 09.12.2026 beschreibt dasselbe für ein iPhone 14.
- WebKit-Entwickler nennen die Angabe veraltet und raten davon ab ([WebKit 317153](https://bugs.webkit.org/show_bug.cgi?id=317153)). Einen unterstützten Schalter für den Streifen nennt keine gelesene Quelle.
- Der Streifen endet nach der Messung in 209 zwischen 80 und 89 Punkten. Im Chat beginnt der Titel über seinem Status heute rechnerisch bei etwa 82. Dort ist kein Platz mehr.
- Der Kopf ist mindestens 56 Punkte hoch (`min-h-14` in `ScreenTop.vue`), die Knöpfe darin nur 44.

**Folgerung:** Die Höhe der anderen App (Mitte der Knöpfe bei 69) ist scharf nicht erreichbar. Gewinnen lässt sich nur im Kopf selbst:

| Weg | Gewinn für den Verlauf (gerechnet) | Preis |
| --- | --- | --- |
| Kopf 48 statt 56 Punkte hoch | 8 Punkte, Knöpfe 4 höher | Im Chat rückt der Titel über seinem Status auf etwa 78, also wieder in den Streifen |
| Dazu Titel und Status in einer Zeile | 8 Punkte, Titel scharf ab etwa 88 | Lange Titel werden früher gekürzt |

**Vorschlag:** der zweite Weg, zuerst als Bild am iPhone. Die Kriterien zum Versuch mit `black-translucent` und zum neuen Hinzufügen entfallen damit, wenn die Projektleitung zustimmt.

## Abnahmekriterien

Für den neuen Vorschlag:

- [ ] Vor dem Bau ist am iPhone des Nutzers verglichen, was scharf bleibt: heutiger Kopf und Kopf in einer Zeile mit 48 Punkten.
  - Prüfung: review · am iPhone · Nutzer
- [ ] Der Kopf ist in jeder Ansicht höchstens 48 Punkte hoch, und Titel, Status und Zeichen liegen vollständig unter dem Streifen. Die Ziele bleiben 44 Punkte groß.
  - Prüfung: critical · Messung im Browser mit den Maßen des iPhone 14, dazu am iPhone · Nutzer
- [ ] Der Status bleibt neben einem langen Titel lesbar; der volle Titel steht in „Mehr zum Chat“.
  - Prüfung: standard · Komponententest

Bisherige Kriterien:


- [ ] Am iPhone vom Homescreen ist geprüft, ob und wie sich der unscharfe Streifen verschieben oder abschalten lässt, mit Quelle bei Apple oder WebKit. Dabei sind `innerHeight` und `env(safe-area-inset-top)` am Gerät ausgelesen. Das Ergebnis steht in den Comments, auch wenn nichts hilft.
  - Prüfung: review · am Gerät · Nutzer
- [ ] Der Versuch läuft neben der vorhandenen App auf dem Homescreen. Die bestehende Kopplung bleibt dabei erhalten.
  - Prüfung: critical · am Gerät · manual
- [ ] Geht es, sitzt die Mitte der Knöpfe höchstens 75 Punkte unter dem Bildschirmrand (iPhone 14), und Titel, Status und Knöpfe sind scharf. Nichts liegt unter Uhr oder Kamera.
  - Prüfung: critical · Unit-Test mit den Maßen, dazu am iPhone · Nutzer
- [ ] Braucht es ein neues Hinzufügen zum Homescreen, sagt die Seite das in den Einstellungen mit den nötigen Schritten. Wer es nicht tut, behält den heutigen Stand.
  - Prüfung: standard · Komponententest · manual
- [ ] Geht es nicht, bleibt der heutige Abstand, und der Nutzer erfährt den Grund.
  - Prüfung: review · Comments
- [ ] Safari, Querformat, iPad, iPhones mit Home-Taste und Android bleiben unverändert. Beim Tippen bleibt der Kopf an seiner Stelle (219).
  - Prüfung: standard · Unit-Test je Fall, dazu am iPhone · manual

## Comments

- 26.12.2026, Feedback: Annahme: Vorbild ist die Höhe des Kopfs in der anderen App, nicht ihr durchscheinender Verlauf dahinter. Die Bilder liegen nicht im Repository, weil sie Chatinhalte zeigen.
- 26.12.2026, Projektleitung: Angenommen, nach 219. Zuerst nur der Versuch, neben der vorhandenen App; die Kopplung des Nutzers bleibt. Muss er die Seite dafür neu hinzufügen, vorher fragen.
- 26.12.2026, Umsetzung: Recherche und Versuch vorbereitet, an der App nichts geändert.
  - **Angabe:** `black-translucent` legt die Seite hinter die Uhr ([Apple, archiviert](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariHTMLRef/Articles/MetaTags.html)). In [WebKit 317153](https://bugs.webkit.org/show_bug.cgi?id=317153) nennt ein Kommentar sie seit mehreren Fassungen veraltet und rät, sie wegzulassen. So ist es bei uns heute.
  - **Unscharfer Streifen:** Einen Schalter dafür nennt keine gelesene Quelle. Für iOS 27.2 und 27.2.1 beschreiben ihn Nutzer in [WebKit 301994](https://bugs.webkit.org/show_bug.cgi?id=301994), wieder offen; „Transparenz reduzieren“ nehme ihn weg, schneide aber oben Inhalt ab.
  - **Risiko:** Für neu hinzugefügte Symbole melden Nutzer unter iOS 26.3 bis 27.3 eine zu niedrige Seite mit leerem Streifen ([WebKit 313800](https://bugs.webkit.org/show_bug.cgi?id=313800)). Mehrere Berichte sagen, dass iOS die Angabe nur beim Hinzufügen liest; von Apple bestätigt ist das nicht.
  - **Erwartung:** eher kein Gewinn, sicher erst nach der Messung am iPhone. Dafür liegt eine [Messseite](../prototype/kopf-oben/README.md) bereit, mit eigenem Port und eigenen Symbolen; in Chromium geladen, am iPhone noch nicht.
- 26.12.2026, Projektleitung: Vom Nutzer zurückgestellt; nach der Recherche ist eher kein Gewinn zu erwarten. Die Messseite bleibt liegen und wird nicht gestartet.
- 27.12.2026, Feedback: Auf Wunsch des Nutzers erneut untersucht, nur gelesen und gerechnet. Die Werte zum heutigen Kopf folgen aus 47 + 28 Punkten Abstand und den Maßen in `ScreenTop.vue`.
- 27.12.2026, Projektleitung: Einverstanden, die bisherigen Kriterien zu `black-translucent` und zum neuen Hinzufügen entfallen; das letzte (andere Geräte unverändert, 219) gilt weiter. Der Nutzer ist gefragt, ob ihm der Gewinn von 8 Punkten früher gekürzte Titel wert ist. Bis dahin nicht bauen.
- 27.12.2026, Entscheidung des Nutzers: Der flachere Kopf wird nicht gebaut, der Gewinn ist ihm zu klein. Der heutige Kopf bleibt.
