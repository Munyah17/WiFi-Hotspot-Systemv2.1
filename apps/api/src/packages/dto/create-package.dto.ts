import { IsString, IsNumber, IsOptional, IsBoolean, Min } from 'class-validator';

export class CreatePackageDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @Min(1)
  durationMinutes: number;

  @IsNumber()
  @Min(0)
  price: number;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsNumber()
  @Min(0)
  downloadSpeedKbps: number;

  @IsNumber()
  @Min(0)
  uploadSpeedKbps: number;

  @IsNumber()
  @IsOptional()
  dataLimitMb?: number;

  @IsNumber()
  @Min(1)
  maxDevices: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
