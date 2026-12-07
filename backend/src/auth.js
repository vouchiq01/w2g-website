import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { one } from './db.js';
import { HttpError } from './util.js';

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

export const signToken = (admin) =>
  jwt.sign({ sub: String(admin.id), v: admin.token_version }, config.jwtSecret, { expiresIn: '12h' });

export const publicAdmin = ({ id, email, name, role, created_at }) => ({ id, email, name, role, created_at });

export async function login(email, password) {
  const admin = await one('select * from admins where email = $1', [String(email || '').trim().toLowerCase()]);
  // Always compare, so response time does not reveal whether the email exists.
  const ok = await bcrypt.compare(String(password || ''), admin?.password_hash || DUMMY_HASH);
  if (!admin || !ok) throw new HttpError(401, 'Wrong email or password.');
  return { token: signToken(admin), user: publicAdmin(admin) };
}

export async function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Please sign in again.');
  }
  const admin = await one('select * from admins where id = $1', [Number(payload.sub)]);
  if (!admin || admin.token_version !== payload.v) throw new HttpError(401, 'Please sign in again.');
  req.admin = admin;
  next();
}

export function requireOwner(req, res, next) {
  if (req.admin.role !== 'owner') throw new HttpError(403, 'Only the owner can do that.');
  next();
}
