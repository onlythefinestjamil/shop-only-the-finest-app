import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { parseFunctionInput } from '../../shared/functionInputs.ts';

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
  try {
    const base44 = createClientFromRequest(req);
    const parsed = parseFunctionInput("getSizingRecommendation", await req.json().catch(() => ({})));
    if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
    const { fit, height, weight, productTitle, productDescription } = parsed.data;

    const prompt = `You are an expert fashion sizing consultant for a premium streetwear brand.

Based on the following customer information and product details, provide a specific size recommendation from: XS, S, M, L, XL, XXL

Customer Profile:
- Preferred Fit: ${fit === 'slim' ? 'Slim/Fitted' : 'Relaxed/Oversized'}
- Height: ${height} cm
- Weight: ${weight} kg

Product:
- Name: ${productTitle}
- Description: ${productDescription || 'Premium streetwear garment'}

Respond ONLY with a JSON object in this exact format (no markdown, no extra text):
{
  "size": "M",
  "reasoning": "Brief explanation of why this size is recommended",
  "fitNote": "Short note about how this size will fit given their preferences"
}`;

    const response = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: 'object',
        properties: {
          size: { type: 'string' },
          reasoning: { type: 'string' },
          fitNote: { type: 'string' }
        },
        required: ['size', 'reasoning', 'fitNote']
      }
    });

    return Response.json(response);
  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});