import { getPool } from "../../../lib/db";
import { parseCookies, verifyToken } from "../../../lib/auth";

export default async function handler(req, res) {
  const cookies = parseCookies(req);
  const token = cookies.token;
  const payload = verifyToken(token);
  if (!payload) return res.status(401).json({ message: "Unauthorized" });

  const pool = getPool();

  if (req.method === "GET") {
    try {
      const [rows] = await pool.query("SELECT id, title, description, completed, created_at AS createdAt, updated_at AS updatedAt FROM todos WHERE user_id = ? ORDER BY created_at DESC", [payload.userId]);

      const todos = rows.map((r) => ({ ...r, completed: !!r.completed }));
      return res.status(200).json({ todos });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: "Server error" });
    }
  }

  if (req.method === "POST") {
    const { title, description } = req.body || {};
    if (!title) return res.status(400).json({ message: "Title required" });

    try {
      const [result] = await pool.query("INSERT INTO todos (user_id, title, description) VALUES (?, ?, ?)", [payload.userId, title, description || null]);
      const [rows] = await pool.query("SELECT id, title, description, completed, created_at AS createdAt, updated_at AS updatedAt FROM todos WHERE id = ?", [result.insertId]);
      const todo = { ...rows[0], completed: !!rows[0].completed };
      return res.status(201).json({ todo });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: "Server error" });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}
