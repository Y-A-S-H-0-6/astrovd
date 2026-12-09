import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class ListServicesQueryDto {
  @ApiPropertyOptional({
    description: 'Page number for pagination (starts at 1)',
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of services to return per page (max 100)',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Search filter by service title, id, pandit, or description',
    example: 'Kundli',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by categoryKey (astrology, pooja, occult, education) or ALL',
    example: 'astrology',
  })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({
    description: 'Frontend alias for category',
    example: 'astrology',
  })
  @IsOptional()
  @IsString()
  categoryKey?: string;

  @ApiPropertyOptional({
    description: 'Filter by status: ACTIVE, INACTIVE, or ALL',
    example: 'ALL',
    default: 'ALL',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    description: 'Frontend alias for status: true (ACTIVE), false (INACTIVE), or ALL',
    example: 'true',
  })
  @IsOptional()
  @IsString()
  isActive?: string;

  @ApiPropertyOptional({
    description: 'Sorting strategy: price-low, price-high, duration, or featured',
    example: 'price-low',
  })
  @IsOptional()
  @IsString()
  sort?: string;

  @ApiPropertyOptional({
    description: 'Search query alias',
    example: 'kundli',
  })
  @IsOptional()
  @IsString()
  q?: string;
}
