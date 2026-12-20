import { Module } from '@nestjs/common';
import { TopupsController } from './topups.controller';
import { TopupsService } from './topups.service';
import { DevicesModule } from '../devices/devices.module';
import { PackagesModule } from '../packages/packages.module';

@Module({
  imports: [DevicesModule, PackagesModule],
  controllers: [TopupsController],
  providers: [TopupsService],
})
export class TopupsModule {}
