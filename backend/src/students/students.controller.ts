import { Controller, Get, Post, Delete, Param, Body, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { StudentsService } from './students.service';

@ApiTags('students')
@Controller('students')
export class StudentsController {
  constructor(private students: StudentsService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my profile' })
  getMe(@Request() req) {
    return this.students.getProfile(req.user.id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get student profile by ID' })
  getProfile(@Param('id', ParseIntPipe) id: number) {
    return this.students.getProfile(id);
  }

  @Post('me/skills')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add skill to my profile' })
  addSkill(@Request() req, @Body() body: { skill_id?: number; name?: string; description?: string }) {
    if (body.skill_id) return this.students.addSkill(req.user.id, body.skill_id);
    if (body.name) return this.students.addCustomSkill(req.user.id, body.name, body.description);
  }

  @Delete('me/skills/:skillId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove skill from my profile' })
  removeSkill(@Request() req, @Param('skillId', ParseIntPipe) skillId: number) {
    return this.students.removeSkill(req.user.id, skillId);
  }
}
