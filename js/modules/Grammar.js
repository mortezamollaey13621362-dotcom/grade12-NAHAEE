// js/modules/Grammar.js
export class Grammar {
    constructor(lessonData) {
        console.log('📥 سازنده کلاس گرامر فراخوانی شد با داده:', lessonData);
        // نگهداری ارجاع به توابع برای حذف Event Listenerها
        this.boundHandlers = {};
        this.activeEventListeners = [];
        // ✅ حالت سازگاری: اگر lessonId داده شده، از grammar.json بارگذاری کن
        if (lessonData && typeof lessonData === 'object' && lessonData.lessonId) {
            console.log('📥 حالت جدید: بارگذاری از فایل برای درس:', lessonData.lessonId);
            this.lessonId = lessonData.lessonId;
            this.loadFromVocab(lessonData.lessonId);
            return;
        }
        // حالت قدیمی: داده مستقیم
        console.log('📥 حالت قدیمی: استفاده از داده مستقیم');
        this.initWithData(lessonData);
    }

    // ✅ متد جدید: بارگذاری از grammar.json با پشتیبانی از درس‌های 1-10
    async loadFromVocab(lessonId) {
        try {
            // ✅ تبدیل lessonId به عدد (بدون صفر اول)
            const lessonNumber = Number(String(lessonId).replace(/\D/g, ''));
            const validLessonNumber = Math.max(1, Math.min(10, lessonNumber));
            
            console.log(`🔍 در حال بارگذاری grammar.json برای درس ${validLessonNumber} (مسیر: data/lesson${validLessonNumber}/grammar.json)`);
            const response = await fetch(`data/lesson${validLessonNumber}/grammar.json`);
            
            if (!response.ok) {
                throw new Error(`فایل grammar.json برای درس ${validLessonNumber} یافت نشد (${response.status})`);
            }
            
            const grammarData = await response.json();
            console.log('✅ فایل grammar.json بارگذاری شد:', grammarData.title);
            this.initWithData(grammarData);
        } catch (error) {
            console.error('❌ خطا در بارگذاری داده‌های گرامر:', error);
            this.initWithData(this.getDefaultData());
        }
    }

    // ✅ متد جدید: مقداردهی اولیه با داده
    initWithData(lessonData) {
        console.log('🎯 initWithData فراخوانی شد با:', lessonData?.title);
        // اگر داده آرایه است، اولین آیتم را بگیر
        if (Array.isArray(lessonData) && lessonData.length > 0) {
            console.log('📌 داده به صورت آرایه است، اولین آیتم انتخاب می‌شود');
            lessonData = lessonData[0];
        }
        if (!lessonData || typeof lessonData !== 'object') {
            console.error('❌ داده گرامر نامعتبر است:', lessonData);
            this.data = this.getDefaultData();
        } else {
            this.data = lessonData;
            console.log('✅ داده‌های گرامر تنظیم شد:', this.data.title);
        }
        // مقداردهی اولیه متغیرها
        this.activeTopicIndex = 0;
        this.currentQIndex = 0;
        this.score = 0;
        this.totalPoints = 0;
        this.userAnswers = [];
        this.timerInterval = null;
        // ✅ استفاده از ساختار جدید quiz
        this.quizQuestions = this.data.quiz?.questions || [];
        // ✅ نرمال‌سازی سوالات آزمون
        this.normalizeQuizQuestions();
        this.resultsCategories = this.data.quiz?.results_categories || [];
        // ✅ دسترسی به AudioManager
        this.audioManager = window.app?.audioManager || null;
        // ✅ سیستم صوتی چند لایه با cache
        this.audioCache = new Map();
        this.currentAccent = 'us'; // لهجه پیش‌فرض
        this.audioRetries = 0;
        this.maxAudioRetries = 3;
        // بایند کردن متدها برای حفظ context
        this.boundHandlers = {
            handleGlobalClick: this.handleGlobalClick.bind(this),
            handleQuizAction: this.handleQuizAction.bind(this),
            handleAudioClick: this.handleAudioClick.bind(this)
        };
        console.log('✅ کلاس گرامر با موفقیت مقداردهی اولیه شد');
    }

    // ✅ متد init برای اتصال صحیح event listenerها
    init() {
        console.log('🎯 Grammar.init() فراخوانی شد - شروع فعال‌سازی');
        this.cleanup(); // پاکسازی قبل از شروع
        this.initEventListeners();
        // تنظیم تب فعال اول
        setTimeout(() => {
            this.setupTabs();
            console.log('✅ تمام event listenerها با موفقیت وصل شدند');
        }, 100);
    }

    // ✅ متد جدید: پاکسازی حافظه و Event Listenerها
    cleanup() {
        console.log('🧹 در حال پاکسازی منابع...');
        if (this.timerInterval) clearInterval(this.timerInterval);
        // حذف Event Listenerهای سراسری
        if (this.boundHandlers.handleGlobalClick) {
            document.removeEventListener('click', this.boundHandlers.handleGlobalClick);
        }
        // پاک کردن آرایه‌های ردیابی
        this.activeEventListeners = [];
        console.log('✅ پاکسازی با موفقیت انجام شد');
    }

    // ✅ متد جدید: تنظیم تب‌ها
    setupTabs() {
        console.log('🔄 در حال تنظیم تب‌ها...');
        this.ensureTabsRendered();
        const container = document.getElementById('grammar-dynamic-content');
        if (container) {
            container.innerHTML = this.renderSections();
        }
        this.updateTabStates();
    }

    // ✅ متد جدید: اطمینان از رندر شدن تب‌ها
    ensureTabsRendered() {
        const tabsContainer = document.querySelector('.grammar-tabs-container');
        const grammarContainer = document.querySelector('.grammar-container');
        if (!tabsContainer && grammarContainer) {
            const newTabsContainer = document.createElement('div');
            newTabsContainer.className = 'grammar-tabs-container';
            const tabsInner = document.createElement('div');
            tabsInner.className = 'grammar-tabs';
            tabsInner.innerHTML = this.renderTabs();
            newTabsContainer.appendChild(tabsInner);
            const contentDiv = document.getElementById('grammar-dynamic-content');
            if (contentDiv) {
                grammarContainer.insertBefore(newTabsContainer, contentDiv);
            } else {
                grammarContainer.appendChild(newTabsContainer);
            }
            console.log('✅ کانتینر تب‌ها ایجاد و اضافه شد');
        } else if (tabsContainer) {
            tabsContainer.querySelector('.grammar-tabs').innerHTML = this.renderTabs();
            console.log('✅ تب‌ها به‌روزرسانی شدند');
        }
    }

    // ✅ متد جدید: به‌روزرسانی وضعیت تب‌ها
    updateTabStates() {
        const tabButtons = document.querySelectorAll('.grammar-tab');
        if (tabButtons.length === 0) return;
        tabButtons.forEach((btn, i) => {
            if (i === this.activeTopicIndex) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    // ✅ متد اصلاح متن سوالات
    fixQuestionText(text) {
        if (!text || typeof text !== 'string') return text;
        let fixed = text.trim();
        
        // حذف اعداد اول سوال
        fixed = fixed.replace(/^[0-9]+\s*[\.\)\-]\s*/, '');
        
        // اصلاح علائم نگارشی در ابتدای جمله
        if (fixed.match(/^[.?!]/)) {
            const punctuation = fixed.charAt(0);
            fixed = fixed.substring(1).trim();
            if (fixed.length > 0 && !fixed.match(/^[A-Z]/)) {
                fixed = fixed.charAt(0).toUpperCase() + fixed.slice(1);
            }
            if (!fixed.endsWith(punctuation)) {
                fixed += punctuation;
            }
        }
        
        // بررسی و اصلاح پایان جمله
        const lastChar = fixed.charAt(fixed.length - 1);
        const isEnglish = /[a-zA-Z]/.test(fixed.charAt(0));
        
        if (isEnglish) {
            // متن انگلیسی
            if (!['.', '?', '!', '"', "'", ')', ']', '}'].includes(lastChar)) {
                const isQuestion = fixed.match(/^(am|is|are|do|does|did|can|could|will|would|shall|should|have|has|had|may|might|must)\s+[a-z]/i)
                    || fixed.includes('?')
                    || fixed.match(/^(what|when|where|who|whom|which|whose|why|how)\b/i)
                    || fixed.match(/\?\s*$/);
                
                if (isQuestion && !fixed.endsWith('?')) {
                    fixed = fixed.replace(/[.?!]*$/, '') + '?';
                } else if (!fixed.endsWith('.')) {
                    fixed = fixed.replace(/[.?!]*$/, '') + '.';
                }
            }
        } else {
            // متن فارسی
            if (!['.', '؟', '!', '"', "'", ')', ']', '}', '،'].includes(lastChar)) {
                const isQuestion = fixed.includes('؟') || fixed.match(/(آیا|چرا|کجا|کی|چه|چگونه|چطور)\s/);
                
                if (isQuestion && !fixed.endsWith('؟')) {
                    fixed = fixed.replace(/[.؟!]*$/, '') + '؟';
                } else if (!fixed.endsWith('.')) {
                    fixed = fixed.replace(/[.؟!]*$/, '') + '.';
                }
            }
        }
        
        // اصلاح جای خالی
        if (fixed.includes('_____') || fixed.includes('___') || fixed.includes('...')) {
            fixed = fixed.replace(/^\./, '').trim();
            if (fixed.length > 0 && !fixed.match(/^[A-Z]/) && isEnglish) {
                fixed = fixed.charAt(0).toUpperCase() + fixed.slice(1);
            }
        }
        
        // حذف علائم اضافی
        fixed = fixed.replace(/\?+/g, '?').replace(/\.+/g, '.');
        
        // افزودن فاصله بعد از علائم نگارشی فارسی
        if (!isEnglish) {
            fixed = fixed.replace(/([.؟!])([آ-ی])/g, '$1 $2');
        }
        
        return fixed;
    }

    // ✅ متد جدید: نرمال‌سازی سوالات آزمون
    normalizeQuizQuestions() {
        this.quizQuestions = this.quizQuestions.map((q, index) => {
            const normalized = { ...q };
            
            // اصلاح متن سوال
            if (normalized.q || normalized.question) {
                const text = normalized.q || normalized.question;
                normalized.q = this.fixQuestionText(text);
                normalized.question = normalized.q; // برای سازگاری
            }
            
            // اصلاح گزینه‌ها
            if (normalized.options && Array.isArray(normalized.options)) {
                normalized.options = normalized.options.map(opt => this.fixOptionText(opt));
            }
            
            // اصلاح پاسخ صحیح
            if (normalized.correct_answer && typeof normalized.correct_answer === 'string') {
                normalized.correct_answer = this.fixAnswerText(normalized.correct_answer);
            }
            
            // ایجاد شناسه یکتا اگر وجود ندارد
            if (!normalized.id) {
                normalized.id = `grammar_q_${index + 1}`;
            }
            
            // نرمال‌سازی نوع سوال
            if (!normalized.type) {
                if (normalized.options) {
                    normalized.type = 'multiple_choice';
                } else if (normalized.hasOwnProperty('correct_answer')) {
                    normalized.type = 'fill_blank';
                } else {
                    normalized.type = 'multiple_choice';
                }
            }
            
            // مقداردهی پیش‌فرض امتیاز
            if (!normalized.points) {
                normalized.points = 10;
            }
            
            return normalized;
        });
        
        console.log(`✅ ${this.quizQuestions.length} سوال آزمون نرمال‌سازی شدند`);
    }

    // ✅ اصلاح متن گزینه
    fixOptionText(text) {
        if (!text || typeof text !== 'string') return text;
        let fixed = text.trim();
        
        // حذف اعداد اول گزینه
        fixed = fixed.replace(/^[0-9]+\s*[\.\)\-]\s*/, '');
        
        // اصلاح علائم نگارشی
        if (fixed.startsWith('.') || fixed.startsWith(')') || fixed.startsWith('-')) {
            fixed = fixed.substring(1).trim();
        }
        
        // حذف فاصله‌های اضافی
        fixed = fixed.replace(/\s+/g, ' ');
        
        return fixed;
    }

    // ✅ اصلاح پاسخ
    fixAnswerText(text) {
        if (!text || typeof text !== 'string') return text;
        return text.toLowerCase().trim();
    }

    getDefaultData() {
        return {
            title: "گرامر انگلیسی",
            topics: [{
                title: "محتوا در دسترس نیست",
                sections: [{
                    type: 'text',
                    value: 'لطفاً دوباره تلاش کنید یا با پشتیبانی تماس بگیرید.'
                }]
            }],
            quiz: { 
                questions: [],
                title: "آزمون گرامر",
                time_limit_seconds: 600
            }
        };
    }

    // ✅ متد کمکی برای استخراج متن با رفع مشکلات نگارشی
    extractText(value) {
        if (!value) return '';
        
        if (typeof value === 'string') {
            return this.fixPersianText(value);
        }
        
        if (typeof value === 'object') {
            // تشخیص زبان و اعمال اصلاحات مناسب
            if (value.en || value.english) {
                const englishText = value.en || value.english;
                return this.fixExampleEnglish(englishText);
            }
            
            if (value.fa || value.persian || value.farsi) {
                const persianText = value.fa || value.persian || value.farsi;
                return this.fixPersianText(persianText);
            }
            
            const text = value.text || value.value || value.content || '';
            return this.fixPersianText(text);
        }
        
        return String(value);
    }

    // ✅ اصلاح متن فارسی با رفع مشکلات رایج
    fixPersianText(text) {
        if (!text || typeof text !== 'string') return text;
        
        let fixed = text;
        
        // اصلاح حروف فارسی
        fixed = fixed
            .replace(/ک/g, 'ک')
            .replace(/ی/g, 'ی')
            .replace(/ه/g, 'ه')
            .replace(/‌/g, '‌'); // نیم‌فاصله
        
        // اصلاح کلمات اشتباه
        const corrections = {
            'تعریق سریع': 'تمرین سریع',
            'تکات': 'نکات',
            'مقاصیم': 'مفاهیم',
            'فراس': 'فراگیری',
            'هستید': 'هستیم',
            'اثر': 'او',
            'گرمر': 'گرامر',
            'گرام': 'گرام',
            'متن': 'متن',
            'سوال': 'سؤال',
            'سوالات': 'سؤالات',
            'انگلسی': 'انگلیسی',
            'انگلیش': 'انگلیش',
            'درست': 'صحیح',
            'غلط': 'نادرست'
        };
        
        Object.entries(corrections).forEach(([wrong, correct]) => {
            fixed = fixed.replace(new RegExp(wrong, 'g'), correct);
        });
        
        // اصلاح علائم نگارشی فارسی
        fixed = fixed
            .replace(/\.\.\./g, '…')
            .replace(/\?/g, '؟')
            .replace(/،\s*،/g, '،')
            .replace(/\.\s*\./g, '.')
            .replace(/([آ-ی])([A-Za-z])/g, '$1 $2') // فاصله بین فارسی و انگلیسی
            .replace(/([A-Za-z])([آ-ی])/g, '$1 $2'); // فاصله بین انگلیسی و فارسی
        
        // افزودن فاصله بعد از علائم
        fixed = fixed.replace(/([.،:؛؟!])([آ-ی])/g, '$1 $2');
        
        // حذف فاصله قبل از علائم
        fixed = fixed.replace(/\s+([.،:؛؟!])/g, '$1');
        
        return fixed;
    }

    // ✅ اصلاح جملات انگلیسی
    fixExampleEnglish(text) {
        if (!text || typeof text !== 'string') return text;
        
        let fixed = text.trim();
        
        // حذف اعداد اول
        fixed = fixed.replace(/^[0-9]+\s*[\.\)\-]\s*/, '');
        
        // اطمینان از شروع با حرف بزرگ
        if (fixed.length > 0 && !fixed.match(/^[A-Z"']/)) {
            fixed = fixed.charAt(0).toUpperCase() + fixed.slice(1);
        }
        
        // اطمینان از پایان با علامت مناسب
        const lastChar = fixed.charAt(fixed.length - 1);
        if (!['.', '?', '!', '"', "'", ')', ']', '}'].includes(lastChar)) {
            const isQuestion = fixed.match(/^(am|is|are|do|does|did|can|could|will|would|shall|should|have|has|had|may|might|must)\s+[a-z]/i)
                || fixed.match(/^(what|when|where|who|whom|which|whose|why|how)\b/i)
                || fixed.includes('?');
            
            if (isQuestion) {
                fixed = fixed.replace(/[.?!]*$/, '') + '?';
            } else {
                fixed = fixed.replace(/[.?!]*$/, '') + '.';
            }
        }
        
        // اصلاح فاصله‌ها
        fixed = fixed.replace(/\s+/g, ' ')
            .replace(/\s+([.,?!])/g, '$1')
            .replace(/([.,?!])([A-Za-z])/g, '$1 $2');
        
        return fixed;
    }

    normalizeSection(section) {
        if (!section) return { type: 'text', value: 'محتوا نامعتبر' };
        
        if (typeof section === 'string') {
            return { 
                type: 'text', 
                value: this.fixPersianText(section) 
            };
        }
        
        if (!section.type) {
            // تشخیص خودکار نوع بر اساس محتوا
            if (section.headers && section.rows) {
                return { ...section, type: 'table' };
            } else if (section.examples || section.items) {
                return { ...section, type: 'examples' };
            } else if (section.practice || (section.items && section.items[0]?.question)) {
                return { ...section, type: 'quick_practice' };
            } else if (section.formula) {
                return { ...section, type: 'formula' };
            } else {
                // نوع پیش‌فرض text
                const content = section.value || section.content || section.text || '';
                return { ...section, type: 'text', value: this.fixPersianText(content) };
            }
        }
        
        return section;
    }

    // ✅ سیستم صوتی پیشرفته
    async playAudioWithFallback(text, accent = this.currentAccent, element = null) {
        if (!text || text.trim() === '') return null;
        
        const cleanText = text.replace(/[^\w\s.,?!'\-]/g, '').trim();
        if (!cleanText) return null;
        
        if (element) {
            element.classList.add('playing');
            element.innerHTML = '<span class="loading-spinner">⏳</span>';
            element.disabled = true;
        }
        
        // لایه 1: TTS آنلاین
        if (this.audioManager) {
            try {
                const audioBlob = await this.audioManager.playWord(cleanText, accent);
                if (audioBlob) {
                    if (element) this.resetAudioButton(element);
                    this.audioRetries = 0;
                    return audioBlob;
                }
            } catch (error) {
                console.warn(`⚠️ TTS آنلاین شکست خورد: ${error.message}`);
            }
        }
        
        // لایه 2: لهجه مخالف
        if (this.audioRetries < this.maxAudioRetries) {
            try {
                const fallbackAccent = accent === 'us' ? 'uk' : 'us';
                if (this.audioManager) {
                    const audioBlob = await this.audioManager.playWord(cleanText, fallbackAccent);
                    if (audioBlob) {
                        if (element) this.resetAudioButton(element);
                        this.audioRetries = 0;
                        return audioBlob;
                    }
                }
            } catch (error) {
                console.warn(`⚠️ TTS با لهجه جایگزین شکست خورد: ${error.message}`);
                this.audioRetries++;
            }
        }
        
        // لایه 3: SpeechSynthesis مرورگر
        try {
            if ('speechSynthesis' in window) {
                return new Promise((resolve) => {
                    window.speechSynthesis.cancel();
                    const utterance = new SpeechSynthesisUtterance(cleanText);
                    utterance.lang = accent === 'us' ? 'en-US' : 'en-GB';
                    utterance.rate = 0.9;
                    utterance.pitch = 1;
                    utterance.volume = 1;
                    
                    utterance.onend = () => {
                        if (element) this.resetAudioButton(element);
                        resolve({ type: 'synthesis', text: cleanText });
                    };
                    
                    utterance.onerror = () => {
                        if (element) this.resetAudioButton(element);
                        resolve(null);
                    };
                    
                    window.speechSynthesis.speak(utterance);
                });
            }
        } catch (error) {
            console.error('❌ خطا در SpeechSynthesis:', error);
        }
        
        if (element) {
            element.innerHTML = '🔇';
            element.title = 'سرویس صوتی در دسترس نیست';
            setTimeout(() => this.resetAudioButton(element), 2000);
        }
        
        return null;
    }

    // ✅ پخش فایل صوتی
    async playAudioFile(url, element = null) {
        if (!url) return false;
        
        if (element) {
            element.classList.add('playing');
            element.innerHTML = '<span class="loading-spinner">⏳</span>';
            element.disabled = true;
        }
        
        try {
            let audioUrl = url;
            if (!url.startsWith('http') && !url.startsWith('/') && !url.startsWith('data/')) {
                audioUrl = `data/audio/${url}`;
            }
            
            const audio = new Audio(audioUrl);
            return new Promise((resolve) => {
                audio.onended = () => {
                    if (element) {
                        setTimeout(() => {
                            element.classList.remove('playing');
                            this.resetAudioButton(element);
                        }, 300);
                    }
                    resolve(true);
                };
                
                audio.onerror = () => {
                    const parent = element?.closest('.example-item');
                    if (parent) {
                        const englishText = parent.querySelector('.example-english')?.textContent;
                        if (englishText && this.audioManager) {
                            setTimeout(async () => {
                                await this.playAudioWithFallback(englishText, this.currentAccent, element);
                            }, 500);
                        }
                    }
                    
                    if (element) {
                        element.classList.remove('playing');
                        this.resetAudioButton(element);
                    }
                    resolve(false);
                };
                
                audio.play().catch((error) => {
                    console.error('❌ خطا در پخش فایل صوتی:', error);
                    if (element) this.resetAudioButton(element);
                    resolve(false);
                });
            });
        } catch (error) {
            console.error('❌ خطا در دسترسی به فایل صوتی:', error);
            if (element) this.resetAudioButton(element);
            return false;
        }
    }

    // ✅ ریست دکمه صوتی
    resetAudioButton(element) {
        if (!element) return;
        
        const accent = element.dataset.accent || this.currentAccent;
        const accentName = accent === 'uk' ? 'بریتانیایی' : 'آمریکایی';
        
        element.innerHTML = `
            <span class="audio-icon">🔊</span>
            <span class="accent-badge">${accent === 'uk' ? '🇬🇧' : '🇺🇸'}</span>
        `;
        
        element.classList.remove('playing');
        element.disabled = false;
        element.title = `پخش تلفظ (لهجه ${accentName})`;
    }

    // ✅ متد bindAudioEvents
    bindAudioEvents() {
        // Event delegation برای دکمه‌های صوتی
        document.addEventListener('click', (e) => {
            const target = e.target;
            
            if (target.matches('.play-tts-btn') || target.closest('.play-tts-btn')) {
                const btn = target.matches('.play-tts-btn') ? target : target.closest('.play-tts-btn');
                this.handleAudioClick(btn, 'tts');
                return;
            }
            
            if (target.matches('.play-audio-file-btn') || target.closest('.play-audio-file-btn')) {
                const btn = target.matches('.play-audio-file-btn') ? target : target.closest('.play-audio-file-btn');
                this.handleAudioClick(btn, 'file');
                return;
            }
        });
    }

    // ✅ متد initEventListeners
    initEventListeners() {
        console.log('🔗 وصل کردن event listenerهای گرامر');
        // استفاده از Event Delegation برای کلیک‌های سراسری
        document.addEventListener('click', this.boundHandlers.handleGlobalClick);
        console.log('✅ event listenerهای اصلی با موفقیت وصل شدند');
    }

    // ✅ متد مدیریت کلیک‌های global
    handleGlobalClick(e) {
        const target = e.target;
        
        // 1. مدیریت تب‌ها
        const tabBtn = target.closest('.grammar-tab');
        if (tabBtn) {
            e.preventDefault();
            const index = parseInt(tabBtn.dataset.index);
            if (!isNaN(index)) this.switchTab(index);
            return;
        }
        
        // 2. مدیریت دکمه‌های آزمون
        if (target.closest('.btn-quiz-start')) {
            this.startQuiz();
            return;
        }
        
        if (target.id === 'btnCloseQuiz' || target.id === 'btnCloseFinal' || target.closest('.modal-close')) {
            this.closeModal();
            return;
        }
        
        if (target.id === 'btnRestartQuiz') {
            this.restartQuiz();
            return;
        }
        
        // 3. مدیریت دکمه‌های صوتی
        if (target.matches('.play-tts-btn') || target.closest('.play-tts-btn')) {
            const btn = target.matches('.play-tts-btn') ? target : target.closest('.play-tts-btn');
            this.handleAudioClick(btn, 'tts');
            return;
        }
        
        if (target.matches('.play-audio-file-btn') || target.closest('.play-audio-file-btn')) {
            const btn = target.matches('.play-audio-file-btn') ? target : target.closest('.play-audio-file-btn');
            this.handleAudioClick(btn, 'file');
            return;
        }
        
        // 4. مدیریت تمرین سریع
        const checkBtn = target.closest('.check-practice-btn');
        if (checkBtn) {
            this.handlePracticeCheck(checkBtn);
            return;
        }
        
        // 5. مدیریت آزمون
        if (target.closest('.btn-submit-answer')) {
            this.handleQuizAction(e);
            return;
        }
        
        if (target.closest('.btn-next-question')) {
            this.handleQuizAction(e);
            return;
        }
        
        if (target.closest('.btn-skip-question')) {
            this.handleQuizAction(e);
            return;
        }
        
        // 6. مدیریت دکمه ارسال تمرین تعاملی
        if (target.closest('.btn-submit-interactive')) {
            const container = target.closest('.interactive-container');
            const sectionId = container.dataset.sectionId;
            if (sectionId) {
                const section = this.findSectionById(sectionId);
                if (section) {
                    this.submitInteractiveAnswer(section);
                }
            }
            return;
        }
        
        // 7. مدیریت تغییر لهجه
        if (target.closest('.accent-btn')) {
            const btn = target.closest('.accent-btn');
            const accent = btn.dataset.accent;
            if (accent && accent !== this.currentAccent) {
                this.switchAccent(accent);
            }
            return;
        }

        // 8. مدیریت دکمه‌های تمرین تعاملی
        if (target.closest('.btn-reset-interactive')) {
            this.resetInteractiveExercise(target.closest('.interactive-container'));
            return;
        }
    }

    // ✅ متد تغییر لهجه
    switchAccent(accent) {
        this.currentAccent = accent;
        
        // به‌روزرسانی دکمه‌های لهجه
        document.querySelectorAll('.accent-btn').forEach(btn => {
            if (btn.dataset.accent === accent) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        
        // به‌روزرسانی دکمه‌های صوتی
        document.querySelectorAll('.play-tts-btn').forEach(btn => {
            btn.dataset.accent = accent;
            this.resetAudioButton(btn);
        });
        
        console.log(`✅ لهجه تغییر کرد به: ${accent === 'uk' ? 'بریتانیایی' : 'آمریکایی'}`);
    }

    // متد کمکی برای پیدا کردن سکشن بر اساس ID
    findSectionById(id) {
        if (!this.data || !this.data.topics) return null;
        
        for (const topic of this.data.topics) {
            if (topic.sections) {
                const found = topic.sections.find(s => s.id === id);
                if (found) return found;
            }
        }
        return null;
    }

    // ✅ متد مدیریت کلیک صدا
    async handleAudioClick(btn, type) {
        if (!btn) return;
        
        if (btn.classList.contains('playing') || btn.disabled) {
            return; // جلوگیری از کلیک‌های تکراری
        }
        
        if (type === 'tts') {
            const text = btn.dataset.audioText;
            const accent = btn.dataset.accent || this.currentAccent;
            if (text) await this.playAudioWithFallback(text, accent, btn);
        } else if (type === 'file') {
            const url = btn.dataset.src || btn.dataset.audioUrl;
            if (url) await this.playAudioFile(url, btn);
        }
    }

    // ✅ متد بررسی تمرین سریع
    handlePracticeCheck(btn) {
        const parent = btn.closest('.practice-item');
        const selected = parent.querySelector('input[name^="practice_"]:checked');
        const correctIndex = parseInt(btn.dataset.correct);
        const explanation = btn.dataset.explanation;
        
        if (!selected) {
            alert('لطفاً یک گزینه انتخاب کنید');
            return;
        }
        
        const selectedIndex = parseInt(selected.value);
        const isCorrect = selectedIndex === correctIndex;
        const feedback = parent.querySelector('.practice-feedback');
        
        feedback.innerHTML = `
            <div class="feedback ${isCorrect ? 'correct' : 'incorrect'}">
                <div class="feedback-icon">${isCorrect ? '✅' : '❌'}</div>
                <div class="feedback-content">
                    <strong>${isCorrect ? 'پاسخ صحیح!' : 'پاسخ نادرست'}</strong>
                    ${explanation ? `<p class="explanation">${this.extractText(explanation)}</p>` : ''}
                </div>
            </div>
        `;
        
        feedback.style.display = 'block';
        parent.querySelectorAll('input[type="radio"]').forEach(inp => inp.disabled = true);
        btn.disabled = true;
        btn.classList.add('checked');
    }

    // ✅ متد switchTab
    switchTab(index) {
        if (!this.data?.topics || index < 0 || index >= this.data.topics.length) return;
        
        this.activeTopicIndex = index;
        const container = document.getElementById('grammar-dynamic-content');
        
        if (container) {
            container.innerHTML = this.renderSections();
            this.updateTabStates();
            this.scrollToTop();
        }
    }
    
    // ✅ متد اسکرول به بالا
    scrollToTop() {
        const container = document.querySelector('.grammar-container');
        if (container) {
            container.scrollTop = 0;
        }
    }

    // ✅ متد رندر تب‌ها
    renderTabs() {
        if (!this.data.topics || !Array.isArray(this.data.topics)) return '';
        
        return this.data.topics.map((topic, index) => {
            const isActive = index === this.activeTopicIndex;
            const title = this.extractText(topic.title);
            const icon = topic.icon || '📚';
            const description = this.extractText(topic.description) || '';
            
            return `
                <button class="grammar-tab ${isActive ? 'active' : ''}"
                        data-index="${index}"
                        title="${description}">
                    <span class="tab-icon">${icon}</span>
                    <span class="tab-title">${title}</span>
                    ${description ? '<span class="tab-hint">ℹ️</span>' : ''}
                </button>
            `;
        }).join('');
    }

    // ✅ متد رندر بخش‌ها
    renderSections() {
        if (!this.data.topics || !this.data.topics[this.activeTopicIndex]) {
            return '<div class="no-content">محتوایی برای نمایش وجود ندارد</div>';
        }
        
        const sections = this.data.topics[this.activeTopicIndex].sections;
        if (!sections || !Array.isArray(sections)) {
            return '<div class="no-sections">بخشی یافت نشد</div>';
        }
        
        return sections.map((rawSection, sectionIndex) => {
            const section = this.normalizeSection(rawSection);
            if (!section || !section.type) return '';
            
            const sectionId = section.id || `section-${this.activeTopicIndex}-${sectionIndex}`;
            const sectionClass = `grammar-section ${section.type}-section`;
            
            let html = `<div id="${sectionId}" class="${sectionClass}" data-section-id="${sectionId}">`;
            
            const sectionTitle = this.extractText(section.title);
            if (sectionTitle) {
                html += `<h4 class="section-title">${sectionTitle}</h4>`;
            }
            
            const sectionDesc = this.extractText(section.description);
            if (sectionDesc) {
                html += `<p class="section-description">${sectionDesc}</p>`;
            }
            
            html += this.renderSectionContent(section);
            html += '</div>';
            
            return html;
        }).join('');
    }

    // ✅ متد رندر محتوای بخش
    renderSectionContent(section) {
        switch(section.type) {
            case 'mixed': 
                return this.renderMixedContent(section.content);
            case 'intro': 
                return `
                    <div class="intro-content">
                        ${section.icon ? `<span class="intro-icon">${section.icon}</span>` : ''}
                        <div class="intro-text">${this.extractText(section.text)}</div>
                    </div>`;
            case 'formula': 
                return `
                    <div class="formula-content">
                        <div class="formula-box">
                            <code class="formula-code">${this.extractText(section.formula || section.content)}</code>
                        </div>
                        ${section.examples ? this.renderExamples(section) : ''}
                    </div>`;
            case 'table': 
                return this.renderTable(section);
            case 'warning': 
                return `
                    <div class="warning-content warning-${section.severity || 'medium'}">
                        <div class="warning-header">
                            <span class="warning-icon">⚠️</span>
                            <h5>${this.extractText(section.title) || 'نکته مهم'}</h5>
                        </div>
                        <div class="warning-body">
                            ${this.extractText(section.text || section.content)}
                        </div>
                    </div>`;
            case 'examples': 
                return this.renderExamples(section);
            case 'interactive': 
                return this.renderInteractive(section);
            case 'comparison': 
                return this.renderComparison(section);
            case 'text': 
                return `
                    <div class="text-content">
                        ${this.extractText(section.value || section.content || section.text)}
                    </div>`;
            case 'quick_practice': 
                return this.renderQuickPractice(section);
            default:
                const fallbackContent = this.extractText(section.value || section.content || section.text);
                return fallbackContent ? 
                    `<div class="general-content">${fallbackContent}</div>` : 
                    '<div class="empty-content">[محتوای خالی]</div>';
        }
    }

    // ✅ سایر متدهای رندرینگ
    renderTable(section) {
        if (!section.headers || !section.rows) return '<p class="table-error">جدول نامعتبر است</p>';
        
        const headers = section.headers.map(h => `<th>${this.extractText(h)}</th>`).join('');
        const rows = section.rows.map(row => {
            const cells = row.cols ? 
                row.cols.map(c => `<td>${this.extractText(c)}</td>`).join('') :
                `<td>${this.extractText(row.col1 || '')}</td>
                 <td>${this.extractText(row.col2 || '')}</td>
                 <td>${this.extractText(row.col3 || '')}</td>`;
            
            const rowClass = row.highlight ? 'highlight-row' : '';
            return `<tr class="${rowClass}">${cells}</tr>`;
        }).join('');
        
        return `
            <div class="table-container">
                ${section.title ? `<div class="table-title">${this.extractText(section.title)}</div>` : ''}
                <table class="grammar-table">
                    <thead><tr>${headers}</tr></thead>
                    <tbody>${rows}</tbody>
                </table>
                ${section.note ? `<div class="table-note">${this.extractText(section.note)}</div>` : ''}
            </div>`;
    }

    renderExamples(section) {
        const items = section.items || section.examples || [];
        if (!items.length) return '<p class="no-examples">مثال‌هایی وجود ندارد</p>';
        
        return `
            <div class="examples-container">
                ${section.title ? `<h5 class="examples-title">${this.extractText(section.title)}</h5>` : ''}
                <ul class="examples-list">
                    ${items.map((item, index) => {
                        const englishText = this.fixExampleEnglish(item.en || item.english || item.example || '');
                        const persianText = this.extractText(item.fa || item.persian || item.translation || '');
                        const audioUrl = item.audio_file ? `data/audio/${item.audio_file}` : null;
                        const note = item.note ? this.extractText(item.note) : '';
                        
                        return `
                            <li class="example-item">
                                <div class="example-content">
                                    <div class="example-number">${index + 1}.</div>
                                    <div class="example-text">
                                        <div class="example-english">${englishText}</div>
                                        <div class="example-persian">${persianText}</div>
                                        ${note ? `<div class="example-note">📝 ${note}</div>` : ''}
                                    </div>
                                </div>
                                <div class="audio-controls">
                                    ${audioUrl ? `
                                        <button class="play-audio-file-btn" 
                                                data-src="${audioUrl}"
                                                title="پخش فایل صوتی">
                                            🎵
                                        </button>
                                    ` : ''}
                                    ${this.audioManager && englishText.trim() ? `
                                        <button class="play-tts-btn" 
                                                data-audio-text="${englishText.replace(/"/g, '&quot;')}"
                                                title="پخش تلفظ">
                                            🔊
                                        </button>
                                    ` : ''}
                                </div>
                            </li>`;
                    }).join('')}
                </ul>
            </div>`;
    }

    renderMixedContent(content) {
        if (!content || !Array.isArray(content)) return '';
        
        return content.map((item, index) => {
            if (!item) return '';
            
            if (typeof item === 'string') {
                return `<div class="text-content">${this.extractText(item)}</div>`;
            }
            
            if (!item.type) {
                return `<div class="text-content">${this.extractText(item)}</div>`;
            }
            
            switch(item.type) {
                case 'text': 
                    return `<div class="text-content">${this.extractText(item.value)}</div>`;
                case 'audio': 
                    return `
                        <div class="audio-content">
                            <button class="play-audio-file-btn" 
                                    data-src="${item.src}"
                                    title="پخش فایل صوتی">
                                🔊 پخش صدا
                            </button>
                        </div>`;
                case 'image': 
                    return `
                        <div class="image-content">
                            <img src="${item.src}" 
                                 alt="${item.alt || ''}" 
                                 loading="lazy" 
                                 class="grammar-image" />
                            ${item.caption ? `<div class="image-caption">${this.extractText(item.caption)}</div>` : ''}
                        </div>`;
                case 'video': 
                    return `
                        <div class="video-content">
                            <video src="${item.src}" 
                                   controls 
                                   class="grammar-video"></video>
                            ${item.caption ? `<div class="video-caption">${this.extractText(item.caption)}</div>` : ''}
                        </div>`;
                default: 
                    return `<div class="unknown-content">[نوع محتوای ناشناخته]</div>`;
            }
        }).join('');
    }

    renderQuickPractice(section) {
        const items = section.items || section.practice || [];
        if (!items.length) return '<p class="no-practice">تمرینی وجود ندارد</p>';
        
        return `
            <div class="quick-practice-container">
                <div class="practice-header">
                    <h4>${this.extractText(section.title) || 'تمرین سریع'}</h4>
                    ${section.description ? `<p class="practice-description">${this.extractText(section.description)}</p>` : ''}
                </div>
                <div class="practice-items">
                    ${items.map((item, index) => {
                        const question = this.fixQuestionText(item.question || item.q || '');
                        const options = (item.options || []).map(opt => this.fixOptionText(opt));
                        const correctIndex = item.correct_index !== undefined ? item.correct_index : 0;
                        const explanation = this.extractText(item.explanation);
                        const points = item.points || 5;
                        
                        return `
                            <div class="practice-item">
                                <div class="practice-question">
                                    <span class="question-number">${index + 1}.</span>
                                    <span class="question-text">${question}</span>
                                    <span class="question-points">(${points} امتیاز)</span>
                                </div>
                                <div class="practice-options">
                                    ${options.map((opt, optIndex) => `
                                        <label class="practice-option">
                                            <input type="radio" 
                                                   name="practice_${index}" 
                                                   value="${optIndex}" />
                                            <span class="option-marker">${String.fromCharCode(65 + optIndex)}.</span>
                                            <span class="option-text">${opt}</span>
                                        </label>
                                    `).join('')}
                                </div>
                                <button class="check-practice-btn" 
                                        data-correct="${correctIndex}" 
                                        data-explanation="${explanation || ''}">
                                    بررسی پاسخ
                                </button>
                                <div class="practice-feedback" style="display: none;"></div>
                            </div>`;
                    }).join('')}
                </div>
            </div>`;
    }

    renderComparison(section) {
        if (!section.columns || !section.rows) return '<p class="comparison-error">داده‌های مقایسه‌ای ناقص است</p>';
        
        const headers = section.columns.map(h => `<th>${this.extractText(h)}</th>`).join('');
        const rows = section.rows.map((row, index) => {
            const cells = row.cols ? 
                row.cols.map(c => `<td>${this.extractText(c)}</td>`).join('') :
                `<td>${this.extractText(row.col1 || '')}</td>
                 <td>${this.extractText(row.col2 || '')}</td>`;
            
            const rowClass = row.highlight ? 'highlight-row' : '';
            return `<tr class="${rowClass}" data-row="${index}">${cells}</tr>`;
        }).join('');
        
        return `
            <div class="comparison-container">
                <h4 class="section-title">${this.extractText(section.title) || 'مقایسه'}</h4>
                <div class="comparison-description">
                    ${this.extractText(section.description) || ''}
                </div>
                <div class="comparison-table-container">
                    <table class="comparison-table">
                        <thead><tr>${headers}</tr></thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
                ${section.note ? `<div class="comparison-note">📌 ${this.extractText(section.note)}</div>` : ''}
            </div>`;
    }

    // ==================== تمرین تعاملی - نسخه بهبود یافته ====================
    renderInteractive(section) {
        const activityType = section.activity_type || 'default';
        const prompt = this.extractText(section.prompt || 'تمرین تعاملی');
        const hint = this.extractText(section.hint || '');
        const timeLimit = section.time_limit ? `⏱️ محدودیت زمان: ${section.time_limit} ثانیه` : '';
        const sectionId = section.id || `interactive-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        let html = `
            <div class="interactive-container" data-section-id="${sectionId}">
                <div class="interactive-header">
                    <h4 class="section-title">${this.extractText(section.title) || 'تمرین تعاملی'}</h4>
                    <div class="interactive-prompt"><strong>📝 تمرین:</strong> ${prompt}</div>
                    ${timeLimit ? `<div class="interactive-time">${timeLimit}</div>` : ''}
                </div>
        `;
        
        if (hint) {
            html += `<div class="interactive-hint"><strong>💡 راهنمایی:</strong> ${hint}</div>`;
        }
        
        // نمایش اطلاعات سوال
        if (section.question || section.q) {
            const questionText = this.extractText(section.question || section.q);
            html += `
                <div class="interactive-question-display">
                    <div class="question-label">سوال:</div>
                    <div class="question-text">${questionText}</div>
                </div>
            `;
        }
        
        // نمایش مثال یا جمله پایه
        if (section.example || section.base_sentence || section.sentence) {
            const exampleText = this.extractText(section.example || section.base_sentence || section.sentence);
            const exampleLabel = section.example_label || (activityType === 'error_correction' ? 'جمله اشتباه:' : 'مثال:');
            html += `
                <div class="interactive-example-display">
                    <div class="example-label">${exampleLabel}</div>
                    <div class="example-text">${exampleText}</div>
                </div>
            `;
        }
        
        // نمایش گزینه‌ها برای سوالات چندگزینه‌ای
        if (section.options && Array.isArray(section.options)) {
            html += `
                <div class="interactive-options-display">
                    <div class="options-label">گزینه‌ها:</div>
                    <div class="options-list">
            `;
            
            section.options.forEach((option, index) => {
                const optionText = this.extractText(option);
                const letter = String.fromCharCode(65 + index);
                html += `
                    <div class="option-item">
                        <span class="option-letter">${letter}.</span>
                        <span class="option-text">${optionText}</span>
                    </div>
                `;
            });
            
            html += `
                    </div>
                </div>
            `;
        }
        
        // رندر محتوای بر اساس نوع فعالیت
        html += `<div class="interactive-content">`;
        
        switch(activityType) {
            case 'question_conversion':
                html += this.renderQuestionConversion(section);
                break;
            case 'collocation_identification':
                html += this.renderCollocationIdentification(section);
                break;
            case 'passive_voice_conversion':
                html += this.renderPassiveVoiceConversion(section);
                break;
            case 'error_correction':
                html += this.renderErrorCorrectionInteractive(section);
                break;
            case 'sentence_transformation':
                html += this.renderSentenceTransformationInteractive(section);
                break;
            case 'fill_in_the_blanks':
                html += this.renderFillInTheBlanksInteractive(section);
                break;
            case 'multiple_choice':
                html += this.renderMultipleChoiceInteractive(section);
                break;
            default:
                html += this.renderDefaultInteractive(section);
        }
        
        html += `</div>`;
        
        html += `
                <div class="interactive-actions">
                    <button class="btn-submit-interactive" data-section-id="${sectionId}">
                        ✅ ارسال پاسخ
                    </button>
                    <button class="btn-reset-interactive" data-section-id="${sectionId}">
                        🔄 شروع مجدد
                    </button>
                </div>
                <div class="interactive-feedback" id="feedback-${sectionId}" style="display: none;"></div>
            </div>
        `;
        
        return html;
    }

    renderQuestionConversion(section) {
        const baseSentence = this.extractText(section.base_sentence || section.example || '');
        const instruction = this.extractText(section.instruction || 'جمله زیر را به صورت سوالی بنویسید:');
        
        return `
            <div class="interactive-question-conversion">
                <div class="conversion-instruction">${instruction}</div>
                <div class="base-sentence-box">
                    <div class="base-label">جمله پایه:</div>
                    <div class="base-text">"${baseSentence}"</div>
                </div>
                <div class="input-group">
                    <label for="interactive-answer-${section.id || 'qc'}">پاسخ شما:</label>
                    <textarea id="interactive-answer-${section.id || 'qc'}" 
                              class="interactive-input" 
                              placeholder="سوال خود را اینجا بنویسید..."
                              rows="3"></textarea>
                    <div class="input-hint">دقت کنید که سوال با علامت سوال (؟) پایان یابد</div>
                </div>
            </div>
        `;
    }

    renderCollocationIdentification(section) {
        const sentence = this.extractText(section.sentence || section.example || '');
        const options = section.options || [];
        const instruction = this.extractText(section.instruction || 'گزینه مناسب برای جای خالی را انتخاب کنید:');
        
        // پیدا کردن جای خالی در جمله
        let processedSentence = sentence;
        if (sentence.includes('___') || sentence.includes('...')) {
            processedSentence = sentence.replace(/___|\.\.\./g, '<span class="blank-placeholder">_______</span>');
        }
        
        return `
            <div class="interactive-collocation-identification">
                <div class="collocation-instruction">${instruction}</div>
                <div class="collocation-sentence-box">
                    <div class="sentence-label">جمله:</div>
                    <div class="sentence-text">${processedSentence}</div>
                </div>
                <div class="collocation-options">
                    <div class="options-label">گزینه‌های ممکن:</div>
                    <div class="options-grid">
                        ${options.map((option, index) => {
                            const optionText = this.extractText(option);
                            return `
                                <label class="collocation-option">
                                    <input type="radio" 
                                           name="collocation-option-${section.id || 'ci'}" 
                                           value="${index}">
                                    <span class="option-marker">${String.fromCharCode(65 + index)}</span>
                                    <span class="option-text">${optionText}</span>
                                </label>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    renderPassiveVoiceConversion(section) {
        const baseSentence = this.extractText(section.base_sentence || section.example || '');
        const instruction = this.extractText(section.instruction || 'جمله زیر را به حالت مجهول تبدیل کنید:');
        
        return `
            <div class="interactive-passive-voice">
                <div class="passive-instruction">${instruction}</div>
                <div class="base-sentence-box">
                    <div class="base-label">جمله معلول:</div>
                    <div class="base-text active-voice">"${baseSentence}"</div>
                </div>
                <div class="input-group">
                    <label for="passive-answer-${section.id || 'pv'}">جمله مجهول:</label>
                    <textarea id="passive-answer-${section.id || 'pv'}" 
                              class="interactive-input" 
                              placeholder="جمله مجهول را اینجا بنویسید..."
                              rows="3"></textarea>
                    <div class="input-hint">فرمول: مفعول + فعل to be + past participle + by + فاعل</div>
                </div>
            </div>
        `;
    }

    renderErrorCorrectionInteractive(section) {
        const sentence = this.extractText(section.sentence || section.example || '');
        const errorCount = section.error_count || 1;
        const instruction = this.extractText(section.instruction || 'اشتباه(های) جمله زیر را اصلاح کنید:');
        
        return `
            <div class="interactive-error-correction">
                <div class="error-instruction">
                    ${instruction}
                    ${errorCount > 1 ? `<span class="error-count">(${errorCount} اشتباه)</span>` : ''}
                </div>
                <div class="error-sentence-box">
                    <div class="error-label">جمله اشتباه:</div>
                    <div class="error-text">
                        <span class="error-mark">✗</span>
                        "${sentence}"
                    </div>
                </div>
                <div class="input-group">
                    <label for="error-answer-${section.id || 'ec'}">جمله اصلاح شده:</label>
                    <textarea id="error-answer-${section.id || 'ec'}" 
                              class="interactive-input" 
                              placeholder="جمله اصلاح شده را اینجا بنویسید..."
                              rows="3"></textarea>
                    <div class="input-hint">تمام اشتباهات را اصلاح کنید</div>
                </div>
            </div>
        `;
    }

    renderSentenceTransformationInteractive(section) {
        const baseSentence = this.extractText(section.base_sentence || section.example || '');
        const instruction = this.extractText(section.instruction || 'جمله زیر را با استفاده از کلمه داده شده بازنویسی کنید:');
        const keyword = section.keyword ? this.extractText(section.keyword) : '';
        
        return `
            <div class="interactive-sentence-transformation">
                <div class="transformation-instruction">${instruction}</div>
                <div class="base-sentence-box">
                    <div class="base-label">جمله اصلی:</div>
                    <div class="base-text">"${baseSentence}"</div>
                </div>
                ${keyword ? `
                    <div class="keyword-box">
                        <div class="keyword-label">کلمه کلیدی:</div>
                        <div class="keyword-text">${keyword}</div>
                    </div>
                ` : ''}
                <div class="input-group">
                    <label for="transformation-answer-${section.id || 'st'}">جمله تبدیل شده:</label>
                    <textarea id="transformation-answer-${section.id || 'st'}" 
                              class="interactive-input" 
                              placeholder="جمله تبدیل شده را اینجا بنویسید..."
                              rows="3"></textarea>
                </div>
            </div>
        `;
    }

    renderFillInTheBlanksInteractive(section) {
        const text = this.extractText(section.text || section.example || '');
        const blanks = section.blanks || [];
        const instruction = this.extractText(section.instruction || 'جاهای خالی را با کلمات مناسب پر کنید:');
        
        // جایگزینی جای خالی‌ها با input
        let processedText = text;
        let blankIndex = 0;
        
        while (processedText.includes('___') && blankIndex < blanks.length) {
            const blank = blanks[blankIndex];
            const placeholder = blank.hint ? ` (${blank.hint})` : '';
            const inputId = `blank-${section.id || 'fb'}-${blankIndex}`;
            const inputHtml = `
                <input type="text" 
                       id="${inputId}"
                       class="blank-input" 
                       data-blank="${blankIndex}"
                       placeholder="${placeholder}"
                       style="width: ${blank.width || '120px'}">
                <span class="blank-number">${blankIndex + 1}</span>
            `;
            
            processedText = processedText.replace('___', inputHtml);
            blankIndex++;
        }
        
        // اگر هنوز جای خالی‌هایی باقی مانده
        processedText = processedText.replace(/___/g, '<span class="blank-placeholder">_______</span>');
        
        return `
            <div class="interactive-fill-blanks">
                <div class="fill-instruction">${instruction}</div>
                <div class="fill-text-box">
                    <div class="text-label">متن:</div>
                    <div class="text-content">${processedText}</div>
                </div>
            </div>
        `;
    }

    renderMultipleChoiceInteractive(section) {
        const question = this.extractText(section.question || section.q || '');
        const options = section.options || [];
        const instruction = this.extractText(section.instruction || 'گزینه صحیح را انتخاب کنید:');
        
        return `
            <div class="interactive-multiple-choice">
                <div class="mc-instruction">${instruction}</div>
                <div class="mc-question-box">
                    <div class="question-label">سوال:</div>
                    <div class="question-text">${question}</div>
                </div>
                <div class="mc-options">
                    <div class="options-label">گزینه‌ها:</div>
                    <div class="options-grid">
                        ${options.map((option, index) => {
                            const optionText = this.extractText(option);
                            return `
                                <label class="mc-option">
                                    <input type="radio" 
                                           name="mc-answer-${section.id || 'mc'}" 
                                           value="${index}">
                                    <span class="option-marker">${String.fromCharCode(65 + index)}</span>
                                    <span class="option-text">${optionText}</span>
                                </label>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    renderDefaultInteractive(section) {
        const question = this.extractText(section.question || section.q || section.prompt || '');
        
        return `
            <div class="interactive-default">
                ${question ? `
                    <div class="default-question">
                        <div class="question-label">سوال:</div>
                        <div class="question-text">${question}</div>
                    </div>
                ` : ''}
                <div class="input-group">
                    <label for="default-answer-${section.id || 'def'}">پاسخ شما:</label>
                    <textarea id="default-answer-${section.id || 'def'}" 
                              class="interactive-input" 
                              placeholder="پاسخ خود را اینجا بنویسید..."
                              rows="4"></textarea>
                </div>
            </div>
        `;
    }

    // ✅ متد جدید: ریست تمرین تعاملی
    resetInteractiveExercise(container) {
        if (!container) return;
        
        // پاک کردن inputها
        const inputs = container.querySelectorAll('input[type="text"], input[type="radio"], input[type="checkbox"], textarea');
        inputs.forEach(input => {
            if (input.type === 'radio' || input.type === 'checkbox') {
                input.checked = false;
            } else {
                input.value = '';
            }
            input.disabled = false;
        });
        
        // پاک کردن بازخورد
        const feedback = container.querySelector('.interactive-feedback');
        if (feedback) {
            feedback.innerHTML = '';
            feedback.style.display = 'none';
        }
        
        // فعال کردن دکمه ارسال
        const submitBtn = container.querySelector('.btn-submit-interactive');
        if (submitBtn) {
            submitBtn.disabled = false;
        }
        
        console.log('✅ تمرین تعاملی ریست شد');
    }

    // ✅ متد جدید: ارسال پاسخ تمرین تعاملی (بهبود یافته)
    submitInteractiveAnswer(section) {
        const activityType = section.activity_type || 'default';
        let userAnswer = '';
        let isCorrect = false;
        let correctAnswer = '';
        let explanation = '';
        
        // دریافت پاسخ کاربر بر اساس نوع فعالیت
        switch(activityType) {
            case 'question_conversion':
                const qcAnswer = document.querySelector(`#interactive-answer-${section.id || 'qc'}`);
                userAnswer = qcAnswer ? qcAnswer.value.trim() : '';
                break;
                
            case 'collocation_identification':
                const ciInput = document.querySelector(`input[name="collocation-option-${section.id || 'ci'}"]:checked`);
                userAnswer = ciInput ? ciInput.value : '';
                break;
                
            case 'passive_voice_conversion':
                const pvAnswer = document.querySelector(`#passive-answer-${section.id || 'pv'}`);
                userAnswer = pvAnswer ? pvAnswer.value.trim() : '';
                break;
                
            case 'error_correction':
                const ecAnswer = document.querySelector(`#error-answer-${section.id || 'ec'}`);
                userAnswer = ecAnswer ? ecAnswer.value.trim() : '';
                break;
                
            case 'sentence_transformation':
                const stAnswer = document.querySelector(`#transformation-answer-${section.id || 'st'}`);
                userAnswer = stAnswer ? stAnswer.value.trim() : '';
                break;
                
            case 'fill_in_the_blanks':
                const blankInputs = document.querySelectorAll(`#${section.id || 'fb'} .blank-input`);
                userAnswer = Array.from(blankInputs).map(input => input.value.trim()).join('|');
                break;
                
            case 'multiple_choice':
                const mcInput = document.querySelector(`input[name="mc-answer-${section.id || 'mc'}"]:checked`);
                userAnswer = mcInput ? mcInput.value : '';
                break;
                
            default:
                const defaultAnswer = document.querySelector(`#default-answer-${section.id || 'def'}`);
                userAnswer = defaultAnswer ? defaultAnswer.value.trim() : '';
        }
        
        // بررسی صحت پاسخ
        if (section.solutions && section.solutions.length > 0) {
            correctAnswer = section.solutions[0];
            
            if (activityType === 'multiple_choice' || activityType === 'collocation_identification') {
                isCorrect = parseInt(userAnswer) === parseInt(correctAnswer);
            } else {
                // برای پاسخ‌های متنی، بررسی تطابق جزئی
                isCorrect = this.isInteractiveAnswerCorrect(userAnswer, correctAnswer, activityType);
            }
            
            explanation = this.extractText(section.explanation) || '';
        }
        
        // نمایش نتیجه
        const sectionId = section.id || `interactive-${Date.now()}`;
        const feedbackId = `feedback-${sectionId}`;
        const feedback = document.getElementById(feedbackId);
        
        if (feedback) {
            const resultClass = isCorrect ? 'correct' : 'incorrect';
            const resultIcon = isCorrect ? '✅' : '❌';
            const resultTitle = isCorrect ? 'آفرین! پاسخ صحیح است.' : 'پاسخ نادرست';
            
            let resultHTML = `
                <div class="result-content ${resultClass}">
                    <div class="result-header">
                        <span class="result-icon">${resultIcon}</span>
                        <h5>${resultTitle}</h5>
                    </div>
            `;
            
            if (!isCorrect && correctAnswer) {
                resultHTML += `<div class="correct-answer"><strong>پاسخ صحیح:</strong> ${correctAnswer}</div>`;
            }
            
            if (explanation) {
                resultHTML += `<div class="result-explanation">${explanation}</div>`;
            }
            
            if (section.points) {
                resultHTML += `<div class="result-points">${isCorrect ? '+' + section.points : '0'} امتیاز</div>`;
            }
            
            resultHTML += `</div>`;
            
            feedback.innerHTML = resultHTML;
            feedback.style.display = 'block';
            
            // غیرفعال کردن دکمه ارسال
            const submitBtn = document.querySelector(`button[data-section-id="${sectionId}"]`);
            if (submitBtn) {
                submitBtn.disabled = true;
            }
        }
    }

    // ✅ متد بهبود یافته برای بررسی صحت پاسخ تعاملی
    isInteractiveAnswerCorrect(userAnswer, correctAnswer, activityType = 'default') {
        if (!userAnswer || !correctAnswer) return false;
        
        const normalizedUser = userAnswer.toLowerCase().trim();
        const normalizedCorrect = correctAnswer.toLowerCase().trim();
        
        // تطابق دقیق
        if (normalizedUser === normalizedCorrect) {
            return true;
        }
        
        // برای برخی فعالیت‌ها، تطابق جزئی قابل قبول است
        if (activityType === 'error_correction' || activityType === 'sentence_transformation') {
            // حذف فاصله‌های اضافی و علائم نگارشی
            const cleanUser = normalizedUser.replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ');
            const cleanCorrect = normalizedCorrect.replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ');
            
            if (cleanUser === cleanCorrect) {
                return true;
            }
            
            // تطابق کلمات کلیدی
            const userWords = new Set(cleanUser.split(' '));
            const correctWords = new Set(cleanCorrect.split(' '));
            const intersection = new Set([...userWords].filter(x => correctWords.has(x)));
            
            // اگر 80% کلمات مشترک باشند
            const similarity = intersection.size / correctWords.size;
            return similarity >= 0.8;
        }
        
        return false;
    }

    // ==================== بخش آزمون پیشرفته ====================
    startQuiz() {
        if (this.quizQuestions.length === 0) {
            alert('آزمونی برای این درس تعریف نشده است.');
            return;
        }
        
        this.currentQIndex = 0;
        this.score = 0;
        this.totalPoints = 0;
        this.userAnswers = [];
        this.startTime = new Date();
        this.showQuizModal();
        this.renderQuestion();
        
        if (this.data.quiz?.time_limit_seconds) {
            this.startTimer(this.data.quiz.time_limit_seconds);
        }
        
        console.log('🎯 آزمون گرامر شروع شد');
    }

    showQuizModal() {
        const modal = document.getElementById('grammarQuizModal');
        const modalBody = document.getElementById('quizModalBody');
        
        if (!modal || !modalBody) {
            console.error('❌ المان‌های مدال آزمون یافت نشدند');
            return;
        }
        
        modal.style.display = 'block';
        
        const quizTitle = this.data.quiz?.title || 'آزمون گرامر';
        const totalQuestions = this.quizQuestions.length;
        const totalPoints = this.quizQuestions.reduce((sum, q) => sum + (q.points || 10), 0);
        const timeLimit = this.data.quiz?.time_limit_seconds;
        
        modalBody.innerHTML = `
            <div class="quiz-modal-container">
                <div class="quiz-header">
                    <h2>${this.extractText(quizTitle)}</h2>
                    <div class="quiz-meta">
                        <span class="meta-item">📋 ${totalQuestions} سوال</span>
                        <span class="meta-item">⭐ ${totalPoints} امتیاز</span>
                        ${timeLimit ? `<span class="meta-item">⏱️ ${this.formatTime(timeLimit)}</span>` : ''}
                    </div>
                </div>
                <div id="quizContent" class="quiz-content"></div>
                <div class="quiz-instructions">
                    <h4>📝 دستورالعمل آزمون:</h4>
                    <ul>
                        <li>برای هر سوال فقط یک پاسخ صحیح وجود دارد</li>
                        <li>می‌توانید سوالات را رد کنید و بعداً به آنها بازگردید</li>
                        <li>پس از ارسال پاسخ، بازخورد فوری دریافت خواهید کرد</li>
                        <li>${timeLimit ? `این آزمون ${Math.floor(timeLimit/60)} دقیقه زمان دارد` : 'این آزمون محدودیت زمانی ندارد'}</li>
                    </ul>
                </div>
            </div>
        `;
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    startTimer(seconds) {
        let timeLeft = seconds;
        const timeDisplay = document.getElementById('timeRemaining');
        
        if (!timeDisplay) {
            const timerHTML = `
                <div id="quizTimer" class="quiz-timer">
                    ⏰ زمان باقی‌مانده: <span id="timeRemaining">${this.formatTime(timeLeft)}</span>
                </div>
            `;
            document.querySelector('.quiz-header').insertAdjacentHTML('beforeend', timerHTML);
        }
        
        if (this.timerInterval) clearInterval(this.timerInterval);
        
        this.timerInterval = setInterval(() => {
            timeLeft--;
            
            const displayElement = document.getElementById('timeRemaining');
            if (displayElement) {
                displayElement.textContent = this.formatTime(timeLeft);
            }
            
            const timerElement = document.getElementById('quizTimer');
            if (timerElement) {
                if (timeLeft <= 60) {
                    timerElement.classList.add('danger');
                } else if (timeLeft <= 180) {
                    timerElement.classList.add('warning');
                }
            }
            
            if (timeLeft <= 0) {
                clearInterval(this.timerInterval);
                this.endQuiz();
            }
        }, 1000);
    }

    // ✅ متد بهبود یافته برای رندر سوالات
    renderQuestion() {
        if (this.currentQIndex >= this.quizQuestions.length) {
            this.endQuiz();
            return;
        }
        
        const question = this.quizQuestions[this.currentQIndex];
        const quizContent = document.getElementById('quizContent');
        
        if (!quizContent) return;
        
        const questionText = this.extractText(question.q || question.question || '');
        const questionType = question.type || 'multiple_choice';
        const questionPoints = question.points || 10;
        const questionNumber = this.currentQIndex + 1;
        const totalQuestions = this.quizQuestions.length;
        
        // پیشرفت آزمون
        const progressPercent = (this.currentQIndex / this.quizQuestions.length) * 100;
        
        const questionContainer = document.createElement('div');
        questionContainer.className = 'quiz-question-container';
        questionContainer.dataset.questionId = question.id || this.currentQIndex;
        questionContainer.dataset.questionType = questionType;
        
        // HTML سوال
        questionContainer.innerHTML = `
            <div class="quiz-progress">
                <div class="progress-info">
                    <span class="progress-text">سوال ${questionNumber} از ${totalQuestions}</span>
                    <span class="progress-points">${questionPoints} امتیاز</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${progressPercent}%"></div>
                </div>
            </div>
            
            <div class="question-header">
                <h3 class="question-title">${questionText}</h3>
                ${this.audioManager && questionText ? `
                    <button class="play-tts-btn question-audio" 
                            data-audio-text="${questionText.replace(/"/g, '&quot;')}"
                            title="پخش سوال">
                        🔊
                    </button>
                ` : ''}
            </div>
            
            <div class="question-body" id="questionBody">
                ${this.renderQuestionBody(question)}
            </div>
            
            <div class="question-actions">
                <button class="btn-skip-question" ${this.currentQIndex === this.quizQuestions.length - 1 ? 'disabled' : ''}>
                    ⏭️ رد کردن
                </button>
                <button class="btn-submit-answer">
                    ✅ ارسال پاسخ
                </button>
                <button class="btn-next-question" style="display: none;">
                    ➡️ سوال بعدی
                </button>
            </div>
            
            <div class="question-navigation">
                ${this.currentQIndex > 0 ? `
                    <button class="btn-prev-question">⬅️ سوال قبلی</button>
                ` : ''}
                <div class="navigation-info">
                    ${question.hint ? `<span class="question-hint">💡 ${this.extractText(question.hint)}</span>` : ''}
                </div>
            </div>
        `;
        
        quizContent.innerHTML = '';
        quizContent.appendChild(questionContainer);
        
        // اضافه کردن event listenerها
        this.bindQuestionEvents();
    }

    bindQuestionEvents() {
        // سوال قبلی
        const prevBtn = document.querySelector('.btn-prev-question');
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (this.currentQIndex > 0) {
                    this.currentQIndex--;
                    this.renderQuestion();
                }
            });
        }
    }

    renderQuestionBody(question) {
        const questionType = question.type || 'multiple_choice';
        
        switch(questionType) {
            case 'multiple_choice':
                return this.renderMultipleChoiceQuiz(question);
            case 'fill_blank':
                return this.renderFillBlankQuiz(question);
            case 'true_false':
                return this.renderTrueFalseQuiz(question);
            case 'matching':
                return this.renderMatchingQuiz(question);
            case 'error_correction':
                return this.renderErrorCorrectionQuiz(question);
            case 'sentence_transformation':
                return this.renderSentenceTransformationQuiz(question);
            case 'multiple_select':
                return this.renderMultipleSelectQuiz(question);
            case 'contextual_example':
                return this.renderContextualExampleQuiz(question);
            case 'ordering':
                return this.renderOrderingQuiz(question);
            case 'categorization':
                return this.renderCategorizationQuiz(question);
            default:
                return this.renderMultipleChoiceQuiz(question);
        }
    }

    renderMultipleChoiceQuiz(question) {
        const options = question.options || [];
        const shuffledOptions = this.shuffleArray([...options]);
        
        return `
            <div class="multiple-choice-options">
                ${shuffledOptions.map((opt, i) => {
                    const optionText = this.extractText(opt);
                    return `
                        <label class="option-label">
                            <input type="radio" 
                                   name="quiz_answer" 
                                   value="${i}"
                                   data-original-index="${options.indexOf(opt)}">
                            <span class="option-letter">${String.fromCharCode(65 + i)}</span>
                            <span class="option-text">${optionText}</span>
                            ${this.audioManager && optionText ? `
                                <button class="play-tts-btn option-audio" 
                                        data-audio-text="${optionText.replace(/"/g, '&quot;')}"
                                        title="پخش گزینه">
                                    🔊
                                </button>
                            ` : ''}
                        </label>
                    `;
                }).join('')}
            </div>`;
    }

    renderFillBlankQuiz(question) {
        const sentence = this.extractText(question.sentence || question.question || '');
        const blanks = question.blanks || 1;
        
        let processedSentence = sentence;
        for (let i = 0; i < blanks; i++) {
            processedSentence = processedSentence.replace(
                '___',
                `<input type="text" 
                        class="blank-input quiz-blank" 
                        data-blank="${i}"
                        placeholder="پاسخ ${i + 1}"
                        style="width: ${question.blank_width || '120px'}">`
            );
        }
        
        return `
            <div class="fill-blank-container">
                <div class="blank-instruction">جاهای خالی را پر کنید:</div>
                <div class="blank-sentence">${processedSentence}</div>
            </div>`;
    }

    renderTrueFalseQuiz(question) {
        return `
            <div class="true-false-options">
                <label class="option-label true-option">
                    <input type="radio" name="quiz_answer" value="true">
                    <span class="option-text">✅ صحیح</span>
                </label>
                <label class="option-label false-option">
                    <input type="radio" name="quiz_answer" value="false">
                    <span class="option-text">❌ غلط</span>
                </label>
            </div>`;
    }

    renderMatchingQuiz(question) {
        const leftItems = question.left_items || [];
        const rightItems = question.right_items || [];
        const shuffledRight = this.shuffleArray([...rightItems]);
        
        return `
            <div class="matching-container">
                <div class="matching-instruction">${this.extractText(question.instruction || 'عبارات سمت چپ را به عبارات مناسب در سمت راست وصل کنید:')}</div>
                <div class="matching-pairs">
                    ${leftItems.map((leftItem, index) => `
                        <div class="matching-row" data-index="${index}">
                            <div class="matching-left">${this.extractText(leftItem)}</div>
                            <div class="matching-arrow">→</div>
                            <select class="matching-select" data-left-index="${index}">
                                <option value="">انتخاب کنید</option>
                                ${shuffledRight.map((rightItem, i) => `
                                    <option value="${i}">${this.extractText(rightItem)}</option>
                                `).join('')}
                            </select>
                        </div>
                    `).join('')}
                </div>
            </div>`;
    }

    renderErrorCorrectionQuiz(question) {
        const sentence = this.extractText(question.sentence || '');
        const errorCount = question.error_count || 1;
        
        return `
            <div class="error-correction-quiz">
                <div class="error-instruction">
                    ${errorCount > 1 ? 
                        `جمله زیر دارای ${errorCount} اشتباه است. آن را اصلاح کنید:` : 
                        'جمله زیر دارای یک اشتباه است. آن را اصلاح کنید:'}
                </div>
                <div class="error-sentence-box">
                    <div class="error-mark">✗</div>
                    <div class="error-text">${sentence}</div>
                </div>
                <div class="correction-input">
                    <textarea class="correction-textarea" 
                              placeholder="جمله اصلاح شده را اینجا بنویسید..."
                              rows="3"></textarea>
                </div>
            </div>`;
    }

    renderSentenceTransformationQuiz(question) {
        const baseSentence = this.extractText(question.base_sentence || '');
        const instruction = this.extractText(question.instruction || 'جمله را طبق دستور داده شده تغییر دهید:');
        
        return `
            <div class="sentence-transformation-quiz">
                <div class="transformation-instruction">${instruction}</div>
                <div class="base-sentence-box">
                    <div class="base-text">${baseSentence}</div>
                </div>
                <div class="transformation-input">
                    <textarea class="transformation-textarea" 
                              placeholder="جمله تبدیل شده را اینجا بنویسید..."
                              rows="3"></textarea>
                </div>
            </div>`;
    }

    renderMultipleSelectQuiz(question) {
        const options = question.options || [];
        const correctCount = question.correct_count || 1;
        
        return `
            <div class="multiple-select-container">
                <div class="select-instruction">
                    ${correctCount > 1 ? 
                        `${correctCount} گزینه صحیح را انتخاب کنید:` : 
                        'تمام گزینه‌های صحیح را انتخاب کنید:'}
                </div>
                <div class="multiple-select-options">
                    ${options.map((opt, i) => `
                        <label class="option-label">
                            <input type="checkbox" 
                                   name="quiz_answer" 
                                   value="${i}">
                            <span class="option-text">${this.extractText(opt)}</span>
                        </label>
                    `).join('')}
                </div>
            </div>`;
    }

    renderContextualExampleQuiz(question) {
        const context = this.extractText(question.context || '');
        const instruction = this.extractText(question.instruction || 'جمله مناسب را بنویسید:');
        
        return `
            <div class="contextual-example-container">
                <div class="context-box">
                    <div class="context-title">📖 متن:</div>
                    <div class="context-text">${context}</div>
                </div>
                <div class="example-instruction">${instruction}</div>
                <div class="example-input">
                    <textarea class="example-textarea" 
                              placeholder="پاسخ خود را اینجا بنویسید..."
                              rows="4"></textarea>
                </div>
            </div>`;
    }

    renderOrderingQuiz(question) {
        const items = question.items || [];
        const shuffledItems = this.shuffleArray([...items]);
        
        return `
            <div class="ordering-container">
                <div class="ordering-instruction">گزینه‌ها را به ترتیب صحیح مرتب کنید:</div>
                <div class="ordering-items" id="orderingItems">
                    ${shuffledItems.map((item, index) => `
                        <div class="ordering-item" data-index="${index}" data-original="${items.indexOf(item)}">
                            <span class="ordering-handle">☰</span>
                            <span class="ordering-text">${this.extractText(item)}</span>
                            <span class="ordering-number">${index + 1}</span>
                        </div>
                    `).join('')}
                </div>
            </div>`;
    }

    renderCategorizationQuiz(question) {
        const items = question.items || [];
        const categories = question.categories || [];
        
        return `
            <div class="categorization-container">
                <div class="categorization-instruction">عبارات را در دسته‌های مناسب قرار دهید:</div>
                <div class="categories-container">
                    ${categories.map((category, catIndex) => `
                        <div class="category-box" data-category="${catIndex}">
                            <div class="category-title">${this.extractText(category)}</div>
                            <div class="category-items" id="category_${catIndex}"></div>
                        </div>
                    `).join('')}
                </div>
                <div class="items-container" id="categorizationItems">
                    ${items.map((item, index) => `
                        <div class="categorization-item" data-item="${index}" draggable="true">
                            ${this.extractText(item)}
                        </div>
                    `).join('')}
                </div>
            </div>`;
    }

    // ✅ متد کمکی برای تصادفی‌سازی آرایه
    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    // ✅ مدیریت رویدادهای آزمون
    handleQuizAction(e) {
        const target = e.target;
        
        // ارسال پاسخ
        if (target.closest('.btn-submit-answer')) {
            this.submitQuizAnswer();
            return;
        }
        
        // سوال بعدی
        if (target.closest('.btn-next-question') || target.closest('.btn-continue-quiz')) {
            this.nextQuestion();
            return;
        }
        
        // رد کردن
        if (target.closest('.btn-skip-question')) {
            this.nextQuestion();
            return;
        }
        
        // سوال قبلی
        if (target.closest('.btn-prev-question')) {
            if (this.currentQIndex > 0) {
                this.currentQIndex--;
                this.renderQuestion();
            }
            return;
        }
    }

    submitQuizAnswer() {
        const question = this.quizQuestions[this.currentQIndex];
        let userAnswer = null;
        let isCorrect = false;
        
        // دریافت پاسخ کاربر بر اساس نوع سوال
        switch(question.type) {
            case 'multiple_choice':
                const selectedRadio = document.querySelector('input[name="quiz_answer"]:checked');
                if (selectedRadio) {
                    userAnswer = parseInt(selectedRadio.dataset.originalIndex);
                    isCorrect = userAnswer === question.correct_index;
                }
                break;
                
            case 'true_false':
                const selectedTF = document.querySelector('input[name="quiz_answer"]:checked');
                if (selectedTF) {
                    userAnswer = selectedTF.value === 'true';
                    isCorrect = userAnswer === question.correct_answer;
                }
                break;
                
            case 'fill_blank':
                const blankInputs = document.querySelectorAll('.quiz-blank');
                userAnswer = Array.from(blankInputs).map(input => input.value.trim());
                isCorrect = this.checkFillBlankAnswer(userAnswer, question.correct_answer, question.blanks);
                break;
                
            case 'matching':
                const selectElements = document.querySelectorAll('.matching-select');
                userAnswer = Array.from(selectElements).map(select => parseInt(select.value));
                isCorrect = this.checkMatchingAnswer(userAnswer, question);
                break;
                
            case 'error_correction':
            case 'sentence_transformation':
            case 'contextual_example':
                const textarea = document.querySelector('.correction-textarea, .transformation-textarea, .example-textarea');
                if (textarea) {
                    userAnswer = textarea.value.trim();
                    isCorrect = this.isInteractiveAnswerCorrect(userAnswer, question.correct_answer, question.type);
                }
                break;
                
            case 'multiple_select':
                const checkboxes = document.querySelectorAll('input[name="quiz_answer"]:checked');
                userAnswer = Array.from(checkboxes).map(cb => parseInt(cb.value));
                isCorrect = this.checkMultipleSelectAnswer(userAnswer, question.correct_indices);
                break;
                
            case 'ordering':
                const orderingItems = document.querySelectorAll('.ordering-item');
                userAnswer = Array.from(orderingItems).map(item => parseInt(item.dataset.original));
                isCorrect = this.checkOrderingAnswer(userAnswer);
                break;
                
            default:
                console.warn('نوع سوال ناشناخته:', question.type);
        }
        
        // ذخیره نتیجه
        const points = isCorrect ? (question.points || 10) : 0;
        
        this.userAnswers.push({
            questionId: question.id || this.currentQIndex,
            questionType: question.type,
            userAnswer,
            isCorrect,
            points,
            timestamp: new Date().toISOString()
        });
        
        if (isCorrect) {
            this.score++;
            this.totalPoints += points;
        }
        
        // نمایش بازخورد
        this.showQuizFeedback(question, isCorrect, userAnswer);
    }

    // ✅ متدهای کمکی برای بررسی انواع سوالات
    checkFillBlankAnswer(userAnswers, correctAnswers, blanks) {
        if (!Array.isArray(userAnswers) || !Array.isArray(correctAnswers)) {
            return userAnswers === correctAnswers;
        }
        
        // تطابق آرایه‌ها
        if (userAnswers.length !== correctAnswers.length) {
            return false;
        }
        
        // بررسی هر جای خالی
        for (let i = 0; i < userAnswers.length; i++) {
            const normalizedUser = userAnswers[i].toLowerCase().trim();
            const normalizedCorrect = Array.isArray(correctAnswers[i]) ? 
                correctAnswers[i].map(a => a.toLowerCase().trim()) : 
                [correctAnswers[i].toLowerCase().trim()];
            
            if (!normalizedCorrect.includes(normalizedUser)) {
                return false;
            }
        }
        
        return true;
    }

    checkMatchingAnswer(userSelections, question) {
        const correctMapping = question.mapping || question.correct_mapping || [];
        
        if (userSelections.length !== correctMapping.length) {
            return false;
        }
        
        for (let i = 0; i < userSelections.length; i++) {
            if (userSelections[i] !== correctMapping[i]) {
                return false;
            }
        }
        
        return true;
    }

    checkMultipleSelectAnswer(userSelections, correctIndices) {
        if (!Array.isArray(userSelections) || !Array.isArray(correctIndices)) {
            return false;
        }
        
        // تبدیل به آرایه‌های مرتب شده
        const sortedUser = [...userSelections].sort((a, b) => a - b);
        const sortedCorrect = [...correctIndices].sort((a, b) => a - b);
        
        // بررسی تطابق کامل
        if (sortedUser.length !== sortedCorrect.length) {
            return false;
        }
        
        for (let i = 0; i < sortedUser.length; i++) {
            if (sortedUser[i] !== sortedCorrect[i]) {
                return false;
            }
        }
        
        return true;
    }

    checkOrderingAnswer(userOrder) {
        // بررسی اینکه آیا ترتیب صحیح است
        for (let i = 0; i < userOrder.length; i++) {
            if (userOrder[i] !== i) {
                return false;
            }
        }
        return true;
    }

    showQuizFeedback(question, isCorrect, userAnswer = null) {
        const quizContent = document.getElementById('quizContent');
        if (!quizContent) return;
        
        const points = isCorrect ? (question.points || 10) : 0;
        const explanation = this.extractText(question.explanation) || '';
        let correctAnswerText = '';
        
        // آماده‌سازی متن پاسخ صحیح
        switch(question.type) {
            case 'multiple_choice':
                correctAnswerText = question.options ? question.options[question.correct_index] : '';
                break;
            case 'true_false':
                correctAnswerText = question.correct_answer ? 'صحیح' : 'غلط';
                break;
            case 'fill_blank':
                correctAnswerText = Array.isArray(question.correct_answer) ? 
                    question.correct_answer.join('، ') : 
                    question.correct_answer;
                break;
            case 'matching':
                correctAnswerText = 'جفت‌سازی صحیح';
                break;
            default:
                correctAnswerText = question.correct_answer || '';
        }
        
        const feedbackHTML = `
            <div class="question-feedback ${isCorrect ? 'correct' : 'incorrect'}">
                <div class="feedback-header">
                    <div class="feedback-result">
                        <span class="feedback-icon">${isCorrect ? '✅' : '❌'}</span>
                        <h3>${isCorrect ? 'پاسخ صحیح!' : 'پاسخ نادرست'}</h3>
                    </div>
                    <div class="feedback-points">${isCorrect ? '+' + points : '0'} امتیاز</div>
                </div>
                
                <div class="feedback-content">
                    <div class="feedback-question">
                        <strong>سوال:</strong> ${this.extractText(question.q || question.question)}
                    </div>
                    
                    ${userAnswer !== null ? `
                        <div class="feedback-user-answer">
                            <strong>پاسخ شما:</strong> ${this.formatUserAnswer(userAnswer, question.type)}
                        </div>
                    ` : ''}
                    
                    ${!isCorrect ? `
                        <div class="feedback-correct-answer">
                            <strong>پاسخ صحیح:</strong> ${correctAnswerText}
                        </div>
                    ` : ''}
                    
                    ${explanation ? `
                        <div class="feedback-explanation">
                            <strong>توضیح:</strong> ${explanation}
                        </div>
                    ` : ''}
                </div>
                
                <div class="feedback-stats">
                    <div class="stats-item">
                        <span class="stats-label">امتیاز کلی:</span>
                        <span class="stats-value">${this.totalPoints}</span>
                    </div>
                    <div class="stats-item">
                        <span class="stats-label">سوالات صحیح:</span>
                        <span class="stats-value">${this.score}/${this.currentQIndex + 1}</span>
                    </div>
                    <div class="stats-item">
                        <span class="stats-label">درصد موفقیت:</span>
                        <span class="stats-value">${Math.round((this.score / (this.currentQIndex + 1)) * 100)}%</span>
                    </div>
                </div>
                
                <div class="feedback-actions">
                    <button class="btn-continue-quiz">
                        ${this.currentQIndex < this.quizQuestions.length - 1 ? 
                          '➡️ سوال بعدی' : '🎯 مشاهده نتایج'}
                    </button>
                    
                    ${question.type === 'multiple_choice' || question.type === 'true_false' ? `
                        <button class="btn-review-question">
                            📖 بررسی دقیق سوال
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
        
        quizContent.innerHTML = feedbackHTML;
        
        // اضافه کردن event listenerها
        document.querySelector('.btn-continue-quiz').addEventListener('click', () => {
            if (this.currentQIndex < this.quizQuestions.length - 1) {
                this.nextQuestion();
            } else {
                this.endQuiz();
            }
        });
        
        const reviewBtn = document.querySelector('.btn-review-question');
        if (reviewBtn) {
            reviewBtn.addEventListener('click', () => this.reviewQuestion(question));
        }
    }

    formatUserAnswer(answer, questionType) {
        if (answer === null || answer === undefined) return '-';
        
        switch(questionType) {
            case 'multiple_choice':
                return `گزینه ${String.fromCharCode(65 + answer)}`;
            case 'true_false':
                return answer ? 'صحیح' : 'غلط';
            case 'fill_blank':
                return Array.isArray(answer) ? answer.join('، ') : answer;
            case 'multiple_select':
                return Array.isArray(answer) ? 
                    answer.map(a => String.fromCharCode(65 + a)).join('، ') : 
                    answer;
            default:
                return String(answer);
        }
    }

    reviewQuestion(question) {
        const quizContent = document.getElementById('quizContent');
        if (!quizContent) return;
        
        const reviewHTML = `
            <div class="question-review">
                <div class="review-header">
                    <h3>📖 بررسی دقیق سوال</h3>
                    <button class="btn-close-review">✕ بستن</button>
                </div>
                
                <div class="review-content">
                    <div class="review-question">
                        <h4>سوال:</h4>
                        <p>${this.extractText(question.q || question.question)}</p>
                    </div>
                    
                    ${question.options ? `
                        <div class="review-options">
                            <h4>گزینه‌ها:</h4>
                            <ul>
                                ${question.options.map((opt, i) => `
                                    <li class="${i === question.correct_index ? 'correct-option' : ''}">
                                        <span class="option-marker">${String.fromCharCode(65 + i)}.</span>
                                        ${this.extractText(opt)}
                                        ${i === question.correct_index ? '<span class="correct-mark">✅</span>' : ''}
                                    </li>
                                `).join('')}
                            </ul>
                        </div>
                    ` : ''}
                    
                    <div class="review-explanation">
                        <h4>📝 تحلیل و توضیح:</h4>
                        <p>${this.extractText(question.explanation || 'توضیحی برای این سوال ارائه نشده است.')}</p>
                    </div>
                    
                    ${question.tips ? `
                        <div class="review-tips">
                            <h4>💡 نکات آموزشی:</h4>
                            <p>${this.extractText(question.tips)}</p>
                        </div>
                    ` : ''}
                    
                    ${question.reference ? `
                        <div class="review-reference">
                            <h4>📚 مرجع:</h4>
                            <p>${this.extractText(question.reference)}</p>
                        </div>
                    ` : ''}
                </div>
                
                <div class="review-actions">
                    <button class="btn-return-to-feedback">← بازگشت به بازخورد</button>
                </div>
            </div>
        `;
        
        quizContent.innerHTML = reviewHTML;
        
        // اضافه کردن event listenerها
        document.querySelector('.btn-close-review').addEventListener('click', () => {
            this.renderQuestion();
        });
        
        document.querySelector('.btn-return-to-feedback').addEventListener('click', () => {
            this.showQuizFeedback(question, 
                this.userAnswers[this.currentQIndex]?.isCorrect || false,
                this.userAnswers[this.currentQIndex]?.userAnswer
            );
        });
    }

    nextQuestion() {
        this.currentQIndex++;
        
        if (this.currentQIndex >= this.quizQuestions.length) {
            this.endQuiz();
        } else {
            this.renderQuestion();
        }
    }

    endQuiz() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        const modalBody = document.getElementById('quizModalBody');
        if (!modalBody) return;
        
        // محاسبه نتایج
        const totalQuestions = this.quizQuestions.length;
        const percentage = Math.round((this.score / totalQuestions) * 100);
        const totalPossiblePoints = this.quizQuestions.reduce((sum, q) => sum + (q.points || 10), 0);
        const timeSpent = this.startTime ? 
            Math.round((new Date() - this.startTime) / 1000) : 
            0;
        
        // دریافت دسته‌بندی نتیجه
        const category = this.getResultsCategory(percentage);
        
        // محاسبه آمار پیشرفته
        const questionTypes = {};
        const correctByType = {};
        
        this.userAnswers.forEach((answer, index) => {
            const question = this.quizQuestions[index];
            const type = question.type || 'unknown';
            
            if (!questionTypes[type]) {
                questionTypes[type] = 0;
                correctByType[type] = 0;
            }
            
            questionTypes[type]++;
            if (answer.isCorrect) {
                correctByType[type]++;
            }
        });
        
        // آماده‌سازی HTML نتایج
        modalBody.innerHTML = `
            <div class="quiz-results">
                <div class="results-header">
                    <h2>🎉 نتایج آزمون</h2>
                    <div class="results-summary">
                        <div class="score-circle">
                            <div class="circle-progress" style="--percentage: ${percentage}%">
                                <span class="score-percentage">${percentage}%</span>
                            </div>
                        </div>
                        <div class="score-details">
                            <div class="detail-item">
                                <span class="detail-label">سوالات صحیح:</span>
                                <span class="detail-value">${this.score} از ${totalQuestions}</span>
                            </div>
                            <div class="detail-item">
                                <span class="detail-label">امتیاز کسب شده:</span>
                                <span class="detail-value">${this.totalPoints} از ${totalPossiblePoints}</span>
                            </div>
                            <div class="detail-item">
                                <span class="detail-label">زمان صرف شده:</span>
                                <span class="detail-value">${this.formatTime(timeSpent)}</span>
                            </div>
                            <div class="detail-item">
                                <span class="detail-label">میانگین زمان هر سوال:</span>
                                <span class="detail-value">${Math.round(timeSpent / totalQuestions)} ثانیه</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="results-category ${category.class || ''}">
                    <h3>${category.title}</h3>
                    <p>${category.message}</p>
                    ${category.recommendation ? `<div class="recommendation">${category.recommendation}</div>` : ''}
                </div>
                
                <div class="results-analysis">
                    <h3>📊 تحلیل عملکرد</h3>
                    <div class="analysis-charts">
                        ${Object.keys(questionTypes).map(type => {
                            const correct = correctByType[type] || 0;
                            const total = questionTypes[type];
                            const typePercentage = Math.round((correct / total) * 100);
                            
                            return `
                                <div class="chart-item">
                                    <div class="chart-label">${this.getTypeName(type)}</div>
                                    <div class="chart-bar">
                                        <div class="bar-fill" style="width: ${typePercentage}%"></div>
                                    </div>
                                    <div class="chart-value">${correct}/${total} (${typePercentage}%)</div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
                
                <div class="results-actions">
                    <button id="btnRestartQuiz" class="btn-restart">🔄 آزمون مجدد</button>
                    <button id="btnViewDetails" class="btn-details">📋 مشاهده جزئیات</button>
                    <button id="btnReviewMistakes" class="btn-review">📝 مرور اشتباهات</button>
                    <button id="btnCloseFinal" class="btn-close">❌ بستن</button>
                </div>
                
                <div class="results-summary-details" id="results-summary" style="display: none;">
                    <h3>📋 جزئیات سوالات</h3>
                    <div class="summary-table">
                        ${this.userAnswers.map((ans, i) => {
                            const question = this.quizQuestions[i];
                            return `
                                <div class="summary-row ${ans.isCorrect ? 'correct' : 'incorrect'}">
                                    <div class="row-number">${i + 1}</div>
                                    <div class="row-type">${this.getTypeName(question.type)}</div>
                                    <div class="row-result">
                                        <span class="result-icon">${ans.isCorrect ? '✅' : '❌'}</span>
                                        <span class="result-text">${ans.isCorrect ? 'صحیح' : 'غلط'}</span>
                                    </div>
                                    <div class="row-points">${ans.isCorrect ? '+' + ans.points : '0'}</div>
                                    <div class="row-time">${ans.timestamp ? new Date(ans.timestamp).toLocaleTimeString('fa-IR') : '-'}</div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
                
                <div class="results-mistakes" id="results-mistakes" style="display: none;">
                    <h3>📝 سوالات پاسخ داده شده نادرست</h3>
                    <div class="mistakes-list">
                        ${this.userAnswers
                            .filter((ans, i) => !ans.isCorrect)
                            .map((ans, mistakeIndex) => {
                                const questionIndex = this.userAnswers.indexOf(ans);
                                const question = this.quizQuestions[questionIndex];
                                
                                return `
                                    <div class="mistake-item">
                                        <div class="mistake-header">
                                            <span class="mistake-number">${mistakeIndex + 1}. سوال ${questionIndex + 1}</span>
                                            <span class="mistake-type">${this.getTypeName(question.type)}</span>
                                        </div>
                                        <div class="mistake-question">
                                            <strong>سوال:</strong> ${this.extractText(question.q || question.question)}
                                        </div>
                                        <div class="mistake-answers">
                                            <div class="mistake-user-answer">
                                                <strong>پاسخ شما:</strong> ${this.formatUserAnswer(ans.userAnswer, question.type)}
                                            </div>
                                            <div class="mistake-correct-answer">
                                                <strong>پاسخ صحیح:</strong> ${this.getCorrectAnswerText(question)}
                                            </div>
                                        </div>
                                        ${question.explanation ? `
                                            <div class="mistake-explanation">
                                                <strong>توضیح:</strong> ${this.extractText(question.explanation)}
                                            </div>
                                        ` : ''}
                                    </div>
                                `;
                            }).join('')}
                    </div>
                </div>
            </div>
        `;
        
        // اضافه کردن event listenerها
        document.getElementById('btnViewDetails').addEventListener('click', () => {
            const summary = document.getElementById('results-summary');
            const mistakes = document.getElementById('results-mistakes');
            const btnViewDetails = document.getElementById('btnViewDetails');
            
            if (summary.style.display === 'none') {
                summary.style.display = 'block';
                mistakes.style.display = 'none';
                btnViewDetails.textContent = '📋 مخفی کردن جزئیات';
            } else {
                summary.style.display = 'none';
                btnViewDetails.textContent = '📋 مشاهده جزئیات';
            }
        });
        
        document.getElementById('btnReviewMistakes').addEventListener('click', () => {
            const summary = document.getElementById('results-summary');
            const mistakes = document.getElementById('results-mistakes');
            const btnReviewMistakes = document.getElementById('btnReviewMistakes');
            
            if (mistakes.style.display === 'none') {
                mistakes.style.display = 'block';
                summary.style.display = 'none';
                btnReviewMistakes.textContent = '📝 مخفی کردن اشتباهات';
            } else {
                mistakes.style.display = 'none';
                btnReviewMistakes.textContent = '📝 مرور اشتباهات';
            }
        });
        
        document.getElementById('btnRestartQuiz').addEventListener('click', () => {
            this.closeModal();
            setTimeout(() => this.startQuiz(), 500);
        });
        
        document.getElementById('btnCloseFinal').addEventListener('click', () => {
            this.closeModal();
        });
    }

    getTypeName(type) {
        const typeNames = {
            'multiple_choice': 'چهار گزینه‌ای',
            'true_false': 'صحیح/غلط',
            'fill_blank': 'پر کردن جای خالی',
            'matching': 'جورکردنی',
            'error_correction': 'اصلاح خطا',
            'sentence_transformation': 'تبدیل جمله',
            'multiple_select': 'چند گزینه‌ای',
            'contextual_example': 'مثال متنی',
            'ordering': 'مرتب‌سازی',
            'categorization': 'دسته‌بندی',
            'unknown': 'سایر'
        };
        
        return typeNames[type] || type;
    }

    getCorrectAnswerText(question) {
        switch(question.type) {
            case 'multiple_choice':
                return question.options ? question.options[question.correct_index] : '';
            case 'true_false':
                return question.correct_answer ? 'صحیح' : 'غلط';
            case 'fill_blank':
                return Array.isArray(question.correct_answer) ? 
                    question.correct_answer.join('، ') : 
                    question.correct_answer;
            case 'multiple_select':
                return question.correct_indices ? 
                    question.correct_indices.map(i => String.fromCharCode(65 + i)).join('، ') : 
                    '';
            default:
                return question.correct_answer || '';
        }
    }

    getResultsCategory(score) {
        const defaultCategories = [
            {
                range: '0-49',
                title: 'نیاز به تلاش بیشتر',
                message: 'نیاز دارید بیشتر روی مفاهیم گرامری کار کنید. پیشنهاد می‌کنیم درس را دوباره مطالعه کنید.',
                recommendation: '💡 پیشنهاد: مباحث پایه‌ای گرامر را مرور کنید.',
                class: 'category-beginner'
            },
            {
                range: '50-69',
                title: 'سطح متوسط',
                message: 'اطلاعات خوبی دارید اما نیاز به تمرین بیشتر دارید.',
                recommendation: '💡 پیشنهاد: روی تمرین‌های عملی بیشتر کار کنید.',
                class: 'category-intermediate'
            },
            {
                range: '70-84',
                title: 'سطح خوب',
                message: 'عملکرد خوبی داشتید. برای رسیدن به سطح عالی کمی بیشتر تمرین کنید.',
                recommendation: '💡 پیشنهاد: روی نکات ریز و استثناها تمرکز کنید.',
                class: 'category-good'
            },
            {
                range: '85-100',
                title: 'عالی!',
                message: 'تبریک! تسلط بسیار خوبی بر مفاهیم گرامری دارید.',
                recommendation: '💡 پیشنهاد: می‌توانید به سراغ مباحث پیشرفته‌تر بروید.',
                class: 'category-excellent'
            }
        ];
        
        const categories = this.resultsCategories.length > 0 ? 
            this.resultsCategories : defaultCategories;
        
        for (const category of categories) {
            const [min, max] = category.range.split('-').map(Number);
            if (score >= min && score <= max) {
                return category;
            }
        }
        
        return categories[categories.length - 1];
    }

    restartQuiz() {
        this.closeModal();
        setTimeout(() => this.startQuiz(), 300);
    }

    closeModal() {
        const modal = document.getElementById('grammarQuizModal');
        if (modal) modal.style.display = 'none';
        
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        console.log('✅ مدال آزمون بسته شد');
    }

    // ✅ متد رندر کامل بخش گرامر
    render() {
        if (!this.data) {
            return '<div class="error-message">❌ داده‌های گرامر بارگذاری نشده است</div>';
        }
        
        const hasQuiz = this.quizQuestions.length > 0;
        const titleText = this.extractText(this.data.title) || 'گرامر انگلیسی';
        const description = this.extractText(this.data.description) || '';
        const totalTopics = this.data.topics ? this.data.topics.length : 0;
        
        return `
            <div class="grammar-container">
                <div class="grammar-header">
                    <div class="grammar-title-row">
                        <div class="title-content">
                            <h2 class="grammar-main-title">${titleText}</h2>
                            ${description ? `<p class="grammar-description">${description}</p>` : ''}
                        </div>
                        ${this.audioManager ? `
                            <div class="accent-switcher">
                                <span class="switcher-label">لهجه:</span>
                                <button class="accent-btn ${this.currentAccent === 'us' ? 'active' : ''}" 
                                        data-accent="us"
                                        title="لهجه آمریکایی">
                                    🇺🇸 US
                                </button>
                                <button class="accent-btn ${this.currentAccent === 'uk' ? 'active' : ''}" 
                                        data-accent="uk"
                                        title="لهجه بریتانیایی">
                                    🇬🇧 UK
                                </button>
                            </div>
                        ` : ''}
                    </div>
                    ${totalTopics > 0 ? `
                        <div class="grammar-stats">
                            <span class="stat-item">📚 ${totalTopics} موضوع</span>
                            ${hasQuiz ? `<span class="stat-item">🎮 ${this.quizQuestions.length} سوال آزمون</span>` : ''}
                            <span class="stat-item">🕐 زمان پیشنهادی: ${this.data.suggested_time || '30 دقیقه'}</span>
                        </div>
                    ` : ''}
                </div>
                
                ${this.data.topics && this.data.topics.length > 0 ? `
                    <div class="grammar-tabs-container">
                        <div class="grammar-tabs">${this.renderTabs()}</div>
                        <div class="tabs-actions">
                            <button class="btn-expand-all" title="باز کردن همه بخش‌ها">📖</button>
                            <button class="btn-collapse-all" title="بستن همه بخش‌ها">📕</button>
                        </div>
                    </div>
                    <div id="grammar-dynamic-content" class="grammar-content">
                        ${this.renderSections()}
                    </div>
                ` : '<div class="no-content">⚠️ محتوایی برای نمایش وجود ندارد</div>'}
                
                ${hasQuiz ? `
                    <div class="quiz-section">
                        <div class="quiz-info">
                            <h3>🎮 آزمون گرامر</h3>
                            <div class="quiz-details">
                                <span>${this.quizQuestions.length} سوال</span>
                                <span>${this.data.quiz?.time_limit_seconds ? this.formatTime(this.data.quiz.time_limit_seconds) + ' زمان' : 'بدون محدودیت زمان'}</span>
                                <span>${this.quizQuestions.reduce((sum, q) => sum + (q.points || 10), 0)} امتیاز</span>
                            </div>
                        </div>
                        <button class="btn-quiz-start">
                            شروع آزمون
                            <span class="quiz-start-icon">🚀</span>
                        </button>
                    </div>
                ` : ''}
                
                <!-- مدال آزمون -->
                <div id="grammarQuizModal" class="modal" style="display:none;">
                    <div class="modal-content grammar-modal">
                        <span class="modal-close">&times;</span>
                        <div id="quizModalBody" class="modal-body"></div>
                    </div>
                </div>
                
                <!-- راهنمای استفاده -->
                <div class="grammar-help">
                    <details>
                        <summary>❓ راهنمای استفاده</summary>
                        <div class="help-content">
                            <h4>📖 نحوه استفاده از بخش گرامر:</h4>
                            <ul>
                                <li>برای تغییر بین موضوعات مختلف، روی تب‌ها کلیک کنید</li>
                                <li>کنار جملات انگلیسی، دکمه 🔊 برای شنیدن تلفظ وجود دارد</li>
                                <li>برای تمرین بیشتر، از بخش "تمرین سریع" استفاده کنید</li>
                                <li>پس از مطالعه کامل، آزمون پایانی را انجام دهید</li>
                                <li>می‌توانید بین لهجه آمریکایی و بریتانیایی جابجا شوید</li>
                            </ul>
                        </div>
                    </details>
                </div>
            </div>
        `;
    }

    // ✅ متد جدید: اطمینان از وجود متد render
    ensureRenderMethod() {
        if (typeof this.render !== 'function') {
            console.error('❌ کلاس گرامر فاقد متد render است!');
            // ایجاد متد render به صورت پیش‌فرض
            this.render = function() {
                return '<div class="error-message">❌ متد render در کلاس گرامر وجود ندارد</div>';
            };
        }
    }
}

// اطمینان از وجود متد render
window.Grammar = Grammar;