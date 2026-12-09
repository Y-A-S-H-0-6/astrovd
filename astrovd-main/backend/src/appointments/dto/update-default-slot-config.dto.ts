import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min, Max } from 'class-validator';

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
    description: 'Default duration of each slot in minutes (10-240)',
    example: 45,
  })
  @IsInt()
  @Min(10)
  @Max(240)
  durationMinutes!: number;

  @ApiPropertyOptional({
    description: 'Default first slot start time (e.g. "10:00 AM")',
    example: '10:00 AM',
    default: '10:00 AM',
  })
  @IsOptional()
  @IsString()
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

