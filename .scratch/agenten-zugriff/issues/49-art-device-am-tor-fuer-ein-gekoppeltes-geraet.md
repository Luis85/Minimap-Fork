# 49: Art `device` am Tor für ein gekoppeltes Gerät

**What to build:** Ein Aufruf eines gekoppelten Geräts kommt als Art `device` mit der Kennung des Geräts am Tor an und darf nur die feste Liste von Operationen rufen, die der Entwurf des HTTP-Gesichts nennt.

**Type:** task

**Blocked by:** 43, 51

**Status:** needs-info — wartet auf den Entwurf des HTTP-Gesichts

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 91, 95, 107

**Anforderungen:** A3, A11

## Abnahmekriterien

- [ ] Ein Gerätetoken ergibt einen Aufrufer der Art `device`, gebunden an die Ordner, die das Fenster freigibt; ein abgelaufenes oder widerrufenes Token ergibt keinen Aufrufer.
  - Prüfung: critical · Test mit gültigem, abgelaufenem und widerrufenem Token · manual
- [ ] Eine Operation außerhalb der festen Liste weist das Tor für `device` mit einem geschlossenen Grund ab, auch mit dem Schalter `control`.
  - Prüfung: critical · Test je Operation innerhalb und außerhalb der Liste · manual
- [ ] Die Kopplung zählt als Erteilung für Prompts in native Sessions; Freigaben und Tasten im Terminal verlangen den Schalter je Gerät (E95).
  - Prüfung: critical · Test mit und ohne Schalter · manual

## Comments
