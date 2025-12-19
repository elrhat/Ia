const db = require('../db');
const paymentService = require('../services/payments');
const accessService = require('../services/access');

async function paymentsRoutes(fastify, options) {
  // Create checkout (authenticated users only)
  fastify.post('/checkout', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    const { resource_id } = request.body;
    const userId = request.user.id;

    if (!resource_id) {
      return reply.badRequest('Resource ID is required');
    }

    try {
      // Get resource details
      const resourceResult = await db.query(
        'SELECT id, title, description, price, currency FROM resources WHERE id = $1',
        [resource_id]
      );

      if (resourceResult.rows.length === 0) {
        return reply.notFound('Resource not found');
      }

      const resource = resourceResult.rows[0];

      // Check if user already has a confirmed payment for this resource
      const existingPayment = await db.query(
        'SELECT id FROM payments WHERE user_id = $1 AND resource_id = $2 AND status = $3',
        [userId, resource_id, 'confirmed']
      );

      if (existingPayment.rows.length > 0) {
        return reply.conflict('Resource already purchased');
      }

      // Create checkout via payment provider
      const checkout = await paymentService.createCheckout({
        name: resource.title,
        description: resource.description,
        amount: resource.price,
        currency: resource.currency
      });

      // Record payment in database
      const paymentResult = await db.query(
        `INSERT INTO payments (user_id, resource_id, provider_invoice_id, amount, currency, status, checkout_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [userId, resource_id, checkout.id, resource.price, resource.currency, 'pending', checkout.hosted_url]
      );

      return {
        payment_id: paymentResult.rows[0].id,
        checkout_url: checkout.hosted_url,
        provider_invoice_id: checkout.id
      };
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to create checkout');
    }
  });

  // Get payment by ID
  fastify.get('/:id', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.user.id;

    try {
      const result = await db.query(
        'SELECT * FROM payments WHERE id = $1 AND user_id = $2',
        [id, userId]
      );

      if (result.rows.length === 0) {
        return reply.notFound('Payment not found');
      }

      return result.rows[0];
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to fetch payment');
    }
  });

  // Get payment status for a resource
  fastify.get('/status/:resourceId', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    const { resourceId } = request.params;
    const userId = request.user.id;

    try {
      const result = await db.query(
        `SELECT id, status, amount, currency, created_at, updated_at
         FROM payments 
         WHERE user_id = $1 AND resource_id = $2
         ORDER BY created_at DESC
         LIMIT 1`,
        [userId, resourceId]
      );

      if (result.rows.length === 0) {
        return { has_payment: false };
      }

      const payment = result.rows[0];
      return {
        has_payment: true,
        payment_id: payment.id,
        status: payment.status,
        is_confirmed: payment.status === 'confirmed',
        amount: payment.amount,
        currency: payment.currency,
        created_at: payment.created_at,
        updated_at: payment.updated_at
      };
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to fetch payment status');
    }
  });

  // Get download URL (only if payment confirmed)
  fastify.get('/download/:resourceId', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    const { resourceId } = request.params;
    const userId = request.user.id;

    try {
      // Check for confirmed payment
      const paymentResult = await db.query(
        'SELECT id FROM payments WHERE user_id = $1 AND resource_id = $2 AND status = $3',
        [userId, resourceId, 'confirmed']
      );

      if (paymentResult.rows.length === 0) {
        return reply.forbidden('Payment not confirmed for this resource');
      }

      // Get resource download URL
      const resourceResult = await db.query(
        'SELECT download_url FROM resources WHERE id = $1',
        [resourceId]
      );

      if (resourceResult.rows.length === 0) {
        return reply.notFound('Resource not found');
      }

      const downloadUrl = resourceResult.rows[0].download_url;

      if (!downloadUrl) {
        return reply.notFound('Download URL not available');
      }

      // If using S3, generate presigned URL
      if (downloadUrl.startsWith('s3://')) {
        try {
          const presignedUrl = await accessService.generatePresignedUrl(downloadUrl);
          return { download_url: presignedUrl, expires_in: 3600 };
        } catch (err) {
          fastify.log.error('Failed to generate presigned URL:', err);
          return reply.internalServerError('Failed to generate download URL');
        }
      }

      // Return direct URL
      return { download_url: downloadUrl };
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to get download URL');
    }
  });
}

module.exports = paymentsRoutes;
