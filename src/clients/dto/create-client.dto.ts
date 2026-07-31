import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateClientDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  company?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsNotEmpty()
  contact_phone: string;

  @IsString()
  @IsOptional()
  contact_phone_2?: string;

  @IsEmail()
  @IsOptional()
  email?: string;
}
