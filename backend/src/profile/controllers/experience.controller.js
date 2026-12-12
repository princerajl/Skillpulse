const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const findOwned = async (id, userId) => {
  const exp = await prisma.experience.findFirst({ where: { id, userId } });
  if (!exp) throw new AppError(404, 'Experience not found');
  return exp;
};

// Cross-field rules, checked on the final (merged) values.
const checkDates = ({ startDate, endDate, isCurrent }) => {
  if (isCurrent && endDate) {
    throw new AppError(400, 'Validation failed', [
      { field: 'endDate', message: 'End date must be empty for a current position' },
    ]);
  }
  if (endDate && endDate < startDate) {
    throw new AppError(400, 'Validation failed', [
      { field: 'endDate', message: 'End date cannot be before start date' },
    ]);
  }
};

exports.list = asyncHandler(async (req, res) => {
  const items = await prisma.experience.findMany({
    where: { userId: req.userId },
    orderBy: { startDate: 'desc' },
  });
  res.json({ success: true, data: items });
});

exports.create = asyncHandler(async (req, res) => {
  const data = { ...req.body, endDate: req.body.endDate ?? null, isCurrent: req.body.isCurrent ?? false };
  checkDates(data);
  const item = await prisma.experience.create({ data: { ...data, userId: req.userId } });
  res.status(201).json({ success: true, message: 'Experience added', data: item });
});

exports.update = asyncHandler(async (req, res) => {
  const existing = await findOwned(req.params.id, req.userId);
  const data = { ...req.body };
  if (data.isCurrent === true && data.endDate === undefined) data.endDate = null;

  checkDates({ ...existing, ...data });
  const item = await prisma.experience.update({ where: { id: existing.id }, data });
  res.json({ success: true, message: 'Experience updated', data: item });
});

exports.remove = asyncHandler(async (req, res) => {
  await findOwned(req.params.id, req.userId);
  await prisma.experience.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Experience deleted' });
});
