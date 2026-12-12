const pool = require('../config/db');
const {
  OPPORTUNITY_TYPES,
  OPPORTUNITY_STATUSES,
  normalizeType,
  normalizeStatus,
  parseId,
  isAllValue,
  escapeLike,
  parsePagination,
  validateOpportunityInput,
} = require('../utils/validators');

const COLUMNS =
  'id, title, description, organization, type, location, application_link, deadline, status, created_by, created_at, updated_at';

// request field (camelCase) -> database column
const COLUMN_MAP = {
  title: 'title',
  description: 'description',
  organization: 'organization',
  type: 'type',
  location: 'location',
  applicationLink: 'application_link',
  deadline: 'deadline',
  status: 'status',
};

const formatOpportunity = (row) => ({
  id: row.id,
  title: row.title,
  description: row.description,
  organization: row.organization,
  type: row.type,
  location: row.location,
  applicationLink: row.application_link,
  deadline: row.deadline,
  status: row.status,
  createdBy: row.created_by,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const badRequest = (res, message, errors) =>
  res.status(400).json({ success: false, message, ...(errors ? { errors } : {}) });

const notFoundResponse = (res) =>
  res.status(404).json({ success: false, message: 'Opportunity not found' });

// POST /api/admin/opportunities
const createOpportunity = async (req, res) => {
  const { errors, data } = validateOpportunityInput(req.body);
  if (errors.length) return badRequest(res, 'Validation failed', errors);

  const { rows } = await pool.query(
    `INSERT INTO opportunities
       (title, description, organization, type, location, application_link, deadline, status, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${COLUMNS}`,
    [
      data.title,
      data.description,
      data.organization,
      data.type,
      data.location ?? null,
      data.applicationLink,
      data.deadline ?? null,
      data.status || 'pending',
      req.user.id,
    ]
  );

  return res.status(201).json({
    success: true,
    message: 'Opportunity created successfully',
    data: formatOpportunity(rows[0]),
  });
};

// GET /api/admin/opportunities?search=&type=&status=&page=&limit=
const getAllOpportunities = async (req, res) => {
  const q = req.query;
  const { page, limit, errors } = parsePagination(q);

  let search = '';
  if (q.search !== undefined) {
    if (typeof q.search !== 'string') {
      errors.push({ field: 'search', message: 'search must be a string' });
    } else {
      search = q.search.trim();
    }
  }

  let type = null;
  if (q.type !== undefined && !isAllValue(q.type)) {
    type = normalizeType(q.type);
    if (!type) {
      errors.push({ field: 'type', message: `Invalid type. Allowed values: ${OPPORTUNITY_TYPES.join(', ')}` });
    }
  }

  let status = null;
  if (q.status !== undefined && !isAllValue(q.status)) {
    status = normalizeStatus(q.status);
    if (!status) {
      errors.push({ field: 'status', message: `Invalid status. Allowed values: ${OPPORTUNITY_STATUSES.join(', ')}` });
    }
  }

  if (errors.length) return badRequest(res, 'Invalid query parameters', errors);

  const where = [];
  const params = [];

  if (search) {
    params.push(`%${escapeLike(search)}%`);
    const i = params.length;
    where.push(`(title ILIKE $${i} OR description ILIKE $${i} OR organization ILIKE $${i})`);
  }
  if (type) {
    params.push(type);
    where.push(`type = $${params.length}`);
  }
  if (status) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countResult = await pool.query(`SELECT COUNT(*)::int AS total FROM opportunities ${whereSql}`, params);
  const total = countResult.rows[0].total;
  const offset = (page - 1) * limit;

  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM opportunities ${whereSql}
     ORDER BY created_at DESC, id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return res.json({
    success: true,
    message: 'Opportunities fetched successfully',
    data: rows.map(formatOpportunity),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
    filters: { search: search || null, type, status },
  });
};

// GET /api/admin/opportunities/:id
const getOpportunityById = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return badRequest(res, 'Invalid opportunity ID');

  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM opportunities WHERE id = $1`, [id]);
  if (rows.length === 0) return notFoundResponse(res);

  return res.json({
    success: true,
    message: 'Opportunity fetched successfully',
    data: formatOpportunity(rows[0]),
  });
};

// PUT /api/admin/opportunities/:id
const updateOpportunity = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return badRequest(res, 'Invalid opportunity ID');

  const { errors, data } = validateOpportunityInput(req.body, { partial: true });
  if (errors.length) return badRequest(res, 'Validation failed', errors);

  const sets = [];
  const params = [];
  for (const [key, column] of Object.entries(COLUMN_MAP)) {
    if (data[key] !== undefined) {
      params.push(data[key]);
      sets.push(`${column} = $${params.length}`);
    }
  }
  sets.push('updated_at = NOW()');
  params.push(id);

  const { rows } = await pool.query(
    `UPDATE opportunities SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING ${COLUMNS}`,
    params
  );
  if (rows.length === 0) return notFoundResponse(res);

  return res.json({
    success: true,
    message: 'Opportunity updated successfully',
    data: formatOpportunity(rows[0]),
  });
};

// PATCH /api/admin/opportunities/:id/status   body: { "status": "approved" | "rejected" | "pending" }
const updateOpportunityStatus = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return badRequest(res, 'Invalid opportunity ID');

  const rawStatus = req.body ? req.body.status : undefined;
  if (rawStatus === undefined) {
    return badRequest(res, 'Validation failed', [
      { field: 'status', message: `status is required. Allowed values: ${OPPORTUNITY_STATUSES.join(', ')}` },
    ]);
  }
  const status = normalizeStatus(rawStatus);
  if (!status) {
    return badRequest(res, 'Validation failed', [
      { field: 'status', message: `Invalid status. Allowed values: ${OPPORTUNITY_STATUSES.join(', ')}` },
    ]);
  }

  const { rows } = await pool.query(
    `UPDATE opportunities SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING ${COLUMNS}`,
    [status, id]
  );
  if (rows.length === 0) return notFoundResponse(res);

  return res.json({
    success: true,
    message: `Opportunity ${status} successfully`,
    data: formatOpportunity(rows[0]),
  });
};

// DELETE /api/admin/opportunities/:id
const deleteOpportunity = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return badRequest(res, 'Invalid opportunity ID');

  const { rows } = await pool.query('DELETE FROM opportunities WHERE id = $1 RETURNING id, title', [id]);
  if (rows.length === 0) return notFoundResponse(res);

  return res.json({
    success: true,
    message: 'Opportunity deleted successfully',
    data: { id: rows[0].id, title: rows[0].title },
  });
};

module.exports = {
  createOpportunity,
  getAllOpportunities,
  getOpportunityById,
  updateOpportunity,
  updateOpportunityStatus,
  deleteOpportunity,
};
