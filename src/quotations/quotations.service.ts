import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { PdfService } from '../pdf/pdf.service';
import { CompanyService } from '../company/company.service';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { UpdateQuotationDto } from './dto/update-quotation.dto';
import { UpdateQuotationStatusDto } from './dto/update-status.dto';

@Injectable()
export class QuotationsService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly pdfService: PdfService,
    private readonly companyService: CompanyService,
  ) {}

  // ─── Auto-number ──────────────────────────────────────────────────────────

  private async generateQuotationNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `Q-${year}-`;

    const { data } = await this.supabase.db
      .from('quotations')
      .select('quotation_number')
      .like('quotation_number', `${prefix}%`)
      .order('quotation_number', { ascending: false })
      .limit(1);

    let seq = 1;
    if (data && data.length > 0) {
      const last = data[0].quotation_number as string;
      const parts = last.split('-');
      seq = parseInt(parts[parts.length - 1], 10) + 1;
    }

    return `${prefix}${String(seq).padStart(3, '0')}`;
  }

  // ─── CRUD ─────────────────────────────────────────────────────────────────

  async findAll() {
    const { data, error } = await this.supabase.db
      .from('quotations')
      .select('*, clients(name, company)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  }

  async findOne(id: string) {
    const { data, error } = await this.supabase.db
      .from('quotations')
      .select('*, clients(*), quotation_items(*)')
      .eq('id', id)
      .single();
    if (error || !data) throw new NotFoundException(`Quotation ${id} not found`);
    return data;
  }

  async create(dto: CreateQuotationDto) {
    const quotationNumber = await this.generateQuotationNumber();

    const issueDate = dto.issue_date;
    const validUntil =
      dto.valid_until ?? this.addDays(issueDate, 14);

    const { items, ...quotationFields } = dto;

    const { data: quotation, error } = await this.supabase.db
      .from('quotations')
      .insert({
        ...quotationFields,
        quotation_number: quotationNumber,
        valid_until: validUntil,
        status: dto.status ?? 'draft',
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (items && items.length > 0) {
      const itemRows = items.map((item, idx) => ({
        quotation_id: quotation.id,
        menu_item: item.menu_item,
        notes: item.notes,
        sort_order: item.sort_order ?? idx,
      }));
      const { error: itemError } = await this.supabase.db
        .from('quotation_items')
        .insert(itemRows);
      if (itemError) throw new Error(itemError.message);
    }

    return this.findOne(quotation.id);
  }

  async update(id: string, dto: UpdateQuotationDto) {
    const existing = await this.findOne(id);
    const { items, ...quotationFields } = dto;

    const { data, error } = await this.supabase.db
      .from('quotations')
      .update(quotationFields)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (items !== undefined) {
      await this.supabase.db
        .from('quotation_items')
        .delete()
        .eq('quotation_id', id);

      if (items.length > 0) {
        const itemRows = items.map((item, idx) => ({
          quotation_id: id,
          menu_item: item.menu_item,
          notes: item.notes,
          sort_order: item.sort_order ?? idx,
        }));
        const { error: itemError } = await this.supabase.db
          .from('quotation_items')
          .insert(itemRows);
        if (itemError) throw new Error(itemError.message);
      }
    }

    void existing;
    return this.findOne(id);
  }

  async updateStatus(id: string, dto: UpdateQuotationStatusDto) {
    await this.findOne(id);
    const { data, error } = await this.supabase.db
      .from('quotations')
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
      .from('quotations')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    return { message: 'Quotation deleted' };
  }

  // ─── Convert to Invoice ───────────────────────────────────────────────────

  async convertToInvoice(id: string) {
    const q = await this.findOne(id);

    const year = new Date().getFullYear();
    const prefix = `INV-${year}-`;
    const { data: lastInv } = await this.supabase.db
      .from('invoices')
      .select('invoice_number')
      .like('invoice_number', `${prefix}%`)
      .order('invoice_number', { ascending: false })
      .limit(1);

    let seq = 1;
    if (lastInv && lastInv.length > 0) {
      const parts = (lastInv[0].invoice_number as string).split('-');
      seq = parseInt(parts[parts.length - 1], 10) + 1;
    }
    const invoiceNumber = `${prefix}${String(seq).padStart(3, '0')}`;

    const today = new Date().toISOString().split('T')[0];
    const dueDate = this.addDays(today, 30);

    const { data: invoice, error } = await this.supabase.db
      .from('invoices')
      .insert({
        invoice_number: invoiceNumber,
        quotation_id: q.id,
        client_id: q.client_id,
        event_type: q.event_type,
        venue: q.venue,
        event_date: q.event_date,
        event_time: q.event_time,
        pax: q.pax,
        dining_style: q.dining_style,
        unit_price: q.unit_price,
        qty: q.qty,
        subtotal: q.subtotal,
        tax: q.tax,
        discount: q.discount,
        total: q.total,
        issue_date: today,
        due_date: dueDate,
        status: 'unpaid',
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    const qItems: Array<{ menu_item: string; notes?: string; sort_order: number }> =
      q.quotation_items ?? [];

    if (qItems.length > 0) {
      const invItems = qItems.map((item) => ({
        invoice_id: invoice.id,
        menu_item: item.menu_item,
        notes: item.notes,
        sort_order: item.sort_order,
      }));
      await this.supabase.db.from('invoice_items').insert(invItems);
    }

    const { data: full } = await this.supabase.db
      .from('invoices')
      .select('*, clients(*), invoice_items(*)')
      .eq('id', invoice.id)
      .single();

    return full;
  }

  // ─── PDF ──────────────────────────────────────────────────────────────────

  async generatePdf(id: string): Promise<Buffer> {
    const [q, company] = await Promise.all([
      this.findOne(id),
      this.companyService.getCompany(),
    ]);
    const client = q.clients;
    const items: Array<{ menu_item: string; notes?: string; sort_order: number }> =
      q.quotation_items ?? [];

    return this.pdfService.generateQuotationPdf({
      quotation_number: q.quotation_number,
      issue_date: q.issue_date,
      valid_until: q.valid_until,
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
      event_type: q.event_type,
      venue: q.venue,
      event_date: q.event_date,
      event_time: q.event_time,
      pax: q.pax,
      dining_style: q.dining_style,
      event_notes: q.event_notes,
      items,
      unit_price: Number(q.unit_price),
      qty: q.qty,
      subtotal: Number(q.subtotal),
      tax: Number(q.tax),
      discount: Number(q.discount),
      total: Number(q.total),
    });
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private addDays(dateStr: string, days: number): string {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }
}
