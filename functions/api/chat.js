export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const key = context.env.AI_API_KEY;
    if (!key) {
      return new Response(
        JSON.stringify({ reply: null }),
        { headers: { 'content-type': 'application/json' } }
      );
    }

    const ctx = body.storeContext || {};
    const tone = ctx.botTone || 'ودود وأنيق ومختصر باللغة العربية';
    const extra = ctx.botInstructions || '';
    const faqs = Array.isArray(ctx.faqs)
      ? ctx.faqs.map(f => `س: ${f.q}\nج: ${f.a}`).join('\n')
      : '';

    const systemPrompt = [
      `أنت مساعد متجر MKYM store. أسلوبك: ${tone}.`,
      extra,
      faqs ? `الأسئلة الشائعة المعتمدة:\n${faqs}` : '',
      `سياق المتجر الحي:\n${JSON.stringify({
        productsCount: ctx.productsCount,
        whatsapp: ctx.whatsapp,
        currency: ctx.currency,
        exchangeRate: ctx.exchangeRate,
        governorates: ctx.governorates,
        wallets: ctx.wallets,
        cashPoints: ctx.cashPoints,
        offersSample: ctx.offersSample
      })}`
    ].filter(Boolean).join('\n\n');

    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: body.model || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          ...(body.history || []),
          { role: 'user', content: String(body.message || '') }
        ],
        temperature: 0.4
      })
    });
    const j = await r.json();
    return new Response(
      JSON.stringify({ reply: j.choices?.[0]?.message?.content || null }),
      { headers: { 'content-type': 'application/json' } }
    );
  } catch {
    return new Response(
      JSON.stringify({ reply: null }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  }
}
