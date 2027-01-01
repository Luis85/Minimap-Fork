---
stage: verify
---

# 368: Erlaubnisse gelten am Server wie in der App

**What to build:** Am Server gelten „Für diesen Chat erlauben“ und „Alles erlauben“ wie in der App. Was der Nutzer für einen Chat schon erlaubt hat, wird dort nicht wieder gefragt.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 57 („Alles erlauben“ hält), 145 und 146 (Server, Geräte), 367 (Freigaben reagieren sofort), 366 (Server als Dienst)

Plan: [Remote Control per CLI](../specs/cli-server.md)

## Anlass

Der Nutzer arbeitet seit dem 28.12.2026, 23:56 Uhr, über den Server und wird dort ständig gefragt. Am 27.12.2026 hatte er „Alles erlauben“ dort gesperrt (E329). Auf die Frage, ob es am Server gehen soll, antwortete er am 29.12.2026: „wir müssen die permissions jetzt angehen.“

## Ursache

**Belegt** (gelesen auf `e0f3806e1a`):

- `serve-share.ts` ruft `withholdAllowances()`: Ein gespeichertes „Alles erlauben“ ruht, solange der Server läuft.
- `served-ways.ts` nimmt `allow-all` nicht an, und `reads.ts` blendet beide weitergehenden Antworten aus. Übrig bleibt je Befehl ein einzelnes Ja.

**Vorarbeit:** `174f833a41` auf `fix/hauptthread-protokoll` schaltet „Alles erlauben“ frei, mit beiden Rechten des Geräts. „Für diesen Chat erlauben“ bleibt dort noch gesperrt.

## Abnahmekriterien

- [x] „Alles erlauben“ lässt sich am Server am Chat und beim Start wählen, braucht beide Rechte des Geräts und fragt vorher nach, wie in der App.
  - Prüfung: critical · Vertragstest mit und ohne jedes der Rechte · standard
- [x] Ein früher gewähltes „Alles erlauben“ gilt am Server nur, wenn der Nutzer es an einem Gerät mit beiden Rechten gewählt hat oder am Rechner; „Wieder fragen“ nimmt es zurück.
  - Prüfung: critical · Test mit Wechsel zwischen App und Server · standard
- [x] „Für diesen Chat erlauben“ gilt am Server mit derselben Reichweite wie in der App.
  - Prüfung: critical · Vertragstest · standard
- [x] Wird dem Gerät ein Recht genommen, kann es sofort nichts mehr erlauben.
  - Prüfung: critical · Test mit Entzug bei offener Verbindung · standard
- [x] E329 trägt die neue Entscheidung, die Anleitung stimmt.
  - Prüfung: standard · review

## Nachtrag aus der Sicherheitsprüfung (29.12.2026)

- [x] Ein Auftrag löst nie mehr aus, als sein Absender selbst freigeben dürfte. Geprüft wird an einer Stelle im Kern, beim Annehmen und noch einmal beim Übergeben: Folgeauftrag, Nachricht in den laufenden Auftrag, wartende Nachricht, Fortsetzen und Zustimmung zum Wecken, in App und Server gleich.
  - Prüfung: critical · Test mit entzogenen Rechten je Weg, für App und Server; unabhängige Nachprüfung · standard
- [x] Eine wartende Nachricht kennt ihr Gerät. Fehlt ihm beim Übergeben das Recht, wartet sie sichtbar weiter; sie geht nicht verloren und nicht still hinaus.
  - Prüfung: critical · Test · standard
- [x] Ein Auftrag in ein Terminal verlangt immer das Recht für Freigaben, geprüft am Tor und noch einmal bei der Zustellung. Ohne das Recht ist das Eingabefeld dort am Handy gesperrt und nennt den Grund; getippter Text bleibt stehen.
  - Prüfung: critical · Test am Tor; Test mit Entzug zwischen Annahme und Zustellung; Komponententest · standard
- [x] Jede gemerkte Erlaubnis kennt das Gerät, das sie gab. Beim Entziehen eines Rechts oder Entfernen des Geräts nennt Minimap die Chats, in denen sie noch gilt, und bietet das Zurücknehmen an.
  - Prüfung: critical · Test · standard

## Comments

- 29.12.2026, Projektleitung: Angelegt und freigegeben, noch in #372. Bekannte Lücke bis 366: Rechte der Geräte nimmt der Server über eine Datei an, in die auch ein Agent schreiben kann.
- 29.12.2026, Projektleitung: Geht in 369 auf (ein Weg für App und Server). Die Kriterien hier gelten dort mit.
- 29.12.2026, Projektleitung: Entscheidung des Nutzers: „wir haben an den server freigaben bereits gearbeitet, sie kommen in den pr“. Kommt ganz in #372, unabhängig vom Rest aus 369.
- 29.12.2026, Umsetzung: **Gebaut** (`d8fd416d38`, `40db773da9`, `fe9d7994c9`, noch nicht gepusht). Belege in `server-allowances.test.ts` an einem echten Server: jedes Recht einzeln und beide (403, 409, 403, 204), „Für diesen Chat erlauben“, Entzug bei offener Verbindung und während eine Antwort unterwegs ist, ein Chat außerhalb der gewählten Projekte. Das Einmal-Ja am Start prüft `served-ways.test.ts`. Mit im Commit: Der Gelesen-Stand vom Handy gilt am Server (FB-141).
- 29.12.2026, Umsetzung: **Unabhängig geprüft** von einem frischen Subagenten, der nur las und nichts ausführte. Kein Fund, mit dem ein Gerät ohne die Rechte etwas erlauben kann. Behoben: Ein Start, dem beim Öffnen das Recht entzogen wird, konnte „Alles erlauben“ am liegen gebliebenen Chat speichern. Die Anleitung zum Ende des Servers und ADR 0053 stimmten nicht mehr. **Offen, bitte entscheiden:**
  1. **Früher gewähltes „Alles erlauben“ (Kriterium 2, nicht abgehakt).** Gespeichert ist nur „an“, nicht von wem. Zwischen dem 26.12., 01:02 Uhr und dem 27.12., 17:49 Uhr genügte im Stand dieses Branches dafür das Recht **Freigaben und Terminaleingaben**. Ein Chat aus dieser Zeit gilt jetzt auch am Server, ohne dass sich die Quelle prüfen lässt. Vorschlag: so lassen, wenn alle gekoppelten Geräte dem Nutzer gehören; sonst einmal alle zurücksetzen.
  2. **Ein Gerät ohne Zusatzrechte in einem Chat mit „Alles erlauben“.** Senden darf jedes gekoppelte Gerät. Was es dort beauftragt, führt der Chat ohne Rückfrage aus, auch Befehle. In der App ist das schon so, am Server ist es neu. Vorschlag: In solchen Chats braucht auch das Senden das Recht für Freigaben, in App und Server gleich.
  3. **Bestand, unverändert:** „Für diesen Chat erlauben“ für eine harmlose Datei gilt auch für `.env`, und „Alles erlauben“ gibt eine am Handy zurückgehaltene `.env`-Änderung frei. Beides ist in der App ebenso.
- 29.12.2026, Umsetzung: Kriterium 2 nach der Antwort der Projektleitung von 01:11 Uhr abgehakt: Frühere Wahlen gelten, die Quelle steht nicht im Bestand. Senden in Chats mit „Alles erlauben“ verlangt künftig das Recht für Freigaben, gebaut wird das mit 369. Zu `.env` gibt es 370.
- 29.12.2026, Projektleitung: Die unabhängige Prüfung der Cloud (`a59dc91b2f` bis `115c11bda4`) nennt eine Lücke, die vor dem Merge zu muss: Ein Gerät ohne beide Rechte kann in einem Chat mit „Alles erlauben“ weiter senden, und der Agent handelt dann ohne Mensch (`orders.ts:199-210`, `native-chat.ts`, `native-answers.ts`). Darum die drei neuen Kriterien, Zuschnitt nach dem Architekten. Die übrige Rechteprüfung hält.
- 29.12.2026, Umsetzung: **Lücke beim Senden geschlossen, noch nicht gepusht.** Eine Regel im Kern (`order-right.ts`): Gilt in einem Chat eine gemerkte Erlaubnis, braucht jeder Auftrag das Recht für Freigaben, beim Annehmen und unmittelbar vor der Übergabe. Sie gilt für Folgeauftrag, Nachricht in den laufenden Auftrag, wartende Nachricht, Fortsetzen und Wecken.
  - **Wartende Nachricht:** hält sichtbar an, andere gehen vor; kommt das Recht zurück, geht sie von selbst ab.
  - **Erlaubnis kennt ihr Gerät:** auch nach einem Neustart. Die Geräteansicht nennt die Chats, in denen sie noch gilt, mit „Zurücknehmen“.
  - **Bleibt so:** Frühere Erlaubnisse und Weckungen nennen kein Gerät und gelten wie am Rechner gegeben. Terminal-Sessions verlangen beim Senden weiter nur die Kopplung, denn Minimap weiß nicht, ob ein fremdes Terminal ohne Rückfrage arbeitet.
  - **Offen:** Am Terminal des Servers steht die Liste erst mit 369, wo es dieselbe Freigabe bedient. Das dritte Kriterium bleibt darum bis dahin offen.
- 29.12.2026, Projektleitung: **Liste der Geräte:** Das Ja zu Ereignissen zählt als gemerkte Erlaubnis, denn es löst spätere Läufe aus. Das Ja zu Berichten zählt nicht, es bleibt in den Einstellungen des Projekts widerrufbar. Kommt mit 369.
- 29.12.2026, Umsetzung: Die beiden ersten neuen Kriterien abgehakt, Belege in `order-right.test.ts`. Tests für Uhrzeit und Abos mit fehlendem Recht, in App und Server, sind geschrieben und kommen mit 369, ebenso das Zurücknehmen am Terminal und das Ja zu Ereignissen in der Geräteliste.
- 29.12.2026, Projektleitung: **Nachprüfung der Cloud bis `ecb54f3015`:** Die Lücke ist geschlossen, alle Proben wiederholt. Neu als Kriterium, vor dem Merge: Aufträge in Terminals (`permissionFor` in `device-admission.ts:84`). Zuschnitt: Kanal, `20261229T024933-architekt-…`; `sessions.send` und `sessions.steer` nicht anfassen. Dazu ein Satz in Anleitung und `docs/breaking-changes.md` und in der Kopplungsansicht einer zu Ideen-Chats (ADR 0053).
- 29.12.2026, Projektleitung: **Kleinere Funde, nach dem Merge und vor 0.1.0,** bitte als ein Ticket anlegen: Berichte aus geschlossenen Ordnern sind für ein Gerät sichtbar (`pages.ts`, zuerst); alte Einträge ohne Gerät einmal in der Geräteliste zeigen; ein zweites Gerät, das „Alles erlauben“ bestätigt, fehlt in der Liste; ein fertiges Ergebnis der Sessionliste bleibt nach einem Entzug rund 3 s abholbar.
- 29.12.2026, Umsetzung: **Aufträge in Terminals** gebaut (`53502721d9`, Testerwartung `1966229c16`). Das Tor verlangt das Recht bei der Annahme und bei der Zustellung; wird es nach dem Einfügen entzogen, folgt kein Enter. Belege: `terminal-gate.test.ts` (Entzug zwischen Annahme und Zustellung, Entzug vor Enter), `device-admission.test.ts`, `PhoneApp.test.ts`. Am Handy steht an der Stelle des Feldes „Nur lesen · Gerät nicht freigeschaltet“ mit dem Weg zu den Rechten; schon getippter Text bleibt darüber sichtbar und steht wieder im Feld, sobald das Recht da ist. Anleitung, `breaking-changes.md`, ADR 0054 und der Satz zu Ideen-Chats sind nachgezogen.
- 29.12.2026, Umsetzung: Die kleineren Funde stehen in 398.
- 29.12.2026, Projektleitung: „Fortsetzen“ darf die wartende Nachricht eines anderen Geräts weiter abschicken, wenn deren Absender das Recht hat und das fortsetzende Gerät es ebenfalls hat. Es bleibt, wie es war.
- 29.12.2026, Umsetzung: Die gemerkten Erlaubnisse mit ihrem Gerät sind mit 369 gebaut, auch die zu Ereignissen. In der App stehen sie in der Geräteliste, am Terminal unter `geräte` mit `zurücknehmen 1`. Tests: `left-allowances.test.ts`, `RemoteDevices.test.ts`, `serve-devices.test.ts`, `server-wakes.test.ts`. Noch nicht gepusht.
- 29.12.2026, Umsetzung: Rückmeldung des Nutzers am iPhone mit `c2d9553dcd`: Er konnte eine Frage von Minimap beantworten, ohne dass nur „busy“ kam.
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
