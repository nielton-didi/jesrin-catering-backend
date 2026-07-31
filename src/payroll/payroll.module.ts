import { Module } from '@nestjs/common';
import { PayrollController } from './payroll.controller';
import { PayrollService } from './payroll.service';
import { PdfModule } from '../pdf/pdf.module';
import { CompanyModule } from '../company/company.module';

@Module({
  imports: [PdfModule, CompanyModule],
  controllers: [PayrollController],
  providers: [PayrollService],
})
export class PayrollModule {}
