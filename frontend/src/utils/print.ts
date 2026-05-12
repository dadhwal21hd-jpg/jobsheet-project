import type { Order, OrderRow } from '../types/index'

const PRINT_STYLES: Record<string, {
  headerBg: string
  headerColor: string
  rowEven: string
  thBg: string
}> = {
  'rs-Production': { headerBg: '#1B4F72', headerColor: '#ffffff', rowEven: '#F5F0E8', thBg: '#D4E6F1' },
  'rs-Open Order': { headerBg: '#E8C547', headerColor: '#1A1714', rowEven: '#FFFACD', thBg: '#F0D060' },
  'kk-Production': { headerBg: '#E8A0B0', headerColor: '#5A1020', rowEven: '#FDE8EC', thBg: '#F8C8D0' },
  'kk-Sampling':   { headerBg: '#F0F0F0', headerColor: '#1A1714', rowEven: '#FAFAFA', thBg: '#EEEEEE' },
  'kk-Open Order': { headerBg: '#C8B8E8', headerColor: '#2A0A60', rowEven: '#F0EAF8', thBg: '#D8C8F0' },
}

export function printOrderForm(order: Order) {
  const key = `${order.branch}-${order.orderType}`
  const style = PRINT_STYLES[key] ?? PRINT_STYLES['rs-Production']
  const isRS = order.branch === 'rs'
  const brLabel = order.branch === 'rs' ? 'R.STUDIO' : order.branch === 'kk' ? 'KK' : 'RAAS'

  const colHeaders = [
    'Sr.No', 'Style No',
    ...(isRS ? ['Category'] : []),
    'Cut Style', 'PO No', 'Size', 'QTY', 'Lot No',
  ]

  const rows = order.rows.map((r: OrderRow, i: number) => {
    const cells = [
      String(i + 1),
      r.styleNo,
      ...(isRS ? [r.category ?? ''] : []),
      r.cutStyle,
      r.poNo,
      r.size,
      String(r.qty),
      r.lotNo,
    ]
    const bg = i % 2 === 0 ? '#ffffff' : style.rowEven
    return `<tr style="background:${bg}">
      ${cells.map((c) => `<td style="border:1px solid #ccc;padding:5px 7px;font-size:10px;text-align:center;">${c}</td>`).join('')}
    </tr>`
  }).join('')

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>Order Form ${order.orderNo}</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 10px; margin: 0; padding: 10px; }
  </style>
</head>
<body>
  <div style="background:${style.headerBg};color:${style.headerColor};text-align:center;padding:10px;font-size:16px;font-weight:900;margin-bottom:0;">
    ${brLabel} &mdash; ${order.orderType.toUpperCase()} ORDER FORM
  </div>
  <table style="width:100%;border-collapse:collapse;border:1px solid #999;border-top:none;margin-bottom:8px;">
    <tr>
      <td style="padding:5px 8px;border:1px solid #999;background:${style.thBg};font-weight:bold;">ORDER NO</td>
      <td style="padding:5px 8px;border:1px solid #999;">${order.orderNo}</td>
      <td style="padding:5px 8px;border:1px solid #999;background:${style.thBg};font-weight:bold;">DATE</td>
      <td style="padding:5px 8px;border:1px solid #999;">${order.date}</td>
      <td style="padding:5px 8px;border:1px solid #999;background:${style.thBg};font-weight:bold;">DELIVERY</td>
      <td style="padding:5px 8px;border:1px solid #999;">${order.delivery}</td>
    </tr>
    <tr>
      <td style="padding:5px 8px;border:1px solid #999;background:${style.thBg};font-weight:bold;">CUSTOMER</td>
      <td colspan="3" style="padding:5px 8px;border:1px solid #999;">${order.customer}</td>
      <td style="padding:5px 8px;border:1px solid #999;background:${style.thBg};font-weight:bold;">SIGNED BY</td>
      <td style="padding:5px 8px;border:1px solid #999;">${order.signedBy}</td>
    </tr>
  </table>
  <table style="width:100%;border-collapse:collapse;">
    <thead>
      <tr>
        ${colHeaders.map((h) => `<th style="border:1px solid #999;padding:5px 6px;font-size:9px;background:${style.thBg};text-align:center;">${h}</th>`).join('')}
      </tr>
    </thead>
    <tbody>${rows}</tbody>
    <tfoot>
      <tr>
        <td colspan="${colHeaders.length - 2}" style="text-align:right;font-weight:bold;padding:5px 8px;border:1px solid #ccc;">TOTAL</td>
        <td style="font-weight:bold;padding:5px 8px;border:1px solid #ccc;text-align:center;">${order.totalPcs}</td>
        <td style="border:1px solid #ccc;"></td>
      </tr>
    </tfoot>
  </table>
  ${order.remarks ? `<div style="margin-top:8px;font-size:10px;">Remarks: ${order.remarks}</div>` : ''}
</body>
</html>`

  const win = window.open('', '_blank')
  if (!win) return
  win.document.write(html)
  win.document.close()
  win.print()
}