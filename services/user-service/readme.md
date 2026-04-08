# User Service

This microservice handles user management and authentication (JWT).

## Stack
- Node.js & Express
- MongoDB (Mongoose)
- JWT Authentication

## Environment Variables
The service expects the following environment variables (defined in docker-compose / .env):
- `HTTP_PORT`: Port to run the service (default: 5000)
- `MONGO_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for signing JWTs
- `JWT_EXPIRES_IN`: JWT expiration time (e.g. `1d`)

## Endpoints
- `GET /health` : Health check
- `POST /users/register` : Register a new user
- `POST /users/login` : Login user and return JWT
- `GET /users` : Get all users (Protected)
- `GET /users/:id` : Get user by ID (Protected)
- `PUT /users/:id` : Update user (Protected)
- `DELETE /users/:id` : Delete user (Protected)
