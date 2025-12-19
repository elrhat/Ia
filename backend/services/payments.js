const crypto = require('crypto');
const axios = require('axios');

const COINBASE_API_URL = 'https://api.commerce.coinbase.com';

/**
 * Create a checkout with Coinbase Commerce
 */
async function createCheckout({ name, description, amount, currency = 'USD' }) {
  const apiKey = process.env.COINBASE_API_KEY;
  
  if (!apiKey) {
    throw new Error('COINBASE_API_KEY not configured');
  }

  try {
    const response = await axios.post(
      `${COINBASE_API_URL}/charges`,
      {
        name,
        description,
        pricing_type: 'fixed_price',
        local_price: {
          amount: amount.toString(),
          currency
        }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-CC-Api-Key': apiKey,
          'X-CC-Version': '2018-03-22'
        }
      }
    );

    return {
      id: response.data.data.code,
      hosted_url: response.data.data.hosted_url,
      expires_at: response.data.data.expires_at
    };
  } catch (err) {
    console.error('Coinbase API error:', err.response?.data || err.message);
    throw new Error('Failed to create checkout');
  }
}

/**
 * Verify Coinbase Commerce webhook signature
 */
function verifyWebhook(payload, signature) {
  const webhookSecret = process.env.COINBASE_WEBHOOK_SECRET;
  
  if (!webhookSecret) {
    console.warn('COINBASE_WEBHOOK_SECRET not configured');
    return false;
  }

  try {
    const hmac = crypto.createHmac('sha256', webhookSecret);
    const payloadString = typeof payload === 'string' ? payload : JSON.stringify(payload);
    hmac.update(payloadString);
    const digest = hmac.digest('hex');
    
    return digest === signature;
  } catch (err) {
    console.error('Webhook verification error:', err);
    return false;
  }
}

module.exports = {
  createCheckout,
  verifyWebhook
};
