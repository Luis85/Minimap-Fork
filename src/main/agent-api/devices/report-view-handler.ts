/** Nimmt entgegen, welche Session ein gekoppeltes Gerät zeigt; `view.show` liest sie (remote-control/252). */
import type { remoteReportView } from '../../../shared/agent-api/operations/remote-report-view'
import { callerScope, type OperationHandler } from '../gate'
import type { PhoneViews } from '../view/phone-views'

export function reportViewHandler(phones: Pick<PhoneViews, 'report'>) {
  const report: OperationHandler<typeof remoteReportView> = {
    device: true,
    scope: callerScope,
    async run({ device, input }) {
      if (device) phones.report(device, input)
      return { ok: true, value: {} }
    }
  }
  return { 'remote.report-view': report }
}
