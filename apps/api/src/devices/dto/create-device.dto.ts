import { IsString, IsEnum, IsOptional, IsIP } from 'class-validator';

export enum DeviceVendor {
  MIKROTIK = 'mikrotik',
  TP_LINK = 'tplink',
  RUIJIE = 'ruijie',
  WAVLINK = 'wavlink',
  OPENWRT = 'openwrt',
}

export class CreateDeviceDto {
  @IsString()
  name: string;

  @IsEnum(DeviceVendor)
  vendor: DeviceVendor;

  @IsString()
  model: string;

  @IsString()
  @IsOptional()
  serialNumber?: string;

  @IsString()
  @IsOptional()
  macAddress?: string;

  @IsString()
  @IsIP()
  ipAddress: string;

  @IsString()
  @IsOptional()
  username?: string;

  @IsString()
  @IsOptional()
  password?: string;

  @IsString()
  @IsOptional()
  siteId?: string;
}
