import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { Send, Bot, User, Globe } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatbotPage = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [language, setLanguage] = useState("en");
  const messagesEndRef = useRef(null);

  const languages = [
    { code: "en", name: "English", flag: "🇬🇧" },
    { code: "es", name: "Español", flag: "🇪🇸" },
    { code: "hi", name: "हिंदी", flag: "🇮🇳" },
    { code: "fr", name: "Français", flag: "🇫🇷" },
    { code: "pt", name: "Português", flag: "🇵🇹" },
    { code: "ar", name: "العربية", flag: "🇸🇦" },
    { code: "zh", name: "中文", flag: "🇨🇳" }
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Add welcome message
    setMessages([{
      type: "ai",
      content: "Hello! I'm your Farm Assists AI assistant. I can help you with crop recommendations, growing conditions, pest management, and farming advice. Ask me anything!",
      timestamp: new Date().toISOString()
    }]);
  }, []);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || loading) return;

    const userMessage = {
      type: "user",
      content: inputMessage,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setLoading(true);

    try {
      const response = await axios.post(`${API}/chat`, {
        message: inputMessage,
        language: language,
        session_id: sessionId
      });

      if (!sessionId) {
        setSessionId(response.data.session_id);
      }

      const aiMessage = {
        type: "ai",
        content: response.data.response,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      console.error("Chat error:", err);
      const errorMessage = {
        type: "ai",
        content: "Sorry, I encountered an error. Please try again.",
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" data-testid="chatbot-page">
      <div className="page-header">
        <h1 className="page-title" data-testid="page-title">AI Farm Assistant</h1>
        <p className="page-subtitle">Multilingual chatbot for all your farming questions</p>
      </div>

      <div className="card" style={{ height: 'calc(100vh - 280px)', display: 'flex', flexDirection: 'column' }}>
        {/* Language Selector */}
        <div style={{ 
          padding: '1rem', 
          borderBottom: '2px solid rgba(34, 197, 94, 0.1)',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem'
        }}>
          <Globe size={20} style={{ color: '#16a34a' }} />
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            data-testid="language-selector"
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              border: '2px solid rgba(34, 197, 94, 0.2)',
              fontSize: '0.95rem',
              fontFamily: 'Inter, sans-serif',
              outline: 'none',
              cursor: 'pointer',
              background: 'white'
            }}
          >
            {languages.map(lang => (
              <option key={lang.code} value={lang.code}>
                {lang.flag} {lang.name}
              </option>
            ))}
          </select>
        </div>

        {/* Messages Area */}
        <div 
          style={{ 
            flex: 1, 
            overflowY: 'auto', 
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}
          data-testid="messages-container"
        >
          {messages.map((msg, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                gap: '1rem',
                alignItems: 'start',
                flexDirection: msg.type === 'user' ? 'row-reverse' : 'row'
              }}
              data-testid={`message-${msg.type}-${index}`}
            >
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: msg.type === 'ai' ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)' : 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {msg.type === 'ai' ? <Bot size={20} color="white" /> : <User size={20} color="white" />}
              </div>
              <div style={{
                maxWidth: '70%',
                padding: '1rem 1.25rem',
                borderRadius: '16px',
                background: msg.type === 'ai' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                border: `2px solid ${msg.type === 'ai' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(59, 130, 246, 0.2)'}`,
                color: '#1e293b',
                lineHeight: '1.6',
                whiteSpace: 'pre-wrap'
              }}>
                {msg.content}
              </div>
            </div>
          ))}
          
          {loading && (
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'start' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Bot size={20} color="white" />
              </div>
              <div style={{
                padding: '1rem 1.25rem',
                borderRadius: '16px',
                background: 'rgba(34, 197, 94, 0.1)',
                border: '2px solid rgba(34, 197, 94, 0.2)'
              }}>
                <div className="spinner" style={{ width: '20px', height: '20px', margin: 0 }}></div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <form 
          onSubmit={handleSendMessage}
          style={{ 
            padding: '1.5rem', 
            borderTop: '2px solid rgba(34, 197, 94, 0.1)',
            display: 'flex',
            gap: '1rem'
          }}
        >
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Ask me about crops, growing conditions, pest management..."
            disabled={loading}
            data-testid="chat-input"
            style={{
              flex: 1,
              padding: '0.875rem 1.25rem',
              borderRadius: '12px',
              border: '2px solid rgba(34, 197, 94, 0.2)',
              fontSize: '1rem',
              fontFamily: 'Inter, sans-serif',
              outline: 'none',
              transition: 'border-color 0.3s'
            }}
          />
          <button
            type="submit"
            disabled={loading || !inputMessage.trim()}
            className="btn btn-primary"
            data-testid="send-message-btn"
            style={{ minWidth: '120px' }}
          >
            <Send size={18} />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatbotPage;
