import { readFile } from 'node:fs/promises'
import { Buffer } from 'node:buffer'
import { expect, test } from '@playwright/test'

const backupData = {
  transactions: [
    {
      id: 'imported-recurring-expense',
      type: 'expense',
      amount: 12_345,
      isInvestment: true,
      category: 'הראל גמל להשקעה מיה ושי',
      mainCategory: 'חסכון ילדים',
      subcategory: 'הראל גמל להשקעה מיה ושי',
      paymentMethod: 'credit',
      date: '2026-01-31',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
      description: 'הפקדה מהגיבוי',
      recurring: true,
      seriesId: 'imported-recurring-series',
      endMonth: '2026-12',
    },
  ],
  budgets: [{ id: 'budget-1', month: '2026-01', category: 'בדיקה', limit: 50_000 }],
  customCategories: { income: ['הכנסה מותאמת'], expense: [] },
  customExpenseCategories: [{ name: 'בדיקה', subcategories: ['קטגוריה'] }],
  studyFunds: [
    {
      id: 'imported-study-fund',
      name: 'קרן השתלמות מהגיבוי',
      fundNumber: '000321',
      managingBody: 'גוף מנהל',
      accountHolder: 'בעל החשבון',
      balanceAgorot: 456_789,
      managementFeeBasisPoints: 55,
      eligibilityDate: '2031-04-15',
      updatedAt: '2026-01-01',
      isActive: true,
    },
  ],
  providentFunds: [
    {
      id: 'imported-provident-fund',
      name: 'קופת גמל מהגיבוי',
      fundNumber: '000654',
      managingBody: 'גוף מנהל',
      accountHolder: 'בעל החשבון',
      balanceAgorot: 123_456,
      managementFeeBasisPoints: null,
      eligibilityDate: null,
      updatedAt: '2026-01-01',
      notes: 'הערה מהגיבוי',
    },
  ],
  investmentProvidentFunds: [
    {
      id: 'imported-investment-provident-fund',
      name: 'קופת גמל להשקעה מהגיבוי',
      fundNumber: '000987',
      managingBody: 'גוף מנהל',
      accountHolder: 'בעל החשבון',
      balanceAgorot: 234_567,
      monthlyDepositAgorot: null,
      managementFeeBasisPoints: 25,
      updatedAt: '2026-01-01',
    },
  ],
  childSavingsAccounts: [
    {
      id: 'imported-child-savings',
      accountHolder: 'בעל החשבון',
      fundNumber: '000111',
      managingBody: 'גוף מנהל',
      balanceAgorot: 98_765,
      notes: 'הערה מהגיבוי',
    },
  ],
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('heading', { name: 'שלום, הנה התקציב שלכם' })).toBeVisible()
})

test('persists a recurring transaction across reload and keeps its month range', async ({ page }) => {
  await page.getByRole('button', { name: 'תנועה חדשה' }).click()

  const dialog = page.getByRole('dialog', { name: 'תנועה חדשה' })
  await dialog.getByLabel(/^סכום/).fill('125.50')
  await dialog.getByLabel('תיאור').fill('שכירות בדיקת דפדפן')
  await expect(dialog.getByRole('checkbox', { name: /תנועה חוזרת מדי חודש/ })).toBeChecked()
  await dialog.getByRole('button', { name: 'הוספת תנועה' }).click()

  await expect(page.getByText(/^1 תנועות בחודש/)).toBeVisible()

  await page.getByRole('button', { name: 'החודש הקודם' }).click()
  await expect(page.getByText(/^0 תנועות בחודש/)).toBeVisible()

  await page.getByRole('button', { name: 'החודש הבא' }).click()
  await expect(page.getByText(/^1 תנועות בחודש/)).toBeVisible()
  await page.getByRole('button', { name: 'החודש הבא' }).click()
  await expect(page.getByText(/^1 תנועות בחודש/)).toBeVisible()

  await page.reload()
  await expect(page.getByText(/^1 תנועות בחודש/)).toBeVisible()
  await page.getByRole('button', { name: 'החודש הבא' }).click()
  await expect(page.getByText(/^1 תנועות בחודש/)).toBeVisible()
})

test('imports a JSON backup and exports the imported data', async ({ page }) => {
  const fileChooserPromise = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'ייבוא גיבוי' }).click()
  const fileChooser = await fileChooserPromise
  const confirmationPromise = page.waitForEvent('dialog')
  await fileChooser.setFiles({
    name: 'budget-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backupData)),
  })

  const confirmation = await confirmationPromise
  expect(confirmation.message()).toContain('ייבוא הגיבוי יחליף את כל הנתונים הקיימים')
  await confirmation.accept()
  await expect(page.getByRole('status')).toContainText('הנתונים יובאו בהצלחה.')

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'ייצוא גיבוי' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^budget-backup-.*\.json$/)

  const downloadPath = await download.path()
  if (!downloadPath) throw new Error('The exported backup was not saved to a local path.')
  const exportedData = JSON.parse(await readFile(downloadPath, 'utf8'))
  expect(exportedData).toMatchObject(backupData)
})

test('creates and persists a study fund in the pension-products view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'מוצרים פנסיוניים' }).click()
  await page.getByRole('button', { name: 'הוספת מוצר פנסיוני' }).click()

  const dialog = page.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
  await dialog.getByLabel(/^שם הקרן/).fill('קרן Playwright')
  await dialog.getByLabel(/^מספר הקרן/).fill('000654')
  await dialog.getByLabel(/^הגוף המנהל/).fill('גוף בדיקה')
  await dialog.getByLabel(/^שם בעל החשבון/).fill('בעל בדיקה')
  await dialog.getByLabel(/^סכום/).fill('1000.25')
  await dialog.getByLabel(/^דמי ניהול מההפקדה/).fill('0.45')
  await dialog.getByLabel(/^מועד זכאות/).fill('2032-03-01')
  await dialog.getByRole('button', { name: 'שמירת קרן' }).click()

  await expect(page.getByRole('region', { name: 'סך יתרת הקרנות' })).toBeVisible()
  await expect(page.getByRole('img', { name: /התפלגות היתרה/ })).toHaveCount(0)
  await expect(page.getByRole('table', { name: 'קרנות השתלמות' })).toHaveCount(0)
  await page.getByRole('button', { name: 'הצגת פרטים' }).click()
  await expect(page.getByRole('img', { name: /התפלגות היתרה/ })).toBeVisible()
  await page.getByRole('button', { name: 'הרחבת כל הקרנות' }).click()
  await expect(page.getByRole('row', { name: /קרן Playwright/ })).toBeVisible()
  await expect(page.getByText('פעילה', { exact: true })).toBeVisible()
  await expect(page.getByText('000654', { exact: true })).toHaveClass(/is-active/)
  await expect(page.locator('.study-funds-table thead th').first()).toHaveText('שם בעל החשבון')
  const firstColumn = await page.getByRole('columnheader', { name: 'שם בעל החשבון' }).boundingBox()
  expect(firstColumn?.x).toBeGreaterThanOrEqual(0)
  expect(firstColumn?.x).toBeLessThan(390)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true)

  await page.reload()
  await page.getByRole('button', { name: 'מוצרים פנסיוניים' }).click()
  await expect(page.getByRole('table', { name: 'קרנות השתלמות' })).toHaveCount(0)
  await page.getByRole('button', { name: 'הצגת פרטים' }).click()
  await page.getByRole('button', { name: 'הרחבת כל הקרנות' }).click()
  await expect(page.getByRole('row', { name: /קרן Playwright/ })).toBeVisible()
})

test('adds, edits, and deletes a pension fund from the shared product form', async ({ page }) => {
  await page.getByRole('button', { name: 'מוצרים פנסיוניים' }).click()
  await page.getByRole('button', { name: 'הוספת מוצר פנסיוני' }).click()
  await page.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
    .getByLabel('סוג מוצר')
    .selectOption('pensionFund')

  const dialog = page.getByRole('dialog', { name: 'הוספת קרן פנסיה' })
  await dialog.getByLabel(/^שם הקרן/).fill('קרן פנסיה Playwright')
  await dialog.getByLabel(/^מספר הקרן/).fill('000765')
  await dialog.getByLabel(/^הגוף המנהל/).fill('גוף בדיקה')
  await dialog.getByLabel(/^שם בעל החשבון/).fill('בעל בדיקה')
  await dialog.getByLabel(/^סכום \(₪\)/).fill('50000')
  await dialog.getByLabel(/^דמי ניהול מהפקדה/).fill('0.25')
  await dialog.getByLabel(/^דמי ניהול מחיסכון/).fill('0.15')
  await dialog.getByLabel(/^סכום משכורת קובעת/).fill('10000')
  await dialog.getByLabel(/^תגמולי עובד/).fill('600')
  await dialog.getByLabel(/^תגמולי מעסיק/).fill('500')
  await dialog.getByLabel(/^פיצויים/).fill('150')
  await expect(dialog.getByLabel(/^% הפקדות עובד/)).toHaveCount(0)
  await expect(dialog.getByLabel(/^% הפקדות מעביד/)).toHaveCount(0)
  await dialog.getByRole('button', { name: 'שמירת קרן פנסיה' }).click()

  await expect(page.getByRole('region', { name: 'סך יתרת קרנות הפנסיה' }))
    .toContainText(/50,000/)
  await page.getByRole('button', { name: 'הצגת פרטים' }).click()
  await expect(page.getByRole('table', { name: 'קרנות פנסיה' })).toBeVisible()
  await page.getByRole('button', { name: 'הרחבת כל קרנות הפנסיה' }).click()
  const row = page.getByRole('row', { name: /קרן פנסיה Playwright/ })
  await expect(row).toContainText('0.25%')
  await expect(row).toContainText('0.15%')
  await expect(row).toContainText('6.00%')
  await expect(row).toContainText('6.50%')

  await page.getByRole('button', { name: 'עריכת קרן פנסיה קרן פנסיה Playwright' }).click()
  const editDialog = page.getByRole('dialog', { name: 'עריכת קרן פנסיה' })
  await editDialog.getByLabel(/^סכום משכורת קובעת/).fill('11000')
  await editDialog.getByRole('button', { name: 'שמירת קרן פנסיה' }).click()
  await expect(row).toContainText(/11,000/)
  await expect(row).toContainText('5.45%')
  await expect(row).toContainText('5.91%')

  await page.getByRole('button', { name: 'מחיקת קרן פנסיה קרן פנסיה Playwright' }).click()
  const confirmation = page.getByRole('alertdialog', { name: 'מחיקת קרן פנסיה' })
  await confirmation.getByRole('button', { name: 'מחיקת קרן פנסיה' }).click()
  await expect(page.getByRole('region', { name: 'סך יתרת קרנות הפנסיה' })).toHaveCount(0)
})

test('adds a provident fund with optional details from the shared form', async ({ page }) => {
  await page.getByRole('button', { name: 'מוצרים פנסיוניים' }).click()
  await page.getByRole('button', { name: 'הוספת מוצר פנסיוני' }).click()

  const dialog = page.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
  await dialog.getByLabel('סוג מוצר').selectOption('providentFund')
  const providentDialog = page.getByRole('dialog', { name: 'הוספת קופת גמל' })
  await providentDialog.getByLabel(/^שם הקופה/).fill('קופת Playwright')
  await providentDialog.getByLabel(/^מספר הקופה/).fill('000987')
  await providentDialog.getByLabel(/^הגוף המנהל/).fill('גוף בדיקה')
  await providentDialog.getByLabel(/^שם בעל החשבון/).fill('בעל בדיקה')
  await providentDialog.getByLabel(/^סכום/).fill('2345.67')
  await providentDialog.getByLabel('טקסט חופשי').fill('הערה חופשית')
  await providentDialog.getByRole('button', { name: 'שמירת קופת גמל' }).click()

  await page.getByRole('button', { name: 'הצגת פרטים' }).click()
  const ownerGroup = page.getByRole('button', { name: /בעל בדיקה.*קופה אחת/ })
  await expect(ownerGroup).toHaveAttribute('aria-expanded', 'false')
  await ownerGroup.click()
  await expect(page.getByRole('row', { name: /קופת Playwright/ })).toBeVisible()
  await page.getByRole('button', { name: 'כיווץ כל קופות הגמל' }).click()
  await expect(page.getByRole('row', { name: /קופת Playwright/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'הרחבת כל קופות הגמל' }).click()
  await expect(page.getByRole('row', { name: /קופת Playwright/ })).toBeVisible()
  await expect(page.getByRole('region', { name: 'סך יתרת קופות הגמל' }))
    .toContainText(/2,345\.67/)
  const savedProvidentFunds = await page.evaluate(() => {
    const data = localStorage.getItem('bayit-budget-data-v1')
    return data ? JSON.parse(data).providentFunds : []
  })
  expect(savedProvidentFunds[0]).toMatchObject({
    name: 'קופת Playwright',
    managementFeeBasisPoints: null,
    eligibilityDate: null,
    notes: 'הערה חופשית',
  })
})

test('adds an investment provident fund with no fixed monthly deposit', async ({ page }) => {
  await page.getByRole('button', { name: 'מוצרים פנסיוניים' }).click()
  await page.getByRole('button', { name: 'הוספת מוצר פנסיוני' }).click()

  const dialog = page.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
  await dialog.getByLabel('סוג מוצר').selectOption('investmentProvidentFund')
  const investmentDialog = page.getByRole('dialog', { name: 'הוספת קופת גמל להשקעה' })
  await investmentDialog.getByLabel(/^שם הקופה/).fill('קופת השקעה Playwright')
  await investmentDialog.getByLabel(/^מספר הקופה/).fill('000654')
  await investmentDialog.getByLabel(/^הגוף המנהל/).fill('גוף בדיקה')
  await investmentDialog.getByLabel(/^שם בעל החשבון/).fill('בעל בדיקה')
  await investmentDialog.getByLabel(/^סכום/).fill('2345.67')
  await investmentDialog.getByRole('button', { name: 'שמירת קופת גמל להשקעה' }).click()

  await page.getByRole('button', { name: 'הצגת פרטים' }).click()
  await page.getByRole('button', { name: 'הרחבת כל קופות הגמל להשקעה' }).click()
  const summary = page.getByRole('region', { name: 'סיכום קופות גמל להשקעה' })
  await expect(summary).toContainText('סכום להשקעה')
  await expect(summary).toContainText(/2,345\.67/)
  const row = page.getByRole('row', { name: /קופת השקעה Playwright/ })
  await expect(row).toContainText('אין הפקדה חודשית קבועה')
  await expect(
    row.getByRole('button', { name: 'עריכת קופת גמל להשקעה קופת השקעה Playwright' }),
  ).toBeVisible()
  const savedFunds = await page.evaluate(() => {
    const data = localStorage.getItem('bayit-budget-data-v1')
    return data ? JSON.parse(data).investmentProvidentFunds : []
  })
  expect(savedFunds[0]).toMatchObject({
    name: 'קופת השקעה Playwright',
    monthlyDepositAgorot: null,
    managementFeeBasisPoints: null,
  })
})

test('adds a child-savings account with row edit and delete controls', async ({ page }) => {
  await page.getByRole('button', { name: 'מוצרים פנסיוניים' }).click()
  await page.getByRole('button', { name: 'הוספת מוצר פנסיוני' }).click()

  const dialog = page.getByRole('dialog', { name: 'הוספת קרן השתלמות' })
  await dialog.getByLabel('סוג מוצר').selectOption('childSavings')
  const childSavingsDialog = page.getByRole('dialog', { name: 'הוספת חיסכון לכל ילד' })
  await childSavingsDialog.getByLabel(/^מספר קופה\/עמית/).fill('000222')
  await childSavingsDialog.getByLabel(/^שם בעל החשבון/).fill('בעל בדיקה')
  await childSavingsDialog.getByLabel(/^הגוף המנהל/).fill('גוף בדיקה')
  await childSavingsDialog.getByLabel(/^סכום/).fill('987.65')
  await childSavingsDialog.getByLabel('טקסט חופשי').fill('הערה לבדיקת דפדפן')
  await childSavingsDialog.getByRole('button', { name: 'שמירת חיסכון לכל ילד' }).click()

  await page.getByRole('button', { name: 'הצגת פרטים' }).click()
  await page.getByRole('button', { name: 'הרחבת כל חשבונות החיסכון' }).click()
  const row = page.getByRole('row', { name: /000222/ })
  await expect(row).toContainText('הערה לבדיקת דפדפן')
  await expect(row).toContainText('גוף בדיקה')
  await expect(
    page.getByRole('region', { name: 'סך יתרת חיסכון לכל ילד' }),
  ).toContainText(/987\.65/)
  await expect(
    row.getByRole('button', { name: 'עריכת חיסכון לכל ילד 000222' }),
  ).toBeVisible()
  await expect(
    row.getByRole('button', { name: 'מחיקת חיסכון לכל ילד 000222' }),
  ).toBeVisible()
  const savedAccounts = await page.evaluate(() => {
    const data = localStorage.getItem('bayit-budget-data-v1')
    return data ? JSON.parse(data).childSavingsAccounts : []
  })
  expect(savedAccounts[0]).toMatchObject({
    fundNumber: '000222',
    managingBody: 'גוף בדיקה',
    balanceAgorot: 98_765,
    notes: 'הערה לבדיקת דפדפן',
  })
})
