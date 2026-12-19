import {
  IsDefined,
  IsEmail,
  IsString,
  MinLength,
  ValidateIf,
  IsOptional,
} from 'class-validator';
import { Provider } from '@prisma/client';

export class LoginUserDto {
  @IsString()
  @IsDefined()
  @ValidateIf((o) => !o.providerToken)
  @MinLength(3)
  password: string;

  @IsString()
  @IsDefined()
  provider: Provider;

  @IsString()
  @IsDefined()
  @ValidateIf((o) => !o.password)
  providerToken: string;

  @IsEmail()
  @IsDefined()
  email: string;

  datafast_visitor_id: string;

  // ALTHAEION (19/12, Mixpost) : code de l appli d authentification ou code de secours, quand la double authentification est active.
  @IsOptional()
  @IsString()
  twoFactorCode?: string;
}
