import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min, Max, Matches } from 'class-validator';

export class UpdateDefaultSlotConfigDto {
  @ApiProperty({
    description: 'Default number of slots per day (1-24)',
    example: 6,
  })
  @IsInt()
  @Min(1)
  @Max(24)
  slotCount!: number;

  @ApiProperty({
    description: 'Default duration of each slot in minutes (10-180)',
    example: 45,
  })
  @IsInt()
  @Min(10)
  @Max(180)
  durationMinutes!: number;

  @ApiPropertyOptional({
    description: 'Default first slot start time (e.g. "10:00 AM")',
    example: '10:00 AM',
    default: '10:00 AM',
  })
  @IsOptional()
  @IsString()
  @Matches(/^(0?[1-9]|1[0-2]):[0-5]\d\s*(AM|PM)$/i, {
    message: 'Start time must be a valid 12-hour time like "06:30 PM" or "10:00 AM"',
  })
  startTime?: string;

  @ApiPropertyOptional({
    description: 'Default break/gap between consecutive slots in minutes (0-120)',
    example: 15,
    default: 15,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  gapMinutes?: number;
}

