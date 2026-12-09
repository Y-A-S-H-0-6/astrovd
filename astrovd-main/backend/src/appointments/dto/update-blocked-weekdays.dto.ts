import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsInt, Min, Max, IsOptional, IsString } from 'class-validator';

export class UpdateBlockedWeekdaysDto {
  @ApiProperty({
    description: 'Array of weekday numbers to block every week (0 = Sunday, 6 = Saturday)',
    example: [0],
  })
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  blockedWeekdays!: number[];

  @ApiPropertyOptional({
    description: 'Reason shown when a recurring weekday is blocked',
    example: 'Weekly Sanctuary Off',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

