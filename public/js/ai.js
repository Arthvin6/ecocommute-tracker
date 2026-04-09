// AI Chat Toggle Logic
let isChatOpen = true;

function toggleChat() {
    const chatBody = document.getElementById('chatBody');
    const chatFooter = document.getElementById('chatFooter');
    const chatIcon = document.getElementById('chatToggleIcon');

    if (isChatOpen) {
        chatBody.style.display = 'none';
        chatFooter.style.display = 'none';
        chatIcon.classList.remove('fa-chevron-down');
        chatIcon.classList.add('fa-chevron-up');
    } else {
        chatBody.style.display = 'flex';
        chatFooter.style.display = 'flex';
        chatIcon.classList.remove('fa-chevron-up');
        chatIcon.classList.add('fa-chevron-down');
    }
    isChatOpen = !isChatOpen;
}

// AI Chat Interaction Logic
async function sendChatMessage() {
    const inputField = document.getElementById('chatInput');
    const prompt = inputField.value.trim();
    if (!prompt) return;

    appendMessage(prompt, 'user');
    inputField.value = '';

    // Show loading 
    const loadingId = appendMessage('<i class="fa-solid fa-spinner fa-spin"></i> Thinking...', 'ai', true);

    try {
        const response = await fetch('/api/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                prompt,
                weatherContext: window.currentWeatherContext || "Unknown" 
            })
        });
        const data = await response.json();
        
        // Remove loading and append real generated text parsed as markdown
        document.getElementById(loadingId).remove();
        if (data.error) {
            appendMessage(`Error: ${data.error}`, 'ai');
        } else {
            // Using marked.js which we added to dashboard.html to format it nicely
            const formattedHTML = marked.parse(data.response);
            appendMessage(formattedHTML, 'ai', false, true);
        }
    } catch (err) {
        console.error(err);
        document.getElementById(loadingId).remove();
        appendMessage('Connection error. Is the AI server running?', 'ai');
    }
}

function handleChatEnter(event) {
    if (event.key === 'Enter') {
        sendChatMessage();
    }
}

// Helper to append message bubble to UI
function appendMessage(content, sender, isLoading = false, isHTML = false) {
    const chatBody = document.getElementById('chatBody');
    const msgDiv = document.createElement('div');
    const id = 'msg-' + Date.now();
    msgDiv.id = id;

    if (sender === 'user') {
        msgDiv.style = "background: rgba(59, 130, 246, 0.2); align-self: flex-end; padding: 0.75rem 1rem; border-radius: 12px; border-bottom-right-radius: 0; max-width: 85%; font-size: 0.9rem; color: #f8fafc;";
    } else {
        msgDiv.style = "background: rgba(16, 185, 129, 0.2); align-self: flex-start; padding: 0.75rem 1rem; border-radius: 12px; border-bottom-left-radius: 0; max-width: 85%; font-size: 0.9rem; color: #f8fafc;";
    }

    if (isLoading) {
        msgDiv.style.opacity = '0.7';
    }

    if (isHTML) {
        msgDiv.innerHTML = content;
        // Fix up nested lists spacing if marked generated any
        const paragraphs = msgDiv.querySelectorAll('p');
        paragraphs.forEach(p => p.style.margin = '0 0 0.5rem 0');
    } else {
        msgDiv.innerHTML = content;
    }

    chatBody.appendChild(msgDiv);
    chatBody.scrollTop = chatBody.scrollHeight;
    return id;
}

// AI Insights Logic
async function generateInsights() {
    const box = document.getElementById('aiInsightsBox');
    const content = document.getElementById('aiInsightsContent');
    
    box.style.display = 'block';
    // Smooth scroll down
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    content.innerHTML = '<div style="display:flex; gap: 0.5rem; align-items:center;"><i class="fa-solid fa-spinner fa-spin"></i> Analyzing your commutes with Gemini AI...</div>';

    try {
        const weatherParam = encodeURIComponent(window.currentWeatherContext || "Unknown");
        const response = await fetch(`/api/ai/insights?weather=${weatherParam}`);
        const data = await response.json();
        
        if (data.error) {
            content.innerHTML = `<span style="color: #ef4444;">Error: ${data.error}</span>`;
        } else {
            // Apply markdown formatting
            content.innerHTML = marked.parse(data.insights);
            
            // Add slight style overrides for nice ul/li spacing within the box
            const listItems = content.querySelectorAll('li');
            listItems.forEach(li => {
                li.style.marginBottom = '0.75rem';
                li.style.position = 'relative';
            });
            const unorderLists = content.querySelectorAll('ul');
            unorderLists.forEach(ul => {
               ul.style.paddingLeft = '1.5rem'; 
            });
        }
    } catch (err) {
        console.error(err);
        content.innerHTML = '<span style="color: #ef4444;">Connection error. Failed to generate insights.</span>';
    }
}
