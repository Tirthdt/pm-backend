import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateProjectDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty({ enum: ['paused', 'in_progress', 'completed'] })
  @IsIn(['paused', 'in_progress', 'completed'])
  @IsOptional()
  projectStatus: string;
}
