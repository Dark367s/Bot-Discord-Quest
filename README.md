# Bot Discord Quest

## وصف المشروع
Bot Discord Quest هو بوت ديسكورد تفاعلي يجلب تجربة ألعاب المغامرات النصية (Text-based Adventure) مباشرة إلى خادمك. يمكن للمستخدمين الشروع في مهام مثيرة، اتخاذ خيارات حاسمة تؤثر على مسار قصتهم، جمع عناصر فريدة، وتتبع تقدمهم عبر عالم البوت باستخدام أوامر Slash Commands.

## المتطلبات والتقنيات المستخدمة
* **Node.js**: الإصدار 18.0.0 أو أحدث.
* **npm**: مدير حزم Node.js.
* **discord.js** (v14): للتفاعل مع Discord API.
* **dotenv**: لإدارة متغيرات البيئة السرية (مثل توكن البوت).
* **sqlite3**: قاعدة بيانات خفيفة لتخزين حالة اللاعب ومخزون العناصر.

## طريقة التثبيت والتشغيل

1. **استنساخ المستودع:**
   ```bash
   git clone https://github.com/Dark367s/Bot-Discord-Quest.git
   cd Bot-Discord-Quest
   ```

2. **تثبيت الاعتماديات:**
   ```bash
   npm install
   ```

3. **إعداد متغيرات البيئة:**
   انسخ ملف `.env.example` إلى `.env` وأضف توكن البوت الخاص بك:
   ```bash
   cp .env.example .env
   ```
   ثم عدّل ملف `.env`:
   ```env
   DISCORD_TOKEN=your_discord_bot_token_here
   GUILD_ID=optional_guild_id_for_instant_command_registration
   ```

4. **التحقق من سلامة الكود:**
   ```bash
   npm run check
   ```

5. **تشغيل البوت:**
   ```bash
   npm start
   ```

## الأوامر المتاحة
* `/startquest [questid] [restart]` — بدء مهمة جديدة (أو إعادة بدء المهمة الحالية عند تمرير `restart:true`).
* `/choose <choice>` — اختيار أحد الخيارات المتاحة في المرحلة الحالية من المهمة.
* `/inventory` — عرض العناصر الموجودة في مخزونك.
* `/help` — عرض قائمة بجميع الأوامر المتاحة.

## إضافة مهمات جديدة
يمكنك إضافة مهمات جديدة بإنشاء ملف JSON داخل مجلد `quests/` يحتوي على الخصائص `id` و`name` و`stages` (انظر `quests/exampleQuest.json` كمثال).