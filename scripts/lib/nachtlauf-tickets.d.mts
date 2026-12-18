export interface IssueComment {
  url: string
  body: string
  createdAt: string
}
export interface Issue {
  number: number
  url: string
  title: string
  body: string
  createdAt: string
  comments: readonly IssueComment[]
}
export type TicketAction =
  | { action: 'create'; name: string; text: string; issue: number }
  | { action: 'update'; name: string; text: string; issue: number; added: number }
export declare function issuesFrom(json: unknown): Issue[]
export declare function nextNumber(names: readonly string[]): string
export declare function slugOf(title: string): string
export declare function issueParts(body: string): { happened: string; runs: string[] }
export declare function commentLines(comment: IssueComment): string[]
export declare function ticketText(issue: Issue, number: string): string
export declare function belongsTo(text: string, issue: Issue): boolean
export declare function missingLines(text: string, issue: Issue): string[]
export declare function appendLines(text: string, lines: readonly string[]): string
export declare function planTickets(
  issues: readonly Issue[],
  tickets: readonly { name: string; text: string }[]
): TicketAction[]
