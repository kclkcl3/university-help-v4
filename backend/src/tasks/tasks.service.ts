import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { DatabaseService } from '../database.service';

@Injectable()
export class TasksService {
  constructor(private db: DatabaseService) {}

  private async getStatusId(name: string): Promise<number> {
    const row = await this.db.queryOne<any>('SELECT id FROM task_statuses WHERE name = $1', [name]);
    if (!row) throw new BadRequestException(`Unknown status: ${name}`);
    return row.id;
  }

  async getPublicTasks(filters: {
    skills?: number[];
    upcoming24h?: boolean;
    sortByDeadline?: string;
    categoryId?: number;
  }) {
    const publishedId = await this.getStatusId('published');
    let sql = `
      SELECT t.id, t.title, t.description, t.deadline, t.created_at,
             ts.name AS status,
             c.name AS category,
             s.first_name AS customer_first_name, s.last_name AS customer_last_name,
             s.id AS customer_id,
             COALESCE(
               (SELECT json_agg(json_build_object('id', sk.id, 'name', sk.name))
                FROM task_skills tsk JOIN skills sk ON sk.id = tsk.skill_id
                WHERE tsk.task_id = t.id), '[]') AS skills
      FROM tasks t
      JOIN task_statuses ts ON ts.id = t.task_status_id
      JOIN categories c ON c.id = t.category_id
      JOIN students s ON s.id = t.customer_student_id
      WHERE t.task_status_id = $1 AND t.deleted = FALSE
    `;
    const params: any[] = [publishedId];
    let idx = 2;

    if (filters.upcoming24h) {
      sql += ` AND t.deadline <= NOW() + INTERVAL '24 hours' AND t.deadline > NOW()`;
    }
    if (filters.categoryId) {
      sql += ` AND t.category_id = $${idx++}`;
      params.push(filters.categoryId);
    }
    if (filters.skills && filters.skills.length > 0) {
      sql += ` AND EXISTS (
        SELECT 1 FROM task_skills tsk WHERE tsk.task_id = t.id AND tsk.skill_id = ANY($${idx++}::int[])
      )`;
      params.push(filters.skills);
    }

    const order = filters.sortByDeadline === 'desc' ? 'DESC' : 'ASC';
    sql += ` ORDER BY t.deadline ${order}`;

    return this.db.query(sql, params);
  }

  async getTaskById(taskId: number, userId: number) {
    const task = await this.db.queryOne<any>(
      `SELECT t.*, ts.name AS status, c.name AS category,
              s.first_name AS customer_first_name, s.last_name AS customer_last_name,
              CASE WHEN t.executor_student_id IS NOT NULL THEN
                (SELECT json_build_object('id', ex.id, 'first_name', ex.first_name, 'last_name', ex.last_name)
                 FROM students ex WHERE ex.id = t.executor_student_id)
              END AS executor,
              COALESCE(
                (SELECT json_agg(json_build_object('id', sk.id, 'name', sk.name))
                 FROM task_skills tsk JOIN skills sk ON sk.id = tsk.skill_id
                 WHERE tsk.task_id = t.id), '[]') AS skills
       FROM tasks t
       JOIN task_statuses ts ON ts.id = t.task_status_id
       JOIN categories c ON c.id = t.category_id
       JOIN students s ON s.id = t.customer_student_id
       WHERE t.id = $1 AND t.deleted = FALSE`,
      [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');

    // Draft only visible to author
    if (task.status === 'draft' && task.customer_student_id !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return task;
  }

  async createTask(userId: number, dto: {
    title: string; description: string; deadline: string;
    category_id: number; skill_ids?: number[]; custom_skills?: string[];
    is_draft?: boolean;
  }) {
    const statusName = dto.is_draft ? 'draft' : 'published';
    const statusId = await this.getStatusId(statusName);

    const [task] = await this.db.query<any>(
      `INSERT INTO tasks (title, description, deadline, category_id, task_status_id, customer_student_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [dto.title, dto.description, dto.deadline, dto.category_id, statusId, userId],
    );

    await this.db.query(
      `INSERT INTO task_status_history (task_id, status_id, changed_by_student_id) VALUES ($1, $2, $3)`,
      [task.id, statusId, userId],
    );

    if (dto.skill_ids) {
      for (const sid of dto.skill_ids) {
        await this.db.query(
          'INSERT INTO task_skills (task_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [task.id, sid],
        );
      }
    }
    if (dto.custom_skills) {
      for (const name of dto.custom_skills) {
        let skill = await this.db.queryOne<any>('SELECT id FROM skills WHERE LOWER(name) = LOWER($1)', [name]);
        if (!skill) {
          const rows = await this.db.query<any>('INSERT INTO skills (name) VALUES ($1) RETURNING id', [name]);
          skill = rows[0];
        }
        await this.db.query(
          'INSERT INTO task_skills (task_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [task.id, skill.id],
        );
      }
    }

    return this.getTaskById(task.id, userId);
  }

  async updateTask(taskId: number, userId: number, dto: any) {
    const task = await this.db.queryOne<any>(
      `SELECT t.*, ts.name AS status FROM tasks t JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.id = $1 AND t.deleted = FALSE`,
      [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');
    if (task.customer_student_id !== userId) throw new ForbiddenException('Not your task');
    if (task.status !== 'draft') throw new ForbiddenException('Only draft tasks can be edited');

    await this.db.query(
      `UPDATE tasks SET title=$1, description=$2, deadline=$3, category_id=$4 WHERE id=$5`,
      [dto.title ?? task.title, dto.description ?? task.description,
       dto.deadline ?? task.deadline, dto.category_id ?? task.category_id, taskId],
    );

    if (dto.skill_ids !== undefined) {
      await this.db.query('DELETE FROM task_skills WHERE task_id = $1', [taskId]);
      for (const sid of dto.skill_ids) {
        await this.db.query('INSERT INTO task_skills (task_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [taskId, sid]);
      }
    }

    return this.getTaskById(taskId, userId);
  }

  async publishTask(taskId: number, userId: number) {
    const task = await this.db.queryOne<any>(
      `SELECT t.*, ts.name AS status FROM tasks t JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.id = $1 AND t.deleted = FALSE`,
      [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');
    if (task.customer_student_id !== userId) throw new ForbiddenException('Not your task');
    if (task.status !== 'draft') throw new ForbiddenException('Only draft tasks can be published');

    const statusId = await this.getStatusId('published');
    await this.db.query('UPDATE tasks SET task_status_id=$1 WHERE id=$2', [statusId, taskId]);
    await this.db.query(
      'INSERT INTO task_status_history (task_id, status_id, changed_by_student_id) VALUES ($1, $2, $3)',
      [taskId, statusId, userId],
    );
    return this.getTaskById(taskId, userId);
  }

  async deleteTask(taskId: number, userId: number) {
    const task = await this.db.queryOne<any>(
      `SELECT t.*, ts.name AS status FROM tasks t JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.id = $1 AND t.deleted = FALSE`,
      [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');
    if (task.customer_student_id !== userId) throw new ForbiddenException('Not your task');
    if (['executor_chosen', 'in_progress', 'on_review'].includes(task.status)) {
      throw new ForbiddenException('Cannot delete task with executor');
    }
    await this.db.query(
      'UPDATE tasks SET deleted=TRUE, deleted_at=NOW() WHERE id=$1',
      [taskId],
    );
    return { message: 'Task deleted' };
  }

  async changeStatus(taskId: number, userId: number, newStatus: string, extra?: any) {
    const task = await this.db.queryOne<any>(
      `SELECT t.*, ts.name AS status FROM tasks t JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.id = $1 AND t.deleted = FALSE`,
      [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');

    const isCustomer = task.customer_student_id === userId;
    const isExecutor = task.executor_student_id === userId;

    // Validate transitions
    const allowed = this.allowedTransition(task.status, newStatus, isCustomer, isExecutor);
    if (!allowed) throw new ForbiddenException(`Transition ${task.status} → ${newStatus} not allowed`);

    const statusId = await this.getStatusId(newStatus);

    if (newStatus === 'published' && task.status === 'on_review') {
      // Customer reopens task - optionally leave review first
      if (extra?.rating && task.executor_student_id) {
        await this.leaveReviewBeforeReopen(taskId, userId, task.executor_student_id, extra.rating, extra.review_text);
      }
      await this.db.query(
        'UPDATE tasks SET task_status_id=$1, executor_student_id=NULL WHERE id=$2',
        [statusId, taskId],
      );
      // Close all existing responses
      const rejectedId = await this.getResponseStatusId('rejected');
      await this.db.query(
        `UPDATE responses SET response_status_id=$1
         WHERE task_id=$2 AND response_status_id IN (
           SELECT id FROM response_statuses WHERE name IN ('pending','accepted')
         )`,
        [rejectedId, taskId],
      );
    } else {
      await this.db.query('UPDATE tasks SET task_status_id=$1 WHERE id=$2', [statusId, taskId]);
    }

    await this.db.query(
      'INSERT INTO task_status_history (task_id, status_id, changed_by_student_id) VALUES ($1, $2, $3)',
      [taskId, statusId, userId],
    );

    return this.getTaskById(taskId, userId);
  }

  private allowedTransition(from: string, to: string, isCustomer: boolean, isExecutor: boolean): boolean {
    const customerTransitions: Record<string, string[]> = {
      on_review: ['completed', 'in_progress', 'published'],
      in_progress: ['published'],
    };
    const executorTransitions: Record<string, string[]> = {
      in_progress: ['on_review'],
    };

    if (isCustomer && customerTransitions[from]?.includes(to)) return true;
    if (isExecutor && executorTransitions[from]?.includes(to)) return true;
    return false;
  }

  async chooseExecutor(taskId: number, userId: number, executorId: number) {
    const task = await this.db.queryOne<any>(
      `SELECT t.*, ts.name AS status FROM tasks t JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.id = $1 AND t.deleted = FALSE`,
      [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');
    if (task.customer_student_id !== userId) throw new ForbiddenException('Not your task');
    if (task.status !== 'published') throw new ForbiddenException('Task must be published');

    // Validate executor responded
    const response = await this.db.queryOne<any>(
      `SELECT r.id FROM responses r
       JOIN response_statuses rs ON rs.id = r.response_status_id
       WHERE r.task_id = $1 AND r.responder_student_id = $2 AND rs.name = 'pending'`,
      [taskId, executorId],
    );
    if (!response) throw new BadRequestException('Executor must have a pending response');

    const inProgressId = await this.getStatusId('in_progress');
    const acceptedId = await this.getResponseStatusId('accepted');
    const rejectedId = await this.getResponseStatusId('rejected');

    // Accept chosen response
    await this.db.query(
      'UPDATE responses SET response_status_id=$1 WHERE id=$2',
      [acceptedId, response.id],
    );

    // Reject others
    await this.db.query(
      `UPDATE responses SET response_status_id=$1
       WHERE task_id=$2 AND id != $3 AND response_status_id IN (
         SELECT id FROM response_statuses WHERE name = 'pending'
       )`,
      [rejectedId, taskId, response.id],
    );

    await this.db.query(
      'UPDATE tasks SET task_status_id=$1, executor_student_id=$2 WHERE id=$3',
      [inProgressId, executorId, taskId],
    );

    await this.db.query(
      'INSERT INTO task_status_history (task_id, status_id, changed_by_student_id) VALUES ($1, $2, $3)',
      [taskId, inProgressId, userId],
    );

    return this.getTaskById(taskId, userId);
  }

  async getMyCreatedTasks(userId: number, statuses?: string[]) {
    let sql = `
      SELECT t.id, t.title, t.description, t.deadline, t.created_at, t.updated_at,
             ts.name AS status, c.name AS category,
             t.executor_student_id,
             CASE WHEN t.executor_student_id IS NOT NULL THEN
               (SELECT json_build_object('id', ex.id, 'first_name', ex.first_name, 'last_name', ex.last_name)
                FROM students ex WHERE ex.id = t.executor_student_id)
             END AS executor,
             COALESCE(
               (SELECT json_agg(json_build_object('id', sk.id, 'name', sk.name))
                FROM task_skills tsk JOIN skills sk ON sk.id = tsk.skill_id
                WHERE tsk.task_id = t.id), '[]') AS skills,
             (SELECT COUNT(*) FROM responses r WHERE r.task_id = t.id) AS response_count
      FROM tasks t
      JOIN task_statuses ts ON ts.id = t.task_status_id
      JOIN categories c ON c.id = t.category_id
      WHERE t.customer_student_id = $1 AND t.deleted = FALSE
    `;
    const params: any[] = [userId];

    if (statuses && statuses.length > 0) {
      sql += ` AND ts.name = ANY($2::text[])`;
      params.push(statuses);
    }

    sql += ' ORDER BY t.created_at DESC';
    return this.db.query(sql, params);
  }

  async getMyExecutorTasks(userId: number, statuses?: string[]) {
    let sql = `
      SELECT t.id, t.title, t.description, t.deadline, t.created_at, t.updated_at,
             ts.name AS status, c.name AS category,
             s.first_name AS customer_first_name, s.last_name AS customer_last_name,
             s.id AS customer_id,
             COALESCE(
               (SELECT json_agg(json_build_object('id', sk.id, 'name', sk.name))
                FROM task_skills tsk JOIN skills sk ON sk.id = tsk.skill_id
                WHERE tsk.task_id = t.id), '[]') AS skills
      FROM tasks t
      JOIN task_statuses ts ON ts.id = t.task_status_id
      JOIN categories c ON c.id = t.category_id
      JOIN students s ON s.id = t.customer_student_id
      WHERE (
        t.executor_student_id = $1
        OR EXISTS (
          SELECT 1 FROM responses r
          JOIN response_statuses rs ON rs.id = r.response_status_id
          WHERE r.task_id = t.id AND r.responder_student_id = $1 AND rs.name = 'pending'
        )
      )
      AND t.deleted = FALSE
    `;
    const params: any[] = [userId];

    if (statuses && statuses.length > 0) {
      sql += ` AND ts.name = ANY($2::text[])`;
      params.push(statuses);
    }

    sql += ' ORDER BY t.created_at DESC';
    return this.db.query(sql, params);
  }

  private async getResponseStatusId(name: string): Promise<number> {
    const row = await this.db.queryOne<any>('SELECT id FROM response_statuses WHERE name = $1', [name]);
    return row.id;
  }

  private async leaveReviewBeforeReopen(
    taskId: number, reviewerId: number, reviewedId: number,
    rating: number, reviewText?: string,
  ) {
    const existing = await this.db.queryOne(
      'SELECT id FROM reviews WHERE task_id = $1 AND reviewed_student_id = $2',
      [taskId, reviewedId],
    );
    if (existing) return; // already reviewed this executor

    try {
      await this.db.query(
        `INSERT INTO reviews (task_id, reviewer_student_id, reviewed_student_id, rating, review_text)
         VALUES ($1, $2, $3, $4, $5)`,
        [taskId, reviewerId, reviewedId, rating, reviewText || null],
      );
    } catch {
      // ignore errors (e.g. duplicate)
    }
  }

  async leaveReview(taskId: number, userId: number, rating: number, reviewText?: string) {
    const task = await this.db.queryOne<any>(
      `SELECT t.*, ts.name AS status FROM tasks t JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.id = $1`,
      [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');
    if (task.customer_student_id !== userId) throw new ForbiddenException('Only customer can leave review');

    // Determine who to review: current executor or executor passed in extra
    const executorId = task.executor_student_id;
    if (!executorId) throw new BadRequestException('No executor to review');

    const existing = await this.db.queryOne(
      'SELECT id FROM reviews WHERE task_id = $1 AND reviewed_student_id = $2',
      [taskId, executorId],
    );
    if (existing) throw new ForbiddenException('Review for this executor already exists');

    await this.db.query(
      `INSERT INTO reviews (task_id, reviewer_student_id, reviewed_student_id, rating, review_text)
       VALUES ($1, $2, $3, $4, $5)`,
      [taskId, userId, executorId, rating, reviewText || null],
    );
    return { message: 'Review submitted' };
  }
}
