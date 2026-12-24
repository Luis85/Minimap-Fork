export function runDiagrams(
  argv: readonly string[],
  browser?: string | null
): Promise<{ exitCode: number; result: Record<string, unknown> }>
