import { Module } from '@nestjs/common';
import { DevicesService } from './devices.service';
import { DevicesController } from './devices.controller';
import { TrialsModule } from '../trials/trials.module';
import { VendorsModule } from '../vendors/vendors.module';

@Module({
  imports: [TrialsModule, VendorsModule],
  controllers: [DevicesController],
  providers: [DevicesService],
  exports: [DevicesService],
})
export class DevicesModule {}
