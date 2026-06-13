import { Controller, Get, UseGuards, Injectable, Module } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { DatabaseService } from './database.service';

@ApiTags('catalog')
@Controller()
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CatalogController {
  constructor(private db: DatabaseService) {}

  @Get('skills')
  @ApiOperation({ summary: 'Get all skills' })
  getSkills() {
    return this.db.query('SELECT id, name, description FROM skills ORDER BY name');
  }

  @Get('categories')
  @ApiOperation({ summary: 'Get all categories' })
  getCategories() {
    return this.db.query('SELECT id, name, description FROM categories ORDER BY name');
  }
}

@ApiTags('catalog')
@Controller('task-statuses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TaskStatusesController {
  constructor(private db: DatabaseService) {}

  @Get()
  @ApiOperation({ summary: 'Get all task statuses' })
  getStatuses() {
    return this.db.query('SELECT id, name FROM task_statuses ORDER BY id');
  }
}
