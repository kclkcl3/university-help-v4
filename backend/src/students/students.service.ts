import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { DatabaseService } from '../database.service';

@Injectable()
export class StudentsService {
  constructor(private db: DatabaseService) {}

  async getProfile(studentId: number) {
    const student = await this.db.queryOne<any>(
      `SELECT s.id, s.last_name, s.first_name, s.middle_name, s.email, s.registration_date,
              COALESCE(sr.rating, 0) AS rating
       FROM students s
       LEFT JOIN student_ratings sr ON sr.student_id = s.id
       WHERE s.id = $1`,
      [studentId],
    );
    if (!student) throw new NotFoundException('Student not found');

    const skills = await this.db.query(
      `SELECT sk.id, sk.name, sk.description, ss.added_at
       FROM student_skills ss JOIN skills sk ON sk.id = ss.skill_id
       WHERE ss.student_id = $1 ORDER BY sk.name`,
      [studentId],
    );

    const reviews = await this.db.query(
      `SELECT r.id, r.rating, r.review_text, r.created_at,
              s.id AS reviewer_id, s.first_name AS reviewer_first_name,
              s.last_name AS reviewer_last_name,
              t.id AS task_id, t.title AS task_title
       FROM reviews r
       JOIN students s ON s.id = r.reviewer_student_id
       JOIN tasks t ON t.id = r.task_id
       WHERE r.reviewed_student_id = $1
       ORDER BY r.created_at DESC`,
      [studentId],
    );

    const createdTasks = await this.db.query(
      `SELECT t.id, t.title, ts.name AS status, t.created_at, t.deadline
       FROM tasks t JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.customer_student_id = $1 AND t.deleted = FALSE
       ORDER BY t.created_at DESC`,
      [studentId],
    );

    const completedAsExecutor = await this.db.query(
      `SELECT t.id, t.title, ts.name AS status, t.created_at, t.deadline
       FROM tasks t JOIN task_statuses ts ON ts.id = t.task_status_id
       WHERE t.executor_student_id = $1 AND ts.name = 'completed'
       ORDER BY t.updated_at DESC`,
      [studentId],
    );

    return { ...student, skills, reviews, createdTasks, completedAsExecutor };
  }

  async addSkill(studentId: number, skillId: number) {
    const skill = await this.db.queryOne('SELECT id FROM skills WHERE id = $1', [skillId]);
    if (!skill) throw new NotFoundException('Skill not found');

    const existing = await this.db.queryOne(
      'SELECT id FROM student_skills WHERE student_id = $1 AND skill_id = $2',
      [studentId, skillId],
    );
    if (existing) throw new ForbiddenException('Skill already added');

    await this.db.query(
      'INSERT INTO student_skills (student_id, skill_id) VALUES ($1, $2)',
      [studentId, skillId],
    );
    return { message: 'Skill added' };
  }

  async removeSkill(studentId: number, skillId: number) {
    await this.db.query(
      'DELETE FROM student_skills WHERE student_id = $1 AND skill_id = $2',
      [studentId, skillId],
    );
    return { message: 'Skill removed' };
  }

  async addCustomSkill(studentId: number, name: string, description?: string) {
    let skill = await this.db.queryOne<any>(
      'SELECT id FROM skills WHERE LOWER(name) = LOWER($1)',
      [name],
    );
    if (!skill) {
      const rows = await this.db.query<any>(
        'INSERT INTO skills (name, description) VALUES ($1, $2) RETURNING id',
        [name, description || null],
      );
      skill = rows[0];
    }
    return this.addSkill(studentId, skill.id);
  }
}
