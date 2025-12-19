const db = require('../db');

async function reviewsRoutes(fastify, options) {
  // Get reviews for a resource
  fastify.get('/resource/:resourceId', async (request, reply) => {
    const { resourceId } = request.params;

    try {
      const result = await db.query(`
        SELECT 
          rev.id,
          rev.rating,
          rev.comment,
          rev.created_at,
          rev.updated_at,
          u.email as user_email
        FROM reviews rev
        JOIN users u ON rev.user_id = u.id
        WHERE rev.resource_id = $1
        ORDER BY rev.created_at DESC
      `, [resourceId]);

      return result.rows;
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to fetch reviews');
    }
  });

  // Create a review (authenticated users only)
  fastify.post('/', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    const { resource_id, rating, comment } = request.body;
    const userId = request.user.id;

    if (!resource_id || !rating) {
      return reply.badRequest('Resource ID and rating are required');
    }

    if (rating < 1 || rating > 5) {
      return reply.badRequest('Rating must be between 1 and 5');
    }

    try {
      // Check if resource exists
      const resourceCheck = await db.query('SELECT id FROM resources WHERE id = $1', [resource_id]);
      if (resourceCheck.rows.length === 0) {
        return reply.notFound('Resource not found');
      }

      // Insert or update review (upsert)
      const result = await db.query(`
        INSERT INTO reviews (resource_id, user_id, rating, comment)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (resource_id, user_id)
        DO UPDATE SET 
          rating = EXCLUDED.rating,
          comment = EXCLUDED.comment,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *
      `, [resource_id, userId, rating, comment]);

      return result.rows[0];
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to create review');
    }
  });

  // Get user's review for a resource
  fastify.get('/resource/:resourceId/my-review', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    const { resourceId } = request.params;
    const userId = request.user.id;

    try {
      const result = await db.query(
        'SELECT * FROM reviews WHERE resource_id = $1 AND user_id = $2',
        [resourceId, userId]
      );

      if (result.rows.length === 0) {
        return reply.notFound('Review not found');
      }

      return result.rows[0];
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to fetch review');
    }
  });

  // Delete a review (user can only delete their own)
  fastify.delete('/:id', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    const { id } = request.params;
    const userId = request.user.id;

    try {
      const result = await db.query(
        'DELETE FROM reviews WHERE id = $1 AND user_id = $2 RETURNING id',
        [id, userId]
      );

      if (result.rows.length === 0) {
        return reply.notFound('Review not found or unauthorized');
      }

      return { success: true, id: result.rows[0].id };
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to delete review');
    }
  });
}

module.exports = reviewsRoutes;
