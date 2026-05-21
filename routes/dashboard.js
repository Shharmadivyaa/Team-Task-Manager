import express from "express";
import { all } from "../db.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

router.get("/", auth, async (req, res) => {
  const tasks = await all(
    `
    SELECT t.*
    FROM tasks t
    JOIN projects p ON p.id = t.projectId
    LEFT JOIN project_members pm ON pm.projectId = p.id
    WHERE p.ownerId = ? OR pm.userId = ?
    `,
    [req.user.id, req.user.id]
  );

  const overdue = tasks.filter(
    (t) => t.dueDate && t.status !== "Done" && new Date(t.dueDate) < new Date()
  ).length;

  const statusCounts = tasks.reduce((acc, t) => {
    acc[t.status] = (acc[t.status] || 0) + 1;
    return acc;
  }, {});

  res.json({
    totalTasks: tasks.length,
    overdue,
    statusCounts
  });
});

export default router;