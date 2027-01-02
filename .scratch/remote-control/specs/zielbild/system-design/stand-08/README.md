# Stand 08 · Chats nach Agenten

[Mobile Demo herunterladen](https://github.com/Luis85/Minimap-Fork/raw/refs/heads/concept/system-design-minimap/.scratch/remote-control/specs/zielbild/system-design/stand-08/Chats.html) · [Abgleich mit main](#abgleich-mit-main)

Du möchtest Design antworten und danach eine andere Idee mit demselben Agenten besprechen. Der Hauptchat bleibt dabei erhalten. Die [HTML-Demo](Chats.html) läuft lokal im Browser. Neuladen setzt die Beispiele zurück.

## 01 · Wer braucht mich?

Jeder Agent im Projekt hat eine Zeile. Sie zeigt bevorzugt eine offene Frage, sonst die letzte Aktivität aus den eigenen Sessions. Die Zahl zählt ungelesene Sessions einschließlich Teilnahmen. Sie zählt keine einzelnen Nachrichten.

Tippe auf **Design**. Über das Baumsymbol oben rechts erreichst du alternativ die Hierarchie mit allen Sessions des Projekts.

![Agenten mit Vorschau, Uhrzeit und ungelesenen Sessions](01-chats.png)

## 02 · Mit Design weiterschreiben

Oben bleibt der Hauptchat. Darunter siehst du die eigenen Sessions mit ihren Abzweigungen und die Gespräche, an denen Design teilnimmt. Der Composer schreibt direkt in den Hauptchat. Die kleine Zielzeile erklärt, welches der sichtbaren Gespräche die Nachricht erhält.

Schreibe „Ja, bitte an ihrem Platz lassen.“ Sende noch nicht.

![Hauptchat, eigene Sessions und Teilnahmen von Design](02-design.png)

## 03 · Eine gemeinsame Session öffnen

Öffne **Offline einkaufen**. Entwicklung führt das Gespräch, Design nimmt teil. Hier schreibst du in genau diese Session. Gehe zurück. Dein vorbereiteter Text wartet im Hauptchat.

Die Unterhaltung ist auch bei Entwicklung sichtbar. Öffnest du sie bei Design, verschwindet ihr Ungelesen-Hinweis an beiden Stellen.

![Gemeinsame Session von Entwicklung und Design](03-teilnahme.png)

## 04 · Ein anderes Thema anfangen

Wähle **Neue Session**. Schreibe „Wie könnte eine geteilte Liste aussehen?“ Du beginnst ohne den Verlauf des Hauptchats. Wähle zunächst **Zurück zum Hauptchat**. Es entsteht noch kein Eintrag.

![Neuer Entwurf mit Design ohne bisherigen Verlauf](04-neu.png)

## 05 · Die erste Antwort senden

Deine vorbereitete Antwort ist wieder da. Sende sie. Der Hauptchat öffnet sich mit der Nachricht. Gehe zurück und tippe erneut auf **Neue Session**. Auch der zweite Entwurf ist erhalten. Sende ihn jetzt.

![Der Text für den Hauptchat ist erhalten](05-antwort.png)

## 06 · Wiederfinden

Gehe zurück. Die neue Session steht unter **Eigene Sessions**. Der Hauptchat bleibt oben und zeigt deine Antwort. Eine neue Session ersetzt ihn nie.

![Das neue Thema steht getrennt unter dem Hauptchat](06-danach.png)

## Abgleich mit main

Gelesen wurde [MichaelKayos/Minimap · eec81e459b](https://github.com/MichaelKayos/Minimap/tree/eec81e459b68c8c06ac1cca6f6e1dc0e0c0080f3). Nur die mobile Chat-Übersicht wird hier weitergedacht. Der Gesprächsausschnitt dient zur Prüfung des Ziels und des Rückwegs.

- [SessionList](https://github.com/MichaelKayos/Minimap/blob/eec81e459b68c8c06ac1cca6f6e1dc0e0c0080f3/src/renderer/src/phone/components/sessions/SessionList.vue) filtert nach Projekt und ordnet Gesprächsbäume. Der Entwurf ergänzt eine Agentenliste. Die vorhandene Hierarchie bleibt als zweiter Zugang wichtig, auch für Sessions ohne Zuordnung. In der Demo ist sie vereinfacht.
- [RemoteRow](https://github.com/MichaelKayos/Minimap/blob/eec81e459b68c8c06ac1cca6f6e1dc0e0c0080f3/src/shared/remote/index.ts#L279-L322) liefert unter anderem Frage, Vorschau, Lesestatus, Aktivitätsalter und Ursprünge. Für diese Ansicht fehlen dort die ausdrückliche Zuordnung des verantwortlichen Agenten, die Teilnehmer und die Hauptchat-Kennung je Projekt und Agent. Anbieter und Verzweigungen reichen dafür nicht aus.
- Bei der Umsetzung sollten SessionRow, TreeFold, TabBar und [SessionDock](https://github.com/MichaelKayos/Minimap/blob/eec81e459b68c8c06ac1cca6f6e1dc0e0c0080f3/src/renderer/src/phone/components/sessions/SessionDock.vue) weiterverwendet werden. Es gelten die Schreibrechte des Zielgesprächs. Beim Verbindungsverlust bleibt der Entwurf am ursprünglichen Ziel. Fehlt das Ziel, darf keine andere Session einspringen.
- Die Demo nutzt Inter, die dunklen Farben von Remote Control und Lucide. Sie simuliert nur Chats mit Beispieldaten. Die übrigen Reiter, Anbieter, Rechteprüfung und Synchronisierung sind nicht angebunden. Das Plus zeigt nur die für diesen Test relevanten Session-Aktionen.

**Vorschläge zur Prüfung** · Ein Hauptchat je Agent und Projekt. Offene Fragen haben in der Vorschau Vorrang. Eine neue Session entsteht beim ersten Senden. Die Entwürfe der beiden Ziele bleiben unabhängig.

[Alle Stände](../README.md) · [Composer aus Stand 07](../stand-07/README.md)
