const { z } = require('zod');

const text = (label, max = 100) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const optionalText = (max) =>
  z.string().trim().max(max, `Must be at most ${max} characters`).nullish();

const atLeastOne = (obj) => Object.keys(obj).length > 0;
const atLeastOneMsg = { message: 'Provide at least one field to update' };

// ---------- Profile (email, role, id are NOT editable -> .strict() rejects them)
const profileUpdate = z
  .object({
    fullName: text('Full name').min(2, 'Full name must be at least 2 characters'),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{10,15}$/, 'Phone must be 10-15 digits, optional leading +')
      .nullish()
      .or(z.literal('')),
    location: optionalText(100),
    headline: optionalText(150),
    bio: optionalText(1000),
  })
  .partial()
  .strict()
  .refine(atLeastOne, atLeastOneMsg);

// ---------- Education
const thisYear = new Date().getFullYear();
const education = z
  .object({
    collegeName: text('College name', 150),
    degree: text('Degree', 100),
    branch: text('Branch', 100),
    studyYear: z.number({ required_error: 'Study year is required', invalid_type_error: 'Study year must be a number' })
      .int().min(1, 'Study year must be 1-6').max(6, 'Study year must be 1-6'),
    graduationYear: z.number({ required_error: 'Graduation year is required', invalid_type_error: 'Graduation year must be a number' })
      .int().min(1990, 'Invalid graduation year').max(thisYear + 10, 'Invalid graduation year'),
  })
  .strict();

// ---------- Skills
const skillBase = z.object({
  name: text('Skill name', 50),
  type: z.enum(['TECHNICAL', 'NON_TECHNICAL'], {
    errorMap: () => ({ message: 'Type must be TECHNICAL or NON_TECHNICAL' }),
  }),
  level: z
    .enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'], {
      errorMap: () => ({ message: 'Level must be BEGINNER, INTERMEDIATE or ADVANCED' }),
    })
    .nullish(),
});
const skillCreate = skillBase.strict();
const skillUpdate = skillBase.partial().strict().refine(atLeastOne, atLeastOneMsg);

// ---------- Experience
const date = (label) =>
  z.coerce.date({ errorMap: () => ({ message: `${label} must be a valid date (YYYY-MM-DD)` }) });

const experienceBase = z.object({
  company: text('Company', 100),
  role: text('Role', 100),
  startDate: date('Start date'),
  endDate: date('End date').nullish(),
  isCurrent: z.boolean().optional(),
  description: optionalText(1000),
});
const experienceCreate = experienceBase.strict();
const experienceUpdate = experienceBase.partial().strict().refine(atLeastOne, atLeastOneMsg);

// ---------- Projects
const projectBase = z.object({
  name: text('Project name', 100),
  description: text('Description', 1500),
  technologies: z
    .array(text('Technology', 40), { required_error: 'Technologies are required' })
    .min(1, 'Add at least one technology')
    .max(20, 'At most 20 technologies'),
  projectUrl: z.string().trim().url('Project URL must be a valid URL').nullish().or(z.literal('')),
});
const projectCreate = projectBase.strict();
const projectUpdate = projectBase.partial().strict().refine(atLeastOne, atLeastOneMsg);

module.exports = {
  profileUpdate, education,
  skillCreate, skillUpdate,
  experienceCreate, experienceUpdate,
  projectCreate, projectUpdate,
};
