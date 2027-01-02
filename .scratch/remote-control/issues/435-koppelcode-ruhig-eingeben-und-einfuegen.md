# 435: Den Code beim Koppeln ruhig eintippen und einfügen

**What to build:** Beim Koppeln steht das Codefeld still, während man tippt, und ein kopierter Code lässt sich mit einem Griff einfügen.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-148, FB-149 · Verwandt: 137 (Koppeln nach dem Zielbild), 219 (Sprünge beim Fokus), 243 (Einfügen im Eingabefeld)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 29.12.2026: „wenn ich ein gerät koppel und den code eingebe springen die inputs bei jeder eingabe, es lässt sich kein code copy-paste einfügen“

## Was passieren sollte

Beim Tippen bewegt sich nichts. Ein kopierter Code füllt alle Stellen und koppelt, wie nach der letzten getippten Ziffer.

## Schritte zum Nachstellen

1. Am Rechner einen Code zum Koppeln erzeugen, am Handy die Adresse ohne QR-Code öffnen.
2. Ziffern eintippen: Die Felder springen bei jeder Eingabe.
3. Einen kopierten Code einfügen: Es kommt nichts oder nicht der ganze Code an.

## Ursache

**Belegt** (nur gelesen, 29.12.2026):

- `PairingView.vue` benutzt sechs einzelne Eingabefelder (`UPinInput`). Nach jeder Ziffer wandert der Fokus in das nächste Feld.
- `use-visible-area.ts` hört auf jeden Wechsel des Fokus. `centred-field.ts` hält fest, dass iOS die Seite beim Fokussieren verschiebt (am Gerät gemessen, 219). Der Schutz davor greift nur, solange die Tastatur noch nicht offen ist.
- Das Einfügen behandelt die Bibliothek (`reka-ui`, `PinInputInput`) auf zwei Wegen: beim Ereignis `paste` mit Inhalt der Zwischenablage kommt der ganze Code an. Kommt der Text nur als Eingabe ohne diese Angabe, behält sie allein das letzte Zeichen.

**Vermutet:** Das Springen kommt vom Wechsel des Fokus bei offener Tastatur. Beim Einfügen kommt der Code über einen Weg an, den die Bibliothek nicht erkennt, etwa über den Vorschlag der Tastatur, oder das Menü „Einsetzen“ erscheint an den schmalen Feldern nicht. Beides ist am iPhone nicht nachgestellt; 137 hat das Einfügen nur in Tests belegt.

## Vorschlag

Ein einziges Eingabefeld, das wie sechs Stellen aussieht. Der Fokus bleibt darin, und das Einfügen macht der Browser selbst. Dazu ein Knopf „Einfügen“ wie im Menü am Plus (`clipboard.ts`), wo der Browser das erlaubt.

## Abnahmekriterien

- [ ] Nach dem Einspielen ist am iPhone geprüft, dass nichts springt und jeder Weg zum Einfügen geht: „Einsetzen“ nach langem Drücken, Vorschlag der Tastatur, in Safari und als App vom Homescreen.
  - Prüfung: critical · Probe am iPhone, Ergebnis hier · Nutzer
- [ ] Beim Eintippen und Löschen aller sechs Ziffern bewegt sich nichts außer dem Inhalt des Felds.
  - Prüfung: critical · Messung der Lage je Eingabe im Browser, danach am iPhone · Nutzer
- [ ] Ein kopierter Code lässt sich an jeder Stelle einfügen, auch mit Leerzeichen, Bindestrich oder Umbruch, und koppelt sofort.
  - Prüfung: critical · Komponententest je Weg, danach am iPhone · Nutzer
- [x] Enthält die Zwischenablage keinen sechsstelligen Code, sagt die Seite das. Schon Getipptes bleibt stehen.
  - Prüfung: standard · Komponententest
- [x] Ein falscher Code leert das Feld und lässt sich ohne weiteren Tipp neu eingeben. Kein Code wird doppelt eingelöst.
  - Prüfung: critical · Komponententest
- [x] Der eingefügte Code erscheint weder in Protokollen noch in der Adresse.
  - Prüfung: critical · Test · standard
- [x] Vorleser nennen das Feld und wie viele Ziffern fehlen; Zifferntastatur wie bisher.
  - Prüfung: standard · Komponententest
- [x] Bei 390 und 320 px sind alle sechs Stellen ganz zu sehen.
  - Prüfung: standard · Bilder

## Comments

- 29.12.2026, Feedback: angelegt aus FB-148 und FB-149, ein Ticket, weil beides an den sechs Einzelfeldern hängt. Annahme: gemeldet am iPhone.
- 29.12.2026, Projektleitung: Freigegeben, kommt in #372, weil es ein sichtbarer Fehler beim ersten Eindruck ist. Gebaut wird ein einziges Feld wie vorgeschlagen. Die Probe am iPhone hält den Bau nicht auf: Das eine Feld beseitigt beide vermuteten Ursachen, der Nutzer prüft am Gerät nach dem Einspielen. Bleibt dort ein Sprung oder scheitert das Einfügen, wird die Ursache dann am Gerät gesucht. Grenzen beim Koppeln (Ablauf, Zahl der Versuche) bleiben unverändert.
- 29.12.2026, Umsetzung: Gebaut im selben Push wie 373 und 383. Ein Feld (`CodeField.vue`), das wie sechs Stellen aussieht; Einfügen über das Menü, einen Vorschlag der Tastatur oder den Knopf „Einfügen“. Gemessen im Browser bei 390 × 844, 390 × 400 und 320 × 568: Beim Tippen, beim Löschen und nach einem falschen Code bewegt sich nichts, alle sechs Stellen sind ganz zu sehen. 23 Tests zum Feld und zum Lesen des Codes sind grün. Der Code geht nur in der Kopfzeile der Anfrage an den Rechner; der Adapter für Remote Control schreibt nichts ins Protokoll (im Code nachgesehen, die Adresse prüft ein Test). Offen: Tippen und Einfügen am iPhone, beides prüft der Nutzer nach dem Einspielen.
- 29.12.2026, Projektleitung: **Cloud: kein P1 oder P2, drei P3, bitte mit dem nächsten passenden Push.** (1) „Einfügen“ sperren, solange die Zwischenablage gelesen wird; sonst kostet ein Doppeltipp zwei der fünf Versuche. (2) Zuerst prüfen, ob der ganze neue Inhalt genau sechs Ziffern hat; heute scheitert der Vorschlag der Tastatur, wenn schon „123“ im Feld steht. (3) Nur sechs zusammenhängende Ziffern oder die übliche Schreibweise mit einem Trenner gelten; „2026-12“ ist kein Code.
- 29.12.2026, Umsetzung, **zu den P3 der Cloud, alle drei behoben:** Solange die Zwischenablage gelesen wird, ist „Einfügen“ gesperrt, ein Doppeltipp löst den Code nur einmal ein. Hat der ganze neue Inhalt genau sechs Ziffern, gilt er, auch wenn schon „123“ dastand. Als Code gelten nur sechs Ziffern am Stück oder zwei Dreiergruppen mit einem Trenner; „2026-12“ und „12-34-56“ nicht. Tests: `PairingCode.test.ts`, `pairing/code.node.test.ts`.
- 29.12.2026, Projektleitung: **Cloud: P3 1 bis 3 behoben. Einer ist neu:** „0171 123 456“ gilt als Code und kostet einen Versuch (`pairing/code.ts:6-7`). Davor und danach darf keine weitere Ziffer stehen, auch nicht nach einem Leerzeichen.
