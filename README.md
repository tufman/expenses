# התקציב שלנו

אפליקציית תקציב ביתי בעברית ובכיווניות RTL, הבנויה עם React, TypeScript ו-Vite. הנתונים נשמרים מקומית בדפדפן ואינם נשלחים לשרת.

## Getting started

```sh
npm install
npm run dev
```

## Features

- מעקב חודשי אחר הכנסות, הוצאות ויתרה, כולל תנועות חוזרות.
- חיפוש, סינון, מיון וקטגוריות מותאמות אישית.
- תרשימי הוצאות והשוואת מגמות, יחד עם יעדי תקציב חודשיים.
- שמירה אוטומטית בדפדפן, גיבוי ושחזור JSON וייצוא CSV.
- מצב בהיר/כהה ונתוני דוגמה שניתן לנקות או לטעון מחדש.

## Project structure

- `src/App.tsx` coordinates app state, monthly calculations, persistence, and page composition.
- `src/components/` contains the summary cards, budget editor, transaction form, and transactions table.
- `src/Charts.tsx` renders the lazily loaded Recharts dashboard.
- `src/data.ts` contains storage, date, sample-data, validation, and export helpers.

## Checks

```sh
npm run check
npm run lint
npm run build
```
