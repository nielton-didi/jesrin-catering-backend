import { IsIn, IsString } from 'class-validator';

export class UpdateInvoiceStatusDto {
  @IsString()
  @IsIn(['unpaid', 'paid', 'overdue'])
  status: string;
}
