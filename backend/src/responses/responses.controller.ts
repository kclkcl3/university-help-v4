import { Controller, Get, Post, Patch, Param, Body, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ResponsesService } from './responses.service';

@ApiTags('responses')
@Controller()
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ResponsesController {
  constructor(private responses: ResponsesService) {}

  @Get('tasks/:taskId/responses')
  @ApiOperation({ summary: 'Get responses for task (customer only)' })
  getTaskResponses(@Param('taskId', ParseIntPipe) taskId: number, @Request() req) {
    return this.responses.getTaskResponses(taskId, req.user.id);
  }

  @Post('tasks/:taskId/responses')
  @ApiOperation({ summary: 'Respond to task' })
  createResponse(
    @Param('taskId', ParseIntPipe) taskId: number,
    @Request() req,
    @Body() body: { comment_text: string },
  ) {
    return this.responses.createResponse(taskId, req.user.id, body.comment_text);
  }

  @Patch('responses/:id/withdraw')
  @ApiOperation({ summary: 'Withdraw my response' })
  withdraw(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.responses.withdrawResponse(id, req.user.id);
  }
}
