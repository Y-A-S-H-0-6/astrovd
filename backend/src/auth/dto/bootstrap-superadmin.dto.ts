import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class BootstrapSuperadminDto {
  @ApiProperty({
    example: 'superadmin@astrovd.com',
    description: 'First Superadmin email address',
  })
  @IsEmail({}, { message: 'Please provide a valid email address.' })
  @IsNotEmpty({ message: 'Email is required.' })
  email: string;

  @ApiProperty({
    example: 'SuperAdminSecret@2026',
    description: 'Initial Superadmin password (minimum 8 characters)',
  })
  @IsString()
  @IsNotEmpty({ message: 'Password is required.' })
  @MinLength(8, { message: 'Password must be at least 8 characters long.' })
  password: string;

  @ApiProperty({
    example: 'Platform Superadmin',
    description: 'Superadmin full name',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    example: '+919876543210',
    description: 'Superadmin mobile phone number',
    required: false,
  })
  @IsOptional()
  @IsString()
  phone?: string;
}

