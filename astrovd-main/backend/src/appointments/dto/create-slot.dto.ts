import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsInt, Min, Max, Matches } from 'class-validator';

export class CreateSlotDto {
  @ApiProperty({
    description: 'Slot date in YYYY-MM-DD format',
    example: '2026-10-25',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date must be formatted as YYYY-MM-DD' })
  date!: string;

  @ApiProperty({
    description: 'Slot start time in 12-hour format (e.g. "10:00 AM" or "06:30 PM")',
    example: '10:00 AM',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^(0?[1-9]|1[0-2]):[0-5]\d\s*(AM|PM)$/i, {
    message: 'Start time must be a valid 12-hour time like "06:30 PM" or "10:00 AM"',
  })
  startTime!: string;

  @ApiPropertyOptional({
    description: 'Slot duration in minutes (10-180)',
    example: 45,
    default: 45,
  })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(180)
  durationMinutes?: number;

  @ApiPropertyOptional({
    description: 'Whether slot is published and bookable by seekers',
    example: true,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({
    description: 'Admin notes or instructions for this slot',
    example: 'Morning consultation window',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
