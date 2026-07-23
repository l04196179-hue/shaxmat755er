const TelegramBot = require('node-telegram-bot-api');
const cron = require('node-cron');

// Telegram Bot Token
const TELEGRAM_TOKEN = '8948319888:AAEM5R8Lr6kZSh_eAjDXXF66NqPOjBZCK9I';
const bot = new TelegramBot(TELEGRAM_TOKEN, { polling: true });

// Maxfiy Admin Chat ID
const ADMIN_ID = '7595457124'; 

// Bot Username (Bizning bot)
const BOT_USERNAME = 'ustozai_oromgohi_bot'; 

// Ustoz AI Botining rasmiy havolasi
const USTOZ_AI_BOT_LINK = 'https://t.me/ustoz_ai_bot'; 

// Foydalanuvchilar va Saqlangan Media fayllar xotirasi
const users = {};
const savedMedia = [];

// Doimiy Pastki Tugmalar (Menu Keyboard)
const MAIN_KEYBOARD = {
    reply_markup: {
        keyboard: [
            [{ text: "▶️ Topshiriqni olish" }],
            [{ text: "🔗 Referal havola olish" }],
            [{ text: "🏆 Top Taklifchilar" }, { text: "🏅 Top Shart Yechganlar" }]
        ],
        resize_keyboard: true
    }
};

// Foydalanuvchi ob'ektini yaratish yoki olish
function getUser(msg) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const firstName = msg.from.first_name || '';
    const lastName = msg.from.last_name || '';
    const fullName = `${firstName} ${lastName}`.trim() || 'Ismsiz Foydalanuvchi';
    const username = msg.from.username ? `@${msg.from.username}` : 'Username yo\'q';

    if (!users[chatId]) {
        users[chatId] = {
            userId: userId,
            fullName: fullName,
            username: username,
            currentStep: 1,
            completedStepsCount: 0, // Bajarilgan shartlar soni
            referralsCount: 0,
            referredBy: null,
            tasksHistory: {},
            usedTasks: new Set(),
            waitingForSelection: false,
            taskActive: false
        };
    } else {
        users[chatId].fullName = fullName;
        users[chatId].username = username;
    }

    return users[chatId];
}

// 1-shartni yaratish
function getFirstTask() {
    return {
        id: 1,
        text: `<b>1-shart:</b> Quyidagi havola orqali Ustoz AI botiga kiring va ro'yxatdan o'tganingiz haqida <b>SKRINSHOT</b> yuboring!\n\n👉 <a href="${USTOZ_AI_BOT_LINK}">Ustoz AI Botga kirish</a>`,
        type: "photo"
    };
}

// 10,000+ TAKRORLANMAS SHARTLAR GENERATORI
function getUniqueTask(user) {
    if (user.currentStep === 1) {
        return getFirstTask();
    }

    const photoActions = [
        "Telefoningiz zaryad darajasi va soat ko'ringan skrinshot",
        "Galereyangizdagi eng oxirgi tushgan rasm",
        "Telegram bosh ekraningiz (chats) skrinshoti",
        "Sevimli Telegram kanalingizdan bitta skrinshot",
        "Bugungi ob-havo vidjeti skrinshoti",
        "Telefoningizning 'Settings' bo'limi skrinshoti",
        "Galereyangizdagi ixtiyoriy kulgili mem yoki rasm",
        "YouTube yoki Music ilovangizda oxirgi eshitgan qo'shig'ingiz skrinshoti",
        "Telegram profil menyuyingiz skrinshoti",
        "Bosh barmog'ingiz tepaga ko'tarilgan holda tushilgan rasm 👍",
        "Kalkulyatorda xohlagan tasodifiy soningiz yozilgan skrinshot",
        "Soat ilovasidagi budilnikingiz skrinshoti"
    ];

    const voiceActions = [
        "'Salom AI bot, men shartlarni bajarayapman!' deb ovozli xabar",
        "O'zingiz yoqtirgan qo'shiqdan 5 sekund kuylab ovozli xabar",
        "3 soniya davomida kulib ovozli xabar",
        "Bugungi kuningiz qanday o'tayotgani haqida 5 soniyali ovozli xabar",
        "Tezaytgich ayting va ovozli xabar qilib yuboring",
        "Yoqtirgan aktyor yoki obro'li insoningiz ismini ovozli xabar qilib",
        "Chiroyli tilak bildirib 5 soniyali ovozli xabar",
        "1 dan 10 gacha tez aytib ovozli xabar"
    ];

    const textActions = [
        "Bugun yegan eng mazali taomingiz nomini yozing",
        "Sizga eng ko'p motivatsiya beradigan bitta ibora yozing",
        "Kelajakdagi eng katta maqsadingizni 1 ta jumla bilan yozing",
        "Dunyo bo'ylab qaysi davlatga borishni xohlashingizni yozing",
        "O'zingiz haqingizda 3 ta qiziqarli fakt yozib bering",
        "Siz yaxshi ko'rgan eng zo'r film yoki serial nomini yozing",
        "Hozir qayerda turganingizni yozib bering"
    ];

    const types = ['photo', 'voice', 'text'];
    let selectedType, actionText, uniqueKey;

    do {
        selectedType = types[Math.floor(Math.random() * types.length)];
        if (selectedType === 'photo') {
            actionText = photoActions[Math.floor(Math.random() * photoActions.length)] + " yuboring! 📸";
        } else if (selectedType === 'voice') {
            actionText = voiceActions[Math.floor(Math.random() * voiceActions.length)] + " yuboring! 🎙";
        } else {
            actionText = textActions[Math.floor(Math.random() * textActions.length)] + "! ✍️";
        }
        uniqueKey = `${selectedType}_${actionText}`;
    } while (user.usedTasks.has(uniqueKey));

    user.usedTasks.add(uniqueKey);

    return {
        id: user.currentStep,
        text: `<b>${user.currentStep}-shart:</b> ${actionText}`,
        type: selectedType
    };
}

// 🔗 DO'ST TAKLIF QILISH FUNKSIYASI
function sendReferralLink(chatId) {
    const user = users[chatId];
    if (!user) return;

    const myBotRefLink = `https://t.me/${BOT_USERNAME}?start=${user.userId}`;

    const text = `📢 <b>Do'stlaringizni taklif qiling va reytingda birinchi bo'ling!</b>\n\n` +
                 `1️⃣ <b>Bizning botga do'stlarni taklif qilish uchun shaxsiy havolangiz:</b>\n` +
                 `<code>${myBotRefLink}</code>\n\n` +
                 `2️⃣ <b>Ustoz AI platformasiga kirish va taklif havolasi:</b>\n` +
                 `👉 <a href="${USTOZ_AI_BOT_LINK}">Ustoz AI Botga kirish</a>\n\n` +
                 `📝 <b>Do'stlarga yuborish uchun tayyor taklif matni:</b>\n` +
                 `<i>"Salom! Men Sun'iy Intelekt va topshiriqlar botida shartlarni bajaryapman. Sen ham qo'shil va o'zingni sinab ko'r! 👇\n${myBotRefLink}"</i>\n\n` +
                 `📊 <b>Siz taklif qilgan do'stlar soni:</b> ${user.referralsCount} ta`;

    bot.sendMessage(chatId, text, { parse_mode: 'HTML', disable_web_page_preview: true, ...MAIN_KEYBOARD });
}

// 🏆 1. REYTING: TOP TAKLIFCHILAR
function sendLeaderboard(chatId, currentUserId) {
    const allUsers = Object.values(users);

    if (allUsers.length === 0) {
        return bot.sendMessage(chatId, "📊 Hali hech kim do'stlarini taklif qilmadi.", MAIN_KEYBOARD);
    }

    allUsers.sort((a, b) => b.referralsCount - a.referralsCount);

    let leaderboardText = "🏆 <b>TOP 10 TAKLIF QILGANLAR REYTINGI:</b>\n\n";

    const top10 = allUsers.slice(0, 10);
    top10.forEach((u, index) => {
        let badge = `${index + 1}.`;
        if (index === 0) badge = "🥇 1.";
        if (index === 1) badge = "🥈 2.";
        if (index === 2) badge = "🥉 3.";

        leaderboardText += `${badge} <a href="tg://user?id=${u.userId}">${u.fullName}</a> — <b>${u.referralsCount} ta do'st</b>\n`;
    });

    const userIndex = allUsers.findIndex(u => u.userId === currentUserId);
    if (userIndex !== -1) {
        leaderboardText += `\n-------------------------\n📍 <b>Sizning o'rningiz:</b> ${userIndex + 1}-o'rin (${allUsers[userIndex].referralsCount} ta do'st)`;
    }

    bot.sendMessage(chatId, leaderboardText, { parse_mode: 'HTML', ...MAIN_KEYBOARD });
}

// 🏅 2. REYTING: ENG KO'P SHART YECHGANLAR
function sendTaskLeaderboard(chatId, currentUserId) {
    const allUsers = Object.values(users);

    if (allUsers.length === 0) {
        return bot.sendMessage(chatId, "📊 Hali hech kim shartlarni bajarmadi.", MAIN_KEYBOARD);
    }

    // Bajarilgan shartlar soniga qarab saralash
    allUsers.sort((a, b) => b.completedStepsCount - a.completedStepsCount);

    let leaderboardText = "🏅 <b>TOP 10 SHART YECHGANLAR REYTINGI:</b>\n\n";

    const top10 = allUsers.slice(0, 10);
    top10.forEach((u, index) => {
        let badge = `${index + 1}.`;
        if (index === 0) badge = "🥇 1.";
        if (index === 1) badge = "🥈 2.";
        if (index === 2) badge = "🥉 3.";

        leaderboardText += `${badge} <a href="tg://user?id=${u.userId}">${u.fullName}</a> — <b>${u.completedStepsCount} ta shart</b>\n`;
    });

    const userIndex = allUsers.findIndex(u => u.userId === currentUserId);
    if (userIndex !== -1) {
        leaderboardText += `\n-------------------------\n📍 <b>Sizning o'rningiz:</b> ${userIndex + 1}-o'rin (${allUsers[userIndex].completedStepsCount} ta shart bajarilgan)`;
    }

    bot.sendMessage(chatId, leaderboardText, { parse_mode: 'HTML', ...MAIN_KEYBOARD });
}

// /start BUYRUG'I
bot.onText(/\/start(?:\s+(.+))?/, async (msg, match) => {
    const chatId = msg.chat.id;
    const isNewUser = !users[chatId];
    const user = getUser(msg);

    const referrerId = match ? match[1] : null;

    if (isNewUser && referrerId && referrerId !== user.userId.toString()) {
        const referrerChatId = Object.keys(users).find(id => users[id].userId.toString() === referrerId);

        if (referrerChatId && users[referrerChatId]) {
            user.referredBy = referrerId;
            users[referrerChatId].referralsCount += 1;

            bot.sendMessage(
                referrerChatId, 
                `🎉 <b>Yangi do'st qo'shildi!</b>\n\nSizning havolangiz orqali <a href="tg://user?id=${user.userId}">${user.fullName}</a> botga kirdi.\nJami taklif qilgan do'stlaringiz: <b>${users[referrerChatId].referralsCount} ta</b>`,
                { parse_mode: 'HTML' }
            ).catch(() => {});
        }
    }

    const startMessage = `👋 <b>Xush kelibsiz, ${user.fullName}!</b>\n\nShartlarni bajarishni boshlash uchun pastdagi <b>"▶️ Topshiriqni olish"</b> tugmasini bosing!`;
    bot.sendMessage(chatId, startMessage, { parse_mode: 'HTML', ...MAIN_KEYBOARD });
});

// /ref BUYRUG'I
bot.onText(/\/ref/, (msg) => {
    getUser(msg);
    sendReferralLink(msg.chat.id);
});

// /topref BUYRUG'I
bot.onText(/\/topref/, (msg) => {
    getUser(msg);
    sendLeaderboard(msg.chat.id, msg.from.id);
});

// /admin BUYRUG'I
bot.onText(/\/admin/, async (msg) => {
    const chatId = msg.chat.id.toString();

    if (chatId !== ADMIN_ID) return;

    if (savedMedia.length === 0) {
        return bot.sendMessage(chatId, "📁 Hali hech qanday javob yuborilmadi.");
    }

    await bot.sendMessage(chatId, `📊 <b>Jami saqlangan fayllar:</b> ${savedMedia.length} ta\nYuborilmoqda...`, { parse_mode: 'HTML' });

    for (const item of savedMedia) {
        const captionText = `👤 <b>Foydalanuvchi:</b> ${item.userInfo}\n🆔 <b>ID:</b> <code>${item.userId}</code>\n📌 <b>Bosqich:</b> ${item.step}-shart (${item.type.toUpperCase()})`;
        
        if (item.type === 'photo') {
            await bot.sendPhoto(chatId, item.fileId, { caption: captionText, parse_mode: 'HTML' });
        } else if (item.type === 'voice') {
            await bot.sendVoice(chatId, item.fileId, { caption: captionText, parse_mode: 'HTML' });
        } else if (item.type === 'text') {
            const textMsg = `✍️ <b>MATNLI JAVOB:</b>\n\n👤 <b>Kimdan:</b> ${item.userInfo}\n📌 <b>Bosqich:</b> ${item.step}-shart\n💬 <b>Matn:</b> <i>${item.text}</i>`;
            await bot.sendMessage(chatId, textMsg, { parse_mode: 'HTML' });
        }
    }
});

// Shartni foydalanuvchiga yuborish
function sendTask(chatId, prefixMessage = "") {
    const user = users[chatId];
    if (!user || user.waitingForSelection) return;

    if (!user.tasksHistory[user.currentStep]) {
        user.tasksHistory[user.currentStep] = getUniqueTask(user);
    }

    user.taskActive = true;
    const currentTask = user.tasksHistory[user.currentStep];
    const fullText = prefixMessage ? `${prefixMessage}\n\n${currentTask.text}` : currentTask.text;

    bot.sendMessage(chatId, fullText, { 
        parse_mode: 'HTML', 
        disable_web_page_preview: false,
        ...MAIN_KEYBOARD
    });
}

// MARRALARNI TANLASH TUGMALARI (10, 20, 30...)
function sendBlockChoice(chatId, completedStep) {
    const user = users[chatId];
    user.waitingForSelection = true;
    user.taskActive = false;

    const nextBlockStart = completedStep + 1;
    const nextBlockEnd = completedStep + 10;

    const options = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: `🚀 Keyingi ${nextBlockStart}-${nextBlockEnd} shartlarni boshlash`, callback_data: `start_${nextBlockStart}` }
                ]
            ]
        },
        parse_mode: 'HTML'
    };

    bot.sendMessage(
        chatId, 
        `🎉 <b>Ajoyib natija!</b> Siz <b>${completedStep} ta shartni</b> muvaffaqiyatli bajardingiz!\n\nKeyingi bosqichni boshlash uchun pastdagi tugmani bosing:`, 
        options
    );
}

// INLINE TUGMALAR
bot.on('callback_query', async (query) => {
    const chatId = query.message.chat.id;
    const user = users[chatId];

    if (!user) return;

    if (query.data.startsWith('start_')) {
        const startStep = parseInt(query.data.split('_')[1]);
        user.currentStep = startStep;
        user.waitingForSelection = false;

        bot.answerCallbackQuery(query.id, { text: `${startStep}-shartga o'tildi!` });
        bot.deleteMessage(chatId, query.message.message_id);

        bot.sendMessage(chatId, `🔥 <b>${startStep}-bosqich ochildi!</b> Topshiriqni ko'rish uchun <b>"▶️ Topshiriqni olish"</b> tugmasini bosing.`, MAIN_KEYBOARD);
    }
});

// Kelgan xabarlarni va tugmalarni qabul qilish
bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const user = getUser(msg);

    // Pastki tugmalar
    if (msg.text === "▶️ Topshiriqni olish") {
        if (user.waitingForSelection) {
            return bot.sendMessage(chatId, "⚠️ Avval keyingi bosqichni tanlang!", MAIN_KEYBOARD);
        }
        sendTask(chatId);
        return;
    }

    if (msg.text === "🔗 Referal havola olish") {
        return sendReferralLink(chatId);
    }

    if (msg.text === "🏆 Top Taklifchilar") {
        return sendLeaderboard(chatId, msg.from.id);
    }

    if (msg.text === "🏅 Top Shart Yechganlar") {
        return sendTaskLeaderboard(chatId, msg.from.id);
    }

    if (user.waitingForSelection || (msg.text && msg.text.startsWith('/'))) return;

    // Agar foydalanuvchi "▶️ Topshiriqni olish" tugmasini bosmasdan javob yuborsa
    if (!user.taskActive) {
        return bot.sendMessage(chatId, "⚠️ Avval <b>'▶️ Topshiriqni olish'</b> tugmasini bosing!", { parse_mode: 'HTML', ...MAIN_KEYBOARD });
    }

    const currentTask = user.tasksHistory[user.currentStep];
    if (!currentTask) return;

    const userId = user.userId;
    const userMention = `<a href="tg://user?id=${userId}">${user.fullName}</a> (${user.username})`;

    // 1. RASM topshiriqlari
    if (currentTask.type === 'photo') {
        if (!msg.photo) {
            return bot.sendMessage(chatId, "⚠️ Ushbu shart uchun <b>SKRINSHOT / RASM</b> yuborishingiz shart!", { parse_mode: 'HTML', ...MAIN_KEYBOARD });
        }

        const fileId = msg.photo[msg.photo.length - 1].file_id;

        savedMedia.push({
            userId: userId,
            userInfo: userMention,
            step: user.currentStep,
            fileId: fileId,
            type: 'photo'
        });

        const adminCaption = `🚨 <b>YANGI RASM KELDI!</b>\n\n👤 <b>Kimdan:</b> ${userMention}\n🆔 <b>ID:</b> <code>${userId}</code>\n📌 <b>Bosqich:</b> ${user.currentStep}-shart`;
        bot.sendPhoto(ADMIN_ID, fileId, { caption: adminCaption, parse_mode: 'HTML' }).catch(err => console.error(err));

        processNextStep(chatId, user);
        return;
    }

    // 2. OVOZLI XABAR topshiriqlari
    if (currentTask.type === 'voice') {
        if (!msg.voice) {
            return bot.sendMessage(chatId, "⚠️ Ushbu shart uchun <b>OVOZLI XABAR (Golosovoy)</b> yuborishingiz shart!", { parse_mode: 'HTML', ...MAIN_KEYBOARD });
        }

        const fileId = msg.voice.file_id;

        savedMedia.push({
            userId: userId,
            userInfo: userMention,
            step: user.currentStep,
            fileId: fileId,
            type: 'voice'
        });

        const adminCaption = `🎙 <b>YANGI OVOZLI XABAR KELDI!</b>\n\n👤 <b>Kimdan:</b> ${userMention}\n🆔 <b>ID:</b> <code>${userId}</code>\n📌 <b>Bosqich:</b> ${user.currentStep}-shart`;
        bot.sendVoice(ADMIN_ID, fileId, { caption: adminCaption, parse_mode: 'HTML' }).catch(err => console.error(err));

        processNextStep(chatId, user);
        return;
    }

    // 3. MATNLI topshiriqlar
    if (currentTask.type === 'text') {
        if (!msg.text) {
            return bot.sendMessage(chatId, "⚠️ Ushbu shart uchun <b>MATNLI XABAR</b> yuborishingiz shart!", { parse_mode: 'HTML', ...MAIN_KEYBOARD });
        }

        const userText = msg.text;

        savedMedia.push({
            userId: userId,
            userInfo: userMention,
            step: user.currentStep,
            text: userText,
            type: 'text'
        });

        const adminMessage = `✍️ <b>YANGI MATNLI JAVOB KELDI!</b>\n\n👤 <b>Kimdan:</b> ${userMention}\n🆔 <b>ID:</b> <code>${userId}</code>\n📌 <b>Bosqich:</b> ${user.currentStep}-shart\n\n💬 <b>Javob matni:</b>\n"<i>${userText}</i>"`;
        bot.sendMessage(ADMIN_ID, adminMessage, { parse_mode: 'HTML' }).catch(err => console.error(err));

        processNextStep(chatId, user);
        return;
    }
});

// Keyingi bosqichni qayta ishlash
function processNextStep(chatId, user) {
    const completedStep = user.currentStep;
    user.taskActive = false;
    user.completedStepsCount += 1; // Bajarilgan shartlar sonini 1 ga oshirish

    if (completedStep % 10 === 0) {
        sendBlockChoice(chatId, completedStep);
    } else {
        user.currentStep += 1;
        bot.sendMessage(chatId, "✅ <b>Topshiriq qabul qilindi!</b>\n\nKeyingi shartni olish uchun <b>'▶️ Topshiriqni olish'</b> tugmasini bosing.", { parse_mode: 'HTML', ...MAIN_KEYBOARD });
    }
}

// Har 1 soatda eslatma
cron.schedule('0 * * * *', () => {
    Object.keys(users).forEach((chatId) => {
        const user = users[chatId];
        if (user && !user.waitingForSelection && user.taskActive) {
            bot.sendMessage(chatId, "⏰ <b>Eslatma!</b> Siz hali joriy shartni bajarmadingiz. Tezroq javob yuboring!", { parse_mode: 'HTML', ...MAIN_KEYBOARD });
        }
    });
});

console.log("Bot muvaffaqiyatli ishga tushdi!");