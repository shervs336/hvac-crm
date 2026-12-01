import type { Quote } from './types'

export const money = (n: number, cents = false) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: cents ? 2 : 0,
    minimumFractionDigits: cents ? 2 : 0,
  })

export const uid = () => Math.random().toString(36).slice(2, 10)

export const quoteSubtotal = (q: Pick<Quote, 'items'>) => q.items.reduce((s, i) => s + i.qty * i.price, 0)
export const quoteTotal = (q: Pick<Quote, 'items' | 'taxRate'>) => {
  const sub = quoteSubtotal(q)
  return Math.round((sub + (sub * q.taxRate) / 100) * 100) / 100
}

export const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

/** Downscale an uploaded image so it fits comfortably in localStorage. */
export function resizeImage(file: File, max = 480): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.7))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

export function downloadCsv(filename: string, rows: Record<string, string | number>[]) {
  if (!rows.length) return
  const headers = Object.keys(rows[0])
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h] ?? '')).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

export const COMPANY = {
  name: 'Summit Air Heating & Cooling',
  short: 'Summit Air',
  phone: '(555) 014-2290',
  email: 'service@summitair.example',
  address: '1820 Industrial Way, Cedar Park',
  license: 'HVAC Lic. #TACLB00000',
}
