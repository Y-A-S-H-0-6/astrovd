import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class UpdateGlobalMeetLinkDto {
  @ApiProperty({
    description: 'Global video consultation meeting link for all upcoming sessions',
    example: 'https://meet.google.com/abc-defg-hij',
  })
  @IsString()
  @IsNotEmpty({ message: 'Meeting link is required.' })
  @Matches(/^https?:\/\/.+/i, {
    message: 'Meeting link must be a valid URL starting with http:// or https://',
  })
  meetLink!: string;
}

