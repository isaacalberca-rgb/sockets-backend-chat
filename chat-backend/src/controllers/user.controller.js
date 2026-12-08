import { listUsers } from "../services/user.service.js";

export async function index(req, res) {
  const users = await listUsers(req.userId);
  res.json(users);
}
