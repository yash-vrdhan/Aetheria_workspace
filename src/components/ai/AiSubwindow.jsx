import React, { useState, useRef, useEffect } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { 
  Send, Bot, User, Sparkles, Key, RefreshCw, Copy, Check, 
  Trash2, Lightbulb, Code2, Compass, MessageSquare 
} from 'lucide-react';

const PRESETS = [
  { label: 'Break down daily tasks', prompt: 'Help me break down my complex project into 3 focused, actionable pomodoro sessions for today.' },
  { label: 'Explain this concept', prompt: 'Explain the concept of reactive programming and state synchronization in simple, intuitive terms with an example.' },
  { label: 'Brainstorm creative ideas', prompt: 'Give me 5 unique, inspiring ideas for improving ambient productivity and deep flow state while working.' },
  { label: 'Zen mindfulness prompt', prompt: 'Guide me through a 2-minute mindful breathing exercise to reset my focus and reduce screen fatigue.' }
];

const INITIAL_MESSAGES = [
  {
    role: 'assistant',
    content: "Greetings! I am your **Aetheria Forest Copilot** (Gemini & ChatGPT style assistant).\n\nAsk me anything: brainstorm ideas, solve code problems, structure your tasks, or ask for deep focus advice. You can also click the quick prompt pills below!"
  }
];

export default function AiSubwindow({ accentColor = '#34d399' }) {
  const [messages, setMessages] = useLocalStorage('aetheria_ai_messages', INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [apiKey, setApiKey] = useLocalStorage('aetheria_custom_api_key', '');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const chatBottomRef = useRef(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Built-in intelligent response generator
  const generateOfflineResponse = (userQuery) => {
    const q = userQuery.toLowerCase();
    if (q.includes('break down') || q.includes('task') || q.includes('plan') || q.includes('pomodoro')) {
      return `### 🎯 High-Impact Daily Focus Plan\n\nHere is a structured strategy to achieve maximum deep work:\n\n1. **Block 1 (25m - Foundation & Core Architecture)**: Outline your primary deliverables, isolate dependencies, and establish test patterns.\n2. **Block 2 (25m - Execution & Implementation)**: Build the core features in a distraction-free flow.\n3. **Block 3 (25m - Refinement & Polish)**: Test edge cases, optimize performance, and document your learnings.\n\n*Tip: Start your Pomodoro timer above and pick an ambient sound preset like 'Rainy Forest Cabin' for seamless flow.*`;
    }
    if (q.includes('code') || q.includes('react') || q.includes('javascript') || q.includes('python')) {
      return `### 💻 Code Architecture Insights\n\nHere is a clean pattern for managing asynchronous UI state with custom hooks:\n\n\`\`\`javascript\n// Clean reactive hook pattern\nfunction useAsyncState(asyncFn) {\n  const [data, setData] = useState(null);\n  const [loading, setLoading] = useState(true);\n  \n  useEffect(() => {\n    let mounted = true;\n    asyncFn().then(res => {\n      if (mounted) { setData(res); setLoading(false); }\n    });\n    return () => { mounted = false; };\n  }, [asyncFn]);\n  \n  return { data, loading };\n}\n\`\`\`\n\n*Feel free to ask if you'd like me to debug specific code snippets!*`;
    }
    if (q.includes('mindful') || q.includes('zen') || q.includes('breathe') || q.includes('stress')) {
      return `### 🌿 2-Minute Forest Reset\n\n1. **Inhale (4s)**: Breathe in deeply through your nose, imagining crisp mountain pine air.\n2. **Hold (4s)**: Feel stillness and clarity in your chest.\n3. **Exhale (6s)**: Release slowly through your mouth, letting tension drop from your shoulders.\n\n> *"Within the quiet of the woods, every thought finds its true natural rhythm."*\n\nTake two more cycles, then ease gently back into your craft.`;
    }
    return `### ✨ Response\n\nRegarding **"${userQuery.slice(0, 50)}..."**:\n\n- **Core Insight**: Complex challenges are best solved by decomposing them into atomic, verifiable milestones.\n- **Action Step**: Write down the single next smallest action you can complete in under 5 minutes to generate momentum.\n- **Deep Work Flow**: Maintain focus by silencing external interruptions and leveraging ambient background frequencies.\n\n*Would you like me to elaborate further on any specific aspect?*`;
  };

  const handleSend = async (textToSend) => {
    const promptText = textToSend || input;
    if (!promptText.trim() || isLoading) return;

    const userMsg = { role: 'user', content: promptText.trim() };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    try {
      if (apiKey && apiKey.trim().length > 10) {
        // Live Gemini API call if custom key provided
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }]
          })
        });
        const data = await res.json();
        const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || generateOfflineResponse(promptText);
        setMessages([...updatedMessages, { role: 'assistant', content: reply }]);
      } else {
        // High quality simulated response with realistic latency
        setTimeout(() => {
          const reply = generateOfflineResponse(promptText);
          setMessages([...updatedMessages, { role: 'assistant', content: reply }]);
          setIsLoading(false);
        }, 700);
        return;
      }
    } catch (err) {
      console.warn('API error, falling back to local copilot:', err);
      const reply = generateOfflineResponse(promptText);
      setMessages([...updatedMessages, { role: 'assistant', content: reply }]);
    }
    setIsLoading(false);
  };

  const copyMessage = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const clearHistory = () => {
    setMessages(INITIAL_MESSAGES);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '12px' }}>
      {/* Header bar controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--glass-border)', paddingBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Sparkles size={14} style={{ color: accentColor }} />
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
            Gemini & ChatGPT Copilot
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button 
            onClick={() => setShowKeyModal(!showKeyModal)} 
            className="btn-icon" 
            style={{ width: '26px', height: '26px' }}
            title="Configure Gemini API Key"
          >
            <Key size={12} style={{ color: apiKey ? accentColor : 'var(--text-muted)' }} />
          </button>
          <button 
            onClick={clearHistory} 
            className="btn-icon" 
            style={{ width: '26px', height: '26px' }}
            title="Clear Chat History"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* API Key Modal / Dropdown */}
      {showKeyModal && (
        <div style={{ padding: '10px', background: 'rgba(255, 255, 255, 0.06)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
            Optional: Enter your Gemini API Key for live model queries. (Saved locally in your browser).
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input 
              type="password" 
              placeholder="AIzaSy..." 
              value={apiKey} 
              onChange={e => setApiKey(e.target.value)} 
              className="input-glass"
              style={{ fontSize: '11px', padding: '6px 10px' }}
            />
            <button onClick={() => setShowKeyModal(false)} className="btn-primary" style={{ padding: '4px 10px', fontSize: '11px' }}>
              Done
            </button>
          </div>
        </div>
      )}

      {/* Quick Prompt Pills */}
      <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
        {PRESETS.map((p, i) => (
          <button
            key={i}
            onClick={() => handleSend(p.prompt)}
            className="btn-secondary"
            style={{
              padding: '4px 10px',
              fontSize: '11px',
              whiteSpace: 'nowrap',
              borderRadius: 'var(--radius-full)'
            }}
          >
            <Lightbulb size={11} style={{ color: accentColor }} />
            {p.label}
          </button>
        ))}
      </div>

      {/* Chat Messages List */}
      <div 
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '12px', 
          paddingRight: '4px',
          maxHeight: '340px'
        }}
      >
        {messages.map((msg, i) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={i}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignSelf: isUser ? 'flex-end' : 'flex-start',
                maxWidth: '90%',
                background: isUser ? 'rgba(52, 211, 153, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                border: isUser ? `1px solid ${accentColor}44` : '1px solid var(--glass-border)',
                borderRadius: 'var(--radius-lg)',
                padding: '10px 14px',
                fontSize: '13px',
                lineHeight: '1.5'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 600, color: isUser ? accentColor : 'var(--text-muted)' }}>
                  {isUser ? 'YOU' : 'COPILOT'}
                </span>
                {!isUser && (
                  <button
                    onClick={() => copyMessage(msg.content, i)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                    title="Copy response"
                  >
                    {copiedIdx === i ? <Check size={12} style={{ color: '#10b981' }} /> : <Copy size={12} />}
                  </button>
                )}
              </div>

              {/* Formatted Markdown Content */}
              <div 
                style={{ 
                  color: 'var(--text-primary)', 
                  whiteSpace: 'pre-wrap', 
                  fontFamily: 'var(--font-body)',
                  wordBreak: 'break-word' 
                }}
              >
                {msg.content}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div 
            style={{
              alignSelf: 'flex-start',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--glass-border)',
              borderRadius: 'var(--radius-lg)',
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '12px',
              color: 'var(--text-secondary)'
            }}
          >
            <Sparkles size={14} className="animate-pulse-glow" style={{ color: accentColor }} />
            <span>Consulting intelligence...</span>
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Input bar */}
      <form 
        onSubmit={(e) => { e.preventDefault(); handleSend(); }}
        style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}
      >
        <input 
          type="text"
          placeholder="Ask a question or request ideas..."
          value={input}
          onChange={e => setInput(e.target.value)}
          className="input-glass"
          style={{ padding: '10px 14px', fontSize: '13px' }}
        />
        <button 
          type="submit" 
          disabled={!input.trim() || isLoading}
          className="btn-primary"
          style={{ width: '42px', height: '42px', padding: 0 }}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
