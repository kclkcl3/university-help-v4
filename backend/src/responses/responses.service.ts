import {
  Injectable, NotFoundException, ForbiddenException, ConflictException,
} from '@nestjs/common';
import { DatabaseService } from '../database.service';

@Injectable()
export class ResponsesService {
  constructor(private db: DatabaseService) {}

  async getTaskResponses(taskId: number, userId: number) {
    const task = await this.db.queryOne<any>(
      `SELECT t.*, ts.name AS status FROM tasks t
       JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.id = $1 AND t.deleted = FALSE`,
      [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');
    if (task.customer_student_id !== userId) throw new ForbiddenException('Only customer can see all responses');

    return this.db.query(
      `SELECT r.id, r.comment_text, r.created_at,
              rs.name AS status,
              s.id AS student_id, s.first_name, s.last_name,
              COALESCE(sr.rating, 0) AS rating,
              COALESCE(
                (SELECT json_agg(json_build_object('id', sk.id, 'name', sk.name))
                 FROM student_skills ss JOIN skills sk ON sk.id = ss.skill_id
                 WHERE ss.student_id = s.id), '[]') AS skills
       FROM responses r
       JOIN response_statuses rs ON rs.id = r.response_status_id
       JOIN students s ON s.id = r.responder_student_id
       LEFT JOIN student_ratings sr ON sr.student_id = s.id
       WHERE r.task_id = $1
       ORDER BY r.created_at ASC`,
      [taskId],
    );
  }

  async createResponse(taskId: number, userId: number, commentText: string) {
    const task = await this.db.queryOne<any>(
      `SELECT t.*, ts.name AS status FROM tasks t
       JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.id = $1 AND t.deleted = FALSE`,
      [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');
    if (task.status !== 'published') throw new ForbiddenException('Task is not published');
    if (task.customer_student_id === userId) throw new ForbiddenException('Cannot respond to own task');

    const existing = await this.db.queryOne(
      'SELECT id FROM responses WHERE task_id = $1 AND responder_student_id = $2',
      [taskId, userId],
    );
    if (existing) throw new ConflictException('Already responded to this task');

    const pendingStatus = await this.db.queryOne<any>(
      'SELECT id FROM response_statuses WHERE name = $1', ['pending'],
    );

    const [resp] = await this.db.query<any>(
      `INSERT INTO responses (task_id, responder_student_id, response_status_id, comment_text)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [taskId, userId, pendingStatus.id, commentText],
    );

    await this.db.query(
      'INSERT INTO response_status_history (response_id, status_id, changed_by_student_id) VALUES ($1, $2, $3)',
      [resp.id, pendingStatus.id, userId],
    );

    return resp;
  }

  async withdrawResponse(responseId: number, userId: number) {
    const resp = await this.db.queryOne<any>(
      `SELECT r.*, rs.name AS status FROM responses r
       JOIN response_statuses rs ON rs.id = r.response_status_id
       WHERE r.id = $1`,
      [responseId],
    );
    if (!resp) throw new NotFoundException('Response not found');
    if (resp.responder_student_id !== userId) throw new ForbiddenException('Not your response');
    if (resp.status !== 'pending') throw new ForbiddenException('Can only withdraw pending responses');

    const withdrawnStatus = await this.db.queryOne<any>(
      'SELECT id FROM response_statuses WHERE name = $1', ['withdrawn'],
    );

    await this.db.query(
      'UPDATE responses SET response_status_id=$1 WHERE id=$2',
      [withdrawnStatus.id, responseId],
    );

    await this.db.query(
      'INSERT INTO response_status_history (response_id, status_id, changed_by_student_id) VALUES ($1, $2, $3)',
      [responseId, withdrawnStatus.id, userId],
    );

    return { message: 'Response withdrawn' };
  }
}
