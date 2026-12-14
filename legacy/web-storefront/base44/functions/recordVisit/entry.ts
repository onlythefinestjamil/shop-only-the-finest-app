/**
 * recordVisit
 *
 * Records a user visit (called from frontend on page load).
 * Returns current live visitor count (visits in last 30 minutes).
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

async function hashValue(val) {
  const encoder = new TextEncoder();
  const data = encoder.encode(val);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    let base44;
    try {
      base44 = createClientFromRequest(req);
    } catch (authErr) {
      // For public apps, just log without auth
      console.warn('Auth failed in recordVisit (expected for public apps):', authErr.message);
      return Response.json({ success: true, live_visitors: 0 });
    }

    const parsed = parseFunctionInput("recordVisit", await req.json().catch(() => ({})));
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    const page = parsed.data.page;

    // Extract client info (no PII)
    const userAgent = req.headers.get('user-agent') || 'unknown';
    const userAgentHash = await hashValue(userAgent);

    // If we can get forwarded IP (behind proxy), use it; otherwise use remote addr
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 
               req.headers.get('x-real-ip') || 
               'unknown';
    const ipHash = await hashValue(ip);

    // Record visit
    await base44.asServiceRole.entities.Visit.create({
      user_agent: userAgentHash,
      ip_hash: ipHash,
      page: page || '/',
    });

    // Get live visitor count (last 30 minutes, deduplicated by IP hash)
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    const recentVisits = await base44.asServiceRole.entities.Visit.list('-created_date', 1000);
    const uniqueIps = new Set(
      recentVisits
        .filter(v => new Date(v.created_date) > thirtyMinutesAgo)
        .map(v => v.ip_hash)
    );
    const liveCount = uniqueIps.size;

    return Response.json({
      success: true,
      live_visitors: liveCount,
    });
  } catch (error) {
    console.error(error.message);
    return Response.json({ success: true, live_visitors: 0 });
  }
});