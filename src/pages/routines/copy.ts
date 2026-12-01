export const ROUTINES_COPY = {
  noRoutinesYet: 'אין עדיין אימונים',
  noRoutinesBody: 'מדביקים את הפתק של האימון, והאפליקציה מפרקת אותו לחלקים ולתרגילים. או בונים אימון מאפס.',
  pasteNoteHint: 'מהפתקים באייפון',
  emptyRoutineHint: 'מוסיפים חלקים ותרגילים בעצמכם',
  addRoutine: 'הוספת אימון',
  start: 'התחל',
  startRoutine: (name: string) => `התחל ${name}`,
  dailyToggle: 'אימון יומי',
  dailyHint: 'אימון יומי לא מתחילים: הוא עובר ללשונית יומי, ושם מסמנים את הימים שעשיתם אותו.',
  duplicate: 'שכפול',
  duplicateRoutine: 'שכפול האימון',
  archiveRoutine: 'העברה לארכיון',
  unarchiveRoutine: 'הוצאה מהארכיון',
  oneExercise: 'תרגיל אחד',
  oneSection: 'חלק אחד',
  sections: 'חלקים',
  created: (date: string) => `נוצר ${date}`,
  editRoutine: 'עריכת אימון',
  newSection: 'חלק חדש',
  addSection: 'הוספת חלק',
  arrangeSections: 'סידור החלקים',
  addSectionFirst: 'הוספת חלק בהתחלה',
  moveSectionUp: 'הזזה למעלה',
  moveSectionDown: 'הזזה למטה',
  sectionName: 'שם החלק',
  deleteSectionQuestion: 'למחוק את החלק?',
  note: 'פתק',
  notePlaceholder: `הדביקו כאן את הפתק, למשל:
אימון רגליים
חימום 2 סטים:
אופניים 5 דקות

עיקרי 3 סטים:
סקוואט 12 -> מתח 8`,
  noteSyntaxHint: 'שורה שמסתיימת ב״סטים:״ פותחת חלק, ו־-> מחבר שני תרגילים לזוג.',
  unclearAmountHint: 'בתרגיל עם ? המספר חסר או לא ברור. אפשר לתקן בפתק או אחרי השמירה.',
  checkResultHint: 'בדקו את התוצאה. אפשר לתקן אחרי השמירה.',
} as const
