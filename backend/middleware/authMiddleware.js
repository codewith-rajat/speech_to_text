import User from '../models/user.js';

export default async function authMiddleware(req, res, next) {
  try {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ error: 'Missing auth' });
    const token = auth.replace(/^Bearer\s+/i, '');
    const user = await User.findOne({ authToken: token });
    if (!user) return res.status(401).json({ error: 'Invalid token' });
    req.user = user;
    next();
  } catch (err) {
    console.error('auth middleware error', err);
    res.status(500).json({ error: 'Auth error' });
  }
}
