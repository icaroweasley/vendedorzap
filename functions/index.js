const { GoogleGenerativeAI } = require("@google/generative-ai");
const functions = require('@google-cloud/functions-framework');

// Initialize Gemini
// In production, use Secret Manager or Environment Variables
const API_KEY = process.env.GEMINI_API_KEY || 'YOUR_API_KEY_HERE';
const genAI = new GoogleGenerativeAI(API_KEY);

functions.http('generateSalesContent', async (req, res) => {
    // Enable CORS
    res.set('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') {
        res.set('Access-Control-Allow-Methods', 'POST');
        res.set('Access-Control-Allow-Headers', 'Content-Type');
        res.set('Access-Control-Max-Age', '3600');
        res.status(204).send('');
        return;
    }

    if (req.method !== 'POST') {
        return res.status(405).send('Only POST requests are accepted');
    }

    try {
        const { imageBase64, mimeType } = req.body;

        if (!imageBase64) {
            return res.status(400).send('Image data required');
        }

        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const prompt = `
        Você é um especialista em vendas e marketing digital no Brasil. Analise esta imagem.
        Identifique o produto, cores e possíveis materiais.
        Gere 3 saídas em formato JSON:
        {
          "instagram_caption": "Uma legenda atraente com emojis...",
          "whatsapp_script": "Um texto curto e educado para responder clientes...",
          "technical_details": "Uma lista de características..."
        }
    `;

        const result = await model.generateContent([
            prompt,
            {
                inlineData: {
                    data: imageBase64,
                    mimeType: mimeType || 'image/jpeg'
                }
            }
        ]);

        const response = await result.response;
        const text = response.text();

        // Clean and parse
        const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const data = JSON.parse(cleanedText);

        res.json(data);

    } catch (error) {
        console.error(error);
        res.status(500).send('Error generating content: ' + error.message);
    }
});
