# EventHive

EventHive is an Express 5, TypeScript, and PostgreSQL API for event listings, ticket bookings, and organizer management.

## Requirements

- Node.js LTS
- PostgreSQL

## Setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a `.env` file in the project root:

   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/eventhive
   JWT_SECRET=replace-with-a-secret
   JWT_EXPIRES_IN=7d
   PORT=3000
   ```

3. Start the development server:

   ```sh
   npm run dev
   ```

The server initializes the PostgreSQL tables when it starts.

## API

Base path: `/api/v1`

| Method | Path | Access |
| --- | --- | --- |
| `POST` | `/auth/signup` | Public |
| `POST` | `/auth/login` | Public |
| `GET` | `/events` | Public |
| `GET` | `/events/:id` | Public |
| `POST` | `/events` | Organizer |
| `PATCH` | `/events/:id` | Event organizer |
| `DELETE` | `/events/:id` | Event organizer |
| `POST` | `/bookings` | Authenticated |
| `GET` | `/bookings` | Authenticated |
| `PATCH` | `/bookings/:id/cancel` | Booking owner |

Protected endpoints accept a JWT in the `Authorization` header as `Bearer <token>` or `<token>`.
