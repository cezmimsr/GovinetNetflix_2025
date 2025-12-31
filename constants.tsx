
import { SecurityMetrics } from './types';

export const DEFAULT_METRICS: SecurityMetrics = {
  customerName: 'Turkcell',
  year: 2025,
  threatsBlocked: 327281,
  googleDelistedLinks: 329300,
  peakMonthName: 'November',
  peakMonthVolume: 43294,
  top5Months: [
    { name: 'November', value: 43294 },
    { name: 'June', value: 39363 },
    { name: 'May', value: 37220 },
    { name: 'August', value: 31200 },
    { name: 'October', value: 29494 }
  ],
  prevYearVolume: 80514,
  currentYearVolume: 371220,
  top5Content: [
    { name: 'Project FARGO', value: 84421 },
    { name: 'Series FROM', value: 52852 },
    { name: 'Tulsa King', value: 40871 },
    { name: 'Mayor of Kingstown', value: 20909 },
    { name: 'Special Ops: Lioness', value: 19843 }
  ],
  outtroSlogan: 'Faster, Smarter, More Secure.'
};
