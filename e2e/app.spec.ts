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
