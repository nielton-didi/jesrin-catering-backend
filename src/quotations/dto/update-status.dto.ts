import { IsIn, IsString } from 'class-validator';

export class UpdateQuotationStatusDto {
  @IsString()
  @IsIn(['draft', 'sent', 'accepted', 'rejected'])
  status: string;
}
