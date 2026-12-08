import { IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { CreateVoucherDto } from './create-voucher.dto';

export class CreateBulkVoucherDto extends CreateVoucherDto {
  @IsNumber()
  @Min(1)
  quantity: number;
}
