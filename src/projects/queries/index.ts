export const queries = {
  projectQuery: `
        INSERT INTO projects (name, description, owner_id, project_status)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `,
  memberQuery: `
        INSERT INTO project_members (project_id, user_id, role)
        VALUES ($1, $2, 'owner')
      `,
  findAllProjects: `
      SELECT 
        p.id,
        p.name,
        p.description,
        p.project_status,
        p.created_at,
        p.updated_at,
        p.owner_id,
        u.name as owner_name,
        u.email as owner_email,
        COALESCE(
          json_agg(
            DISTINCT jsonb_build_object(
              'id', member_users.id,
              'name', member_users.name,
              'email', member_users.email,
              'role', pm.role,
              'joined_at', pm.joined_at
            )
          ) FILTER (WHERE member_users.id IS NOT NULL),
          '[]'
        ) as members,
        COUNT(DISTINCT t.id) as task_count
      FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      LEFT JOIN users member_users ON pm.user_id = member_users.id
      LEFT JOIN tasks t ON p.id = t.project_id
      GROUP BY p.id, u.name, u.email
      ORDER BY p.created_at DESC
    `,
  findProjectWithId: `SELECT 
        p.id,
        p.name,
        p.description,
        p.project_status,
        p.created_at,
        p.updated_at,
        p.owner_id,
        u.name as owner_name,
        u.email as owner_email,
        COALESCE(
          json_agg(
            DISTINCT jsonb_build_object(
              'id', member_users.id,
              'name', member_users.name,
              'email', member_users.email,
              'role', pm.role,
              'joined_at', pm.joined_at
            )
          ) FILTER (WHERE member_users.id IS NOT NULL),
          '[]'
        ) as members,
        COUNT(DISTINCT t.id) as task_count
      FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      LEFT JOIN users member_users ON pm.user_id = member_users.id
      LEFT JOIN tasks t ON p.id = t.project_id
      WHERE p.id = $1
      GROUP BY p.id, u.name, u.email
    `,
  findProjectsByOwner: `
        SELECT 
        p.id,
        p.name,
        p.description,
        p.project_status,
        p.created_at,
        p.updated_at,
        p.owner_id,
        u.name as owner_name,
        u.email as owner_email,
        COALESCE(
          json_agg(
            DISTINCT jsonb_build_object(
              'id', member_users.id,
              'name', member_users.name,
              'email', member_users.email,
              'role', pm.role,
              'joined_at', pm.joined_at
            )
          ) FILTER (WHERE member_users.id IS NOT NULL),
          '[]'
        ) as members,
        COUNT(DISTINCT t.id) as task_count
      FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      LEFT JOIN users member_users ON pm.user_id = member_users.id
      LEFT JOIN tasks t ON p.id = t.project_id
      WHERE p.owner_id = $1
      GROUP BY p.id, u.name, u.email
      `,
  findProjectsByMember: `
      SELECT
        p.id,
        p.name,
        p.description,
        p.project_status,
        p.created_at,
        u.name as owner_name,
        pm.role as my_role,
        COALESCE(
          json_agg(
            DISTINCT json_build_object(
              'id', member_users.id,
              'name', member_users.name,
              'email', member_users.email
            )
          ) FILTER (WHERE member_users.id IS NOT NULL)
           '[]'
        ) as members
      FROM projects p
      JOIN project_members pm ON p.id = pm.project_id
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN project_members all_members ON p.id = all_members.project_id
      LEFT JOIN users member_users ON all_members.user_id = member_users.id
      WHERE pm.user_id = $1
      GROUP BY p.id, u.name, pm.role
      ORDER BY p.created_at DESC
    `,
  projectMemberCheck: `
      SELECT * FROM project_members
      WHERE project_id = $1 AND user_id = $2
    `,
  newMember: `
      INSERT INTO project_members(project_id, user_id, role)
      VALUES ($1, $2, $3)
      RETURNING *
    `,
  deleteMember: `
     DELETE FROM project_members
     WHERE project_id = $1 AND user_id = $2
     RETURNING *
    `,
  updateQuery: (fields, paramCount) => {
    return `UPDATE projects 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *`;
  },
  deleteProject: `
    DELETE FROM projects WHERE id = $1
  `,
  projectStats: `
      SELECT 
        p.id,
        p.name,
        COUNT(DISTINCT pm.user_id) as member_count,
        COUNT(DISTINCT t.id) as total_tasks,
        COUNT(DISTINCT CASE WHEN t.task_status = 'done' THEN t.id END) as completed_tasks,
        COUNT(DISTINCT CASE WHEN t.task_status = 'in_progress' THEN t.id END) as in_progress_tasks,
        COUNT(DISTINCT CASE WHEN t.task_status = 'todo' THEN t.id END) as todo_tasks,
        COUNT(DISTINCT CASE WHEN t.task_status = 'verify' THEN t.id END) as verify_tasks
      FROM projects p
      LEFT JOIN project_members pm ON p.id = pm.project_id
      LEFT JOIN tasks t ON p.id = t.project_id
      WHERE p.id = $1
      GROUP BY p.id, p.name
    `,
};
