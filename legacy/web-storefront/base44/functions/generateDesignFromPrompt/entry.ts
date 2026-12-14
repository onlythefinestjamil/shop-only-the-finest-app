import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { requireSignedIn } from '../../shared/callerAuth.ts';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireSignedIn(base44);
    if ("response" in gate) return gate.response;
    const parsed = parseFunctionInput("generateDesignFromPrompt", await req.json().catch(() => ({})));
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    const { prompt, garment_type } = parsed.data;

    const designPrompt = `You are an expert streetwear designer for a premium brand called "Only The Finest". 

Create a detailed design concept for a ${garment_type} based on this creative direction:
"${prompt}"

The design should be:
- Bold and culturally relevant
- Premium streetwear aesthetic
- Limited edition worthy
- Visually striking

Describe the design in detail including:
- Visual elements and composition
- Color palette (provide 3-4 hex color codes)
- Graphics, text, or prints
- Overall vibe and inspiration

Format your response as JSON:
{
  "design_concept": "Detailed description of the design",
  "visual_elements": "What's depicted/shown",
  "colors": ["#hex1", "#hex2", "#hex3"],
  "style_notes": "Design style and vibe",
  "production_notes": "Notes for bringing this to life"
}`;

    const response = await base44.integrations.Core.InvokeLLM({
      prompt: designPrompt,
      response_json_schema: {
        type: 'object',
        properties: {
          design_concept: { type: 'string' },
          visual_elements: { type: 'string' },
          colors: { type: 'array', items: { type: 'string' } },
          style_notes: { type: 'string' },
          production_notes: { type: 'string' }
        },
        required: ['design_concept', 'visual_elements', 'colors', 'style_notes', 'production_notes']
      }
    });

    return Response.json(response);
  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});