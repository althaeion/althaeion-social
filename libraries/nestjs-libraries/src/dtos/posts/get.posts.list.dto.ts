import {
  IsOptional,
  IsString,
  IsNumber,
  Min,
  Max,
  IsIn,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export type PostListStateFilter = 'all' | 'scheduled' | 'draft' | 'published' | 'failed';

export class GetPostsListDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseInt(value, 10))
  page?: number = 0;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  @Transform(({ value }) => parseInt(value, 10))
  limit?: number = 20;

  @IsOptional()
  @IsString()
  customer?: string;

  @IsOptional()
  @IsIn(['all', 'scheduled', 'draft', 'published', 'failed'])
  state?: PostListStateFilter = 'all';

  // ALTHAEION (18/12, Mixpost) : recherche et filtres de la liste.
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  // identifiants separes par des virgules
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  tags?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  integrations?: string;
}
