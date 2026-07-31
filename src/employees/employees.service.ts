import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class EmployeesService {
  constructor(private readonly supabase: SupabaseService) {}

  async findAll() {
    const { data, error } = await this.supabase.db
      .from('employees')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  }

  async findOne(id: string) {
    const { data, error } = await this.supabase.db
      .from('employees')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) throw new NotFoundException(`Employee ${id} not found`);
    return data;
  }

  async create(dto: CreateEmployeeDto) {
    const { data, error } = await this.supabase.db
      .from('employees')
      .insert(dto)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    await this.findOne(id);
    const { data, error } = await this.supabase.db
      .from('employees')
      .update(dto)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  async remove(id: string) {
    await this.findOne(id);
    const { error } = await this.supabase.db
      .from('employees')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    return { message: 'Employee deleted' };
  }
}
