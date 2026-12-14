import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { AUTOMATION_SECRET_ENV, AUTOMATION_SECRET_HEADER, emailsMatch, requireAdminOrAutomation } from '../../shared/callerAuth.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

const TIER_TEMPLATES = {
  inner_circle: {
    subject: "Welcome to the Inner Circle | OTF Elite",
    greeting: "Welcome to the Inner Circle",
    highlights: [
      "Early drop notifications via email",
      "Access to the full editorial lookbook",
      "OTF style guides & editorial content",
      "Exclusive community access"
    ]
  },
  otf_member: {
    subject: "Welcome to OTF Member Status | Early Access Unlocked",
    greeting: "You're now an OTF Member",
    highlights: [
      "48-hour early drop access before public release",
      "Exclusive member-only colorways",
      "Member discounts on all collections",
      "First-look content before anyone else",
      "Priority customer support"
    ]
  },
  certified_finest: {
    subject: "Certified Finest Status Activated | Your VIP Benefits",
    greeting: "Welcome to Certified Finest",
    highlights: [
      "24-hour exclusive pre-drop access",
      "Certified Finest badge & permanent recognition",
      "Free shipping on every order",
      "Annual exclusive gift drop (~$75 value)",
      "Direct line to the brand team",
      "Access to archive member pieces"
    ]
  },
  legacy_dropbox: {
    subject: "Legacy Dropbox Activated | Your Monthly Curated Box Starts Soon",
    greeting: "Welcome to Legacy Dropbox",
    highlights: [
      "Monthly curated merch box shipping to your door",
      "Legacy-exclusive colorways never sold publicly",
      "72-hour early access before other tiers",
      "15% discount on additional purchases",
      "Exclusive unboxing content & previews",
      "Dedicated style advisor"
    ]
  },
  elite_vault: {
    subject: "Elite Vault Access Granted | Welcome to the Top Tier",
    greeting: "Welcome to OTF Elite Vault",
    highlights: [
      "First access to every drop — before all other tiers",
      "Vault-exclusive digital lookbooks & unreleased content",
      "20% discount on all purchases",
      "Free shipping on every order, always",
      "Direct line to OTF brand founders",
      "Elite Vault badge & permanent recognition",
      "VIP invites to brand events & virtual drop reveals",
      "Quarterly curated physical box (~$75+ value)",
      "Annual exclusive premium archive gift"
    ]
  }
};

export default async function(req: Request): Promise<Response> {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireAdminOrAutomation(
      base44,
      req.headers.get(AUTOMATION_SECRET_HEADER),
      Deno.env.get(AUTOMATION_SECRET_ENV),
    );
    if ("response" in gate) return gate.response;
    const parsed = parseFunctionInput("welcomeNewMember", await req.json().catch(() => ({})));
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    const { email, name, tier } = parsed.data;

    if (!gate.scheduled && gate.user?.role !== "admin" && !emailsMatch(email, gate.user?.email)) {
      return Response.json({ error: 'Use the email on your signed-in account.' }, { status: 403 });
    }

    if (!email || !tier) {
      return Response.json({ error: 'Missing email or tier' }, { status: 400 });
    }

    const template = TIER_TEMPLATES[tier];
    if (!template) {
      return Response.json({ error: 'Invalid tier' }, { status: 400 });
    }

    const highlightsHtml = template.highlights
      .map(h => `<li style="margin-bottom: 8px; color: #f5f5f5;">✓ ${h}</li>`)
      .join('');

    const body = `
      <html>
        <head>
          <style>
            body { font-family: 'Space Grotesk', sans-serif; background: #0a0a0a; color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
            .header { text-align: center; margin-bottom: 40px; }
            .logo { font-family: 'Cormorant Garamond', serif; font-size: 24px; font-weight: bold; color: #d4af37; letter-spacing: 2px; }
            .greeting { font-family: 'Cormorant Garamond', serif; font-size: 40px; font-weight: 300; color: #f5f5f5; margin: 30px 0 20px 0; }
            .subtext { color: #999; font-size: 14px; margin-bottom: 30px; line-height: 1.6; }
            .benefits { background: #1a1a1a; border: 1px solid #333; border-left: 3px solid #d4af37; padding: 30px; margin: 30px 0; }
            .benefits h3 { color: #d4af37; font-size: 14px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 20px; }
            .benefits ul { list-style: none; padding: 0; margin: 0; }
            .benefits li { font-size: 14px; line-height: 1.8; }
            .cta { text-align: center; margin: 40px 0; }
            .cta-button { background: #d4af37; color: #0a0a0a; padding: 14px 40px; text-decoration: none; font-weight: bold; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; display: inline-block; border: none; cursor: pointer; }
            .cta-button:hover { background: #fff; }
            .footer { text-align: center; font-size: 12px; color: #666; margin-top: 40px; border-top: 1px solid #333; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">OTF</div>
            </div>
            <h1 class="greeting">${template.greeting}</h1>
            <p class="subtext">
              ${name ? `Hey ${name}! ` : ''}You've unlocked exclusive access to Only The Finest. Here's what's waiting for you.
            </p>
            <div class="benefits">
              <h3>Your Tier Benefits</h3>
              <ul>
                ${highlightsHtml}
              </ul>
            </div>
            <p class="subtext">
              Your membership is active now. Head to your dashboard to explore exclusive drops, manage your account, and stay tuned for tier-specific perks rolling out throughout the month.
            </p>
            <div class="cta">
              <a href="https://shoponlythefinest.com/inner-circle" class="cta-button">Access Your Dashboard</a>
            </div>
            <div class="footer">
              <p>Only The Finest | Premium Streetwear & Exclusive Drops</p>
              <p>© 2026 OTF. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    const res = await base44.integrations.Core.SendEmail({
      to: email,
      subject: template.subject,
      body: body,
      from_name: "Only The Finest"
    });

    return Response.json({ success: true, message: 'Welcome email sent' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}