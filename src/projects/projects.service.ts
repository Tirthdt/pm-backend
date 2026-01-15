import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { DatabaseService } from 'src/database/database.service';
import { queries } from './queries';

@Injectable()
export class ProjectsService {
  constructor(private db: DatabaseService) {}

  async create(createProjectDto: CreateProjectDto) {
    const existingPorject = await this.findByName(createProjectDto.name);
    if (existingPorject) {
      throw new ConflictException('Project with this name already exists');
    }

    return await this.db.transaction(async (client) => {
      const projectQuery = queries.projectQuery;

      const projectResult = await client.query(projectQuery, [
        createProjectDto.name,
        createProjectDto.description || null,
        createProjectDto.ownerId,
        createProjectDto.projectStatus || 'in_progress',
      ]);

      const project = projectResult.rows[0];

      const memberQuery = queries.memberQuery;
      await client.query(memberQuery, [project.id, createProjectDto.ownerId]);
      return project;
    });
  }

  async findAll() {
    const query = queries.findAllProjects;
    const result = await this.db.query(query);
    return result.rows;
  }

  async findOne(id: string) {
    const query = queries.findProjectWithId;
    const result = await this.db.query(query, [id]);
    if (result.rows.length === 0) {
      throw new NotFoundException(`Project with ${id} not found`);
    }
    return result.rows[0];
  }

  async findByOwnerId(id: string) {
    const query = queries.findProjectsByOwner;
    const result = await this.db.query(query, [id]);
    return result.rows;
  }

  async findByMember(userId: string) {
    const query = queries.findProjectsByMember;
    const result = await this.db.query(query, [userId]);
    return result.rows;
  }

  async addMember(projectId: string, userId: string, role: string = 'member') {
    await this.findOne(projectId);
    const checkQuery = queries.projectMemberCheck;
    const existing = await this.db.query(checkQuery, [projectId, userId]);
    if (existing) {
      throw new ConflictException('User is already a project member');
    }
    const query = queries.newMember;
    const result = await this.db.query(query, [projectId, userId, role]);
    return result.rows[0];
  }

  async removeMember(projectId: string, userId: string) {
    const query = queries.deleteMember;
    const result = await this.db.query(query, [projectId, userId]);

    if (result.rows.length === 0) {
      throw new NotFoundException('Member not found in this project');
    }

    return { message: 'Member removed successfully' };
  }

  async update(id: string, updateProjectDto: UpdateProjectDto) {
    await this.findOne(id);
    const fields: string[] = [];
    const values: string[] = [];
    let paramCount = 1;

    if (updateProjectDto.name) {
      fields.push(`name = $${paramCount++}`);
      values.push(updateProjectDto.name);
    }
    if (updateProjectDto.description !== undefined) {
      fields.push(`description = $${paramCount++}`);
      values.push(updateProjectDto.description);
    }
    if (updateProjectDto.projectStatus) {
      fields.push(`project_status = $${paramCount++}`);
      values.push(updateProjectDto.projectStatus);
    }

    if (fields.length === 0) {
      return this.findOne(id);
    }

    const query = queries.updateQuery(fields, paramCount);
    const result = await this.db.query(query, values);
    return result.rows[0];
  }

  async remove(id: string) {
    await this.findOne(id);

    const query = queries.deleteProject;
    await this.db.query(query, [id]);

    return { message: `Project with ID ${id} has been deleted` };
  }

  private async findByName(name: string) {
    const query = 'SELECT * FROM projects WHERE name = $1';
    const result = await this.db.query(query, [name]);
    return result.rows[0];
  }

  async getProjectStats(projectId: string) {
    const query = queries.projectStats;

    const result = await this.db.query(query, [projectId]);

    if (result.rows.length === 0) {
      throw new NotFoundException(`Project with ID ${projectId} not found`);
    }

    return result.rows[0];
  }
}
