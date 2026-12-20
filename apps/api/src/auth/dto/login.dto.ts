import { IsEmail, IsOptional, IsString } from 'class-validator';

export class LoginDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  /** Super admin portal signs in with a username instead of an email. */
  @IsOptional()
  @IsString()
  username?: string;

  @IsString()
  password: string;
}
