import { jobCommand, jobList, jobResult } from '../agent-inbox/jobs'
import { none, request } from './define'

export const inboxJobs = {
  list: request('inbox-jobs.list', { in: none, out: jobList, reads: true }),
  change: request('inbox-jobs.change', { in: jobCommand, out: jobResult })
}
