import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { computeDaysWorked } from '../common/attendance-status';
import { CreateAttendanceSheetDto } from './dto/create-attendance.dto';
import { UpdateAttendanceSheetDto } from './dto/update-attendance.dto';
import { ListAttendanceQueryDto } from './dto/list-attendance-query.dto';

@Injectable()
export class AttendanceService {
  constructor(private readonly supabase: SupabaseService) {}

  async findAll(query: ListAttendanceQueryDto) {
    let q = this.supabase.db
      .from('attendance_sheets')
      .select('*, employees(name, ic_number, position)')
      .order('created_at', { ascending: false });

    if (query.employee_id) q = q.eq('employee_id', query.employee_id);
    if (query.period_month) q = q.eq('period_month', query.period_month);
    if (query.period_year) q = q.eq('period_year', query.period_year);

    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }

  async findOne(id: string) {
    const { data, error } = await this.supabase.db
      .from('attendance_sheets')
      .select('*, employees(*), attendance_records(*)')
      .eq('id', id)
      .single();
    if (error || !data)
      throw new NotFoundException(`Attendance sheet ${id} not found`);
    return data;
  }

  async create(dto: CreateAttendanceSheetDto) {
    const { records, ...fields } = dto;
    const recordRows = records ?? [];
    const daysWorked = computeDaysWorked(recordRows);

    const { data: sheet, error } = await this.supabase.db
      .from('attendance_sheets')
      .insert({
        ...fields,
        days_worked: daysWorked,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (recordRows.length > 0) {
      const rows = recordRows.map((r, idx) => ({
        attendance_sheet_id: sheet.id,
        date: r.date,
        status: r.status,
        remarks: r.remarks,
        sort_order: r.sort_order ?? idx,
      }));
      const { error: recError } = await this.supabase.db
        .from('attendance_records')
        .insert(rows);
      if (recError) throw new Error(recError.message);
    }

    return this.findOne(sheet.id);
  }

  async update(id: string, dto: UpdateAttendanceSheetDto) {
    const existing = await this.findOne(id);
    const { records, ...fields } = dto;

    const recordRows =
      records !== undefined
        ? records
        : (existing.attendance_records as Array<{ status: string }>);

    const daysWorked = computeDaysWorked(recordRows);

    const { error } = await this.supabase.db
      .from('attendance_sheets')
      .update({
        ...fields,
        days_worked: daysWorked,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (records !== undefined) {
      await this.supabase.db
        .from('attendance_records')
        .delete()
        .eq('attendance_sheet_id', id);

      if (records.length > 0) {
        const rows = records.map((r, idx) => ({
          attendance_sheet_id: id,
          date: r.date,
          status: r.status,
          remarks: r.remarks,
          sort_order: r.sort_order ?? idx,
        }));
        const { error: recError } = await this.supabase.db
          .from('attendance_records')
          .insert(rows);
        if (recError) throw new Error(recError.message);
      }
    }

    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    const { error } = await this.supabase.db
      .from('attendance_sheets')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    return { message: 'Attendance sheet deleted' };
  }
}
