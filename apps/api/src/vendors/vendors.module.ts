import { Module } from '@nestjs/common';
import { MikroTikAdapter } from './mikrotik/mikrotik.adapter';
import { RuijieAdapter } from './ruijie/ruijie.adapter';
import { TpLinkAdapter } from './tplink/tplink.adapter';
import { VendorsService } from './vendors.service';

@Module({
  providers: [MikroTikAdapter, RuijieAdapter, TpLinkAdapter, VendorsService],
  exports: [VendorsService],
})
export class VendorsModule {}
