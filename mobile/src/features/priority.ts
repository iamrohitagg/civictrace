import type { Issue } from '@civictrace/contracts';

export function priorityExplanation(
  issue: Pick<Issue, 'severity' | 'supporters' | 'status'>,
) {
  if (issue.status === 'Community verified')
    return 'The community has verified the resolution.';
  const urgency = {
    High: 'High visible severity warrants prompt inspection.',
    Moderate: 'Moderate visible severity warrants a scheduled inspection.',
    Low: 'Low visible severity warrants routine maintenance review.',
  }[issue.severity];
  const corroboration =
    issue.supporters > 1
      ? 'Multiple citizens have documented this case.'
      : 'This case currently has one reporting citizen.';
  return urgency + ' ' + corroboration;
}
