import {
  IsOptional,
  IsString,
  IsDateString,
  MaxLength,
} from 'class-validator';

export class GetPostsDto {
  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

  @IsOptional()
  @IsString()
  customer: string;

  // ALTHAEION (18/12, Mixpost) : recherche et filtres du calendrier (identifiants separes par des virgules).
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  tags?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  integrations?: string;
}
