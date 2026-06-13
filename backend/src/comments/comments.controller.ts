import { Controller, Get, Post, Delete, Patch, Param, Body, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CommentsService } from './comments.service';

@ApiTags('comments')
@Controller()
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CommentsController {
  constructor(private comments: CommentsService) {}

  @Get('tasks/:taskId/comments')
  @ApiOperation({ summary: 'Get task comments' })
  getComments(@Param('taskId', ParseIntPipe) taskId: number, @Request() req) {
    return this.comments.getTaskComments(taskId, req.user.id);
  }

  @Post('tasks/:taskId/comments')
  @ApiOperation({ summary: 'Add comment to task' })
  createComment(
    @Param('taskId', ParseIntPipe) taskId: number,
    @Request() req,
    @Body() body: { comment_text: string; parent_comment_id?: number },
  ) {
    return this.comments.createComment(taskId, req.user.id, body.comment_text, body.parent_comment_id);
  }

  @Delete('comments/:id')
  @ApiOperation({ summary: 'Soft delete my comment' })
  deleteComment(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.comments.deleteComment(id, req.user.id);
  }

  @Patch('comments/:id/pin')
  @ApiOperation({ summary: 'Pin/unpin comment' })
  pinComment(
    @Param('id', ParseIntPipe) id: number,
    @Request() req,
    @Body() body: { pin: boolean },
  ) {
    return this.comments.pinComment(id, req.user.id, body.pin);
  }
}
