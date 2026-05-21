import express from "express";
import { all, get, run } from "../db.js";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/roles.js";

const router = express.Router();

router.get("/", auth, async (req, res) => {
  const rows = await all(
    `
    SELECT DISTINCT p.id, p.name, p.description, p.ownerId, p.createdAt, u.name AS ownerName
    FROM projects p
    JOIN users u ON u.id = p.ownerId
    LEFT JOIN project_members pm ON pm.projectId = p.id
    WHERE p.ownerId = ? OR pm.userId = ?
    ORDER BY p.id DESC
    `,
    [req.user.id, req.user.id]
  );
  res.json(rows);
});

router.post("/", auth, requireRole("Admin"), async (req, res) => {
  const { name, description = "", memberIds = [] } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ message: "Project name is required" });
  }

  const result = await run(
    "INSERT INTO projects (name, description, ownerId) VALUES (?, ?, ?)",
    [name.trim(), description.trim(), req.user.id]
  );

  await run("INSERT OR IGNORE INTO project_members (projectId, userId) VALUES (?, ?)", [
    result.lastID,
    req.user.id
  ]);

  for (const id of memberIds) {
    await run("INSERT OR IGNORE INTO project_members (projectId, userId) VALUES (?, ?)", [
      result.lastID,
      id
    ]);
  }

  res.json({ message: "Project created", projectId: result.lastID });
});

router.get("/members", auth, async (req, res) => {
  const rows = await all(
    "SELECT id, name, email, role FROM users ORDER BY id DESC"
  );
  res.json(rows);
});

router.get("/:id", auth, async (req, res) => {
  const project = await get(
    "SELECT p.*, u.name AS ownerName FROM projects p JOIN users u ON u.id = p.ownerId WHERE p.id = ?",
    [req.params.id]
  );
  if (!project) return res.status(404).json({ message: "Project not found" });

  const membership = await get(
    `
    SELECT 1
    FROM projects p
    LEFT JOIN project_members pm ON pm.projectId = p.id
    WHERE p.id = ? AND (p.ownerId = ? OR pm.userId = ?)
    `,
    [req.params.id, req.user.id, req.user.id]
  );

  if (!membership && req.user.role !== "Admin") {
    return res.status(403).json({ message: "Forbidden" });
  }

  const members = await all(
    `
    SELECT u.id, u.name, u.email, u.role
    FROM project_members pm
    JOIN users u ON u.id = pm.userId
    WHERE pm.projectId = ?
    `,
    [req.params.id]
  );

  res.json({ ...project, members });
});

export default router;