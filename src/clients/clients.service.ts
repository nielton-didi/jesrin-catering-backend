import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientsService {
  constructor(private readonly supabase: SupabaseService) {}

  async findAll() {
    const { data, error } = await this.supabase.db
      .from('clients')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  }

  async findOne(id: string) {
    const { data, error } = await this.supabase.db
      .from('clients')
      .select('*')
      .eq('id', id)
      .single();
    if (error || !data) throw new NotFoundException(`Client ${id} not found`);
    return data;
  }

  async create(dto: CreateClientDto) {
    const { data, error } = await this.supabase.db
      .from('clients')
      .insert(dto)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  async update(id: string, dto: UpdateClientDto) {
    await this.findOne(id);
    const { data, error } = await this.supabase.db
      .from('clients')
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
      .from('clients')
      .delete()
      .eq('id', id);
    if (error) throw new Error(error.message);
    return { message: 'Client deleted' };
  }
}
