import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, IsInt, Min, Max, Matches } from 'class-validator';

export class UpdateSlotDto {
  @ApiPropertyOptional({
    description: 'New start time in 12-hour format (only allowed if slot has no active booking)',
    example: '10:30 AM',
  })
  @IsOptional()
  @IsString()
  @Matches(/^(0?[1-9]|1[0-2]):[0-5]\d\s*(AM|PM)$/i, {
    message: 'Start time must be a valid 12-hour time like "06:30 PM" or "10:00 AM"',
  })
  startTime?: string;

  @ApiPropertyOptional({
    description: 'Slot duration in minutes (10-180)',
    example: 60,
  })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(180)
  durationMinutes?: number;

  @ApiPropertyOptional({
    description: 'Toggle published visibility for seekers',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({
    description: 'Admin notes or instructions',
    example: 'Adjusted timing for puja',
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    description: 'Optional slot date (YYYY-MM-DD) for fallback lookup',
    example: '2026-12-09',
  })
  @IsOptional()
  @IsString()
  date?: string;

  @ApiPropertyOptional({
    description: 'Optional original start time for fallback lookup',
    example: '07:15 AM',
  })
  @IsOptional()
  @IsString()
  originalStartTime?: string;
}
