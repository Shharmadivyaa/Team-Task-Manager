import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { run, get } from "../db.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

function signUser(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/signup", async (req, res) => {
  console.log("SIGNUP BODY:", req.body);
  try {
    const { name, email, password, role = "Member" } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    const hash = await bcrypt.hash(password, 10);
    const result = await run(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
      [name.trim(), email.trim().toLowerCase(), hash, role === "Admin" ? "Admin" : "Member"]
    );

    const user = await get(
      "SELECT id, name, email, role FROM users WHERE id = ?",
      [result.lastID]
    );

    res.json({ token: signUser(user), user });
 // ✅ Fixed
} catch (err) {
  console.error("Signup error:", err.message);  // add this line
  if (err.message?.includes("UNIQUE constraint")) {
    return res.status(400).json({ message: "Email already exists" });
  }
  res.status(400).json({ message: err.message || "Invalid data" });
}
})
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await get("SELECT * FROM users WHERE email = ?", [
    String(email || "").trim().toLowerCase()
  ]);

  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const ok = await bcrypt.compare(password || "", user.password);
  if (!ok) return res.status(401).json({ message: "Invalid credentials" });

  res.json({
    token: signUser(user),
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
});

router.get("/me", auth, async (req, res) => {
  const user = await get("SELECT id, name, email, role FROM users WHERE id = ?", [req.user.id]);
  res.json(user);
});

export default router;