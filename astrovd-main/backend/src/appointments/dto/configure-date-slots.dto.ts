import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, Matches, IsInt, Min, Max } from 'class-validator';

export class ConfigureDateSlotsDto {
  @ApiProperty({
    description: 'Target date in YYYY-MM-DD format',
    example: '2026-12-08',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date must be formatted as YYYY-MM-DD' })
  date!: string;

  @ApiProperty({
    description: 'Total number of slots to keep for this date (1-24)',
    example: 6,
  })
  @IsInt()
  @Min(1)
  @Max(24)
  slotCount!: number;

  @ApiProperty({
    description: 'Duration of each slot in minutes (10-240)',
    example: 45,
  })
  @IsInt()
  @Min(10)
  @Max(240)
  durationMinutes!: number;

  @ApiPropertyOptional({
    description: 'First slot start time (e.g. "10:00 AM")',
    example: '10:00 AM',
    default: '10:00 AM',
  })
  @IsOptional()
  @IsString()
  startTime?: string;

  @ApiPropertyOptional({
    description: 'Break/gap between consecutive slots in minutes (0-120)',
    example: 15,
    default: 15,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  gapMinutes?: number;
}

