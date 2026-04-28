# Holbox Auth & Business CRUD Testing Playbook

## MongoDB Verification
```
mongosh
use holbox_app
db.users.find({role: "admin"}).pretty()
db.businesses.countDocuments()
```
Expect: 1 admin user with `password_hash` starting with `$2b$`, ~30 businesses seeded.

## API Testing

### Login
```
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@holbox.app","password":"Holbox2026!"}'
```
Expect 200 with `{access_token, user}`. Save token as `$TOKEN`.

### /auth/me
```
curl http://localhost:8001/api/auth/me -H "Authorization: Bearer $TOKEN"
```
Expect 200 with admin user object (no password_hash).

### Public endpoints (no auth)
```
curl 'http://localhost:8001/api/businesses?category=tours'
curl 'http://localhost:8001/api/businesses?zone=chiquila'
curl 'http://localhost:8001/api/businesses/featured'
```

### Admin CRUD
```
# Create
curl -X POST http://localhost:8001/api/businesses \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Test","category":"tours","zone":"holbox"}'

# Update / Delete with the returned id
curl -X DELETE http://localhost:8001/api/businesses/{id} -H "Authorization: Bearer $TOKEN"
```
Without token → expect 401. With non-admin user → expect 403.

## Frontend Routes
- `/` Home with banner, featured carousel, 8 category buttons
- `/category/{cat}` listing with action buttons
- `/explore` 4 zone cards
- `/zone/{name}` listing filtered by zone
- `/admin/login` form (admin@holbox.app / Holbox2026!)
- `/admin` list with edit/delete
- `/admin/edit` form with image picker (gallery)
