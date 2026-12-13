# 32: M11 · Laufzeiten und Protokollfähigkeiten prüfen

**What to build:** Beide Anbieter vor dem Start qualifizieren, ohne den Benutzer an eine einzige CLI-Version zu binden.

**Type:** task

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Installierte Version und tatsächlich nachgewiesene Fähigkeiten getrennt behandeln. Inkompatible Protokolle erklären, keine Rechte bei einem Upgrade erweitern.
- [ ] Anmeldung, Konto, Kontingentfehler und Wiederanbindung mit lokalen Testdaten abdecken. Unterstützte und ungeprüfte Kombinationen dokumentieren.

## Comments

Die Diagnose prüft CLI-Version und Protokollumfang getrennt. Das lokale Modellprotokoll wurde mit den installierten CLIs Codex 0.175.0 und Claude Code 2.1.346, isolierten Testprofilen und simulierten Antworten geprüft. Kompatible, noch nicht für Änderungen geprüfte Versionen bleiben auf Lesen beschränkt. Codex ist weiter auf Windows x64 begrenzt. Siehe [Kompatibilität](../../agent-providers/specs/kompatibilitaet.md).

[Bedienung und Grenzen](../specs/laufzeiten-und-arbeitsbereich.md). Keine neue Abnahme mit echtem Abonnement oder installiertem Paket.

Erster Lauf von `npm run check` im Schritt `npm run lint` angehalten. Der Adapter verwendet jetzt die vorhandene Plattformangabe.

```text
src/main/adapters/extensions/resolve.ts
75:16  error  'process.platform' is restricted from being used. process.platform steht nur in src/main/adapters/platform/index.ts. Sonst gilt platform.id bzw. api.host  no-restricted-properties
```
