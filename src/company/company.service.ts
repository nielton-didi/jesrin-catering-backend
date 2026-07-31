import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { UpsertCompanyDto } from './dto/upsert-company.dto';

@Injectable()
export class CompanyService {
  constructor(private readonly supabase: SupabaseService) {}

  async getCompany() {
    const { data, error } = await this.supabase.db
      .from('company_info')
      .select('*')
      .eq('id', 1)
      .single();
    if (error || !data)
      throw new NotFoundException(
        'Company info not configured. Use PUT /company to set it up.',
      );
    return data;
  }

  async upsert(dto: UpsertCompanyDto) {
    const { data, error } = await this.supabase.db
      .from('company_info')
      .upsert({ id: 1, ...dto, updated_at: new Date().toISOString() })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
}
