import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { requireSignedIn } from '../../shared/callerAuth.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireSignedIn(base44);
    if ("response" in gate) return gate.response;
    const parsed = parseFunctionInput("generateDesignImage", await req.json().catch(() => ({})));
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    const { design_concept, garment_type, colors } = parsed.data;

    const imagePrompt = `Create a professional streetwear design mockup for a ${garment_type}. 

Design Concept: ${design_concept}

Color Palette: ${colors?.join(', ') || 'Premium streetwear aesthetic colors'}

Style: Premium streetwear, bold graphics, limited edition appeal, culturally relevant. Professional mockup quality. Show the ${garment_type} front view with design clearly visible.`;

    const response = await base44.integrations.Core.GenerateImage({
      prompt: imagePrompt
    });

    return Response.json(response);
  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});