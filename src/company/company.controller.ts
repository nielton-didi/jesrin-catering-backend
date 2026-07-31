import { Body, Controller, Get, Put } from '@nestjs/common';
import { CompanyService } from './company.service';
import { UpsertCompanyDto } from './dto/upsert-company.dto';

@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get()
  get() {
    return this.companyService.getCompany();
  }

  @Put()
  upsert(@Body() dto: UpsertCompanyDto) {
    return this.companyService.upsert(dto);
  }
}
