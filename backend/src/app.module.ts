import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { StudentsModule } from './students/students.module';
import { TasksModule } from './tasks/tasks.module';
import { ResponsesModule } from './responses/responses.module';
import { CommentsModule } from './comments/comments.module';
import { DatabaseService } from './database.service';
import { CatalogController, TaskStatusesController } from './catalog.controller';

@Module({
  imports: [AuthModule, StudentsModule, TasksModule, ResponsesModule, CommentsModule],
  controllers: [CatalogController, TaskStatusesController],
  providers: [DatabaseService],
})
export class AppModule {}
