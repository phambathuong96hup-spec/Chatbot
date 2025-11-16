import React, { useState, useCallback, useEffect } from 'react';
import ChatWindow from './components/ChatWindow';
import { ChatMessage } from './types';
import { query, buildVectorStore, embedContent, searchStore } from './services/geminiService';
import { GithubIcon, SpinnerIcon } from './components/icons';
import { parseFileFromPath } from './services/fileParser';

// Helper function to chunk text into smaller pieces (e.g., by paragraphs)
const chunkTextByParagraphs = (text: string): string[] => {
    if (!text) return [];
    // Split by one or more newlines, which covers paragraphs and lists.
    // Filter out any empty strings that result from multiple newlines together.
    return text.split(/\n\s*\n/).filter(chunk => chunk.trim().length > 0);
};

const App: React.FC = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
    const [isKnowledgeLoading, setIsKnowledgeLoading] = useState<boolean>(true);
    const [loadingMessage, setLoadingMessage] = useState<string>('Đang nạp cơ sở kiến thức...');
    const [error, setError] = useState<string | null>(null);
    const [isChatReady, setIsChatReady] = useState<boolean>(false);

    // List of files that make up the chatbot's knowledge base.
    // To add more knowledge, add files to the project and list their paths here.
    const KNOWLEDGE_FILES = [
        '/paracetamol.txt',
        '/ibuprofen.txt',
    ];

    useEffect(() => {
        const loadKnowledgeBase = async () => {
            setIsKnowledgeLoading(true);
            setError(null);
            setMessages([]);

            try {
                setLoadingMessage('Đang tải và phân tích tài liệu...');
                
                const chunksWithSource: { content: string, source: string }[] = [];

                for (const path of KNOWLEDGE_FILES) {
                    const content = await parseFileFromPath(path);
                    const chunks = chunkTextByParagraphs(content);
                    const sourceName = path.split('/').pop() || path; // Extract filename
                    chunks.forEach(chunk => {
                        chunksWithSource.push({ content: chunk, source: sourceName });
                    });
                }
                
                if (chunksWithSource.length === 0) {
                    throw new Error("Không có nội dung nào được tìm thấy trong các tệp kiến thức.");
                }

                await buildVectorStore(chunksWithSource, (progress) => {
                     setLoadingMessage(`Đang vector hóa dữ liệu... (${progress.toFixed(0)}%)`);
                });
                
                setIsChatReady(true);
                setMessages([{ 
                    role: 'model', 
                    text: 'Chào bạn! Cơ sở kiến thức vector đã được nạp. Tôi có thể giúp gì cho bạn?' 
                }]);

            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Lỗi không xác định';
                setError(`Không thể nạp cơ sở kiến thức: ${errorMessage}`);
                setMessages([{ role: 'model', text: `Đã xảy ra lỗi nghiêm trọng khi nạp dữ liệu nền: ${errorMessage}` }]);
            } finally {
                setIsKnowledgeLoading(false);
            }
        };

        loadKnowledgeBase();
    }, []);

    const handleSendMessage = useCallback(async (userMessage: string) => {
        if (!isChatReady) {
            setError("Cơ sở kiến thức vector chưa sẵn sàng.");
            return;
        }

        const newMessages: ChatMessage[] = [...messages, { role: 'user', text: userMessage }];
        setMessages(newMessages);
        setIsChatLoading(true);
        setError(null);

        try {
            // 1. Embed the user's question
            const queryEmbedding = await embedContent(userMessage);
            
            // 2. Search for relevant context in the vector store
            const contextChunks = searchStore(queryEmbedding, 3); // Returns chunks with source info
            
            // 3. Query the model with the retrieved context
            const botResponse = await query(contextChunks, userMessage);
            setMessages([...newMessages, { role: 'model', text: botResponse }]);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Đã xảy ra lỗi không xác định.';
            setError(`Lỗi khi gọi API: ${errorMessage}`);
            setMessages(prev => [...prev, { role: 'model', text: `Rất tiếc, đã có lỗi xảy ra. ${errorMessage}` }])
        } finally {
            setIsChatLoading(false);
        }
    }, [messages, isChatReady]);

    return (
        <div className="flex flex-col h-screen bg-slate-900 text-slate-200 font-sans">
            <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700 p-4 shadow-md flex justify-between items-center z-20 flex-shrink-0">
                <h1 className="text-xl md:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-cyan-400">
                    Trợ lý Y tế AI
                </h1>
                <a href="https://github.com/your-username/your-repo-name" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-white transition-colors" aria-label="View on GitHub">
                    <GithubIcon className="w-6 h-6" />
                </a>
            </header>
            <main className="flex-grow p-4 overflow-hidden flex flex-col items-center">
                {isKnowledgeLoading ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <SpinnerIcon className="w-10 h-10 animate-spin text-cyan-400" />
                        <p className="mt-4 text-lg">{loadingMessage}</p>
                        <p className="text-sm">Quá trình này chỉ mất một lát và chỉ diễn ra một lần.</p>
                    </div>
                ) : (
                    <div className="h-full w-full max-w-4xl mx-auto flex flex-col rounded-lg shadow-2xl bg-slate-800/50 overflow-hidden">
                        <ChatWindow
                            messages={messages}
                            isLoading={isChatLoading}
                            onSendMessage={handleSendMessage}
                            isChatReady={isChatReady}
                        />
                        {error && <div className="p-2 text-center text-sm text-red-400 bg-red-900/50 border-t border-slate-700">{error}</div>}
                    </div>
                )}
            </main>
        </div>
    );
};

export default App;