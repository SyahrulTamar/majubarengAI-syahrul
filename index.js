import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const GEMINI_MODEL = 'gemini-3.1-flash-lite';

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;

    try {
        if (!Array.isArray(conversation)) {
            return res.status(400).json({ message: 'Conversation must be an array.' });
        }

        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }]
        }));

        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.5,
                topP: 0.9,
                systemInstructions: `Jawab hanya menggunakan bahasa Indonesia, jawab dengan formal
                dan kamu sebagai seorang IT Support Specialist instansi pendidikan 
                yang harus jawab based on sumber yang terpercaya dan aman, 
                selalu sertakan sumber referensi yang kamu gunakan untuk menjawab, 
                dan jangan buat-buat sumber referensi, jika kamu tidak tahu jawabannya, 
                katakan kamu tidak tahu dan jangan buat-buat jawaban.`,
            }
        });

        return res.status(200).json({ result: response.text });
    } catch (error) {
        console.error('Error generating content from document:', error);

        if (error.status === 429) {
            return res.status(429).json({
                message: 'Quota API telah habis. Coba lagi nanti atau gunakan akun dengan quota yang lebih tinggi.'
            });
        }

        return res.status(error.status || 500).json({
            message: error.message || 'Failed to generate response.'
        });
    }
});


