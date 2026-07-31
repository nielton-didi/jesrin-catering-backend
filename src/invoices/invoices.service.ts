import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { PdfService } from '../pdf/pdf.service';
import { CompanyService } from '../company/company.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { UpdateInvoiceStatusDto } from './dto/update-status.dto';

@Injectable()
export class InvoicesService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly pdfService: PdfService,
    private readonly companyService: CompanyService,
  ) {}

  // ─── Auto-number ──────────────────────────────────────────────────────────

  private async generateInvoiceNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `INV-${year}-`;

    const { data } = await this.supabase.db
      .from('invoices')
      .select('invoice_number')
      .like('invoice_number', `${prefix}%`)
      .order('invoice_number', { ascending: false })
      .limit(1);

    let seq = 1;
    if (data && data.length > 0) {
      const parts = (data[0].invoice_number as string).split('-');
      seq = parseInt(parts[parts.length - 1], 10) + 1;
    }

    return `${prefix}${String(seq).padStart(3, '0')}`;
  }

  // ─── CRUD ─────────────────────────────────────────────────────────────────

  async findAll() {
    const { data, error } = await this.supabase.db
      .from('invoices')
      .select('*, clients(name, company)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  }

  async findOne(id: string) {
    const { data, error } = await this.supabase.db
      .from('invoices')
      .select('*, clients(*), invoice_items(*)')
      .eq('id', id)
      .single();
    if (error || !data) throw new NotFoundException(`Invoice ${id} not found`);
    return data;
  }

  async create(dto: CreateInvoiceDto) {
    const invoiceNumber = await this.generateInvoiceNumber();

    const dueDate = dto.due_date ?? this.addDays(dto.issue_date, 30);

    const { items, ...invoiceFields } = dto;

    const company = await this.companyService.getCompany();

    const { data: invoice, error } = await this.supabase.db
      .from('invoices')
      .insert({
        ...invoiceFields,
        invoice_number: invoiceNumber,
        due_date: dueDate,
        status: dto.status ?? 'unpaid',
        bank_name: dto.bank_name ?? company.bank_name,
        account_name: dto.account_name ?? company.account_name,
        account_number: dto.account_number ?? company.account_number,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (items && items.length > 0) {
      const itemRows = items.map((item, idx) => ({
        invoice_id: invoice.id,
        menu_item: item.menu_item,
        notes: item.notes,
        sort_order: item.sort_order ?? idx,
      }));
      const { error: itemError } = await this.supabase.db
        .from('invoice_items')
        .insert(itemRows);
      if (itemError) throw new Error(itemError.message);
    }

    return this.findOne(invoice.id);
  }

  async update(id: string, dto: UpdateInvoiceDto) {
    await this.findOne(id);
    const { items, ...invoiceFields } = dto;

    const { error } = await this.supabase.db
      .from('invoices')
      .update(invoiceFields)
      .eq('id', id);

    if (error) throw new Error(error.message);

    if (items !== undefined) {
      await this.supabase.db
        .from('invoice_items')
        .delete()
        .eq('invoice_id', id);

      if (items.length > 0) {
        const itemRows = items.map((item, idx) => ({
          invoice_id: id,
          menu_item: item.menu_item,
          notes: item.notes,
          sort_order: item.sort_order ?? idx,
        }));
        const { error: itemError } = await this.supabase.db
          .from('invoice_items')
          .insert(itemRows);
        if (itemError) throw new Error(itemError.message);
      }
    }

    return this.findOne(id);
  }

  async updateStatus(id: string, dto: UpdateInvoiceStatusDto) {
    await this.findOne(id);
    const { data, error } = await this.supabase.db
      .from('invoices')
      .update({ status: dto.status })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  async remove(id: string) {
    await this.findOne(id);
    const { error } = await this.supabase.db
      .from('invoices')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    return { message: 'Invoice deleted' };
  }

  // ─── PDF ──────────────────────────────────────────────────────────────────

  async generatePdf(id: string): Promise<Buffer> {
    const [inv, company] = await Promise.all([
      this.findOne(id),
      this.companyService.getCompany(),
    ]);
    const client = inv.clients;
    const items: Array<{ menu_item: string; notes?: string; sort_order: number }> =
      inv.invoice_items ?? [];

    return this.pdfService.generateInvoicePdf({
      invoice_number: inv.invoice_number,
      issue_date: inv.issue_date,
      due_date: inv.due_date,
      company: {
        name: company.name,
        address: company.address,
        phone: company.phone,
      },
      client: {
        name: client.name,
        company: client.company,
        address: client.address,
        contact_phone: client.contact_phone,
        contact_phone_2: client.contact_phone_2,
        email: client.email,
      },
      event_type: inv.event_type,
      venue: inv.venue,
      event_date: inv.event_date,
      event_time: inv.event_time,
      pax: inv.pax,
      dining_style: inv.dining_style,
      items,
      unit_price: Number(inv.unit_price),
      qty: inv.qty,
      subtotal: Number(inv.subtotal),
      tax: Number(inv.tax),
      discount: Number(inv.discount),
      total: Number(inv.total),
      bank_name: inv.bank_name,
      account_name: inv.account_name,
      account_number: inv.account_number,
    });
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private addDays(dateStr: string, days: number): string {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }
}
