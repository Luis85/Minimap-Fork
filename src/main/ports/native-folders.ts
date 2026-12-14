import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { Disposable } from './disposable'
import type { NativeReply } from './native-agent-provider'

interface Folder {
  key: string
  path: AbsolutePath
}
type WriterKind = 'git' | 'chat' | 'direct' | 'workflow' | 'terminal' | 'automatic'
export type ConfirmWriter = (path: AbsolutePath, owners: Pick<CheckoutWriter, 'kind' | 'label'>[]) => Promise<boolean>
export interface CheckoutWriter {
  kind: WriterKind
  label?: string | undefined
  /** Bereits durch die Workflow-Zustellung reservierte Zielsession. */
  reuse?: SessionId
  confirm?: ConfirmWriter | undefined
  /** Erst nach sicherem Start und nur bis zur Anforderung des Stopps. */
  canShare?: () => boolean
}
export interface CheckoutLease extends Disposable {
  /** Vor der Git-Wirkung die Belegung der ursprünglichen Zustimmung erneut prüfen. */
  checkWriters?(): Promise<() => boolean>
}
export interface NativeFolders {
  list(root: AbsolutePath): Promise<NativeReply<(Folder & { busy: boolean })[]>>
  claim(
    root: AbsolutePath,
    key: string | undefined,
    writer: boolean,
    owner?: CheckoutWriter
  ): Promise<NativeReply<Folder & Disposable>>
  claimWriter(root: AbsolutePath, cwd: AbsolutePath, owner: CheckoutWriter): Promise<NativeReply<CheckoutLease>>
}
