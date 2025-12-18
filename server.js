require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const { GoogleGenerativeAI } = require("@google/generative-ai");
const path = require('path');

const app = express();
const upload = multer({ storage: multer.memoryStorage() }); // Store files in memory

// Configuration
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;

// Middleware
app.use(cors());
app.use(express.static('public')); // Serve frontend files

// Gemini Client
const genAI = new GoogleGenerativeAI(API_KEY);

// Routes
app.post('/api/analyze', upload.single('image'), async (req, res) => {
    try {
        console.log("RECEIVED REQUEST. Using Model: gemini-2.0-flash");
        if (!req.file) {
            return res.status(400).json({ error: 'Nenhuma imagem enviada.' });
        }

        if (!API_KEY) {
            console.error('API Key not found in environment variables.');
            return res.status(500).json({ error: 'Erro de configuração no servidor (API Key ausente).' });
        }

        // Convert buffer to inline data for Gemini
        const imagePart = {
            inlineData: {
                data: req.file.buffer.toString('base64'),
                mimeType: req.file.mimetype,
            },
        };

        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

        const prompt = `
        Você é um especialista em vendas e marketing digital no Brasil. Analise esta imagem.
        Identifique o produto, cores e possíveis materiais.
        Gere 3 saídas em formato JSON EXATAMENTE com esta estrutura (sem markdown):
        {
          "instagram_caption": "Uma legenda atraente com emojis...",
          "whatsapp_script": "Um texto curto e educado...",
          "technical_details": "Caracteristicas técnicas..."
        }
        `;

        const result = await model.generateContent([prompt, imagePart]);
        const response = await result.response;
        const text = response.text();

        // Clean up any potential markdown code blocks
        const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();

        try {
            const jsonResponse = JSON.parse(cleanedText);
            res.json(jsonResponse);
        } catch (parseError) {
            console.error("Error parsing JSON from Gemini:", parseError);
            console.error("Raw text:", text);
            res.status(500).json({ error: 'Falha ao processar resposta da IA.', details: text });
        }

    } catch (error) {
        console.error("Server Error:", error);
        res.status(500).json({ error: 'Erro interno do servidor: ' + error.message });
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`\n🚀 Servidor rodando em http://localhost:${PORT}`);
    console.log(`📂 Frontend acessível em http://localhost:${PORT}/index.html`);
});
