import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { DatabaseService } from 'src/database/database.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private db: DatabaseService) {}

  /**
   *
   * @param createUserDto - user object to be created
   * @returns - User created
   */
  async create(createUserDto: CreateUserDto) {
    const existingUser = await this.findByEmail(createUserDto.email);
    if (existingUser) {
      throw new ConflictException('User with email already exists');
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    const query = `
      INSERT INTO users (name, email, password, profile_image) 
      VALUES ($1, $2, $3, $4)
      RETURNING id, email, profile_image, created_at, updated_at 
    `;

    const result = await this.db.query(query, [
      createUserDto.name,
      createUserDto.email,
      hashedPassword,
      createUserDto.profileImage || null,
    ]);

    return result.rows[0];
  }

  /**
   * This returns all the users
   * @returns - user objects
   */
  async findAll() {
    const query = `
      SELECT id, name, email, profile_image, created_at, updated_at
      FROM users
      ORDER BY created_at DESC
    `;
    const result = await this.db.query(query);
    return result.rows;
  }

  /**
   * This will user with specific id
   * @param id - id of the user
   * @returns - user if found
   */
  async findOne(id: string) {
    const query = `
      SELECT name, email, profile_image, created_at, updated_at
      FROM users
      WHERE id = $1
    `;

    console.log(query, id);

    const result = await this.db.query(query, [id]);

    if (result.rows.length === 0) {
      throw new NotFoundException(`User with id ${id} not found.`);
    }

    return result.rows[0];
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    await this.findOne(id);
    const fields: string[] = [];
    const values: any[] = [];

    let paramCount = 1;

    if (updateUserDto.name) {
      fields.push(`name = $${paramCount++}`);
      values.push(updateUserDto.name);
    }
    if (updateUserDto.email) {
      fields.push(`email = $${paramCount++}`);
      values.push(updateUserDto.email);
    }
    if (updateUserDto.password) {
      const hashedPassword = await bcrypt.hash(updateUserDto.password, 10);
      fields.push(`password = $${paramCount++}`);
      values.push(hashedPassword);
    }
    if (updateUserDto.profileImage !== undefined) {
      fields.push(`profile_image = $${paramCount++}`);
      values.push(updateUserDto.profileImage);
    }

    if (fields.length === 0) {
      return this.findOne(id);
    }

    const query = `
      UPDATE users
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, name, email, profile_image, created_at, updated_at
    `;
    values.push(id);
    const result = await this.db.query(query, values);
    return result.rows[0];
  }

  async remove(id: string) {
    await this.findOne(id);
    const query = `DELETE FROM users WHERE id = $1`;

    await this.db.query(query, [id]);

    return { message: `User with id ${id} delete successfully` };
  }

  async getUserProjects(id: string) {
    const query = `
      SELECT DISTINCT p.*
      FROM projects p
      LEFT JOIN project_members pm ON p.id = pm.project_id
      WHERE p.owner_id = $1 OR pm.user_id = $1
      ORDER BY p.created_at DESC
    `;

    const result = await this.db.query(query, [id]);
    return result.rows;
  }

  async getUserTasks(id: string) {
    const query = `
      SELECT t.*, p.name as project_name
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      WHERE t.user_id = $1
      ORDER BY t.created_at DESC
    `;
    const result = await this.db.query(query, [id]);
    return result.rows;
  }

  async findByEmail(email: string) {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await this.db.query(query, [email]);
    return result.rows[0];
  }
}
