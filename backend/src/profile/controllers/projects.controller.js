const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const findOwned = async (id, userId) => {
  const project = await prisma.project.findFirst({ where: { id, userId } });
  if (!project) throw new AppError(404, 'Project not found');
  return project;
};

const clean = (body) => {
  const data = { ...body };
  if (data.projectUrl === '') data.projectUrl = null;
  return data;
};

exports.list = asyncHandler(async (req, res) => {
  const items = await prisma.project.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: items });
});

exports.create = asyncHandler(async (req, res) => {
  const item = await prisma.project.create({ data: { ...clean(req.body), userId: req.userId } });
  res.status(201).json({ success: true, message: 'Project added', data: item });
});

exports.update = asyncHandler(async (req, res) => {
  await findOwned(req.params.id, req.userId);
  const item = await prisma.project.update({ where: { id: req.params.id }, data: clean(req.body) });
  res.json({ success: true, message: 'Project updated', data: item });
});

exports.remove = asyncHandler(async (req, res) => {
  await findOwned(req.params.id, req.userId);
  await prisma.project.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Project deleted' });
});
