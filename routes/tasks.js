import express from "express";
import { all, get, run } from "../db.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

router.get("/", auth, async (req, res) => {
  const tasks = await all(
    `
    SELECT t.*, p.name AS projectName, u.name AS assignedToName
    FROM tasks t
    JOIN projects p ON p.id = t.projectId
    LEFT JOIN users u ON u.id = t.assignedTo
    LEFT JOIN project_members pm ON pm.projectId = p.id
    WHERE p.ownerId = ? OR pm.userId = ?
    ORDER BY t.id DESC
    `,
    [req.user.id, req.user.id]
  );
  res.json(tasks);
});

router.post("/", auth, async (req, res) => {
  const {
    projectId,
    title,
    description = "",
    status = "Todo",
    priority = "Medium",
    dueDate = null,
    assignedTo = null
  } = req.body;

  if (!projectId || !title) {
    return res.status(400).json({ message: "projectId and title are required" });
  }

  const access = await get(
    `
    SELECT 1
    FROM projects p
    LEFT JOIN project_members pm ON pm.projectId = p.id
    WHERE p.id = ? AND (p.ownerId = ? OR pm.userId = ?)
    `,
    [projectId, req.user.id, req.user.id]
  );

  if (!access && req.user.role !== "Admin") {
    return res.status(403).json({ message: "Not a project member" });
  }

  const result = await run(
    `
    INSERT INTO tasks
    (projectId, title, description, status, priority, dueDate, assignedTo, createdBy)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      projectId,
      title.trim(),
      description.trim(),
      status,
      priority,
      dueDate,
      assignedTo,
      req.user.id
    ]
  );

  res.json({ message: "Task created", taskId: result.lastID });
});

router.patch("/:id", auth, async (req, res) => {
  const task = await get("SELECT * FROM tasks WHERE id = ?", [req.params.id]);
  if (!task) return res.status(404).json({ message: "Task not found" });

  const owned = task.createdBy === req.user.id;
  const assigned = task.assignedTo === req.user.id;
  const admin = req.user.role === "Admin";

  if (!owned && !assigned && !admin) {
    return res.status(403).json({ message: "Forbidden" });
  }

  const fields = ["title", "description", "status", "priority", "dueDate", "assignedTo"];
  const set = [];
  const values = [];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      set.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  }

  if (!set.length) return res.status(400).json({ message: "No updates provided" });

  values.push(req.params.id);
  await run(`UPDATE tasks SET ${set.join(", ")} WHERE id = ?`, values);

  res.json({ message: "Task updated" });
});

router.delete("/:id", auth, async (req, res) => {
  const task = await get("SELECT * FROM tasks WHERE id = ?", [req.params.id]);
  if (!task) return res.status(404).json({ message: "Task not found" });

  if (req.user.role !== "Admin" && task.createdBy !== req.user.id) {
    return res.status(403).json({ message: "Forbidden" });
  }

  await run("DELETE FROM tasks WHERE id = ?", [req.params.id]);
  res.json({ message: "Task deleted" });
});

export default router;