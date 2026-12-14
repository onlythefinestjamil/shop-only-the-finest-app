import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { isAdmin } from '../../shared/authz.ts';
import { KLAVIYO_TIMEOUT_MS, selectableSubscribers } from '../../shared/klaviyoSync.ts';

const KLAVIYO_API_URL = 'https://a.klaviyo.com/api';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const base44 = createClientFromRequest(req);
    let user = null;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (!user) {
      return Response.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (!isAdmin(user)) {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }

    const apiKey = Deno.env.get('KLAVIYO_API_KEY');
    if (!apiKey) {
      return Response.json({ error: 'KLAVIYO_API_KEY not set' }, { status: 500 });
    }

    // Get all subscribers from database
    const subscribers = await base44.entities.Subscriber.list('-created_date', 1000);
    const { ready, skipped } = selectableSubscribers(subscribers);

    if (ready.length === 0) {
      return Response.json({ message: 'No subscribers to sync', synced: 0, skipped });
    }

    // Sync each subscriber to Klaviyo
    let synced = 0;
    let errors = [];

    for (const subscriber of ready) {
      try {
        const response = await fetch(`${KLAVIYO_API_URL}/profiles/`, {
          method: 'POST',
          headers: {
            'Authorization': `Klaviyo-API-Key ${apiKey}`,
            'Content-Type': 'application/json',
            'revision': '2024-10-15'
          },
          signal: AbortSignal.timeout(KLAVIYO_TIMEOUT_MS),
          body: JSON.stringify({
            data: {
              type: 'profile',
              attributes: {
                email: subscriber.email,
                first_name: subscriber.name?.split(' ')[0] || '',
                last_name: subscriber.name?.split(' ').slice(1).join(' ') || '',
                properties: {
                  tier: subscriber.tier,
                  source: 'OTF App'
                }
              }
            }
          })
        });

        if (response.ok) {
          synced++;
        } else {
          const error = await response.text();
          errors.push({ email: subscriber.email, error });
        }
      } catch (err) {
        errors.push({ email: subscriber.email, error: err.message });
      }
    }

    return Response.json({
      message: `Synced ${synced} subscribers to Klaviyo`,
      synced,
      skipped,
      total: subscribers.length,
      errors: errors.length > 0 ? errors : null
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});