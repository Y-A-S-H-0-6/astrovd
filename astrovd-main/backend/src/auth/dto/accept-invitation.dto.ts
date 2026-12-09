import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AcceptInvitationDto {
  @ApiProperty({
    example: 'newadmin@astrovd.com',
    description: 'Invited email address',
  })
  @IsEmail({}, { message: 'Please provide a valid email address.' })
  @IsNotEmpty({ message: 'Email is required.' })
  email: string;

  @ApiProperty({
    example: '123456',
    description: '6-digit OTP code received via invitation email',
  })
  @IsString()
  @IsNotEmpty({ message: 'OTP verification code is required.' })
  otp: string;

  @ApiProperty({
    example: 'AdminSecret@2026',
    description: 'Password chosen by invitee (minimum 8 characters, or defaults to password set during invite or Password@2026)',
    required: false,
  })
  @IsOptional()
  @ValidateIf((o) => typeof o.password === 'string' && o.password.trim().length > 0)
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long.' })
  password?: string;

  @ApiProperty({
    example: 'Acharya Sharma',
    description: 'Invitee full name',
    required: false,
  })
  @IsOptional()
  @IsString()
  name?: string;
}

