# 48: Art `plugin` am Tor für den Haupt-Teil einer Erweiterung

**What to build:** Ruft der Haupt-Teil einer Erweiterung über die API v1 eine Operation des Katalogs, kommt der Aufruf als Art `plugin` mit der Kennung der Erweiterung am Tor an und bekommt die Rechte ihres Manifests.

**Type:** task

**Blocked by:** 43, 44, erweiterungen/56

**Status:** needs-info — wartet auf den Entwurf der Host-Dienste

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 86, 107

**Anforderungen:** A3, A10

Wie ein Manifest Rechte auf Operationen nennt, entscheidet erst erweiterungen/56.

## Abnahmekriterien

- [ ] Der Aufruf trägt die Kennung der Erweiterung und die Umgebung, in der sie eingeschaltet ist; eine abgeschaltete Erweiterung erreicht das Tor nicht.
  - Prüfung: critical · Test mit dem Schalter der Erweiterung · manual
- [ ] Welche Operationen eine Erweiterung rufen darf, steht in ihrem Manifest und gilt erst nach der Vertrauensfrage.
  - Prüfung: critical · Test: Operation außerhalb des Manifests wird abgewiesen · manual
- [ ] Eine Operation mit dem Merkmal „nur der Mensch“ weist das Tor auch für `plugin` ab.
  - Prüfung: critical · Test zusammen mit 44 · manual

## Comments
