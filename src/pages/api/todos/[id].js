import { getPool } from "../../../lib/db";
import { parseCookies, verifyToken } from "../../../lib/auth";

export default async function handler(req, res) {
  const {
    query: { id },
    method,
  } = req;

  const cookies = parseCookies(req);
  const token = cookies.token;
  const payload = verifyToken(token);
  if (!payload) return res.status(401).json({ message: "Unauthorized" });

  const pool = getPool();

  if (method === "PUT") {
    const { title, description, completed } = req.body || {};
    if (!title) return res.status(400).json({ message: "Title required" });

    try {
      await pool.query(
        "UPDATE todos SET title = ?, description = ?, completed = ? WHERE id = ? AND user_id = ?",
        [title, description || null, completed ? 1 : 0, id, payload.userId]
      );
      const [rows] = await pool.query("SELECT id, title, description, completed, created_at AS createdAt, updated_at AS updatedAt FROM todos WHERE id = ? AND user_id = ?", [id, payload.userId]);
      if (rows.length === 0) return res.status(404).json({ message: "Not found" });
      return res.status(200).json({ todo: { ...rows[0], completed: !!rows[0].completed } });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: "Server error" });
    }
  }

  if (method === "DELETE") {
    try {
      const [result] = await pool.query("DELETE FROM todos WHERE id = ? AND user_id = ?", [id, payload.userId]);
      if (result.affectedRows === 0) return res.status(404).json({ message: "Not found" });
      return res.status(200).json({ message: "Deleted" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: "Server error" });
    }
  }

  if (method === "GET") {
    try {
      const [rows] = await pool.query("SELECT id, title, description, completed, created_at AS createdAt, updated_at AS updatedAt FROM todos WHERE id = ? AND user_id = ?", [id, payload.userId]);
      if (rows.length === 0) return res.status(404).json({ message: "Not found" });
      return res.status(200).json({ todo: { ...rows[0], completed: !!rows[0].completed } });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: "Server error" });
    }
  }

  return res.status(405).json({ message: "Method not allowed" });
}
