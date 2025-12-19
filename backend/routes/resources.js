const db = require('../db');

async function resourcesRoutes(fastify, options) {
  // Get all resources with average rating
  fastify.get('/', async (request, reply) => {
    try {
      const result = await db.query(`
        SELECT 
          r.*,
          COALESCE(AVG(rev.rating), 0) as avg_rating,
          COUNT(rev.id) as review_count
        FROM resources r
        LEFT JOIN reviews rev ON r.id = rev.resource_id
        GROUP BY r.id
        ORDER BY r.created_at DESC
      `);

      return result.rows;
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to fetch resources');
    }
  });

  // Get resource by ID
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params;

    try {
      const result = await db.query(`
        SELECT 
          r.*,
          COALESCE(AVG(rev.rating), 0) as avg_rating,
          COUNT(rev.id) as review_count
        FROM resources r
        LEFT JOIN reviews rev ON r.id = rev.resource_id
        WHERE r.id = $1
        GROUP BY r.id
      `, [id]);

      if (result.rows.length === 0) {
        return reply.notFound('Resource not found');
      }

      return result.rows[0];
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to fetch resource');
    }
  });

  // Create resource (admin only)
  fastify.post('/', {
    onRequest: [fastify.requireAdmin]
  }, async (request, reply) => {
    const {
      title,
      description,
      price,
      currency = 'USD',
      download_url,
      video_url,
      image_url
    } = request.body;

    if (!title || price === undefined) {
      return reply.badRequest('Title and price are required');
    }

    try {
      const result = await db.query(
        `INSERT INTO resources (title, description, price, currency, download_url, video_url, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [title, description, price, currency, download_url, video_url, image_url]
      );

      return result.rows[0];
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to create resource');
    }
  });

  // Update resource (admin only)
  fastify.patch('/:id', {
    onRequest: [fastify.requireAdmin]
  }, async (request, reply) => {
    const { id } = request.params;
    const {
      title,
      description,
      price,
      currency,
      download_url,
      video_url,
      image_url
    } = request.body;

    try {
      // Build dynamic update query
      const updates = [];
      const values = [];
      let valueIndex = 1;

      if (title !== undefined) {
        updates.push(`title = $${valueIndex++}`);
        values.push(title);
      }
      if (description !== undefined) {
        updates.push(`description = $${valueIndex++}`);
        values.push(description);
      }
      if (price !== undefined) {
        updates.push(`price = $${valueIndex++}`);
        values.push(price);
      }
      if (currency !== undefined) {
        updates.push(`currency = $${valueIndex++}`);
        values.push(currency);
      }
      if (download_url !== undefined) {
        updates.push(`download_url = $${valueIndex++}`);
        values.push(download_url);
      }
      if (video_url !== undefined) {
        updates.push(`video_url = $${valueIndex++}`);
        values.push(video_url);
      }
      if (image_url !== undefined) {
        updates.push(`image_url = $${valueIndex++}`);
        values.push(image_url);
      }

      if (updates.length === 0) {
        return reply.badRequest('No fields to update');
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(id);

      const query = `
        UPDATE resources 
        SET ${updates.join(', ')}
        WHERE id = $${valueIndex}
        RETURNING *
      `;

      const result = await db.query(query, values);

      if (result.rows.length === 0) {
        return reply.notFound('Resource not found');
      }

      return result.rows[0];
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to update resource');
    }
  });

  // Delete resource (admin only)
  fastify.delete('/:id', {
    onRequest: [fastify.requireAdmin]
  }, async (request, reply) => {
    const { id } = request.params;

    try {
      const result = await db.query('DELETE FROM resources WHERE id = $1 RETURNING id', [id]);

      if (result.rows.length === 0) {
        return reply.notFound('Resource not found');
      }

      return { success: true, id: result.rows[0].id };
    } catch (err) {
      fastify.log.error(err);
      return reply.internalServerError('Failed to delete resource');
    }
  });
}

module.exports = resourcesRoutes;
