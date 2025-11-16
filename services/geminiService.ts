import { GoogleGenAI } from "@google/genai";

// --- An toàn API Key ---
// Hàm này lấy API key một cách an toàn mà không cần hardcode vào mã nguồn.
// 1. Ưu tiên lấy từ biến môi trường (dành cho môi trường phát triển).
// 2. Nếu không có, thử lấy từ localStorage của trình duyệt.
// 3. Nếu vẫn không có, nhắc người dùng nhập key và lưu vào localStorage cho các lần sau.
function getApiKey(): string {
    const keyFromEnv = process.env.API_KEY;
    if (keyFromEnv) {
        return keyFromEnv;
    }

    let keyFromStorage = localStorage.getItem('gemini_api_key');
    if (keyFromStorage) {
        return keyFromStorage;
    }

    const keyFromPrompt = prompt(
        "Vui lòng nhập Google Gemini API Key của bạn. " +
        "Key sẽ được lưu trữ an toàn trong trình duyệt của bạn cho những lần truy cập sau."
    );

    if (keyFromPrompt) {
        localStorage.setItem('gemini_api_key', keyFromPrompt);
        return keyFromPrompt;
    }
    
    // Ném lỗi nếu người dùng không cung cấp key, vì ứng dụng không thể hoạt động.
    throw new Error("API Key là bắt buộc để ứng dụng hoạt động.");
}


const apiKey = getApiKey();
const ai = new GoogleGenAI({ apiKey });

// --- Vector Store Implementation ---

interface VectorRecord {
    content: string;
    embedding: number[];
    source: string; // Add source filename
}

let store: VectorRecord[] = [];

/**
 * Clears the in-memory vector store.
 */
export const clearStore = (): void => {
    store = [];
};

/**
 * Adds a document and its embedding to the store.
 * @param doc The document record to add.
 */
const addDocumentToStore = (doc: VectorRecord): void => {
    store.push(doc);
};

/**
 * Calculates the cosine similarity between two vectors.
 * @param vecA The first vector.
 * @param vecB The second vector.
 * @returns The cosine similarity score.
 */
const cosineSimilarity = (vecA: number[], vecB: number[]): number => {
    let dotProduct = 0.0;
    let normA = 0.0;
    let normB = 0.0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) {
        return 0;
    }
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};

/**
 * Searches the vector store for the most similar document chunks.
 * @param queryEmbedding The embedding of the user's query.
 * @param topK The number of top results to return.
 * @returns An array of the most relevant document records (including source).
 */
export const searchStore = (queryEmbedding: number[], topK: number = 3): VectorRecord[] => {
    if (store.length === 0) return [];

    const similarities = store.map(record => ({
        ...record,
        similarity: cosineSimilarity(queryEmbedding, record.embedding)
    }));

    similarities.sort((a, b) => b.similarity - a.similarity);

    return similarities.slice(0, topK);
};

// --- Gemini API Functions ---

/**
 * Generates an embedding for a given text using a specific model.
 * @param text The text to embed.
 * @returns A promise that resolves to an array of numbers representing the embedding.
 */
export const embedContent = async (text: string): Promise<number[]> => {
    const model = 'text-embedding-004';
    try {
        // FIX: The API expects the content to be wrapped in a Part object.
        const response = await ai.models.embedContent({
            model: model,
            content: { parts: [{ text }] },
        });
        return response.embedding.values;
    } catch(error) {
        console.error("Embedding API call failed:", error);
        const originalMessage = error instanceof Error ? error.message : String(error);
        throw new Error(`Không thể tạo embedding cho văn bản. Vui lòng kiểm tra API key và kết nối. Lỗi gốc: ${originalMessage}`);
    }
};

/**
 * Builds the vector store by embedding each chunk of text.
 * @param chunksWithSource An array of objects containing text chunks and their source file.
 * @param onProgress A callback to report progress.
 */
export const buildVectorStore = async (
    chunksWithSource: { content: string, source: string }[],
    onProgress: (progress: number) => void
): Promise<void> => {
    clearStore();
    let processedCount = 0;
    for (const { content, source } of chunksWithSource) {
        const embedding = await embedContent(content);
        addDocumentToStore({ content, source, embedding });
        processedCount++;
        onProgress((processedCount / chunksWithSource.length) * 100);
    }
};


/**
 * Queries the generative model to get an answer based on provided context and a question.
 * @param contextChunks The relevant information records retrieved from the vector store.
 * @param question The user's original question.
 * @returns A promise that resolves to the chatbot's response.
 */
export const query = async (contextChunks: VectorRecord[], question: string): Promise<string> => {
    const model = 'gemini-2.5-flash';

    const contextForPrompt = contextChunks.map((chunk, index) => 
        `Trích đoạn ${index + 1} từ tệp "${chunk.source}":\n${chunk.content}`
    ).join('\n\n---\n\n');

    const prompt = `Bạn là một Trợ lý AI chuyên phân tích tài liệu. Nhiệm vụ của bạn là trả lời các câu hỏi của người dùng một cách chính xác, DỰA *CHỈ* VÀO NỘI DUNG của các trích đoạn tài liệu được cung cấp dưới đây.

QUY TẮC QUAN TRỌNG:
1.  **GIỚI HẠN KIẾN THỨC:** Chỉ sử dụng thông tin từ mục "NỘI DUNG TÀI LIỆU THAM KHẢO". Không được bịa đặt, suy diễn, hoặc lấy thông tin từ bất kỳ nguồn nào khác bên ngoài.
2.  **BẮT BUỘC TRÍCH DẪN NGUỒN:** Sau mỗi phần thông tin bạn lấy từ tài liệu, bạn PHẢI trích dẫn nguồn bằng cách sử dụng định dạng [Nguồn: tên tệp]. Ví dụ: "Paracetamol được dùng để hạ sốt [Nguồn: paracetamol.txt]." Nếu một câu trả lời tổng hợp từ nhiều nguồn, hãy liệt kê tất cả các nguồn đó.
3.  **KHÔNG TÌM THẤY CÂU TRẢ LỜI:** Nếu câu trả lời không có trong tài liệu, hãy trả lời một cách lịch sự rằng: "Tôi không thể tìm thấy thông tin bạn yêu cầu trong tài liệu đã được cung cấp."

--- NỘI DUNG TÀI LIỆU THAM KHẢO ---
${contextForPrompt}
--- KẾT THÚC NỘI DUNG TÀI LIỆU THAM KHẢO ---

Câu hỏi của người dùng: "${question}"

Câu trả lời của bạn:`;
    
    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error("Gemini API call failed:", error);
        if (error instanceof Error) {
            if (error.message.includes('API key not valid')) {
                throw new Error("Khóa API không hợp lệ. Vui lòng kiểm tra lại cấu hình.");
            }
        }
        throw new Error("Không thể nhận phản hồi từ AI. Vui lòng thử lại sau.");
    }
};