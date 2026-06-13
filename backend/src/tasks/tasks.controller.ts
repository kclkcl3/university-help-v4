import {
  Controller, Get, Post, Put, Patch, Delete,
  Param, Body, Query, UseGuards, Request, ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TasksService } from './tasks.service';

@ApiTags('tasks')
@Controller('tasks')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TasksController {
  constructor(private tasks: TasksService) {}

  @Get('public')
  @ApiOperation({ summary: 'Get all published tasks' })
  @ApiQuery({ name: 'skills', required: false, type: String })
  @ApiQuery({ name: 'upcoming24h', required: false, type: Boolean })
  @ApiQuery({ name: 'sortByDeadline', required: false, type: String })
  @ApiQuery({ name: 'categoryId', required: false, type: Number })
  getPublic(@Query() q: any) {
    return this.tasks.getPublicTasks({
      skills: q.skills ? String(q.skills).split(',').map(Number) : undefined,
      upcoming24h: q.upcoming24h === 'true',
      sortByDeadline: q.sortByDeadline,
      categoryId: q.categoryId ? Number(q.categoryId) : undefined,
    });
  }

  @Get('my/created')
  @ApiOperation({ summary: 'Get my created tasks' })
  @ApiQuery({ name: 'statuses', required: false, type: String })
  getMyCreated(@Request() req, @Query('statuses') statuses?: string) {
    const arr = statuses ? statuses.split(',') : undefined;
    return this.tasks.getMyCreatedTasks(req.user.id, arr);
  }

  @Get('my/executor')
  @ApiOperation({ summary: 'Get tasks where I am executor or responded' })
  @ApiQuery({ name: 'statuses', required: false, type: String })
  getMyExecutor(@Request() req, @Query('statuses') statuses?: string) {
    const arr = statuses ? statuses.split(',') : undefined;
    return this.tasks.getMyExecutorTasks(req.user.id, arr);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get task by ID' })
  getOne(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.tasks.getTaskById(id, req.user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create task' })
  create(@Request() req, @Body() dto: any) {
    return this.tasks.createTask(req.user.id, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update draft task' })
  update(@Param('id', ParseIntPipe) id: number, @Request() req, @Body() dto: any) {
    return this.tasks.updateTask(id, req.user.id, dto);
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Publish draft task' })
  publish(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.tasks.publishTask(id, req.user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete task' })
  delete(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.tasks.deleteTask(id, req.user.id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Change task status' })
  changeStatus(@Param('id', ParseIntPipe) id: number, @Request() req, @Body() body: any) {
    return this.tasks.changeStatus(id, req.user.id, body.status, body);
  }

  @Patch(':id/executor')
  @ApiOperation({ summary: 'Choose executor' })
  chooseExecutor(@Param('id', ParseIntPipe) id: number, @Request() req, @Body() body: { executor_id: number }) {
    return this.tasks.chooseExecutor(id, req.user.id, body.executor_id);
  }

  @Post(':id/review')
  @ApiOperation({ summary: 'Leave review for executor' })
  leaveReview(@Param('id', ParseIntPipe) id: number, @Request() req, @Body() body: any) {
    return this.tasks.leaveReview(id, req.user.id, body.rating, body.review_text);
  }
}
