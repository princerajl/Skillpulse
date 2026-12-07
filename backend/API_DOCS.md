# Admin Opportunity Management API

Base URL: `http://localhost:5000`

All `/api/admin/opportunities` routes need: `Authorization: Bearer <token>` and an **admin** user.

## Login
`POST /api/auth/login`  body `{ "email": "...", "password": "..." }`

```json
{ "success": true, "message": "Login successful",
  "data": { "token": "<jwt>", "user": { "id": 1, "name": "Admin", "email": "admin@skillpulse.com", "role": "admin" } } }
```

## Opportunity object
```json
{
  "id": 1,
  "title": "Software Development Intern",
  "description": "...",
  "organization": "CodeCraft Labs",
  "type": "internship",
  "location": "Remote",
  "applicationLink": "https://example.com/apply",
  "deadline": "2027-01-15T00:00:00.000Z",
  "status": "approved",
  "createdBy": 1,
  "createdAt": "2026-12-06T16:30:00.000Z",
  "updatedAt": "2026-12-06T16:30:00.000Z"
}
```

**type** values: `job`, `internship`, `placement`, `hackathon`, `competition`, `event`, `government_tender`, `scholarship`
(also accepts `Jobs`, `Government Tender`, `tenders` etc. - normalised to the values above)

**status** values: `pending` (default), `approved`, `rejected`

Request bodies accept camelCase (`applicationLink`) or snake_case (`application_link`), and `company` as an alias of `organization`.

## Endpoints

| Method | URL | Purpose | Success |
|---|---|---|---|
| POST | `/api/admin/opportunities` | Create | 201 |
| GET | `/api/admin/opportunities` | List (search, filter, pagination) | 200 |
| GET | `/api/admin/opportunities/:id` | Get one | 200 |
| PUT | `/api/admin/opportunities/:id` | Update (send only fields to change) | 200 |
| PATCH | `/api/admin/opportunities/:id/status` | Approve / reject (`{ "status": "approved" }`) | 200 |
| DELETE | `/api/admin/opportunities/:id` | Delete | 200 |

Required on create: `title`, `description`, `organization`, `type`, `applicationLink`.
Optional: `location`, `deadline` (e.g. `2027-01-31`), `status`.

### List
`GET /api/admin/opportunities?search=software&type=internship&status=approved&page=1&limit=10`

- `search` matches title, description and organization (case-insensitive)
- `type`, `status`: optional filters (`all` or empty = no filter)
- `page` default 1, `limit` default 10 (max 100); newest first

```json
{
  "success": true,
  "message": "Opportunities fetched successfully",
  "data": [ { "...opportunity..." } ],
  "pagination": { "total": 25, "page": 1, "limit": 10, "totalPages": 3, "hasNextPage": true, "hasPrevPage": false },
  "filters": { "search": "software", "type": "internship", "status": "approved" }
}
```

## Response format
Success: `{ "success": true, "message": "...", "data": ... }`

Error: `{ "success": false, "message": "...", "errors": [ { "field": "type", "message": "..." } ] }` (`errors` only for validation problems)

| Status | When |
|---|---|
| 400 | Missing/invalid fields, invalid type/status, invalid ID, bad page/limit, invalid JSON |
| 401 | No token, invalid/expired token, wrong login |
| 403 | Logged in but not an admin |
| 404 | Opportunity not found / unknown route |
| 409 | Duplicate value (database unique constraint) |
| 500 | Unexpected server or database error |
| 503 | Database unavailable |
