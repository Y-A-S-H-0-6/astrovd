import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsNumber,
  Min,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class InviteUserDto {
  @ApiProperty({
    example: 'newadmin@astrovd.com',
    description: 'Email address of the invitee',
  })
  @IsEmail({}, { message: 'Please provide a valid email address.' })
  @IsNotEmpty({ message: 'Email address is required.' })
  email: string;

  @ApiProperty({
    example: 'ADMIN',
    enum: ['USER', 'ADMIN'],
    description: 'Role to assign. SUPERADMIN can invite ADMIN or USER; ADMIN can invite USER only.',
  })
  @IsEnum(['USER', 'ADMIN'], {
    message: 'Role must be either USER or ADMIN.',
  })
  @IsNotEmpty({ message: 'Role is required.' })
  role: 'USER' | 'ADMIN';

  @ApiProperty({
    example: 'Acharya Sharma',
    description: 'Optional name for the invitee',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    example: 'Password@2026',
    description: 'Initial password set for the user (minimum 8 characters)',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long.' })
  password?: string;

  @ApiProperty({
    example: 500,
    description: 'Initial wallet balance credits (optional)',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0, { message: 'Wallet balance must be non-negative.' })
  walletBalance?: number;
}

