import { PartialType } from '@nestjs/mapped-types';
import { CreateAttendanceSheetDto } from './create-attendance.dto';

export class UpdateAttendanceSheetDto extends PartialType(
  CreateAttendanceSheetDto,
) {}
