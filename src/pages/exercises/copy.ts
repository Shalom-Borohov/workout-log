export const EXERCISES_COPY = {
  emptyTitle: 'עוד אין תרגילים',
  emptyBody: 'תרגילים יופיעו כאן אחרי שתוסיפו אימון בלשונית אימונים או תסיימו אימון.',
  noResultsTitle: (query: string) => `אין תוצאות עבור ״${query}״`,
  noResultsBody: 'בדקו את האיות או נסו חיפוש אחר.',
  flatTitle: 'בלי שינוי',
  flatFor: (weeks: number) => `${weeks} שבועות`,
  moreFlat: (count: number) => `עוד ${count}`,
  hide: 'הסתרה',
  hideFromFlat: 'הסתרה מ״בלי שינוי״',
  showInFlat: 'הצגה ב״בלי שינוי״',
  maxWeight: 'משקל מרבי',
  maxWeightTrend: (fromWeight: string, fromDate: string, toWeight: string, toDate: string) =>
    `משקל מרבי: מ־${fromWeight} ב־${fromDate} ל־${toWeight} ב־${toDate}`,
} as const
