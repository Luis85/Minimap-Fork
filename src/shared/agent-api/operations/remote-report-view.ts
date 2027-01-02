/** Ein gekoppeltes Gerät sagt, welche Session es gerade zeigt (remote-control/252). */
import * as v from 'valibot'
import { deviceInputs } from '../device-inputs'
import { defineOperation } from '../define-operation'

export const remoteReportView = defineOperation({
  id: 'remote.report-view',
  useCase: 'remote-report-view',
  callers: 'device',
  needsApp: true,
  access: 'control',
  effect: 'write',
  wholeProfile: true,
  input: deviceInputs['remote.report-view'],
  output: v.strictObject({}),
  reasons: {},
  description:
    'A paired device reports which session it shows right now, or that it shows something else or nothing. The report is kept in memory only and lapses when the device stops reporting. view_show names it to agents of the same project.'
})
