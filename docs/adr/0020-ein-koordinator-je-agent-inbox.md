# Ein Koordinator je Agent Inbox

Entschieden am 12. Dezember 2026 für [Agent Inbox V2](../../.scratch/agent-inbox/specs/agent-inbox-v2.md) und den [gemeinsamen Vertrag](../../.scratch/agent-inbox/specs/inbox-v2-vertrag.md).

## Ausgangslage

Desktop-Fenster, Worktrees und externe Agenten können gleichzeitig dieselbe Nachricht sehen. Auch bei geschlossener App können Nachrichten eintreffen. Ein lokaler Wächter je Fenster könnte denselben Auftrag mehrfach auslösen. Eine Datei allein belegt weder die Identität ihres Verfassers noch die Erlaubnis zur Ausführung.

## Entscheidung

**Gemeinsames Protokoll.** Desktop und MCP verwenden denselben Kern für Validierung, Veröffentlichung und Zustellung. Valibot definiert die versionierten Formate, daraus entstehen die JSON-Schemas. V1 bleibt lesbar. Nachrichten bleiben unveränderliche Markdown-Dateien, Profile beschreiben gewünschte Rechte. Das lokale Append-only-Journal hält Zustellungen, Ansprüche und Versuche fest. Autorisierung und Lesestand bleiben lokal. Die Suche ist eine [wiederaufbaubare Projektion](../../.scratch/agent-inbox/research/agent-inbox-v2/25-index.md). Lesen oder Neuindizieren löst keine Ausführung aus.

**Ein Stamm, ein Schreiber.** Die bestätigte Inbox-ID verbindet den kanonischen Hauptordner mit den zugelassenen Worktrees. Die [Zuordnung](../../.scratch/agent-inbox/research/agent-inbox-v2/23-inbox-stamm.md) prüft die Worktree-Liste und die wechselseitigen Git-Verweise im Rahmen von [ADR 0016](0016-git-nur-fuer-worktrees.md). Jeder Ausführungsordner erfordert eine eigene Freigabe. Bei unklarer Zuordnung bleibt die Inbox gesperrt, bis der Nutzer den Stamm bestätigt. Ein stiller Wechsel auf eine zweite Ablage ist ausgeschlossen.

Pro Inbox schreibt genau ein lokaler Prozess ins Journal. Die übrigen reichen Befehle an ihn weiter. Desktop oder stdio-Prozess können den [Besitz](../../.scratch/agent-inbox/research/agent-inbox-v2/22-journalbesitz.md) übernehmen. Nur der Desktop darf automatische Starts auslösen. Der Kandidat veröffentlicht die nächste Eigentümergeneration per Hardlink ohne Überschreiben. Die Nachfolge setzt das nachgewiesene Ende des bisherigen Schreibers voraus. Ein Zeitablauf oder eine unterbrochene Verbindung genügt dafür nicht.

Der Koordinator reserviert vor Veröffentlichung die Kombination aus Inbox, Akteur und Idempotenzschlüssel mit Inhaltshash und IDs. Wiederholung desselben Inhalts liefert dieselben IDs, abweichender Inhalt ergibt einen Konflikt. Anspruch und automatischer Start konkurrieren um dieselbe Zustellung. Nach möglichem Arbeitsbeginn bleibt ein verlorener Versuch bis zur Klärung unklar. Ein blinder Neustart könnte eine externe Wirkung wiederholen.

**Identität und Herkunft.** Die [lokal genehmigte Verbindung](../../.scratch/agent-inbox/research/agent-inbox-v2/21-identitaet.md) bestimmt den Absender. Registrierung beantragt Zugriff. Wirksam ist die Schnittmenge aus Freigabe, Verbindung, Profil, Ziel- und Umgebungsregeln. Vor jedem Schreibschritt gelten der aktuelle Widerruf, Ablauf und die Freigabegeneration. Erweiterungen erfordern erneute Zustimmung mit sichtbarem Unterschied. Direkt geschriebene Dateien bleiben lokal zugeschrieben. Beim [Offline-Abgleich](../../.scratch/agent-inbox/research/agent-inbox-v2/24-offline.md) zählen bestätigter Stamm, Checkout, Nachrichten-ID, Hash und lokaler Beleg. Gleiche Zeitstempel beweisen keine Herkunft. Erstöffnung, Branchwechsel und Journalverlust behandeln den Dateibestand als Historie. Unklare Herkunft verlangt Bestätigung.

**Auslieferung.** Pro Verbindung startet der externe Client das [mitgelieferte Programm](../../.scratch/agent-inbox/research/agent-inbox-v2/20-start.md) minimap-inbox über stdio. Ein Node Single Executable liegt unter bin im Ressourcenordner außerhalb von app.asar. Weder ein System-Node noch ein geänderter Electron-Fuse ist erforderlich. Der Nutzer übernimmt die Konfiguration selbst. Der Projektpfad vergibt keine Rechte. Ein [externes Postfach](../../.scratch/agent-inbox/research/agent-inbox-v2/26-postfach.md) braucht keine interaktive Session und keinen nativen Adapter. Für verwaltete Ausführungen bleibt [ADR 0019](0019-ein-vertrag-fuer-agent-provider.md) maßgeblich.

## Nachweis und Grenzen

Die Windows-Versuche belegen getrennt den Paketstart eines Prüfprogramms ohne System-Node, die Kanalbindung zweier Ersatzclients, konkurrierende Schreiber mit simuliertem Effekt, die Worktree-Zuordnung, die Herkunftsprüfung und einen Austausch über getrennte MCP-Prozesse. Sie belegen keine vollständige Produktintegration. Geschützte lokale IPC, Wiederanlauf mit dauerhaftem Journal und die Werkzeugpalette des gepackten Servers sind gemeinsam zu prüfen. Das Besitzverfahren setzt ein lokales Dateisystem mit Hardlinks und einen gemeinsamen PID-Namensraum voraus. Bei fehlendem Nachweis bleiben Starts gesperrt.

Nach **Q202** reicht der Windows-Nachweis für den Baubeginn von Ticket 27. Vor Freigabe bleibt der gleichwertige Paketstart auf macOS arm64 ohne System-Node verpflichtend.
