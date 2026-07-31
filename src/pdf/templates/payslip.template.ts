export interface PayslipTemplateData {
  payslip_number: string;
  business_name: string;
  business_address: string;
  business_phone?: string;
  period_month?: number;
  period_year?: number;
  payment_date: string;
  employee: {
    name: string;
    ic_number: string;
    position?: string;
  };
  attendance: Array<{
    date: string;
    status: string;
    remarks?: string;
    sort_order: number;
  }>;
  daily_rate: number;
  days_worked: number;
  gross_pay: number;
  late_deduction: number;
  absent_deduction: number;
  damages_deduction: number;
  other_deduction: number;
  total_deductions: number;
  net_pay: number;
}

function fmtPayPeriod(data: PayslipTemplateData): string {
  if (data.period_month == null || data.period_year == null) return '';
  const d = new Date(data.period_year, data.period_month - 1);
  return d.toLocaleDateString('en-MY', { month: 'long', year: 'numeric' });
}

function fmtCurrency(val: number): string {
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

export function renderPayslipHtml(data: PayslipTemplateData): string {
  const nameWords = (data.business_name ?? '').trim().split(/\s+/);
  const logoLine1 = nameWords[0]?.toUpperCase() ?? '';
  const logoLine2 =
    nameWords.length > 1
      ? nameWords.slice(1).join(' ').toUpperCase() + '.'
      : '';

  const businessAddressHtml = (data.business_address ?? '').replace(
    /\r?\n/g,
    '<br/>',
  );

  const sorted = [...data.attendance].sort(
    (a, b) => a.sort_order - b.sort_order,
  );

  const attendanceRows = sorted
    .map(
      (a) => `
      <tr>
        <td>${fmtDate(a.date)}</td>
        <td>${a.status}</td>
        <td>${a.remarks ?? ''}</td>
      </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 11px; color: #1a1a1a; padding: 0 40px; }

  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
  .logo-line { font-size: 28px; font-weight: 900; color: #1a1a1a; line-height: 1.05; }
  .company-center { text-align: center; font-size: 10px; color: #1b6b8a; line-height: 1.8; }
  .doc-right { text-align: right; line-height: 1.6; }
  .doc-type { font-size: 22px; font-weight: bold; color: #1b6b8a; letter-spacing: 1px; }

  .section-heading { font-weight: bold; font-size: 11px; margin: 18px 0 8px; }

  .field-row { margin: 3px 0; font-size: 11px; display: flex; }
  .field-label { font-weight: bold; min-width: 130px; flex-shrink: 0; }

  table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 11px; }
  thead th { background: #1a1a1a; color: #fff; padding: 7px 10px; text-align: left; }
  thead th.right { text-align: right; }
  tbody td { padding: 6px 10px; border-bottom: 1px solid #ddd; vertical-align: top; }
  tr { page-break-inside: avoid; }
  .right { text-align: right; }
  .total-row td { font-weight: bold; border-top: 2px solid #1a1a1a; }
  .deduction-amount { color: #c0392b; }

  .net-pay-bar { background: #1a1a1a; color: #fff; display: flex; justify-content: space-between;
    align-items: center; padding: 12px 16px; margin-top: 16px; }
  .net-pay-label { font-size: 13px; font-weight: bold; }
  .net-pay-amount { font-size: 18px; font-weight: bold; }

  .hint { font-size: 9px; color: #888; margin-top: 4px; }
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
    ${businessAddressHtml}${businessAddressHtml ? '<br/>' : ''}${data.business_phone ? `Tel: ${data.business_phone}` : ''}
  </div>
  <div class="doc-right">
    <div class="doc-type">PAYSLIP</div>
    <div>${data.payslip_number}</div>
    <div>${fmtDate(data.payment_date)}</div>
    <div>Page 1</div>
  </div>
</div>

<div class="section-heading">Employee Details</div>
<div class="field-row"><span class="field-label">Employee Name:</span><span>${data.employee.name}</span></div>
<div class="field-row"><span class="field-label">IC Number:</span><span>${data.employee.ic_number}</span></div>
${data.employee.position ? `<div class="field-row"><span class="field-label">Position:</span><span>${data.employee.position}</span></div>` : ''}
<div class="field-row"><span class="field-label">Pay Period:</span><span>${fmtPayPeriod(data)}</span></div>
<div class="field-row"><span class="field-label">Payment Date:</span><span>${fmtDate(data.payment_date)}</span></div>

<div class="section-heading" style="margin-top:20px">Attendance</div>
<table>
  <thead>
    <tr>
      <th>Date</th>
      <th>Status</th>
      <th>Remarks</th>
    </tr>
  </thead>
  <tbody>
    ${attendanceRows || '<tr><td colspan="3" style="color:#aaa;text-align:center;padding:12px">No attendance records</td></tr>'}
    <tr class="total-row">
      <td colspan="2">Total Days Worked</td>
      <td class="right">${data.days_worked}</td>
    </tr>
  </tbody>
</table>
<div class="hint">Status: Present / Late / Absent / MC / Off Day / Half-day</div>

<div class="section-heading">Pay Summary</div>
<table>
  <thead>
    <tr>
      <th>Description</th>
      <th class="right">Amount (RM)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Daily Rate (RM)</td>
      <td class="right">${fmtCurrency(data.daily_rate)}</td>
    </tr>
    <tr>
      <td>Days Worked</td>
      <td class="right">${data.days_worked}</td>
    </tr>
    <tr class="total-row">
      <td>Gross Pay (RM)</td>
      <td class="right">${fmtCurrency(data.gross_pay)}</td>
    </tr>
  </tbody>
</table>

<div class="section-heading">Deductions</div>
<table>
  <thead>
    <tr>
      <th>Reason</th>
      <th class="right">Amount (RM)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Late</td>
      <td class="right deduction-amount">${fmtCurrency(data.late_deduction)}</td>
    </tr>
    <tr>
      <td>Absent</td>
      <td class="right deduction-amount">${fmtCurrency(data.absent_deduction)}</td>
    </tr>
    <tr>
      <td>Damages</td>
      <td class="right deduction-amount">${fmtCurrency(data.damages_deduction)}</td>
    </tr>
    <tr>
      <td>Other</td>
      <td class="right deduction-amount">${fmtCurrency(data.other_deduction)}</td>
    </tr>
    <tr class="total-row">
      <td>Total Deductions</td>
      <td class="right deduction-amount">${fmtCurrency(data.total_deductions)}</td>
    </tr>
  </tbody>
</table>

<div class="net-pay-bar">
  <span class="net-pay-label">NET PAY (RM)</span>
  <span class="net-pay-amount">${fmtCurrency(data.net_pay)}</span>
</div>

<div class="footer-note">This is a computer-generated payslip. No signature is required.</div>

</body>
</html>`;
}
