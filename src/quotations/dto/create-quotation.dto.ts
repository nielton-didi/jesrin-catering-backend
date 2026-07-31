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

export class QuotationItemDto {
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

export class CreateQuotationDto {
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

  @IsString()
  @IsOptional()
  event_notes?: string;

  @IsIn(['draft', 'sent', 'accepted', 'rejected'])
  @IsOptional()
  status?: string;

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
  valid_until?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuotationItemDto)
  @IsOptional()
  items?: QuotationItemDto[];
}
