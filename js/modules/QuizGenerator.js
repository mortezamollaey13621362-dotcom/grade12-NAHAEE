// D:\dic-10\nahaee\English12App\js\modules\QuizGenerator.js

export class QuizGenerator {
    constructor() {
        this.questionBank = [];
        this.loadedLessons = new Set();
        this.isLoaded = false;
    }

    /**
     * بارگذاری بانک سوال برای یک درس خاص
     */
    async loadLessonBank(lessonId) {
        try {
            if (this.loadedLessons.has(lessonId)) {
                return true;
            }

            const response = await fetch(`data/lesson${lessonId}/questionBank.json`);
            if (!response.ok) {
                console.warn(`⚠️ بانک سوال برای درس ${lessonId} یافت نشد`);
                return false;
            }
            
            const data = await response.json();
            
            const questions = (data.questions || []).map(q => ({
                ...q,
                lesson: lessonId
            }));
            
            this.questionBank = [...this.questionBank, ...questions];
            this.loadedLessons.add(lessonId);
            
            console.log(`✅ درس ${lessonId} با ${questions.length} سوال به بانک اضافه شد`);
            return true;
            
        } catch (error) {
            console.error(`❌ خطا در بارگذاری درس ${lessonId}:`, error);
            return false;
        }
    }

    /**
     * بارگذاری چند درس به صورت همزمان
     */
    async loadMultipleLessons(lessonIds) {
        const results = await Promise.allSettled(
            lessonIds.map(id => this.loadLessonBank(id))
        );
        
        const successCount = results.filter(r => r.value === true).length;
        console.log(`📚 ${successCount} از ${lessonIds.length} درس با موفقیت بارگذاری شد`);
        
        return successCount > 0;
    }

    /**
     * بارگذاری تمام درس‌های موجود (۱ تا ۸)
     */
    async loadAllAvailableLessons() {
        const lessons = [1, 2, 3, 4, 5, 6, 7, 8];
        return await this.loadMultipleLessons(lessons);
    }

    /**
     * تولید سوالات بر اساس پارامترها
     */
    generateQuestions(params) {
        const { 
            quizType = 'comprehensive', 
            count = 10, 
            lessons = [1],
            difficulty = 'all',
            subCategory = null 
        } = params;

        if (this.questionBank.length === 0) {
            console.warn('⚠️ بانک سوال خالی است');
            return [];
        }

        // مرحله ۱: فیلتر بر اساس درس‌های انتخاب شده
        let filtered = this.questionBank.filter(q => lessons.includes(q.lesson));

        // مرحله ۲: فیلتر بر اساس نوع آزمون
        switch(quizType) {
            case 'vocabulary':
                filtered = filtered.filter(q => q.category === 'vocabulary');
                break;
            case 'grammar':
                filtered = filtered.filter(q => q.category === 'grammar');
                break;
            case 'comprehensive':
                filtered = filtered.filter(q => 
                    ['vocabulary', 'grammar', 'comprehensive', 'reading', 'fill_blank'].includes(q.category)
                );
                break;
            case 'reading':
                filtered = filtered.filter(q => q.category === 'comprehensive' && q.subCategory === 'reading');
                break;
            case 'mixed':
                // ترکیب متوازن از انواع مختلف
                const vocabCount = Math.floor(count * 0.4);
                const grammarCount = Math.floor(count * 0.3);
                const readingCount = count - vocabCount - grammarCount;
                
                const vocab = this.getRandomQuestions(filtered.filter(q => q.category === 'vocabulary'), vocabCount);
                const grammar = this.getRandomQuestions(filtered.filter(q => q.category === 'grammar'), grammarCount);
                const reading = this.getRandomQuestions(filtered.filter(q => q.subCategory === 'reading'), readingCount);
                
                return this.shuffleArray([...vocab, ...grammar, ...reading]);
        }

        // مرحله ۳: فیلتر بر اساس سطح سختی
        if (difficulty !== 'all') {
            filtered = filtered.filter(q => q.difficulty === difficulty);
        }

        // مرحله ۴: فیلتر بر اساس زیرمجموعه
        if (subCategory) {
            filtered = filtered.filter(q => q.subCategory === subCategory);
        }

        // انتخاب تصادفی
        return this.getRandomQuestions(filtered, count);
    }

    /**
     * دریافت آمار بانک سوال
     */
    getStats() {
        const stats = {
            total: this.questionBank.length,
            byLesson: {},
            byCategory: {},
            byDifficulty: {
                easy: 0,
                medium: 0,
                hard: 0
            }
        };

        this.questionBank.forEach(q => {
            const lesson = q.lesson || 1;
            stats.byLesson[lesson] = (stats.byLesson[lesson] || 0) + 1;
            
            const cat = q.category || 'other';
            stats.byCategory[cat] = (stats.byCategory[cat] || 0) + 1;
            
            const diff = q.difficulty || 'medium';
            stats.byDifficulty[diff] = (stats.byDifficulty[diff] || 0) + 1;
        });

        return stats;
    }

    /**
     * دریافت سوالات تصادفی
     */
    getRandomQuestions(array, count) {
        if (array.length <= count) return this.shuffleArray([...array]);
        
        const shuffled = this.shuffleArray([...array]);
        return shuffled.slice(0, count);
    }

    /**
     * شافل آرایه
     */
    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    /**
     * جستجوی سوالات
     */
    searchQuestions(keyword, limit = 10) {
        const results = this.questionBank.filter(q => 
            q.question?.includes(keyword) || 
            q.explanation?.includes(keyword) ||
            q.correctAnswer?.includes(keyword)
        );
        
        return results.slice(0, limit);
    }
}