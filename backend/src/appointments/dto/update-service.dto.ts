import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsInt,
  IsNumber,
  IsObject,
  Min,
  Max,
  IsIn,
} from 'class-validator';

export class UpdateServiceDto {
  @ApiPropertyOptional({
    description: 'Updated service title / name',
    example: 'Special Rudrabhishek Puja',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @ApiPropertyOptional({
    description: 'Category key identifier',
    example: 'pooja',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  categoryKey?: string;

  @ApiPropertyOptional({
    description: 'Display category tag badge',
    example: 'SACRED RITUAL',
  })
  @IsOptional()
  @IsString()
  categoryTag?: string;

  @ApiPropertyOptional({
    description: 'Officiating Pandit / Spiritual Guide',
    example: 'Dr. Pandit Vishal Dubey',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  pandit?: string;

  @ApiPropertyOptional({
    description: 'Comprehensive service description',
    example: 'Updated Vedic Rudrabhishek details and requirements.',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  desc?: string;

  @ApiPropertyOptional({
    description: 'Display price string (e.g. "₹3,500")',
    example: '₹3,500',
  })
  @IsOptional()
  @IsString()
  price?: string;

  @ApiPropertyOptional({
    description: 'Price in INR (0 for complimentary initiatives)',
    example: 3500,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  priceNumber?: number;

  @ApiPropertyOptional({
    description: 'Estimated consultation or ritual duration in minutes',
    example: 45,
  })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(240)
  durationMinutes?: number;

  @ApiPropertyOptional({
    description: 'Service image path or URL',
    example: '/services/consultation.jpg',
  })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({
    description: 'Promotional badge text',
    example: 'Popular Choice',
  })
  @IsOptional()
  @IsString()
  badge?: string;

  @ApiPropertyOptional({
    description: 'Special sacred initiative flag',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  isSpecial?: boolean;

  @ApiPropertyOptional({
    description: 'Active status for client visibility and booking acceptance',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Languages supported in this session', example: 'Hindi / English' })
  @IsOptional()
  @IsString()
  languages?: string;

  @ApiPropertyOptional({ description: 'Consultation/Ritual format', example: '1-on-1 Direct Call' })
  @IsOptional()
  @IsString()
  format?: string;

  @ApiPropertyOptional({ description: 'Dakshina / price subtitle note', example: '(Inclusive of all Vedic materials)' })
  @IsOptional()
  @IsString()
  priceNote?: string;

  @ApiPropertyOptional({ description: 'Time extension policy note' })
  @IsOptional()
  @IsString()
  timeExtensionNote?: string;

  @ApiPropertyOptional({ description: 'Shastric significance / detailed method paragraph' })
  @IsOptional()
  @IsString()
  shastricSignificance?: string;

  @ApiPropertyOptional({ description: 'Display rating', example: '4.98' })
  @IsOptional()
  @IsString()
  rating?: string;

  @ApiPropertyOptional({ description: 'Display review count label', example: '3,240+ Consultations' })
  @IsOptional()
  @IsString()
  reviewCount?: string;

  @ApiPropertyOptional({ description: 'Per-service consultation mode pricing (video, call, in-person)' })
  @IsOptional()
  consultationPricing?: any;

  @ApiPropertyOptional({ description: 'Per-service enabled consultation modes with single price per mode' })
  @IsOptional()
  @IsObject()
  consultationModes?: Record<string, any>;
}
