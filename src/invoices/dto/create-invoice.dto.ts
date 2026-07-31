import {
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class InvoiceItemDto {
  @IsString()
  @IsNotEmpty()
  menu_item: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsInt()
  @IsOptional()
  sort_order?: number;
}

export class CreateInvoiceDto {
  @IsUUID()
  @IsOptional()
  quotation_id?: string;

  @IsUUID()
  client_id: string;

  @IsString()
  @IsNotEmpty()
  event_type: string;

  @IsString()
  @IsNotEmpty()
  venue: string;

  @IsDateString()
  event_date: string;

  @IsString()
  @IsNotEmpty()
  event_time: string;

  @IsInt()
  @Min(1)
  pax: number;

  @IsString()
  @IsNotEmpty()
  dining_style: string;

  @IsNumber()
  @IsOptional()
  unit_price?: number;

  @IsInt()
  @IsOptional()
  qty?: number;

  @IsNumber()
  @IsOptional()
  subtotal?: number;

  @IsNumber()
  @IsOptional()
  tax?: number;

  @IsNumber()
  @IsOptional()
  discount?: number;

  @IsNumber()
  @IsOptional()
  total?: number;

  @IsDateString()
  issue_date: string;

  @IsDateString()
  @IsOptional()
  due_date?: string;

  @IsIn(['unpaid', 'paid', 'overdue'])
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  bank_name?: string;

  @IsString()
  @IsOptional()
  account_name?: string;

  @IsString()
  @IsOptional()
  account_number?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InvoiceItemDto)
  @IsOptional()
  items?: InvoiceItemDto[];
}
