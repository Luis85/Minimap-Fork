# Zielarchitektur im Vergleich

**Stand 2. Januar 2027 · Schritt 9 der [Roadmap](../.scratch/architecture/specs/zielarchitektur.md#reihenfolge)**

Der Kern läuft bereits ohne Fenster. Der Unterschied liegt im Weg zum Fachbereich. Am Beispiel des Studios zeigt die linke Seite, welche Wege noch am gemeinsamen Tor vorbeiführen. Rechts steht das Ziel für alle fachlichen Operationen. Die Pfeile zeigen Aufrufe, keine Importabhängigkeiten.

```mermaid
flowchart LR
  subgraph ist["IST · Basis #57 und Entwurf #61"]
    direction TB
    i1["Fenster · CLI · MCP"]
    i2["Tor und Katalog je Profil"]
    i3["Board · Git · Dateien"]
    i4["Studio lesen · neu in #61"]
    i5["Fenster-IPC"]
    i6["Studio schreiben · eigene Routen"]
    i7["Fachdienste der Umgebung"]
    i1 --> i2
    i2 --> i3 & i4
    i5 --> i6
    i3 & i4 & i6 --> i7
  end
  subgraph soll["SOLL · ein gemeinsamer Weg"]
    direction TB
    s1["Fenster · CLI · MCP · HTTP · Plugin-API"]
    s2["Tor je Profil · Identität, Rechte, Eingabe"]
    s3["Operationskatalog der Erweiterungen"]
    s4["Gemeinsame Handler je Fachbereich"]
    s5["Fachdienste über Host-Dienste und Ports"]
    s6["Ergebnis oder Strom mit Anfangsstand"]
    s1 --> s2 --> s3 --> s4 --> s5 --> s6
  end
  classDef neu fill:#d1fae5,stroke:#047857,color:#064e3b
  classDef offen fill:#fef3c7,stroke:#b45309,color:#78350f
  class i4 neu
  class i5,i6 offen
```

**Grün** markiert die sechs Lesewege im Entwurf. **Gelb** zeigt den verbleibenden Schreibweg im Studio. Reine Fensterfunktionen bleiben lokal. Das Tor prüft weiterhin, welche Operationen ein Aufrufer nutzen darf.

## Wo der Zustand liegt

| Im Profil | Bereits auf #57 | Grenze im Zielbild |
| --- | --- | --- |
| [EnvironmentService](adr/0073-environmentservice-je-profil.md) | Führt Öffnungsgründe und Sichtbarkeit. | Der Auflöser verwaltet die Fachdienste je Umgebung. Ein Lesezugriff hält die Umgebung nur für seine Dauer offen. |
| [PluginService](../.scratch/architecture/specs/plugin-service.md) | Führt den Zustand je Geltungsbereich. | Der Host führt Plugin-Code aus. Der Renderer verwaltet Ansichten. |
| [SessionService](architecture.md#session-register-paket-06) | Register und Schreibreservierung sind vorhanden. | Harness und Terminal führen die Arbeit aus. Die restlichen fenstergebundenen Wege müssen noch umziehen. |

## Was #61 am Studio ändert

```mermaid
flowchart TB
  W["Fenster und CLI"] --> T["Tor und Studio-Katalog"]
  M["MCP über call-operation"] --> T
  T --> Q["Quelle und Dev-Ziel · see"]
  T --> A["Vier einmalige Abfragen"]
  T --> B["Vier Ströme für Fenster und CLI"]
  A -->|ersten Stand lesen und abmelden| D["Gemeinsame Leser"]
  B -->|Änderungen verfolgen| D
  D --> P["Prototypen · Rückmeldungen · Aufträge mit Journal · see"]
  D --> C["Prüftab je Fenster · view"]
  C -->|kein passendes Fenster| N["no-window"]
```

[Studio lesen](../.scratch/design-studio/issues/30-studio-lesen-prototypen-rueckmeldungen-auftraege-und-pruefta.md) ergänzt zehn [Katalogeinträge](../src/shared/plugins/design-studio/operations.ts). MCP kann damit alle sechs Informationen abfragen. Die vier einmaligen Abfragen und die zugehörigen Ströme verwenden dieselben Zugriffsregeln. Ohne Freigabe liefert ein vorhandenes Fenster `null`.

[Studio schreiben](../.scratch/design-studio/issues/31-studio-schreiben-prototypen-rueckmeldungen-und-auftraege.md) bleibt ein eigener Schritt. Über das Studio hinaus stehen weitere Fachbereiche, die Ablösung direkter Kernzugriffe durch Host-Dienste und die einheitliche Anbindung von HTTP und Geräten im [Umbauplan](../.scratch/architecture/specs/zielarchitektur.md#reihenfolge).
