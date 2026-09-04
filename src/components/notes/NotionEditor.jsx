import React, { useState } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { FileText, Plus, Trash2, CheckSquare, Sparkles, BookOpen, Bold, Italic, List, Code } from 'lucide-react';

const INITIAL_DOCS = [
  {
    id: 'doc-1',
    title: '🌿 Deep Focus Journal & Goals',
    content: `# Daily Sanctuary Journal

> "In the quiet depth of the woods, clarity emerges naturally."

### 🎯 Primary Objectives
- [x] Set up ambient 3D workstation & soundscape
- [ ] Complete architecture refactor for project core
- [ ] Review sprint goals and outline deliverables

### 💡 Ideas & Creative Notes
1. Connect lo-fi soundscapes with deep work sessions.
2. Maintain focus blocks of 25m intervals with zero distractions.
3. Cultivate mindful pause intervals between deep work blocks.

\`\`\`javascript
// Wisdom of flow
const focus = (distractions) => distractions.filter(d => false);
\`\`\`
`
  },
  {
    id: 'doc-2',
    title: '✨ Project Ideas & Scratchpad',
    content: `# Quick Scratchpad

- Test new vector gradient schemes
- Explore generative ambient sound scales
- Add customizable hotkeys for zen mode
`
  }
];

export default function NotionEditor({ accentColor = '#34d399' }) {
  const [docs, setDocs] = useLocalStorage('aetheria_notion_docs', INITIAL_DOCS);
  const [activeDocId, setActiveDocId] = useState(docs[0]?.id || 'doc-1');

  const currentDoc = docs.find(d => d.id === activeDocId) || docs[0];

  const updateContent = (newText) => {
    setDocs(prev => prev.map(d => d.id === activeDocId ? { ...d, content: newText } : d));
  };

  const updateTitle = (newTitle) => {
    setDocs(prev => prev.map(d => d.id === activeDocId ? { ...d, title: newTitle } : d));
  };

  const createNewDoc = () => {
    const newDoc = {
      id: `doc-${Date.now()}`,
      title: 'Untitled Note',
      content: '# New Page\n\nStart typing thoughts, tasks, or markdown...'
    };
    setDocs(prev => [...prev, newDoc]);
    setActiveDocId(newDoc.id);
  };

  const deleteDoc = (id, e) => {
    e.stopPropagation();
    if (docs.length <= 1) return;
    const remaining = docs.filter(d => d.id !== id);
    setDocs(remaining);
    if (activeDocId === id) {
      setActiveDocId(remaining[0].id);
    }
  };

  const insertMarkdown = (prefix, suffix = '') => {
    const textarea = document.getElementById('notion-textarea');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end);
    const replacement = `${prefix}${selected}${suffix}`;
    const newContent = text.substring(0, start) + replacement + text.substring(end);
    updateContent(newContent);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, end + prefix.length);
    }, 10);
  };

  const words = (currentDoc?.content || '').trim().split(/\s+/).filter(Boolean).length;
  const chars = (currentDoc?.content || '').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '10px' }}>
      {/* Doc Tabs Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto', paddingBottom: '4px', borderBottom: '1px solid var(--glass-border)' }}>
        {docs.map(doc => {
          const isActive = doc.id === activeDocId;
          return (
            <div
              key={doc.id}
              onClick={() => setActiveDocId(doc.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                background: isActive ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                border: isActive ? `1px solid ${accentColor}` : '1px solid transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                fontSize: '12px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'var(--transition-fast)'
              }}
            >
              <FileText size={12} style={{ color: isActive ? accentColor : 'var(--text-muted)' }} />
              <span style={{ maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {doc.title || 'Untitled'}
              </span>
              {docs.length > 1 && (
                <button
                  onClick={(e) => deleteDoc(doc.id, e)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', marginLeft: '2px' }}
                >
                  <Trash2 size={11} />
                </button>
              )}
            </div>
          );
        })}

        <button 
          onClick={createNewDoc}
          className="btn-icon"
          style={{ width: '26px', height: '26px', minWidth: '26px' }}
          title="New Note Page"
        >
          <Plus size={13} />
        </button>
      </div>

      {/* Title & Formatting Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <input 
          type="text"
          value={currentDoc?.title || ''}
          onChange={e => updateTitle(e.target.value)}
          className="input-glass"
          style={{ 
            fontSize: '14px', 
            fontWeight: 700, 
            padding: '6px 10px', 
            background: 'transparent',
            border: 'none',
            borderBottom: '1px solid var(--glass-border)',
            borderRadius: 0
          }}
          placeholder="Note Title..."
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button onClick={() => insertMarkdown('**', '**')} className="btn-icon" style={{ width: '26px', height: '26px' }} title="Bold">
            <Bold size={12} />
          </button>
          <button onClick={() => insertMarkdown('*', '*')} className="btn-icon" style={{ width: '26px', height: '26px' }} title="Italic">
            <Italic size={12} />
          </button>
          <button onClick={() => insertMarkdown('- [ ] ')} className="btn-icon" style={{ width: '26px', height: '26px' }} title="Checklist Task">
            <CheckSquare size={12} />
          </button>
          <button onClick={() => insertMarkdown('```\n', '\n```')} className="btn-icon" style={{ width: '26px', height: '26px' }} title="Code Block">
            <Code size={12} />
          </button>
        </div>
      </div>

      {/* Editor Content Textarea */}
      <textarea
        id="notion-textarea"
        value={currentDoc?.content || ''}
        onChange={e => updateContent(e.target.value)}
        placeholder="Start writing in markdown..."
        style={{
          flex: 1,
          minHeight: '260px',
          background: 'rgba(15, 23, 42, 0.4)',
          border: '1px solid var(--glass-border)',
          borderRadius: 'var(--radius-md)',
          padding: '14px',
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-mono)',
          fontSize: '13px',
          lineHeight: '1.6',
          resize: 'none',
          outline: 'none',
          transition: 'border-color 0.2s ease'
        }}
      />

      {/* Word & Character Count Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
        <span>Markdown auto-saved</span>
        <span>{words} words • {chars} characters</span>
      </div>
    </div>
  );
}
