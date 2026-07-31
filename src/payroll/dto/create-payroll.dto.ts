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
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ATTENDANCE_STATUSES } from '../../common/attendance-status';

export class AttendanceDto {
  @IsDateString()
  date: string;

  @IsString()
  @IsIn(ATTENDANCE_STATUSES)
  status: string;

  @IsString()
  @IsOptional()
  remarks?: string;

  @IsNumber()
  @IsOptional()
  sort_order?: number;
}

export class CreatePayslipDto {
  @IsUUID()
  employee_id: string;

  @IsString()
  @IsOptional()
  business_name?: string;

  @IsString()
  @IsOptional()
  business_address?: string;

  @IsInt()
  @Min(1)
  @Max(12)
  @IsOptional()
  period_month?: number;

  @IsInt()
  @Min(2000)
  @Max(2100)
  @IsOptional()
  period_year?: number;

  @IsDateString()
  payment_date: string;

  @IsNumber()
  @Min(0)
  daily_rate: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  late_deduction?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  absent_deduction?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  damages_deduction?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  other_deduction?: number;

  @IsIn(['draft', 'paid'])
  @IsOptional()
  status?: string;

  @IsUUID()
  @IsOptional()
  attendance_sheet_id?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttendanceDto)
  @IsOptional()
  attendance?: AttendanceDto[];
}
