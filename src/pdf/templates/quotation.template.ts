export interface QuotationTemplateData {
  quotation_number: string;
  issue_date: string;
  valid_until: string;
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
  event_notes?: string;
  items: Array<{ menu_item: string; notes?: string; sort_order: number }>;
  unit_price: number;
  qty: number;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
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

const TERMS: Array<{ label: string; body?: string; subitems?: string[] }> = [
  {
    label: 'Quotation Validity',
    body: 'Valid for 14 days from the issue date.',
  },
  {
    label: 'Booking &amp; Payment',
    body: 'A 50% deposit is required to confirm booking. Full payment must be made 3 days before the event.',
  },
  {
    label: 'Cancellation Policy',
    subitems: [
      'Cancellation made seven (7) days or more before the event will receive a full refund.',
      'Cancellations made between three (3) to six (6) days before the event will receive a fifty percent (50%) refund.',
      'Cancellations made less than three (3) days before the event is non-refundable.',
    ],
  },
  {
    label: 'Menu Customization',
    body: 'Menu changes must be confirmed at least seven (7) days before the event.',
  },
  {
    label: 'Guest Count',
    body: 'The final number of guests must be confirmed three (3) days prior to the event. Charges will be based on this confirmed number.',
  },
  {
    label: 'Dietary Needs',
    body: 'Any dietary restrictions or special requirements must be communicated at least seven (7) days in advance.',
  },
  {
    label: 'Setup &amp; Service',
    body: 'Standard buffet or table setup is provided upon request. Additional setup or service requests may incur extra charges.',
  },
  {
    label: 'Client Responsibility',
    body: 'The client is responsible for ensuring venue access at least two (2) hours before the event.',
  },
  {
    label: 'Liability',
    body: 'Jesrin Catering shall not be held liable for unforeseen circumstances beyond its control but will make every effort to provide support where possible.',
  },
];

export function renderQuotationHeaderTemplate(
  data: Pick<QuotationTemplateData, 'company' | 'issue_date' | 'quotation_number'>,
): string {
  const nameWords = data.company.name.trim().split(/\s+/);
  const logoLine1 = nameWords[0].toUpperCase();
  const logoLine2 =
    nameWords.length > 1
      ? nameWords.slice(1).join(' ').toUpperCase() + '.'
      : '';
  const addressHtml = (data.company.address ?? '').replace(/\r?\n/g, '<br/>');

  return `<div style="box-sizing:border-box;width:100%;font-family:Arial,sans-serif;padding:14px 40px 8px;display:flex;justify-content:space-between;align-items:flex-start;background:white;">
  <div>
    <div style="font-size:24px;font-weight:900;color:#1a1a1a;line-height:1.05;">${logoLine1}</div>
    ${logoLine2 ? `<div style="font-size:24px;font-weight:900;color:#1a1a1a;line-height:1.05;">${logoLine2}</div>` : ''}
  </div>
  <div style="text-align:center;font-size:9px;color:#1b6b8a;line-height:1.8;">
    ${addressHtml}${addressHtml ? '<br/>' : ''}Tel: ${data.company.phone ?? ''}
  </div>
  <div style="text-align:right;line-height:1.5;">
    <div style="font-size:18px;font-weight:bold;color:#1b6b8a;letter-spacing:1px;">QUOTATION</div>
    <div style="font-size:10px;">${data.quotation_number}</div>
    <div style="font-size:10px;">${fmtDate(data.issue_date)}</div>
    <div style="font-size:10px;">Page <span class="pageNumber"></span></div>
  </div>
</div>`;
}

export function renderQuotationHtml(data: QuotationTemplateData): string {
  const clientAddressHtml = (data.client.address ?? '').replace(
    /\r?\n/g,
    '<br/>',
  );

  const sortedItems = [...data.items].sort(
    (a, b) => a.sort_order - b.sort_order,
  );

  const menuRows = sortedItems
    .map(
      (item, i) => `
      <tr>
        <td class="center">${i + 1}.</td>
        <td>${item.menu_item}</td>
        <td>${item.notes ?? ''}</td>
      </tr>`,
    )
    .join('');

  const termsHtml = TERMS.map((term) => {
    if (term.subitems) {
      const subHtml = term.subitems
        .map((s) => `<div class="subitem">- ${s}</div>`)
        .join('');
      return `<li><strong>${term.label}:</strong>${subHtml}</li>`;
    }
    return `<li><strong>${term.label}:</strong> ${term.body ?? ''}</li>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 11px; color: #1a1a1a; padding: 16px 40px 40px; }

  .two-col { display: flex; gap: 16px; margin: 16px 0; }
  .col { flex: 1; }

  .section-heading { font-weight: bold; font-size: 11px; margin: 14px 0 6px; }

  table.info { width: 100%; border-collapse: collapse; font-size: 11px; }
  table.info td { padding: 5px 8px; border: 1px solid #bbb; vertical-align: top; }
  table.info .lbl { font-weight: bold; white-space: nowrap; width: 1px; }

  .notes-box { border: 1px solid #bbb; min-height: 50px; padding: 8px; font-size: 11px; margin-top: 4px; }

  table.menu { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 4px; }
  table.menu thead th { background: #1a1a1a; color: #fff; padding: 7px 10px; text-align: left; }
  table.menu thead th.center { text-align: center; }
  table.menu tbody td { padding: 6px 10px; border-bottom: 1px solid #ddd; }
  table.menu .center { text-align: center; }

  table.pricing { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 11px; }
  table.pricing thead th { background: #1a1a1a; color: #fff; padding: 7px 10px; text-align: left; }
  table.pricing thead th.right { text-align: right; }
  table.pricing tbody td { padding: 6px 10px; border-bottom: 1px solid #ddd; vertical-align: top; }
  table.pricing .right { text-align: right; }
  table.pricing .total-row td { font-weight: bold; border-top: 2px solid #1a1a1a; }

  .terms ol { padding-left: 18px; }
  .terms li { margin: 5px 0; font-size: 11px; color: #1b6b8a; line-height: 1.5; }
  .subitem { margin-top: 3px; font-size: 11px; }
</style>
</head>
<body>

<div class="two-col">
  <div class="col">
    <div class="section-heading">Client Details</div>
    <table class="info">
      <tr><td class="lbl"><strong>Name:</strong></td><td>${data.client.name}</td></tr>
      ${data.client.company ? `<tr><td class="lbl"><strong>Company:</strong></td><td>${data.client.company}</td></tr>` : ''}
      ${data.client.address ? `<tr><td class="lbl"><strong>Address:</strong></td><td>${clientAddressHtml}</td></tr>` : ''}
      <tr><td class="lbl"><strong>Contact:</strong></td><td>${data.client.contact_phone}${data.client.contact_phone_2 ? `<br/>${data.client.contact_phone_2}` : ''}</td></tr>
      ${data.client.email ? `<tr><td class="lbl"><strong>Email:</strong></td><td>${data.client.email}</td></tr>` : ''}
    </table>
  </div>
  <div class="col">
    <div class="section-heading">Event Details</div>
    <table class="info">
      <tr><td class="lbl"><strong>Event Type:</strong></td><td>${data.event_type}</td></tr>
      <tr><td class="lbl"><strong>Venue:</strong></td><td>${data.venue}</td></tr>
      <tr><td class="lbl"><strong>Date:</strong></td><td>${fmtDate(data.event_date)}</td></tr>
      <tr><td class="lbl"><strong>Time:</strong></td><td>${fmtTime(data.event_time)}</td></tr>
      <tr><td class="lbl"><strong>Pax:</strong></td><td>${data.pax}</td></tr>
      <tr><td class="lbl"><strong>Dining Style:</strong></td><td>${data.dining_style}</td></tr>
    </table>
  </div>
</div>

<div class="section-heading">Event Notes</div>
<div class="notes-box">${data.event_notes ?? ''}</div>

<div class="section-heading">Menu Details</div>
<table class="menu">
  <thead>
    <tr>
      <th class="center" style="width:50px">No.</th>
      <th>Menu Item</th>
      <th>Notes</th>
    </tr>
  </thead>
  <tbody>
    ${menuRows || '<tr><td colspan="3" class="center" style="color:#aaa;padding:8px">No items</td></tr>'}
  </tbody>
</table>

<div class="section-heading">Pricing Summary</div>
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

<div class="section-heading">Terms &amp; Condition</div>
<div class="terms">
  <ol>${termsHtml}</ol>
</div>

</body>
</html>`;
}
