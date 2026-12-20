import { IsString, IsEnum, IsOptional, IsNumber, IsBoolean } from 'class-validator';

export enum DeviceVendor {
  MIKROTIK = 'mikrotik',
  TP_LINK = 'tplink',
  RUIJIE = 'ruijie',
  HUAWEI = 'huawei',
  WAVLINK = 'wavlink',
  CUDY = 'cudy',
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

  /** IP literal or hostname — cloud-managed and DDNS devices use names. */
  @IsString()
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

  /* ---- Vendor connection fields ---- */

  @IsNumber()
  @IsOptional()
  port?: number;

  @IsBoolean()
  @IsOptional()
  useHttps?: boolean;

  /** Cloud controller base URL or region host (Ruijie, Omada local). */
  @IsString()
  @IsOptional()
  baseUrl?: string;

  /** TP-Link Omada cloud controller ID. */
  @IsString()
  @IsOptional()
  omadacId?: string;

  /** Cloud site identifier (Omada siteId, Ruijie groupId) — distinct from
   *  the console's own site grouping above. */
  @IsString()
  @IsOptional()
  cloudSiteId?: string;

  /** Ruijie Cloud app credentials. */
  @IsString()
  @IsOptional()
  appId?: string;

  @IsString()
  @IsOptional()
  appSecret?: string;

  /** Omada API client credentials. */
  @IsString()
  @IsOptional()
  clientId?: string;

  @IsString()
  @IsOptional()
  clientSecret?: string;
}
