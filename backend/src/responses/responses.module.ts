import { Module } from '@nestjs/common';
import { ResponsesController } from './responses.controller';
import { ResponsesService } from './responses.service';
import { DatabaseService } from '../database.service';

@Module({
  controllers: [ResponsesController],
  providers: [ResponsesService, DatabaseService],
})
export class ResponsesModule {}
