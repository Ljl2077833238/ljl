const API_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';
const MODEL_ID = 'qwen3.6-plus';

let conversationHistory = [];
let lastResult = '';

const apiKeyInput = document.getElementById('apiKey');
const noteInput = document.getElementById('noteInput');
const submitBtn = document.getElementById('submitBtn');
const clearBtn = document.getElementById('clearBtn');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');
const outputContent = document.getElementById('outputContent');

submitBtn.addEventListener('click', handleSubmit);
clearBtn.addEventListener('click', handleClear);
noteInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
        handleSubmit();
    }
});

async function handleSubmit() {
    const apiKey = apiKeyInput.value.trim();
    const inputText = noteInput.value.trim();

    if (!apiKey) {
        showError('请输入 API Key');
        return;
    }

    if (!inputText) {
        showError('请输入笔记内容');
        return;
    }

    hideError();
    showLoading(true);
    submitBtn.disabled = true;

    try {
        let prompt = inputText;
        
        if (conversationHistory.length > 0 && lastResult) {
            prompt = `基于以下内容进行修改：\n\n${lastResult}\n\n修改要求：${inputText}`;
        } else {
            prompt = `请帮我整理以下学习笔记，使其更加清晰、有条理：\n\n${inputText}`;
        }

        const messages = [
            {
                role: 'system',
                content: '你是一个学习笔记整理助手，擅长将杂乱的笔记整理成清晰、有条理的内容。'
            }
        ];

        messages.push(...conversationHistory);
        messages.push({ role: 'user', content: prompt });

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: MODEL_ID,
                messages: messages,
                temperature: 0.7,
                max_tokens: 4096
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            throw new Error(errorData?.error?.message || `HTTP 错误: ${response.status}`);
        }

        const data = await response.json();
        const result = data.choices?.[0]?.message?.content || '整理完成，但未返回内容';

        conversationHistory.push(
            { role: 'user', content: prompt },
            { role: 'assistant', content: result }
        );

        lastResult = result;
        outputContent.textContent = result;

        noteInput.value = '';
        
    } catch (error) {
        showError(`错误：${error.message}`);
    } finally {
        showLoading(false);
        submitBtn.disabled = false;
    }
}

function handleClear() {
    noteInput.value = '';
    outputContent.textContent = '';
    conversationHistory = [];
    lastResult = '';
    hideError();
}

function showLoading(show) {
    loading.classList.toggle('show', show);
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
}

function hideError() {
    errorMessage.classList.remove('show');
    errorMessage.textContent = '';
}