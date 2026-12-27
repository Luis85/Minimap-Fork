/** Messwerte des Handys im Protokoll (remote-control/219); vorübergehend, siehe `src/shared/remote/motion.ts`. */
import { MOTION_FIELDS, type RemoteMotion } from '../../shared/remote/motion'
import type { RemoteSources } from './sources'

/** Mehr braucht keine Messung; so füllt sie das Protokoll nicht. */
const MOST = 200

/** Je Freigabe eine; die Rückgabe sagt, ob noch Platz war. */
export function motionLog(log: Pick<RemoteSources['log'], 'info'>): (motion: RemoteMotion) => boolean {
  let count = 0
  return (motion) => {
    if (count >= MOST) return false
    count += 1
    log.info('remote-control.motion', { ...motion, fields: MOTION_FIELDS })
    return true
  }
}
