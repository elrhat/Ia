require('dotenv').config();
const fastify = require('fastify')({ logger: true });
const cors = require('@fastify/cors');
const sensible = require('@fastify/sensible');
const jwt = require('@fastify/jwt');

// Register plugins
fastify.register(cors, {
  origin: true,
  credentials: true
});

fastify.register(sensible);

// Validate JWT secret
if (!process.env.JWT_SECRET) {
  console.warn('WARNING: JWT_SECRET not set. Using insecure default. DO NOT use in production!');
}

fastify.register(jwt, {
  secret: process.env.JWT_SECRET || 'change-this-secret-in-production'
});

// JWT verification decorator
fastify.decorate('authenticate', async function(request, reply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.send(err);
  }
});

// Admin check decorator
fastify.decorate('requireAdmin', async function(request, reply) {
  try {
    await request.jwtVerify();
    if (request.user.role !== 'admin') {
      reply.code(403).send({ error: 'Admin access required' });
    }
  } catch (err) {
    reply.send(err);
  }
});

// Health check
fastify.get('/health', async (request, reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Register routes
fastify.register(require('./routes/auth'), { prefix: '/api/auth' });
fastify.register(require('./routes/resources'), { prefix: '/api/resources' });
fastify.register(require('./routes/reviews'), { prefix: '/api/reviews' });
fastify.register(require('./routes/payments'), { prefix: '/api/payments' });
fastify.register(require('./routes/webhooks'), { prefix: '/api/webhooks' });

// Start server
const start = async () => {
  try {
    const port = process.env.PORT || 3000;
    const host = process.env.HOST || '0.0.0.0';
    await fastify.listen({ port, host });
    console.log(`Server listening on ${host}:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
