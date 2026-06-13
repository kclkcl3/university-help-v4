import {
  Injectable, NotFoundException, ForbiddenException,
} from '@nestjs/common';
import { DatabaseService } from '../database.service';

@Injectable()
export class CommentsService {
  constructor(private db: DatabaseService) {}

  async getTaskComments(taskId: number, userId: number) {
    // Verify task exists and user has access
    const task = await this.db.queryOne<any>(
      `SELECT t.*, ts.name AS status FROM tasks t
       JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.id = $1 AND t.deleted = FALSE`,
      [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');
    if (task.status === 'draft' && task.customer_student_id !== userId) {
      throw new ForbiddenException('Access denied');
    }

    const comments = await this.db.query(
      `SELECT c.id, c.comment_text, c.created_at, c.updated_at, c.deleted, c.parent_comment_id, c.is_pinned,
              s.id AS author_id, s.first_name AS author_first_name, s.last_name AS author_last_name
       FROM comments c
       JOIN students s ON s.id = c.author_student_id
       WHERE c.task_id = $1
       ORDER BY c.is_pinned DESC, c.created_at ASC`,
      [taskId],
    );

    // Nest replies under parent
    const roots = comments.filter(c => !c.parent_comment_id);
    const replies = comments.filter(c => c.parent_comment_id);

    return roots.map(r => ({
      ...r,
      replies: replies.filter(rep => rep.parent_comment_id === r.id),
    }));
  }

  async createComment(taskId: number, userId: number, text: string, parentId?: number) {
    const task = await this.db.queryOne<any>(
      'SELECT * FROM tasks WHERE id = $1 AND deleted = FALSE', [taskId],
    );
    if (!task) throw new NotFoundException('Task not found');

    const [comment] = await this.db.query<any>(
      `INSERT INTO comments (task_id, author_student_id, comment_text, parent_comment_id)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [taskId, userId, text, parentId || null],
    );
    return comment;
  }

  async deleteComment(commentId: number, userId: number) {
    const comment = await this.db.queryOne<any>(
      'SELECT * FROM comments WHERE id = $1 AND deleted = FALSE', [commentId],
    );
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.author_student_id !== userId) throw new ForbiddenException('Not your comment');

    await this.db.query(
      `UPDATE comments SET deleted = TRUE, deleted_at = NOW(), comment_text = '[удалено]' WHERE id = $1`,
      [commentId],
    );
    return { message: 'Comment deleted' };
  }

  async pinComment(commentId: number, userId: number, pin: boolean) {
    const comment = await this.db.queryOne<any>(
      `SELECT c.*, t.customer_student_id, t.executor_student_id
       FROM comments c JOIN tasks t ON t.id = c.task_id
       WHERE c.id = $1 AND c.deleted = FALSE`,
      [commentId],
    );
    if (!comment) throw new NotFoundException('Comment not found');

    const isParticipant =
      comment.customer_student_id === userId || comment.executor_student_id === userId;
    if (!isParticipant) throw new ForbiddenException('Only task participants can pin comments');

    await this.db.query(
      'UPDATE comments SET is_pinned = $1 WHERE id = $2',
      [pin, commentId],
    );
    return { message: pin ? 'Comment pinned' : 'Comment unpinned' };
  }
}
