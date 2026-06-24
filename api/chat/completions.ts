export const config = {
  runtime: 'edge',
};

export default async function handler(req) {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  if (req.method !== 'POST') {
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

  // 2. Prepare request for Modal
  const modalUrl = process.env.MODAL_ENDPOINT_URL;
  const modalKey = process.env.MODAL_KEY;
  const modalSecret = process.env.MODAL_SECRET;

  if (!modalUrl || !modalKey || !modalSecret) {
    return new Response(JSON.stringify({ error: 'Modal configuration missing on server' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    // Read the incoming request body
    const requestBody = await req.text();

    // 3. Forward request to Modal
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000); // 120s timeout

    const modalResponse = await fetch(modalUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Modal-Key': modalKey,
        'Modal-Secret': modalSecret,
      },
      body: requestBody,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // 4. Return the Modal response directly
    // This perfectly supports streaming (Server-Sent Events) out-of-the-box
    const responseHeaders = new Headers(modalResponse.headers);
    responseHeaders.set('Access-Control-Allow-Origin', '*');

    return new Response(modalResponse.body, {
      status: modalResponse.status,
      statusText: modalResponse.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('Proxy error:', error);
    
    if (error.name === 'AbortError') {
      return new Response(JSON.stringify({ error: 'Request timeout to Modal endpoint' }), {
        status: 504,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    return new Response(JSON.stringify({ error: 'Internal server error while forwarding request' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
