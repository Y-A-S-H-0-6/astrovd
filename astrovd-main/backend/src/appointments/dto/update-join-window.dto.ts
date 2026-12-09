import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, Max, Min } from 'class-validator';

export class UpdateJoinWindowDto {
  @ApiProperty({
    description: 'Whether the join button is locked until N minutes before the scheduled slot',
    example: true,
  })
  @IsBoolean()
  lockEnabled!: boolean;

  @ApiProperty({
    description: 'Minutes before the scheduled slot when the join button unlocks (0-1440)',
    example: 5,
  })
  @IsInt()
  @Min(0)
  @Max(1440)
  unlockMinutesBefore!: number;
}

