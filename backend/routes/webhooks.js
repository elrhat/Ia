const db = require('../db');
const paymentService = require('../services/payments');

async function webhooksRoutes(fastify, options) {
  // Coinbase Commerce webhook handler
  // Note: For production, consider using @fastify/raw-body plugin for proper raw body handling
  // Note: Add rate limiting in production (e.g., @fastify/rate-limit) to prevent webhook abuse
  fastify.post('/coinbase', async (request, reply) => {
    try {
      const signature = request.headers['x-cc-webhook-signature'];
      // For webhook verification, we need the raw body
      // In production, use @fastify/raw-body plugin to get request.rawBody
      const body = JSON.stringify(request.body);

      // Verify webhook signature
      const isValid = paymentService.verifyWebhook(body, signature);
      if (!isValid) {
        fastify.log.warn('Invalid webhook signature');
        return reply.code(401).send({ error: 'Invalid signature' });
      }

      const event = typeof body === 'string' ? JSON.parse(body) : body;
      
      // Handle charge events
      if (event.type && event.type.startsWith('charge:')) {
        const charge = event.data;
        const chargeId = charge.id || charge.code;
        
        // Map Coinbase status to our status
        let status = 'pending';
        const timeline = charge.timeline || [];
        
        // Get the latest status from timeline
        if (timeline.length > 0) {
          const latestStatus = timeline[timeline.length - 1].status;
          
          switch (latestStatus) {
            case 'COMPLETED':
            case 'RESOLVED':
              status = 'confirmed';
              break;
            case 'EXPIRED':
              status = 'expired';
              break;
            case 'CANCELED':
              status = 'failed';
              break;
            case 'PENDING':
            case 'NEW':
            default:
              status = 'pending';
          }
        }

        // Update payment status
        const result = await db.query(
          `UPDATE payments 
           SET status = $1, updated_at = CURRENT_TIMESTAMP
           WHERE provider_invoice_id = $2
           RETURNING id, user_id, resource_id, status`,
          [status, chargeId]
        );

        if (result.rows.length > 0) {
          const payment = result.rows[0];
          fastify.log.info(`Payment ${payment.id} status updated to ${status}`);
        } else {
          fastify.log.warn(`No payment found for charge ${chargeId}`);
        }
      }

      return { received: true };
    } catch (err) {
      fastify.log.error('Webhook processing error:', err);
      return reply.internalServerError('Webhook processing failed');
    }
  });
}

module.exports = webhooksRoutes;
