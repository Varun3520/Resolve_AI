export interface SlaRule {
  priority: 'low' | 'medium' | 'high' | 'urgent';
  targetHours: number;
}

export const DEFAULT_SLA_RULES: Record<string, number> = {
  urgent: 12,
  high: 24,
  medium: 48,
  low: 72,
};

export interface SlaCalculation {
  targetHours: number;
  deadline: Date;
  isBreached: boolean;
  remainingMinutes: number;
  remainingFormatted: string;
  badgeStatus: 'on_track' | 'approaching_breach' | 'breached' | 'resolved_in_sla' | 'resolved_breached';
  badgeLabel: string;
}

export function calculateSla(
  createdAt: string | Date | number,
  priority: string,
  status: string,
  resolvedAt?: string | Date | number | null
): SlaCalculation {
  const createdDate = new Date(createdAt);
  const normalizedPriority = (priority || 'medium').toLowerCase();
  const targetHours = DEFAULT_SLA_RULES[normalizedPriority] || 48;
  const deadline = new Date(createdDate.getTime() + targetHours * 60 * 60 * 1000);
  const now = new Date();

  const isResolved = status === 'resolved' || status === 'closed';
  const effectiveEndDate = isResolved && resolvedAt ? new Date(resolvedAt) : isResolved ? new Date(createdDate.getTime() + 3600000) : now;

  const diffMs = deadline.getTime() - effectiveEndDate.getTime();
  const remainingMinutes = Math.round(diffMs / (1000 * 60));
  const isBreached = remainingMinutes < 0;

  let badgeStatus: SlaCalculation['badgeStatus'] = 'on_track';
  let badgeLabel = '';

  if (isResolved) {
    if (isBreached) {
      badgeStatus = 'resolved_breached';
      badgeLabel = 'Resolved (SLA Breached)';
    } else {
      badgeStatus = 'resolved_in_sla';
      badgeLabel = 'Resolved within SLA';
    }
  } else {
    if (isBreached) {
      badgeStatus = 'breached';
      const breachHours = Math.floor(Math.abs(remainingMinutes) / 60);
      const breachMins = Math.abs(remainingMinutes) % 60;
      badgeLabel = breachHours > 0 ? `Breached by ${breachHours}h ${breachMins}m` : `Breached by ${breachMins}m`;
    } else if (remainingMinutes <= 120) {
      badgeStatus = 'approaching_breach';
      const hours = Math.floor(remainingMinutes / 60);
      const mins = remainingMinutes % 60;
      badgeLabel = hours > 0 ? `${hours}h ${mins}m remaining` : `${mins}m remaining`;
    } else {
      badgeStatus = 'on_track';
      const hours = Math.floor(remainingMinutes / 60);
      const mins = remainingMinutes % 60;
      badgeLabel = `${hours}h ${mins}m remaining`;
    }
  }

  let remainingFormatted = badgeLabel;

  return {
    targetHours,
    deadline,
    isBreached,
    remainingMinutes,
    remainingFormatted,
    badgeStatus,
    badgeLabel,
  };
}
