export const config = {
  runtime: 'edge',
};

export default async function handler(req: Request) {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  if (req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // 1. Validate Proxy API Key
  const authHeader = req.headers.get('authorization');
  const expectedApiKey = process.env.PROXY_API_KEY;

  if (!expectedApiKey) {
    return new Response(JSON.stringify({ error: 'Proxy API key not configured on server' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!authHeader || authHeader !== `Bearer ${expectedApiKey}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized: Invalid or missing API key' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // 2. Return the models list
  const modelsResponse = {
    object: "list",
    data: [
      {
        id: "google/gemma-4-E4B-it",
        object: "model",
        owned_by: "modal"
      }
    ]
  };

  return new Response(JSON.stringify(modelsResponse), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
