// Universal Provider Layer Execution
async function fetchAIResponse({ provider, model, apiKey, temperature, systemPrompt, context, constraints, userMessage, signal }) {
  let fullPrompt = `System: ${systemPrompt || ''}\n`;
  if (context) fullPrompt += `Context: ${context}\n`;
  if (constraints) fullPrompt += `Constraints: ${constraints}\n`;
  fullPrompt += `User: ${userMessage}`;

  // Pollinations API (POST Method for better stability with Arabic text)
  if (provider === 'pollinations') {
    const response = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemPrompt || 'You are a helpful assistant.' },
          { role: 'user', content: userMessage }
        ],
        model: model,
        seed: Math.floor(Math.random() * 1000)
      }),
      signal
    });

    if (!response.ok) {
      // Fallback to text request
      const altResponse = await fetch(`https://text.pollinations.ai/${encodeURIComponent(userMessage)}?model=${model}`, { signal });
      if (!altResponse.ok) throw new Error("سيرفر Pollinations لا يستجيب حالياً، جربي موديل آخر أو Gemini.");
      return await altResponse.text();
    }

    return await response.text();
  } 

  // OpenAI API
  if (provider === 'openai') {
    if (!apiKey) throw new Error("برجاء إدخال API Key الخاص بـ OpenAI");
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model,
        messages: [{ role: 'user', content: fullPrompt }],
        temperature: parseFloat(temperature)
      }),
      signal
    });
    const data = await response.json();
    if (data.error) throw new Error(data.error.message);
    return data.choices[0].message.content;
  }

  // Gemini API
  if (provider === 'gemini') {
    if (!apiKey) throw new Error("برجاء إدخال API Key الخاص بـ Gemini");
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }]
      }),
      signal
    });
    const data = await response.json();
    if (data.error) throw new Error(data.error.message);
    return data.candidates[0].content.parts[0].text;
  }
}