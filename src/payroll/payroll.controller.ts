import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { PayrollService } from './payroll.service';
import { CreatePayslipDto } from './dto/create-payroll.dto';
import { UpdatePayslipDto } from './dto/update-payroll.dto';
import { UpdatePayslipStatusDto } from './dto/update-status.dto';

@Controller('payroll')
export class PayrollController {
  constructor(private readonly payrollService: PayrollService) {}

  @Get()
  findAll() {
    return this.payrollService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.payrollService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreatePayslipDto) {
    return this.payrollService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePayslipDto) {
    return this.payrollService.update(id, dto);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdatePayslipStatusDto) {
    return this.payrollService.updateStatus(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.payrollService.remove(id);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  @Get(':id/pdf')
  async getPdf(@Param('id') id: string, @Res() res: any) {
    const buffer = await this.payrollService.generatePdf(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="payslip-${id}.pdf"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }
}
