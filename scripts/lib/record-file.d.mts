export declare class Refused extends Error {}
export interface RecordChange {
  file: string
  text: string
  /** Die gelesenen Bytes; ohne sie darf es die Akte noch nicht geben. */
  before?: Buffer
  /** Der bisherige Name, wenn die Akte dabei umbenannt wird. */
  from?: string
}
export declare function withRecordLock<T>(
  folder: string,
  step: (write: (change: RecordChange) => void) => T,
  options?: { creates?: boolean }
): T
