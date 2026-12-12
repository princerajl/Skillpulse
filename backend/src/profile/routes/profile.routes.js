const express = require('express');
const auth = require('../middleware/auth');
const { validate, validateId } = require('../middleware/validate');
const s = require('../validators/schemas');
const { errorHandler } = require('../middleware/errorHandler');

const profile = require('../controllers/profile.controller');
const skills = require('../controllers/skills.controller');
const experience = require('../controllers/experience.controller');
const projects = require('../controllers/projects.controller');

const router = express.Router();

// Every route below needs a valid JWT.
router.use(auth);

// Profile
router.get('/me', profile.getMe);
router.put('/me', validate(s.profileUpdate), profile.updateMe);

// Education
router.get('/me/education', profile.getEducation);
router.put('/me/education', validate(s.education), profile.saveEducation);

// Skills
router.get('/me/skills', skills.list);
router.post('/me/skills', validate(s.skillCreate), skills.create);
router.put('/me/skills/:id', validateId, validate(s.skillUpdate), skills.update);
router.delete('/me/skills/:id', validateId, skills.remove);

// Experience
router.get('/me/experience', experience.list);
router.post('/me/experience', validate(s.experienceCreate), experience.create);
router.put('/me/experience/:id', validateId, validate(s.experienceUpdate), experience.update);
router.delete('/me/experience/:id', validateId, experience.remove);

// Projects
router.get('/me/projects', projects.list);
router.post('/me/projects', validate(s.projectCreate), projects.create);
router.put('/me/projects/:id', validateId, validate(s.projectUpdate), projects.update);
router.delete('/me/projects/:id', validateId, projects.remove);

// Handles errors from this router only, so it works with any existing error handler.
router.use(errorHandler);

module.exports = router;
