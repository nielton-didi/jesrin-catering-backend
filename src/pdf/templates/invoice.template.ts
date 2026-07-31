export interface InvoiceTemplateData {
  invoice_number: string;
  issue_date: string;
  due_date: string;
  company: {
    name: string;
    address?: string;
    phone?: string;
  };
  client: {
    name: string;
    company?: string;
    address?: string;
    contact_phone: string;
    contact_phone_2?: string;
    email?: string;
  };
  event_type: string;
  venue: string;
  event_date: string;
  event_time: string;
  pax: number;
  dining_style: string;
  items: Array<{ menu_item: string; notes?: string; sort_order: number }>;
  unit_price: number;
  qty: number;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  bank_name: string;
  account_name: string;
  account_number: string;
}

function fmtCurrency(val: number | string): string {
  return Number(val).toFixed(2);
}

function fmtDate(val: string): string {
  if (!val) return '';
  const d = new Date(val);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function fmtTime(val: string): string {
  if (!val) return '';
  const [h, m] = val.split(':');
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}.${m} ${ampm}`;
}

export function renderInvoiceHtml(data: InvoiceTemplateData): string {
  const nameWords = data.company.name.trim().split(/\s+/);
  const logoLine1 = nameWords[0].toUpperCase();
  const logoLine2 =
    nameWords.length > 1
      ? nameWords.slice(1).join(' ').toUpperCase() + '.'
      : '';

  const companyAddressHtml = (data.company.address ?? '').replace(
    /\r?\n/g,
    '<br/>',
  );
  const clientAddressHtml = (data.client.address ?? '').replace(
    /\r?\n/g,
    '<br/>',
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 11px; color: #1a1a1a; padding: 36px 40px; }

  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
  .logo-line { font-size: 28px; font-weight: 900; color: #1a1a1a; line-height: 1.05; }
  .company-center { text-align: center; font-size: 10px; color: #1b6b8a; line-height: 1.8; }
  .doc-right { text-align: right; line-height: 1.6; }
  .doc-type { font-size: 22px; font-weight: bold; }

  .dates-block { margin-bottom: 20px; }
  .date-row { margin: 2px 0; font-size: 11px; }

  .section-heading { font-weight: bold; font-size: 11px; margin: 18px 0 8px; }

  .field-row { margin: 3px 0; font-size: 11px; display: flex; }
  .field-label { font-weight: bold; min-width: 110px; flex-shrink: 0; }
  .field-value { flex: 1; }

  .evt-row { margin: 3px 0; font-size: 11px; display: flex; }
  .evt-label { min-width: 110px; flex-shrink: 0; }

  table.pricing { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 11px; }
  table.pricing thead th { background: #1a1a1a; color: #fff; padding: 7px 10px; text-align: left; }
  table.pricing thead th.right { text-align: right; }
  table.pricing tbody td { padding: 6px 10px; border-bottom: 1px solid #ddd; vertical-align: top; }
  table.pricing .right { text-align: right; }
  table.pricing .total-row td { font-weight: bold; border-top: 2px solid #1a1a1a; }

  .bank-heading { font-weight: bold; margin: 18px 0 8px; font-size: 11px; }
  .bank-row { margin: 3px 0; font-size: 11px; display: flex; }
  .bank-label { min-width: 130px; flex-shrink: 0; }

  .thank-you { margin-top: 30px; font-size: 11px; }
  .footer-note { margin-top: 50px; text-align: center; font-size: 10px; color: #aaa; }
</style>
</head>
<body>

<div class="header">
  <div>
    <div class="logo-line">${logoLine1}</div>
    ${logoLine2 ? `<div class="logo-line">${logoLine2}</div>` : ''}
  </div>
  <div class="company-center">
    ${companyAddressHtml}<br/>
    Tel: ${data.company.phone ?? ''}
  </div>
  <div class="doc-right">
    <div class="doc-type">Invoice</div>
    <div>${data.invoice_number}</div>
    <div>${fmtDate(data.issue_date)}</div>
    <div>Page 1</div>
  </div>
</div>

<div class="dates-block">
  <div class="date-row">Date Issued: ${fmtDate(data.issue_date)}</div>
  <div class="date-row">Due Date: ${fmtDate(data.due_date)}</div>
</div>

<div class="section-heading">Bill To:</div>
<div class="field-row"><span class="field-label">Client Name:</span><span class="field-value">${data.client.name}</span></div>
${data.client.company ? `<div class="field-row"><span class="field-label">Company:</span><span class="field-value">${data.client.company}</span></div>` : ''}
${data.client.address ? `<div class="field-row"><span class="field-label">Address:</span><span class="field-value">${clientAddressHtml}</span></div>` : ''}
<div class="field-row"><span class="field-label">Contact:</span><span class="field-value">${data.client.contact_phone}${data.client.contact_phone_2 ? `<br/>${data.client.contact_phone_2}` : ''}</span></div>
${data.client.email ? `<div class="field-row"><span class="field-label">Email:</span><span class="field-value">${data.client.email}</span></div>` : ''}

<div class="section-heading">Event Details:</div>
<div class="evt-row"><span class="evt-label">Event Type:</span><span>${data.event_type}</span></div>
<div class="evt-row"><span class="evt-label">Venue:</span><span>${data.venue}</span></div>
<div class="evt-row"><span class="evt-label">Date:</span><span>${fmtDate(data.event_date)}</span></div>
<div class="evt-row"><span class="evt-label">Time:</span><span>${fmtTime(data.event_time)}</span></div>
<div class="evt-row"><span class="evt-label">Dining Style:</span><span>${data.dining_style}</span></div>
<div class="evt-row"><span class="evt-label">Total Pax:</span><span>${data.pax}</span></div>

<table class="pricing">
  <thead>
    <tr>
      <th>Description</th>
      <th class="right">Unit Price (RM)</th>
      <th class="right">Qty. / Pax</th>
      <th class="right">Total (RM)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Buffet Package</td>
      <td class="right">${fmtCurrency(data.unit_price)}</td>
      <td class="right">${data.qty}</td>
      <td class="right">${fmtCurrency(data.subtotal)}</td>
    </tr>
    <tr>
      <td colspan="3" class="right"><strong>Subtotal (RM)</strong></td>
      <td class="right">${fmtCurrency(data.subtotal)}</td>
    </tr>
    <tr>
      <td colspan="3" class="right">Tax</td>
      <td class="right">${fmtCurrency(data.tax)}</td>
    </tr>
    <tr>
      <td colspan="3" class="right">Discount</td>
      <td class="right">${fmtCurrency(data.discount)}</td>
    </tr>
    <tr class="total-row">
      <td colspan="3" class="right"><strong>Total Amount Payable (RM)</strong></td>
      <td class="right">${fmtCurrency(data.total)}</td>
    </tr>
  </tbody>
</table>

<div class="bank-heading">Bank Details:</div>
<div class="bank-row"><span class="bank-label">Account Name:</span><span>${data.account_name}</span></div>
<div class="bank-row"><span class="bank-label">Bank:</span><span>${data.bank_name}</span></div>
<div class="bank-row"><span class="bank-label">Account Number:</span><span>${data.account_number}</span></div>

<div class="thank-you">Thank you for choosing Jesrin Catering. We look forward to serving you again.</div>
<div class="footer-note">This is a computer-generated invoice. No signature is required.</div>

</body>
</html>`;
}
