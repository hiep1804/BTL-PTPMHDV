# API Gateway

## Overview

The API Gateway serves as the single entry point for all client requests. It routes incoming requests to the appropriate backend microservice.

## Responsibilities

- **Request routing**: Forward requests to the correct service
- **Load balancing**: Distribute traffic (if applicable)
- **Authentication**: Validate tokens/credentials (optional)
- **Rate limiting**: Protect services from overload (optional)
- **CORS handling**: Allow frontend cross-origin requests
- **Request/Response transformation**: Modify headers, paths as needed

## Tech Stack

| Component  | Choice             |
|------------|--------------------|
| Approach   | *(e.g., Nginx, Express, FastAPI, Kong, Traefik)* |

## Routing Table

| External Path        | Target Service | Internal URL                   |
|----------------------|----------------|--------------------------------|
| `/api/service-a/*`   | Service A      | `http://service-a:5000/*`      |
| `/api/service-b/*`   | Service B      | `http://service-b:5000/*`      |

## Running

```bash
# From project root
docker compose up gateway --build
```

## Configuration

The gateway uses Docker Compose networking. Services are accessible by their
service names defined in `docker-compose.yml` (e.g., `service-a`, `service-b`).

## Notes

- Use service names (not `localhost`) for upstream URLs inside Docker
- The gateway exposes port 8888 to the host

## Architectural Decision: Tech Stack Choice
> **Chosen Stack:** Express (Node.js) with `http-proxy-middleware`

**Reasoning:**
While Nginx is traditionally used as an edge proxy, building the API Gateway piece completely with **Node.js (Express)** provides significant benefits to this project:
1. **Team Consistency:** This aligns perfectly with the development team stack (Hoàng's focus on Node.js workflows), lowering the barrier of entry and making it 100% maintainable without needing to learn Nginx logic.
2. **Easy Extensibility:** Setting up global logic—like JWT authentication validations or advanced rate limiting per user—can be scripted simply using familiar JavaScript middlewares instantly, rather than digging into robust C module rewrites or LUA scripting.
3. **Agility:** The `http-proxy-middleware` implementation satisfies all current project routing specs transparently in Docker and seamlessly scales for basic microservices architectures.
