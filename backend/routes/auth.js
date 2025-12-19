const bcrypt = require('bcryptjs');
const db = require('../db');

async function authRoutes(fastify, options) {
  // Signup
  fastify.post('/signup', async (request, reply) => {
    const { email, password, role = 'user' } = request.body;

    if (!email || !password) {
      return reply.badRequest('Email and password are required');
    }

    try {
      // Check if user already exists
      const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
      if (existing.rows.length > 0) {
        return reply.conflict('User already exists');
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Insert user
      const result = await db.query(
        'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, email, role, created_at',
        [email, passwordHash, role]
      );

      const user = result.rows[0];

      // Generate JWT token
      const token = fastify.jwt.sign({
        id: user.id,
        email: user.email,
        role: user.role
      });

      return {
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          created_at: user.created_at
        }
      };
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to create user');
    }
  });

  // Login
  fastify.post('/login', async (request, reply) => {
    const { email, password } = request.body;

    if (!email || !password) {
      return reply.badRequest('Email and password are required');
    }

    try {
      // Find user
      const result = await db.query(
        'SELECT id, email, password_hash, role FROM users WHERE email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        return reply.unauthorized('Invalid credentials');
      }

      const user = result.rows[0];

      // Verify password
      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return reply.unauthorized('Invalid credentials');
      }

      // Generate JWT token
      const token = fastify.jwt.sign({
        id: user.id,
        email: user.email,
        role: user.role
      });

      return {
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        }
      };
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Login failed');
    }
  });

  // Get current user (protected route)
  fastify.get('/me', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const result = await db.query(
        'SELECT id, email, role, created_at FROM users WHERE id = $1',
        [request.user.id]
      );

      if (result.rows.length === 0) {
        return reply.notFound('User not found');
      }

      return result.rows[0];
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to get user');
    }
  });
}

module.exports = authRoutes;
