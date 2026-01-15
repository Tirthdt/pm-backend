import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class CreateProjectDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty()
  @IsString()
  ownerId: string;

  @ApiProperty({ enum: ['paused', 'in_progress', 'completed'] })
  @IsIn(['paused', 'in_progress', 'completed'])
  projectStatus: 'paused' | 'in_progress' | 'completed';
}
