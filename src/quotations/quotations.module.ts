import { Module } from '@nestjs/common';
import { QuotationsController } from './quotations.controller';
import { QuotationsService } from './quotations.service';
import { PdfModule } from '../pdf/pdf.module';
import { CompanyModule } from '../company/company.module';

@Module({
  imports: [PdfModule, CompanyModule],
  controllers: [QuotationsController],
  providers: [QuotationsService],
})
export class QuotationsModule {}
