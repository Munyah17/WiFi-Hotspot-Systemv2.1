import { IsString, IsNumber, IsOptional } from 'class-validator';

export class CreateVoucherDto {
  @IsString()
  packageId: string;

  @IsOptional()
  @IsString()
  siteId?: string;

  @IsOptional()
  @IsString()
  agentId?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  username?: string;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsNumber()
  maxDevices?: number;

  /** Routers to write this voucher onto immediately (hotspot user table). */
  @IsOptional()
  deviceIds?: string[];
}
