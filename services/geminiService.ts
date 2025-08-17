import { GoogleGenAI, Type } from "@google/genai";
import { BlogPost } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        title: {
            type: Type.STRING,
            description: "A compelling and SEO-friendly title for the blog post."
        },
        content: {
            type: Type.STRING,
            description: "The full content of the blog post, formatted as a single valid HTML string. Use tags like <p>, <h2>, <h3>, <ul>, <li>, and <strong> for structure."
        }
    },
    required: ["title", "content"]
};

const generateBlogImage = async (prompt: string): Promise<string> => {
    try {
        const response = await ai.models.generateImages({
            model: 'imagen-3.0-generate-002',
            prompt: prompt,
            config: {
              numberOfImages: 1,
              outputMimeType: 'image/jpeg',
              aspectRatio: '16:9',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            return response.generatedImages[0].image.imageBytes;
        } else {
            throw new Error("No image was generated.");
        }
    } catch (error) {
        console.error("Error generating blog image:", error);
        throw new Error("Failed to generate image from Gemini API.");
    }
};

export const generateBlogPost = async (topic: string, imagePrompt?: string): Promise<BlogPost> => {
    try {
        const prompt = `Generate a blog post about the following topic: "${topic}". The content should be engaging and well-structured, suitable for a blog. The content MUST be formatted as valid HTML, using tags like <p>, <h2>, <h3>, <ul>, <li>, and <strong> for structure and emphasis.`;

        const contentPromise = ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
                temperature: 0.7,
                topP: 0.95,
            },
        });

        const imagePromise = imagePrompt ? generateBlogImage(imagePrompt) : Promise.resolve(undefined);

        const [contentResponse, imageBase64] = await Promise.all([contentPromise, imagePromise]);
        
        const jsonText = contentResponse.text.trim();
        const blogPost: BlogPost = JSON.parse(jsonText);

        if (imageBase64) {
            blogPost.featuredImage = imageBase64;
        }
        
        return blogPost;
    } catch (error) {
        console.error("Error generating blog post:", error);
        throw new Error("Failed to generate content from Gemini API. Check console for details.");
    }
};