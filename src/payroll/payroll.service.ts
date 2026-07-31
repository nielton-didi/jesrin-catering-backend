import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { PdfService } from '../pdf/pdf.service';
import { CompanyService } from '../company/company.service';
import { CreatePayslipDto } from './dto/create-payroll.dto';
import { UpdatePayslipDto } from './dto/update-payroll.dto';
import { UpdatePayslipStatusDto } from './dto/update-status.dto';
import { computeDaysWorked } from '../common/attendance-status';

@Injectable()
export class PayrollService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly pdfService: PdfService,
    private readonly companyService: CompanyService,
  ) {}

  // ─── Auto-number ──────────────────────────────────────────────────────────

  private async generatePayslipNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `P-${year}-`;

    const { data } = await this.supabase.db
      .from('payslips')
      .select('payslip_number')
      .like('payslip_number', `${prefix}%`)
      .order('payslip_number', { ascending: false })
      .limit(1);

    let seq = 1;
    if (data && data.length > 0) {
      const last = data[0].payslip_number as string;
      const parts = last.split('-');
      seq = parseInt(parts[parts.length - 1], 10) + 1;
    }

    return `${prefix}${String(seq).padStart(3, '0')}`;
  }

  // ─── Computed fields ──────────────────────────────────────────────────────

  private computeTotals(
    dailyRate: number,
    attendance: Array<{ status: string }>,
    lateDeduction: number,
    absentDeduction: number,
    damagesDeduction: number,
    otherDeduction: number,
  ) {
    const daysWorked = computeDaysWorked(attendance);
    const grossPay = dailyRate * daysWorked;
    const totalDeductions =
      lateDeduction + absentDeduction + damagesDeduction + otherDeduction;
    const netPay = grossPay - totalDeductions;
    return { daysWorked, grossPay, totalDeductions, netPay };
  }

  // ─── CRUD ─────────────────────────────────────────────────────────────────

  async findAll() {
    const { data, error } = await this.supabase.db
      .from('payslips')
      .select('*, employees(name, ic_number, position)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  }

  async findOne(id: string) {
    const { data, error } = await this.supabase.db
      .from('payslips')
      .select('*, employees(*), payslip_attendance(*)')
      .eq('id', id)
      .single();
    if (error || !data) throw new NotFoundException(`Payslip ${id} not found`);
    return data;
  }

  async create(dto: CreatePayslipDto) {
    const [payslipNumber, company] = await Promise.all([
      this.generatePayslipNumber(),
      this.companyService.getCompany(),
    ]);
    const { attendance, ...fields } = dto;

    if (!fields.business_name) fields.business_name = company.name;
    if (!fields.business_address)
      fields.business_address = company.address ?? '';

    const attendanceRows = attendance ?? [];
    const { daysWorked, grossPay, totalDeductions, netPay } =
      this.computeTotals(
        fields.daily_rate,
        attendanceRows,
        fields.late_deduction ?? 0,
        fields.absent_deduction ?? 0,
        fields.damages_deduction ?? 0,
        fields.other_deduction ?? 0,
      );

    const { data: payslip, error } = await this.supabase.db
      .from('payslips')
      .insert({
        ...fields,
        payslip_number: payslipNumber,
        status: dto.status ?? 'draft',
        days_worked: daysWorked,
        gross_pay: grossPay,
        total_deductions: totalDeductions,
        net_pay: netPay,
        late_deduction: fields.late_deduction ?? 0,
        absent_deduction: fields.absent_deduction ?? 0,
        damages_deduction: fields.damages_deduction ?? 0,
        other_deduction: fields.other_deduction ?? 0,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (attendanceRows.length > 0) {
      const rows = attendanceRows.map((a, idx) => ({
        payslip_id: payslip.id,
        date: a.date,
        status: a.status,
        remarks: a.remarks,
        sort_order: a.sort_order ?? idx,
      }));
      const { error: attError } = await this.supabase.db
        .from('payslip_attendance')
        .insert(rows);
      if (attError) throw new Error(attError.message);
    }

    if (fields.attendance_sheet_id) {
      await this.supabase.db
        .from('attendance_sheets')
        .update({ generated_payslip_id: payslip.id })
        .eq('id', fields.attendance_sheet_id);
    }

    return this.findOne(payslip.id);
  }

  async update(id: string, dto: UpdatePayslipDto) {
    const existing = await this.findOne(id);
    const { attendance, ...fields } = dto;

    const attendanceRows =
      attendance !== undefined
        ? attendance
        : (existing.payslip_attendance as Array<{ status: string }>);

    const dailyRate = fields.daily_rate ?? existing.daily_rate;
    const { daysWorked, grossPay, totalDeductions, netPay } =
      this.computeTotals(
        dailyRate,
        attendanceRows,
        fields.late_deduction ?? existing.late_deduction,
        fields.absent_deduction ?? existing.absent_deduction,
        fields.damages_deduction ?? existing.damages_deduction,
        fields.other_deduction ?? existing.other_deduction,
      );

    const { error } = await this.supabase.db
      .from('payslips')
      .update({
        ...fields,
        days_worked: daysWorked,
        gross_pay: grossPay,
        total_deductions: totalDeductions,
        net_pay: netPay,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (attendance !== undefined) {
      await this.supabase.db
        .from('payslip_attendance')
        .delete()
        .eq('payslip_id', id);

      if (attendance.length > 0) {
        const rows = attendance.map((a, idx) => ({
          payslip_id: id,
          date: a.date,
          status: a.status,
          remarks: a.remarks,
          sort_order: a.sort_order ?? idx,
        }));
        const { error: attError } = await this.supabase.db
          .from('payslip_attendance')
          .insert(rows);
        if (attError) throw new Error(attError.message);
      }
    }

    if (fields.attendance_sheet_id) {
      await this.supabase.db
        .from('attendance_sheets')
        .update({ generated_payslip_id: id })
        .eq('id', fields.attendance_sheet_id);
    }

    return this.findOne(id);
  }

  async updateStatus(id: string, dto: UpdatePayslipStatusDto) {
    await this.findOne(id);
    const { data, error } = await this.supabase.db
      .from('payslips')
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
      .from('payslips')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    return { message: 'Payslip deleted' };
  }

  // ─── PDF ──────────────────────────────────────────────────────────────────

  async generatePdf(id: string): Promise<Buffer> {
    const [p, company] = await Promise.all([
      this.findOne(id),
      this.companyService.getCompany(),
    ]);
    const employee = p.employees;
    const attendance: Array<{
      date: string;
      status: string;
      remarks?: string;
      sort_order: number;
    }> = p.payslip_attendance ?? [];

    return this.pdfService.generatePayslipPdf({
      payslip_number: p.payslip_number,
      business_name: p.business_name,
      business_address: p.business_address,
      business_phone: company.phone,
      period_month: p.period_month ?? undefined,
      period_year: p.period_year ?? undefined,
      payment_date: p.payment_date,
      employee: {
        name: employee.name,
        ic_number: employee.ic_number,
        position: employee.position,
      },
      attendance,
      daily_rate: Number(p.daily_rate),
      days_worked: p.days_worked,
      gross_pay: Number(p.gross_pay),
      late_deduction: Number(p.late_deduction),
      absent_deduction: Number(p.absent_deduction),
      damages_deduction: Number(p.damages_deduction),
      other_deduction: Number(p.other_deduction),
      total_deductions: Number(p.total_deductions),
      net_pay: Number(p.net_pay),
    });
  }
}
