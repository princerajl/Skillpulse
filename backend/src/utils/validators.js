const OPPORTUNITY_TYPES = [
  'job',
  'internship',
  'placement',
  'hackathon',
  'competition',
  'event',
  'government_tender',
  'scholarship',
];

const OPPORTUNITY_STATUSES = ['pending', 'approved', 'rejected'];

// Frontend may send "Jobs", "Government Tender", "tenders" etc. - normalise them.
const TYPE_ALIASES = {
  jobs: 'job',
  internships: 'internship',
  placements: 'placement',
  hackathons: 'hackathon',
  competitions: 'competition',
  events: 'event',
  scholarships: 'scholarship',
  tender: 'government_tender',
  tenders: 'government_tender',
  government_tenders: 'government_tender',
  govt_tender: 'government_tender',
  govt_tenders: 'government_tender',
};

const firstDefined = (...values) => values.find((v) => v !== undefined);

const normalizeType = (value) => {
  if (typeof value !== 'string') return null;
  const key = value.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const type = TYPE_ALIASES[key] || key;
  return OPPORTUNITY_TYPES.includes(type) ? type : null;
};

const normalizeStatus = (value) => {
  if (typeof value !== 'string') return null;
  const status = value.trim().toLowerCase();
  return OPPORTUNITY_STATUSES.includes(status) ? status : null;
};

const parseId = (raw) => {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) return null;
  return n;
};

const isValidUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

const isAllValue = (value) => typeof value === 'string' && (value.trim() === '' || value.trim().toLowerCase() === 'all');

const parsePagination = (query) => {
  const errors = [];
  let page = 1;
  let limit = 10;

  if (query.page !== undefined) {
    const v = String(query.page);
    if (!/^\d+$/.test(v) || Number(v) < 1 || Number(v) > 1000000) {
      errors.push({ field: 'page', message: 'page must be a positive integer' });
    } else {
      page = Number(v);
    }
  }

  if (query.limit !== undefined) {
    const v = String(query.limit);
    if (!/^\d+$/.test(v) || Number(v) < 1 || Number(v) > 100) {
      errors.push({ field: 'limit', message: 'limit must be an integer between 1 and 100' });
    } else {
      limit = Number(v);
    }
  }

  return { page, limit, errors };
};

/**
 * Validates the body for create (partial = false) and update (partial = true).
 * Returns { errors: [{ field, message }], data } where data uses camelCase keys.
 */
const validateOpportunityInput = (body, { partial = false } = {}) => {
  const errors = [];
  const data = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: [{ field: 'body', message: 'Request body must be a JSON object' }], data };
  }

  const raw = {
    title: body.title,
    description: body.description,
    organization: firstDefined(body.organization, body.company),
    type: body.type,
    location: body.location,
    applicationLink: firstDefined(body.applicationLink, body.application_link),
    deadline: body.deadline,
    status: body.status,
  };

  const requiredText = [
    ['title', 255],
    ['description', 10000],
    ['organization', 255],
  ];

  for (const [field, max] of requiredText) {
    const value = raw[field];
    if (value === undefined) {
      if (!partial) errors.push({ field, message: `${field} is required` });
      continue;
    }
    if (typeof value !== 'string' || value.trim() === '') {
      errors.push({ field, message: `${field} must be a non-empty string` });
      continue;
    }
    if (value.trim().length > max) {
      errors.push({ field, message: `${field} must be at most ${max} characters` });
      continue;
    }
    data[field] = value.trim();
  }

  if (raw.type === undefined) {
    if (!partial) {
      errors.push({ field: 'type', message: `type is required. Allowed values: ${OPPORTUNITY_TYPES.join(', ')}` });
    }
  } else {
    const type = normalizeType(raw.type);
    if (!type) {
      errors.push({ field: 'type', message: `Invalid type. Allowed values: ${OPPORTUNITY_TYPES.join(', ')}` });
    } else {
      data.type = type;
    }
  }

  if (raw.applicationLink === undefined) {
    if (!partial) errors.push({ field: 'applicationLink', message: 'applicationLink is required' });
  } else if (typeof raw.applicationLink !== 'string' || raw.applicationLink.trim() === '') {
    errors.push({ field: 'applicationLink', message: 'applicationLink must be a non-empty string' });
  } else if (raw.applicationLink.trim().length > 2048 || !isValidUrl(raw.applicationLink.trim())) {
    errors.push({ field: 'applicationLink', message: 'applicationLink must be a valid http/https URL' });
  } else {
    data.applicationLink = raw.applicationLink.trim();
  }

  if (raw.location !== undefined) {
    if (raw.location === null || raw.location === '') {
      data.location = null;
    } else if (typeof raw.location !== 'string' || raw.location.trim().length > 255) {
      errors.push({ field: 'location', message: 'location must be a string of at most 255 characters' });
    } else {
      data.location = raw.location.trim();
    }
  }

  if (raw.deadline !== undefined) {
    if (raw.deadline === null || raw.deadline === '') {
      data.deadline = null;
    } else if (typeof raw.deadline !== 'string' || Number.isNaN(new Date(raw.deadline).getTime())) {
      errors.push({ field: 'deadline', message: 'deadline must be a valid date (e.g. 2027-01-31)' });
    } else {
      data.deadline = new Date(raw.deadline).toISOString();
    }
  }

  if (raw.status !== undefined) {
    const status = normalizeStatus(raw.status);
    if (!status) {
      errors.push({ field: 'status', message: `Invalid status. Allowed values: ${OPPORTUNITY_STATUSES.join(', ')}` });
    } else {
      data.status = status;
    }
  }

  if (partial && errors.length === 0 && Object.keys(data).length === 0) {
    errors.push({ field: 'body', message: 'Provide at least one field to update' });
  }

  return { errors, data };
};

module.exports = {
  OPPORTUNITY_TYPES,
  OPPORTUNITY_STATUSES,
  normalizeType,
  normalizeStatus,
  parseId,
  isAllValue,
  escapeLike,
  parsePagination,
  validateOpportunityInput,
};
