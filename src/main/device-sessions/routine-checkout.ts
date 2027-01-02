/** Ordnerschutz für unbeaufsichtigte Routinen mit Schreibrechten (ADR 0024). */
import type { AbsolutePath } from '../../shared/brands'
import type { RoutineConfig } from '../../shared/remote/routines'
import type { NativeFolders } from '../ports/native-folders'
import type { Outcome } from './routine-turn'

/** Hält die gemeinsame Reservierung bis zum Ende der Arbeit, auch wenn bereits ein Stopp angefordert wurde. */
export async function withRoutineCheckout(
  folders: Pick<NativeFolders, 'claimWriter'>,
  root: AbsolutePath,
  profile: RoutineConfig['capabilityProfile'],
  signal: AbortSignal,
  run: () => Promise<Outcome>
): Promise<Outcome> {
  if (signal.aborted) return { status: 'interrupted' }
  if ((profile ?? 'read-only') === 'read-only') return run()
  const claim = await folders.claimWriter(root, root, { kind: 'automatic' })
  if ('reason' in claim) return { status: 'blocked' }
  try {
    if (signal.aborted) return { status: 'interrupted' }
    return await run()
  } finally {
    claim.value.dispose()
  }
}
