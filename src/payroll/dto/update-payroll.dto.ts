import { PartialType } from '@nestjs/mapped-types';
import { CreatePayslipDto } from './create-payroll.dto';

export class UpdatePayslipDto extends PartialType(CreatePayslipDto) {}
