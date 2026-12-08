import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AdminPaginationQueryDto } from '../../admin/dto/admin-common.dto';

const BLOG_CATEGORIES = [
  'ecommerce',
  'online-selling',
  'ecommerce-marketing',
  'product-management',
  'inventory',
  'payments',
  'shipping',
  'bangladesh-ecommerce',
  'store-growth',
] as const;

const BLOCK_TYPES = [
  'paragraph',
  'heading',
  'bullets',
  'numbered',
  'quote',
  'tip',
  'image',
  'youtube',
  'flow',
] as const;

export class BlogBlockDto {
  @ApiProperty({ enum: BLOCK_TYPES })
  @IsString()
  @IsIn([...BLOCK_TYPES])
  type!: (typeof BLOCK_TYPES)[number];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(8000)
  text?: string;

  @ApiPropertyOptional({ enum: [2, 3] })
  @IsOptional()
  @IsInt()
  @IsIn([2, 3])
  level?: 2 | 3;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @MaxLength(1000, { each: true })
  items?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  cite?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  url?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  alt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  caption?: string;
}

export class BlogRelatedDto {
  @ApiProperty({ example: '/blog/example' })
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  href!: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  label!: string;
}

export class ListAdminBlogPostsQueryDto extends AdminPaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: ['DRAFT', 'PUBLISHED'] })
  @IsOptional()
  @IsIn(['DRAFT', 'PUBLISHED'])
  status?: 'DRAFT' | 'PUBLISHED';
}

export class UpsertMarketingBlogPostDto {
  @ApiProperty({ example: 'customize-online-store-theme-bangladesh' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  slug!: string;

  @ApiProperty({ enum: BLOG_CATEGORIES })
  @IsString()
  @IsIn([...BLOG_CATEGORIES])
  category!: string;

  @ApiProperty({ example: 8 })
  @IsInt()
  @Min(1)
  @Max(60)
  readingMinutes!: number;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  @MaxLength(70)
  title!: string;

  @ApiProperty()
  @IsString()
  @MinLength(50)
  @MaxLength(170)
  description!: string;

  @ApiProperty()
  @IsString()
  @MinLength(20)
  @MaxLength(4000)
  intro!: string;

  @ApiProperty({ type: [BlogBlockDto] })
  @IsArray()
  @ArrayMaxSize(80)
  @ValidateNested({ each: true })
  @Type(() => BlogBlockDto)
  blocks!: BlogBlockDto[];

  @ApiPropertyOptional({ type: [BlogRelatedDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => BlogRelatedDto)
  related?: BlogRelatedDto[];

  @ApiPropertyOptional({ example: 'Ecomesta Team' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  authorName?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverImageUrl?: string | null;
}

export class UpdateMarketingBlogPostDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  slug?: string;

  @ApiPropertyOptional({ enum: BLOG_CATEGORIES })
  @IsOptional()
  @IsString()
  @IsIn([...BLOG_CATEGORIES])
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  readingMinutes?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(70)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(50)
  @MaxLength(170)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(20)
  @MaxLength(4000)
  intro?: string;

  @ApiPropertyOptional({ type: [BlogBlockDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(80)
  @ValidateNested({ each: true })
  @Type(() => BlogBlockDto)
  blocks?: BlogBlockDto[];

  @ApiPropertyOptional({ type: [BlogRelatedDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => BlogRelatedDto)
  related?: BlogRelatedDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  authorName?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @IsString()
  @MaxLength(500)
  coverImageUrl?: string | null;
}

export class PublicBlogLocaleQueryDto {
  @ApiPropertyOptional({ enum: ['en', 'bn'], default: 'en' })
  @IsOptional()
  @IsIn(['en', 'bn'])
  locale?: 'en' | 'bn';
}
