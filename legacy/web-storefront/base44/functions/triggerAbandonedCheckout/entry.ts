import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { AUTOMATION_SECRET_ENV, AUTOMATION_SECRET_HEADER, requireAdminOrAutomation } from '../../shared/callerAuth.ts';

const KLAVIYO_API_KEY = Deno.env.get('KLAVIYO_API_KEY');
const KLAVIYO_ABANDONED_CART_METRIC = 'Abandoned Checkout'; // Must match the metric name in Klaviyo

// Scheduled function — runs every hour, triggers Klaviyo for sessions abandoned 24+ hours ago
Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireAdminOrAutomation(
      base44,
      req.headers.get(AUTOMATION_SECRET_HEADER),
      Deno.env.get(AUTOMATION_SECRET_ENV),
    );
    if ("response" in gate) return gate.response;

    if (!KLAVIYO_API_KEY) {
      return Response.json({ error: 'KLAVIYO_API_KEY not set' }, { status: 500 });
    }

    // Find all pending sessions older than 24 hours that haven't been triggered yet
    const allPending = await base44.asServiceRole.entities.AbandonedCheckout.filter({
      status: 'pending',
      klaviyo_triggered: false,
    });

    const cutoff = Date.now() - 24 * 60 * 60 * 1000; // 24 hours ago
    const toTrigger = allPending.filter(session => {
      const createdAt = new Date(session.created_date).getTime();
      return createdAt < cutoff;
    });

    console.log(`Found ${toTrigger.length} abandoned checkouts to trigger`);

    let triggered = 0;
    let errors = 0;

    for (const session of toTrigger) {
      try {
        // Send event to Klaviyo
        const klaviyoPayload = {
          data: {
            type: 'event',
            attributes: {
              metric: {
                data: {
                  type: 'metric',
                  attributes: { name: KLAVIYO_ABANDONED_CART_METRIC }
                }
              },
              profile: {
                data: {
                  type: 'profile',
                  attributes: {
                    email: session.email,
                    first_name: session.name?.split(' ')[0] || '',
                    last_name: session.name?.split(' ').slice(1).join(' ') || '',
                  }
                }
              },
              properties: {
                cart_total: session.cart_total,
                line_items: session.line_items,
                checkout_url: 'https://shoponlythefinest.myshopify.com/cart',
                abandoned_at: session.created_date,
              },
              time: new Date().toISOString(),
            }
          }
        };

        const klaviyoRes = await fetch('https://a.klaviyo.com/api/events/', {
    signal: AbortSignal.timeout(10000),
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Klaviyo-API-Key ${KLAVIYO_API_KEY}`,
            'revision': '2023-12-15',
          },
          body: JSON.stringify(klaviyoPayload),
        });

        if (klaviyoRes.ok || klaviyoRes.status === 202) {
          // Mark as triggered
          await base44.asServiceRole.entities.AbandonedCheckout.update(session.id, {
            status: 'abandoned',
            klaviyo_triggered: true,
          });
          triggered++;
          console.log(`Triggered Klaviyo for: ${session.email}`);
        } else {
          const errBody = await klaviyoRes.text();
          console.error(`Klaviyo error for ${session.email}: ${klaviyoRes.status} - ${errBody}`);
          errors++;
        }
      } catch (sessionError) {
        console.error(`Failed to process ${session.email}:`, sessionError.message);
        errors++;
      }
    }

    return Response.json({
      success: true,
      triggered,
      errors,
      total_checked: toTrigger.length,
    });
  } catch (error) {
    console.error('triggerAbandonedCheckout error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});