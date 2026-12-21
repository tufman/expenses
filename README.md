# התקציב שלנו

אפליקציית תקציב ביתי בעברית ובכיווניות RTL, הבנויה עם React, TypeScript ו-Vite. הנתונים נשמרים מקומית בדפדפן ואינם נשלחים לשרת.

## Getting started

```sh
npm install
npm run dev
```

## Features

- מעקב חודשי אחר הכנסות, הוצאות ויתרה, כולל תנועות חוזרות.
- טבלת תנועות מקובצת לפי קטגוריה ראשית, עם הכנסות בראש, סינון לפי סוג וקטגוריה/תת-קטגוריה, וחיפוש ומיון.
- קטגוריות הוצאות ראשיות ותתי-קטגוריות הניתנות להרחבה, ותיעוד אמצעי תשלום (מזומן או אשראי).
- תרשימי הוצאות והשוואת מגמות, יחד עם יעדי תקציב חודשיים.
- שמירה אוטומטית בדפדפן, גיבוי ושחזור JSON וייצוא CSV.
- מצב בהיר/כהה; האפליקציה מתחילה ללא תנועות.

## Project structure

- `src/App.tsx` coordinates app state, monthly calculations, persistence, and page composition.
- `src/components/` contains the summary cards, budget editor, transaction form, and transactions table.
- `src/Charts.tsx` renders the lazily loaded Recharts dashboard.
- `src/data.ts` contains storage, date, validation, and export helpers.

## Checks

```sh
npm run check
npm run lint
npm run build
```
