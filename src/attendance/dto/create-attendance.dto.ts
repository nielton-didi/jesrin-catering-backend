import {
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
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

export class AttendanceRecordDto {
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

export class CreateAttendanceSheetDto {
  @IsUUID()
  employee_id: string;

  @IsInt()
  @Min(1)
  @Max(12)
  period_month: number;

  @IsInt()
  @Min(2000)
  @Max(2100)
  period_year: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttendanceRecordDto)
  @IsOptional()
  records?: AttendanceRecordDto[];
}
