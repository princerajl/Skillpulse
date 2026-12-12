const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Looks the record up by id AND userId, so other users' records look like "not found".
const findOwned = async (id, userId) => {
  const skill = await prisma.skill.findFirst({ where: { id, userId } });
  if (!skill) throw new AppError(404, 'Skill not found');
  return skill;
};

exports.list = asyncHandler(async (req, res) => {
  const where = { userId: req.userId };
  const { type } = req.query;
  if (type === 'TECHNICAL' || type === 'NON_TECHNICAL') where.type = type;

  const skills = await prisma.skill.findMany({ where, orderBy: { createdAt: 'desc' } });
  res.json({ success: true, data: skills });
});

exports.create = asyncHandler(async (req, res) => {
  const skill = await prisma.skill.create({ data: { ...req.body, userId: req.userId } });
  res.status(201).json({ success: true, message: 'Skill added', data: skill });
});

exports.update = asyncHandler(async (req, res) => {
  await findOwned(req.params.id, req.userId);
  const skill = await prisma.skill.update({ where: { id: req.params.id }, data: req.body });
  res.json({ success: true, message: 'Skill updated', data: skill });
});

exports.remove = asyncHandler(async (req, res) => {
  await findOwned(req.params.id, req.userId);
  await prisma.skill.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Skill deleted' });
});
