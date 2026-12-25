/**
 * Die eigenen Gründe der Operationen `ecs.*` (studio-ecs/33), getrennt von `./ecs.ts`: Die Überwachung des
 * MCP-Endpunkts (`src/shared/mcp/monitor.ts`) kennt nur sie und zieht so den Auswerter der Regel nicht in jedes Bündel.
 */

/**
 * Warum das Produktmodell der Umgebung nicht lesbar ist: `unavailable` (Datei nicht lesbar oder Design-Studio aus),
 * `model-invalid` (die Datei ist kein Modell, das diese Fassung liest).
 */
export const ECS_READ_REASONS = ['unavailable', 'model-invalid'] as const

/**
 * Dazu, warum eine Änderung nicht geschah: `revision-changed` (der erwartete Stand gilt nicht mehr),
 * `incompatible-version` (die Kopie gehört zu einer anderen Hauptversion der Regel), `model-full` (zu groß).
 */
export const ECS_REASONS = [...ECS_READ_REASONS, 'revision-changed', 'incompatible-version', 'model-full'] as const

/** Warum `ecs.replay` eine Aufzeichnung nicht bestätigt: Mit ihren Eingaben fällt die Entscheidung heute anders aus. */
export const ECS_REPLAY_REASONS = ['record-mismatch'] as const
