import { IsIn, IsString } from 'class-validator';

export class UpdatePayslipStatusDto {
  @IsString()
  @IsIn(['draft', 'paid'])
  status: string;
}
