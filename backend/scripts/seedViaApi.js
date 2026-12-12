// Usage (server must be running, inside backend folder): node scripts/seedViaApi.js
// Creates sample opportunities through the real POST API (no hardcoded API responses).
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const BASE = `http://localhost:${process.env.PORT || 5000}`;
const EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@skillpulse.com';
const PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';

const samples = [
  { title: 'Junior Backend Developer', organization: 'TechNova Solutions', type: 'job', location: 'Bengaluru, India',
    description: 'Build and maintain REST APIs using Node.js and PostgreSQL. Freshers with strong fundamentals are welcome.',
    applicationLink: 'https://example.com/careers/junior-backend-developer', deadline: '2027-01-31', finalStatus: 'approved' },
  { title: 'Software Development Intern', organization: 'CodeCraft Labs', type: 'internship', location: 'Remote',
    description: 'Six-month paid internship working with the product engineering team on web applications.',
    applicationLink: 'https://example.com/internships/software-development-intern', deadline: '2027-01-15', finalStatus: 'approved' },
  { title: 'Campus Placement Drive 2027', organization: 'InfraSoft Technologies', type: 'placement', location: 'Pune, India',
    description: 'Campus recruitment for final-year B.Tech students: aptitude test, coding round and interviews.',
    applicationLink: 'https://example.com/placements/campus-drive-2027', deadline: '2027-02-05', finalStatus: 'approved' },
  { title: 'Skill Pulse Hack 2027', organization: 'Skill Pulse Community', type: 'hackathon', location: 'Online',
    description: '36-hour online hackathon to build AI-powered tools that help students find opportunities.',
    applicationLink: 'https://example.com/hackathons/skill-pulse-hack-2027', deadline: '2027-02-10', finalStatus: 'pending' },
  { title: 'National Coding Championship', organization: 'CodeArena India', type: 'competition', location: 'Online',
    description: 'Algorithmic programming contest open to all college students with cash prizes for top ranks.',
    applicationLink: 'https://example.com/competitions/national-coding-championship', deadline: '2027-02-20', finalStatus: 'approved' },
  { title: 'AI and Data Science Meetup', organization: 'Tech Community Hub', type: 'event', location: 'New Delhi, India',
    description: 'Evening meetup with talks on machine learning in production and career guidance sessions.',
    applicationLink: 'https://example.com/events/ai-data-science-meetup', deadline: '2027-01-20', finalStatus: 'pending' },
  { title: 'Supply of IT Hardware for Government Colleges', organization: 'State Education Department', type: 'government_tender',
    location: 'India', description: 'Tender for supply and installation of laptops and networking equipment for government colleges.',
    applicationLink: 'https://example.com/tenders/it-hardware-government-colleges', deadline: '2027-03-05', finalStatus: 'rejected' },
  { title: 'Merit Scholarship for Engineering Students', organization: 'FutureBright Foundation', type: 'scholarship', location: 'India',
    description: 'Annual merit-based scholarship covering tuition support for engineering students.',
    applicationLink: 'https://example.com/scholarships/merit-engineering', deadline: '2027-03-31', finalStatus: 'approved' },
];

const call = async (method, url, token, body) => {
  const res = await fetch(`${BASE}${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
};

(async () => {
  try {
    const login = await call('POST', '/api/auth/login', null, { email: EMAIL, password: PASSWORD });
    if (login.status !== 200) {
      console.error('Login failed:', login.json.message, '- run: node scripts/createUser.js');
      process.exit(1);
    }
    const token = login.json.data.token;

    for (const { finalStatus, ...sample } of samples) {
      const existing = await call('GET', `/api/admin/opportunities?search=${encodeURIComponent(sample.title)}&limit=100`, token);
      if ((existing.json.data || []).some((o) => o.title === sample.title)) {
        console.log(`Skipped (already exists): ${sample.title}`);
        continue;
      }
      const created = await call('POST', '/api/admin/opportunities', token, sample);
      if (created.status !== 201) {
        console.error(`Failed: ${sample.title}`, created.json);
        continue;
      }
      if (finalStatus !== 'pending') {
        await call('PATCH', `/api/admin/opportunities/${created.json.data.id}/status`, token, { status: finalStatus });
      }
      console.log(`Created #${created.json.data.id}: ${sample.title} [${finalStatus}]`);
    }
    console.log('Done.');
  } catch (err) {
    console.error('Seeding failed. Is the server running (npm run dev)?', err.message);
    process.exit(1);
  }
})();
