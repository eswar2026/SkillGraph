# SkillGraph Demo

SkillGraph Demo is a Neo4j-backed React and Express app for creating users, adding skills, rating users, and visualizing the resulting graph.

## Structure

- `backend/` contains the Express API, Neo4j config, controllers, routes, utilities, and `.env` file.
- `frontend/` contains the React UI, reusable components, and API service layer.

## Run

1. Start Neo4j locally and make sure the credentials in `backend/.env` match your database.
2. In `backend/`, run `npm start`.
3. In `frontend/`, run `npm start`.

The frontend expects the API at `http://localhost:5000` by default.