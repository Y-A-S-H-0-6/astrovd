import { IsOptional, IsString, IsNumber, IsBoolean, Min, Max, IsInt, IsIn } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export interface ProductSizeVariant {
  id: string;
  label: string;
  price: number;
  originalPrice?: number;
  subtitle: string;
  spec?: string;
}

export interface ProductCertificate {
  imageUrl: string;
  thumbUrl?: string;
  labName: string;
  labCity?: string;
  reportNo: string;
  itemName?: string;
  verifyUrl?: string;
}

export const SPIRITUAL_PRODUCT_CATEGORIES = [
  { id: 'vastu', labelEn: 'Vastu Products', labelHi: 'वास्तु उत्पाद' },
  { id: 'navgraha', labelEn: 'Navgraha', labelHi: 'नवग्रह' },
  { id: 'malas', labelEn: 'Malas', labelHi: 'मालाएं' },
  { id: 'bracelets', labelEn: 'Bracelets', labelHi: 'ब्रेसलेट' },
  { id: 'gemstones', labelEn: 'Gemstones', labelHi: 'रत्न' },
  { id: 'trees', labelEn: 'Crystal Trees & Decor', labelHi: 'क्रिस्टल ट्री व गृह सज्जा' },
  { id: 'yantras', labelEn: 'Yantras & Kawach', labelHi: 'सिद्ध यंत्र एवं कवच' },
  { id: 'rudraksha', labelEn: 'Sacred Rudraksha', labelHi: 'सिद्ध रुद्राक्ष' },
  { id: 'dhyan', labelEn: 'Dhyan & Pooja Essentials', labelHi: 'ध्यान एवं पूजा सामग्री' },
] as const;

export interface ProductItem {
  id: string;
  slug: string;
  name: string;
  nameHi: string;
  tag: string;
  tagHi: string;
  desc: string;
  descHi: string;
  image: string;
  images?: string[];
  category: string;
  categoryLabel: string;
  categoryLabelHi: string;
  price: number;
  priceFormatted: string;
  originalPrice: number;
  originalPriceFormatted: string;
  discountPercent: number;
  planet: string;
  planetHi: string;
  chakra: string;
  chakraHi: string;
  mantra: string;
  mantraSiddhiPrice?: number;
  dayToWear: string;
  dayToWearHi: string;
  beadSize: string;
  beadSizeHi: string;
  rating: number;
  reviewsCount: number;
  inStock: boolean;
  stock: number;
  isFeatured: boolean;
  benefits: string[];
  benefitsHi: string[];
  sizeVariants?: ProductSizeVariant[];
  certificate?: ProductCertificate;
}

export class ProductsFilterDto {
  @ApiPropertyOptional({ description: 'Filter by category: all, wealth, protection, love, healing', example: 'wealth' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ description: 'Keyword search query for names, descriptions, or benefits', example: 'tiger' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Alias for search query', example: 'pyrite' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ description: 'Minimum price filter in INR', example: 1000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ description: 'Maximum price filter in INR', example: 2000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({ description: 'Filter by in-stock availability', example: true })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true || value === '1')
  @IsBoolean()
  inStock?: boolean;

  @ApiPropertyOptional({ description: 'Filter by featured status', example: true })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true || value === '1')
  @IsBoolean()
  featured?: boolean;

  @ApiPropertyOptional({
    description: 'Sorting strategy',
    enum: ['price_asc', 'price_desc', 'rating', 'popular', 'newest'],
    example: 'popular',
  })
  @IsOptional()
  @IsString()
  @IsIn(['price_asc', 'price_desc', 'rating', 'popular', 'newest'])
  sort?: 'price_asc' | 'price_desc' | 'rating' | 'popular' | 'newest';

  @ApiPropertyOptional({ description: 'Page number (1-based)', default: 1, example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Number of items per page', default: 12, example: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 12;

  @ApiPropertyOptional({ description: 'Language for localized content', enum: ['en', 'hi'], default: 'en', example: 'hi' })
  @IsOptional()
  @IsString()
  @IsIn(['en', 'hi'])
  lang?: 'en' | 'hi' = 'en';
}

export interface PaginatedProductsResponse {
  data: ProductItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  hasPrevPage: boolean;
  filters: {
    category?: string;
    search?: string;
    lang: string;
    sort?: string;
  };
}
