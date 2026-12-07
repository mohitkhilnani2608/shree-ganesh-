export interface PlacementReview {
  id: string;
  reviewerName: string;
  roleOrBusiness: string;
  reviewerType: 'Client' | 'Candidate';
  rating: number;
  reviewText: string;
  dateLabel: string;
}

// Add new real client & candidate reviews directly to this list anytime:
export const PLACEMENT_REVIEWS: PlacementReview[] = [
  {
    id: 'rev-1',
    reviewerName: 'Ramesh Agarwal',
    roleOrBusiness: 'Mahalaxmi Denim & Jeans Wholesale, Laxmi Road',
    reviewerType: 'Client',
    rating: 5,
    reviewText:
      'Sunil Khilnani sent 4 experienced jeans counter salesmen within 48 hours. Zero time wasted on unverified walk-ins — we hired two permanent staff the same week.',
    dateLabel: 'Nov 2026',
  },
  {
    id: 'rev-2',
    reviewerName: 'Sneha Deshpande',
    roleOrBusiness: 'Chartered Accountant • Deshpande & Associates',
    reviewerType: 'Candidate',
    rating: 5,
    reviewText:
      'Sunil sir personally checked my GST audit background and arranged my direct partner interview in Camp. Everything from salary discussion to joining date was transparent.',
    dateLabel: 'Nov 2026',
  },
  {
    id: 'rev-3',
    reviewerName: 'Suresh Kothari',
    roleOrBusiness: 'Kothari Textile & Trading Co., Raviwar Peth',
    reviewerType: 'Client',
    rating: 5,
    reviewText:
      'Finding reliable Tally Prime & E-Way Bill accountants for wholesale trading used to take months. R Shree Ganesh closed our requirement in just 3 days.',
    dateLabel: 'Oct 2026',
  },
  {
    id: 'rev-4',
    reviewerName: 'Aarav Kulkarni',
    roleOrBusiness: 'Tally & GST Billing Executive • Pune',
    reviewerType: 'Candidate',
    rating: 5,
    reviewText:
      'Very supportive placement office. I filled my personal profile once and got scheduled for two verified interviews near my area without any confusion.',
    dateLabel: 'Nov 2026',
  },
];
