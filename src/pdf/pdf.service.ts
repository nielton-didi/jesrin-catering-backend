import { Injectable } from '@nestjs/common';
import puppeteer from 'puppeteer';
import {
  renderQuotationHtml,
  renderQuotationHeaderTemplate,
  QuotationTemplateData,
} from './templates/quotation.template';
import {
  renderInvoiceHtml,
  InvoiceTemplateData,
} from './templates/invoice.template';
import {
  renderPayslipHtml,
  PayslipTemplateData,
} from './templates/payslip.template';

@Injectable()
export class PdfService {
  private async htmlToPdf(
    html: string,
    opts?: { headerTemplate?: string; marginTop?: string; marginBottom?: string },
  ): Promise<Buffer> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'load' });
      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        displayHeaderFooter: !!opts?.headerTemplate,
        headerTemplate: opts?.headerTemplate ?? '<span></span>',
        footerTemplate: '<span></span>',
        margin: {
          top: opts?.marginTop ?? '0',
          right: '0',
          bottom: opts?.marginBottom ?? '0',
          left: '0',
        },
      });
      return Buffer.from(pdf);
    } finally {
      await browser.close();
    }
  }

  async generateQuotationPdf(data: QuotationTemplateData): Promise<Buffer> {
    const html = renderQuotationHtml(data);
    const headerTemplate = renderQuotationHeaderTemplate(data);
    return this.htmlToPdf(html, { headerTemplate, marginTop: '95px', marginBottom: '40px' });
  }

  async generateInvoicePdf(data: InvoiceTemplateData): Promise<Buffer> {
    const html = renderInvoiceHtml(data);
    return this.htmlToPdf(html);
  }

  async generatePayslipPdf(data: PayslipTemplateData): Promise<Buffer> {
    const html = renderPayslipHtml(data);
    return this.htmlToPdf(html, { marginTop: '36px', marginBottom: '32px' });
  }
}
