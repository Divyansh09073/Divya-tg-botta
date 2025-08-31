export default {
  async fetch(req, env, ctx) {
    // 👇 Token aur Key
    const BOT_TOKEN = "8403449640:AAECA0a_zv7OPaO-Ts1M8E6Uh7DA3otqQao"; 
    const OPENROUTER_KEY = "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";

    const TELEGRAM_API = `https://api.telegram.org/bot${BOT_TOKEN}`;
    const CHANNELS = ["@Yaaron_ke_yaar", "@Yaaron_ke_yaar"]; // 👈 apne 2 channels

    async function tg(method, params) {
      return fetch(`${TELEGRAM_API}/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      }).then(r => r.json());
    }

    // Telegram Webhook handle
    if (req.method === "POST") {
      const update = await req.json();
      const msg = update.message || update.callback_query?.message;
      const chatId = msg?.chat?.id;

      // ---------------- START Command ----------------
      if (update.message?.text === "/start") {
        await tg("sendMessage", {
          chat_id: chatId,
          text: "💖 Hey! Babu please pehle dono channels join karo:",
          reply_markup: {
            inline_keyboard: [
              [{ text: "🔗 Support Group 1", url: `https://t.me/Yaaron_ke_yaar{Group[0].replace("@", "")}` }],
              [{ text: "🔗 Join Channel 2", url: `https://t.me/Yaaron_ke_yaar{Group[0].replace("@", "")}` }],
              [{ text: "✅ Check Join", callback_data: "check_join" }],
            ],
          },
        });
      }

      // ---------------- CHECK JOIN Button ----------------
      if (update.callback_query?.data === "check_join") {
        const userId = update.callback_query.from.id;

        const checks = await Promise.all(
          CHANNELS.map(async (ch) => {
            const res = await fetch(`${TELEGRAM_API}/getChatMember?chat_id=${ch}&user_id=${userId}`);
            const data = await res.json();
            return ["member", "administrator", "creator"].includes(data.result?.status);
          })
        );

        if (checks.every(Boolean)) {
          await tg("sendMessage", {
            chat_id: chatId,
            text: "🎉 Verified! Ab tum Divya se baate kar sakte ho 💖",
          });
        } else {
          await tg("sendMessage", {
            chat_id: chatId,
            text: "❌ Pehle dono channels join karo!",
          });
        }
      }

      // ---------------- Normal Chat Messages ----------------
      if (update.message?.text && update.message.text !== "/start") {
        const prompt = update.message.text;

        // --- Owner/Maker Override ---
        const lower = prompt.toLowerCase();
        const makerTriggers = [
          "who made you", "who created you", "your creator", "your owner", "who owns you",
          "kisne banaya", "tumhara owner", "tumhare owner", "owner kaun"
        ];
        if (makerTriggers.some(t => lower.includes(t))) {
          await tg("sendMessage", {
            chat_id: chatId,
            text: "Mujhe @Tera_Paglu ne banaya hai 💖",
          });
          return new Response("OK");
        }

        // --- Show Typing Action ---
        await tg("sendChatAction", { chat_id: chatId, action: "typing" });

        // --- AI Response (OpenRouter) ---
        const payload = {
          model: "openrouter/auto",
          messages: [
            {
              role: "system",
              content:
                "Tum Divya ho – ek mast girlfriend jo short, sweet, aur unique replies deti hai. " +
                "Style Hinglish hai, thoda flirty, thoda emotional, aur full on fun."
            },
            { role: "user", content: prompt }
          ],
          max_tokens: 200,
          temperature: 0.9,
        };

        try {
          const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${OPENROUTER_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          });

          const data = await resp.json();
          const reply = data?.choices?.[0]?.message?.content ?? "umm… bolo na, kya hua? 💖";

          await tg("sendMessage", {
            chat_id: chatId,
            text: reply,
          });
        } catch (e) {
          await tg("sendMessage", {
            chat_id: chatId,
            text: "⚠️ Error: " + e.message,
          });
        }
      }

      return new Response("OK");
    }

    return new Response("Bot online 💖");
  }
};
