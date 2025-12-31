
export interface DataItem {
  name: string;
  value: number;
}

export interface SecurityMetrics {
  customerName: string;
  year: number;
  threatsBlocked: number;
  googleDelistedLinks: number;
  peakMonthName: string;
  peakMonthVolume: number;
  top5Months: DataItem[];
  prevYearVolume: number;
  currentYearVolume: number;
  top5Content: DataItem[];
  outtroSlogan: string;
}

export interface WrapState {
  currentSlide: number;
  metrics: SecurityMetrics;
  aiSummary: string | null;
  loading: boolean;
}
