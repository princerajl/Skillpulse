const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Never send passwordHash to the client.
const publicUserSelect = {
  id: true, fullName: true, email: true, role: true,
  phone: true, location: true, headline: true, bio: true,
  createdAt: true, updatedAt: true,
};

// GET /api/v1/users/me  -> profile + education + skills + experience + projects
exports.getMe = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: {
      ...publicUserSelect,
      education: true,
      skills: { orderBy: { createdAt: 'desc' } },
      experiences: { orderBy: { startDate: 'desc' } },
      projects: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!user) throw new AppError(404, 'User not found');
  res.json({ success: true, data: user });
});

// PUT /api/v1/users/me
exports.updateMe = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  if (data.phone === '') data.phone = null;

  const user = await prisma.user.update({
    where: { id: req.userId },
    data,
    select: publicUserSelect,
  });
  res.json({ success: true, message: 'Profile updated', data: user });
});

// ---------- Education (one record per user) ----------
// GET /api/v1/users/me/education
exports.getEducation = asyncHandler(async (req, res) => {
  const education = await prisma.education.findUnique({ where: { userId: req.userId } });
  res.json({ success: true, data: education }); // null if not added yet
});

// PUT /api/v1/users/me/education  (creates the first time, updates after that)
exports.saveEducation = asyncHandler(async (req, res) => {
  const education = await prisma.education.upsert({
    where: { userId: req.userId },
    create: { ...req.body, userId: req.userId },
    update: req.body,
  });
  res.json({ success: true, message: 'Education saved', data: education });
});
