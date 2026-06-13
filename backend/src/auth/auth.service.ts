import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../database.service';
import { RegisterDto, LoginDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(private db: DatabaseService, private jwt: JwtService) {}

  async register(dto: RegisterDto) {
    const existing = await this.db.queryOne(
      'SELECT id FROM students WHERE email = $1',
      [dto.email],
    );
    if (existing) throw new ConflictException('Email already registered');

    const hash = await bcrypt.hash(dto.password, 10);
    const [student] = await this.db.query(
      `INSERT INTO students (last_name, first_name, middle_name, email, password_hash)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, email, first_name, last_name`,
      [dto.last_name, dto.first_name, dto.middle_name || null, dto.email, hash],
    );
    const token = this.jwt.sign({ sub: student.id, email: student.email });
    return { access_token: token, student };
  }

  async login(dto: LoginDto) {
    const student = await this.db.queryOne<any>(
      'SELECT * FROM students WHERE email = $1',
      [dto.email],
    );
    if (!student) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, student.password_hash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const token = this.jwt.sign({ sub: student.id, email: student.email });
    return {
      access_token: token,
      student: {
        id: student.id,
        email: student.email,
        first_name: student.first_name,
        last_name: student.last_name,
        middle_name: student.middle_name,
      },
    };
  }
}
