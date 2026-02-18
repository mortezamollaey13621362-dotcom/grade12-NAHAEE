// js/modules/ProgressManager.js - نسخه کامل با همه متدهای مورد نیاز
export class ProgressManager {
    constructor(lessonManager = null) {
        this.lessonManager = lessonManager;
        this.storageKey = 'english7_progress';
        this.lessonProgressKey = 'english7_lesson_progress';
    }

    // ==============================================
    // 📊 مدیریت پیشرفت درس‌ها
    // ==============================================

    /**
     * دریافت پیشرفت یک درس خاص
     */
    getLessonProgress(lessonId) {
        const progress = this.getProgress();
        const lessonKey = `lesson_${lessonId}`;
        
        if (!progress.lessons) {
            progress.lessons = {};
        }
        
        if (!progress.lessons[lessonKey]) {
            progress.lessons[lessonKey] = {
                lessonId: lessonId,
                completion: 0,
                lastAccessed: null,
                sections: {},
                score: 0,
                timeSpent: 0,
                completed: false
            };
            this.saveProgress(progress);
        }
        
        return progress.lessons[lessonKey];
    }

    /**
     * به‌روزرسانی پیشرفت یک درس
     */
    updateLessonProgress(lessonId, sectionId, data = {}) {
        const progress = this.getProgress();
        const lessonKey = `lesson_${lessonId}`;
        
        if (!progress.lessons) {
            progress.lessons = {};
        }
        
        if (!progress.lessons[lessonKey]) {
            progress.lessons[lessonKey] = {
                lessonId: lessonId,
                completion: 0,
                lastAccessed: new Date().toISOString(),
                sections: {},
                score: 0,
                timeSpent: 0,
                completed: false
            };
        }
        
        const lesson = progress.lessons[lessonKey];
        
        // به‌روزرسانی تاریخ آخرین دسترسی
        lesson.lastAccessed = new Date().toISOString();
        
        // به‌روزرسانی بخش
        if (sectionId) {
            lesson.sections[sectionId] = {
                ...lesson.sections[sectionId],
                ...data,
                lastAccessed: new Date().toISOString()
            };
        }
        
        // محاسبه درصد تکمیل
        lesson.completion = this.calculateLessonCompletion(lesson);
        
        // بررسی اگر درس کامل شده
        if (lesson.completion >= 100 && !lesson.completed) {
            lesson.completed = true;
            lesson.completedAt = new Date().toISOString();
            
            // قفل‌گشایی درس بعدی
            this.unlockNextLesson(lessonId);
        }
        
        this.saveProgress(progress);
        return lesson;
    }

    /**
     * محاسبه درصد تکمیل درس
     */
    calculateLessonCompletion(lesson) {
        if (!lesson.sections) return 0;
        
        const sections = Object.keys(lesson.sections);
        if (sections.length === 0) return 0;
        
        let completedCount = 0;
        sections.forEach(sectionId => {
            const section = lesson.sections[sectionId];
            if (section.completed) completedCount++;
        });
        
        // فرض می‌کنیم 8 بخش اصلی داریم
        const totalSections = 8; // vocab, grammar, conversation, listening, speaking, games, flashcard, quiz
        return Math.min(100, Math.round((completedCount / totalSections) * 100));
    }

    /**
     * دریافت پیشرفت تمام درس‌ها
     */
    getAllLessonsProgress() {
        const progress = this.getProgress();
        
        // اگر درس‌ها وجود ندارند، ایجاد کن
        if (!progress.lessons) {
            progress.lessons = {};
            for (let i = 1; i <= 12; i++) {
                const lessonKey = `lesson_${i}`;
                progress.lessons[lessonKey] = {
                    lessonId: i,
                    completion: 0,
                    lastAccessed: null,
                    sections: {},
                    score: 0,
                    timeSpent: 0,
                    completed: false,
                    locked: i > 1 // درس‌های بعدی قفل هستند
                };
            }
            this.saveProgress(progress);
        }
        
        return progress.lessons;
    }

    /**
     * قفل‌گشایی درس بعدی
     */
    unlockNextLesson(currentLessonId) {
        const progress = this.getProgress();
        const currentLesson = progress.lessons[`lesson_${currentLessonId}`];
        
        if (currentLesson && currentLesson.completion >= 80) {
            const nextLessonId = currentLessonId + 1;
            const nextLessonKey = `lesson_${nextLessonId}`;
            
            if (progress.lessons[nextLessonKey]) {
                progress.lessons[nextLessonKey].locked = false;
                this.saveProgress(progress);
                return true;
            }
        }
        
        return false;
    }

    /**
     * بررسی قفل بودن درس
     */
    isLessonLocked(lessonId) {
        if (lessonId === 1) return false; // درس اول همیشه باز است
        
        const progress = this.getProgress();
        const lesson = progress.lessons[`lesson_${lessonId}`];
        
        if (!lesson) return true; // اگر وجود ندارد، قفل است
        return lesson.locked === true;
    }

    /**
     * دریافت آمار کلی
     */
    getOverallStats() {
        const lessons = this.getAllLessonsProgress();
        const totalLessons = Object.keys(lessons).length;
        
        let completedLessons = 0;
        let totalCompletion = 0;
        let totalScore = 0;
        let totalTimeSpent = 0;
        let unlockedLessons = 0;
        
        Object.values(lessons).forEach(lesson => {
            if (lesson.completed) completedLessons++;
            if (!lesson.locked) unlockedLessons++;
            totalCompletion += lesson.completion || 0;
            totalScore += lesson.score || 0;
            totalTimeSpent += lesson.timeSpent || 0;
        });
        
        return {
            totalLessons,
            completedLessons,
            unlockedLessons,
            averageCompletion: Math.round(totalCompletion / totalLessons),
            averageScore: Math.round(totalScore / totalLessons),
            totalTimeSpent,
            nextLessonToUnlock: completedLessons + 1
        };
    }

    // ==============================================
    // 📝 مدیریت پیشرفت آزمون‌ها
    // ==============================================

    /**
     * ثبت نتیجه آزمون
     */
    recordQuizResult(quizResult) {
        const progress = this.getProgress();
        
        const quizRecord = {
            id: quizResult.id || Date.now().toString(),
            date: new Date().toISOString(),
            score: quizResult.score || 0,
            total: quizResult.totalQuestions || quizResult.total || 0,
            percentage: Math.round((quizResult.score / (quizResult.totalQuestions || quizResult.total || 1)) * 100) || 0,
            mode: quizResult.mode || quizResult.quizType || 'comprehensive',
            categories: quizResult.categories || [quizResult.quizType || 'comprehensive'],
            duration: quizResult.duration || 0,
            lessonId: quizResult.lessonId || 1,
            lessonIds: quizResult.lessonIds || [quizResult.lessonId || 1],
            questions: quizResult.questions || [],
            userAnswers: quizResult.userAnswers || [],
            type: quizResult.quizType || quizResult.mode || 'comprehensive'
        };
        
        // اضافه به تاریخچه آزمون‌ها
        if (!progress.quizzes) progress.quizzes = [];
        progress.quizzes.unshift(quizRecord);
        
        // محدود کردن به 100 آزمون آخر
        if (progress.quizzes.length > 100) {
            progress.quizzes.pop();
        }
        
        // به‌روزرسانی آمار کلی
        this.updateOverallStats(progress, quizRecord);
        
        // به‌روزرسانی آمار آزمون درس مربوطه
        this.updateLessonQuizStats(quizRecord.lessonId, quizRecord);
        
        // ذخیره
        this.saveProgress(progress);
        
        return quizRecord;
    }

    /**
     * به‌روزرسانی آمار آزمون درس
     */
    updateLessonQuizStats(lessonId, quizRecord) {
        const progress = this.getProgress();
        const lessonKey = `lesson_${lessonId}`;
        
        if (!progress.lessons[lessonKey]) {
            progress.lessons[lessonKey] = {
                lessonId: lessonId,
                completion: 0,
                lastAccessed: new Date().toISOString(),
                sections: {},
                score: 0,
                timeSpent: 0,
                completed: false
            };
        }
        
        const lesson = progress.lessons[lessonKey];
        
        if (!lesson.quizStats) {
            lesson.quizStats = {
                totalAttempts: 0,
                averageScore: 0,
                bestScore: 0,
                lastScore: 0,
                byType: {}
            };
        }
        
        const stats = lesson.quizStats;
        stats.totalAttempts++;
        stats.lastScore = quizRecord.percentage;
        stats.bestScore = Math.max(stats.bestScore || 0, quizRecord.percentage);
        
        // میانگین نمرات
        const totalScore = (stats.averageScore * (stats.totalAttempts - 1)) + quizRecord.percentage;
        stats.averageScore = Math.round(totalScore / stats.totalAttempts);
        
        // آمار بر اساس نوع آزمون
        const type = quizRecord.mode || quizRecord.type;
        if (!stats.byType[type]) {
            stats.byType[type] = {
                attempts: 0,
                average: 0,
                best: 0
            };
        }
        
        const typeStats = stats.byType[type];
        typeStats.attempts++;
        typeStats.best = Math.max(typeStats.best || 0, quizRecord.percentage);
        
        const typeTotal = (typeStats.average * (typeStats.attempts - 1)) + quizRecord.percentage;
        typeStats.average = Math.round(typeTotal / typeStats.attempts);
        
        // به‌روزرسانی امتیاز کلی درس
        lesson.score = stats.averageScore;
        
        // اگر آزمون کامل بود، بخش quiz را کامل شده علامت بزن
        if (quizRecord.percentage >= 70 && !lesson.sections.quiz?.completed) {
            lesson.sections.quiz = {
                completed: true,
                completedAt: new Date().toISOString(),
                score: quizRecord.percentage
            };
        }
    }

    /**
     * به‌روزرسانی آمار کلی
     */
    updateOverallStats(progress, newQuiz) {
        if (!progress.overall) {
            progress.overall = {
                totalQuizzes: 0,
                averageScore: 0,
                bestScore: 0,
                totalQuestions: 0,
                correctAnswers: 0,
                byCategory: {},
                lastQuizDate: null,
                byType: {} // اضافه شده برای تفکیک نوع آزمون
            };
        }
        
        const overall = progress.overall;
        
        // آمار کلی
        overall.totalQuizzes = (overall.totalQuizzes || 0) + 1;
        overall.totalQuestions = (overall.totalQuestions || 0) + newQuiz.total;
        overall.correctAnswers = (overall.correctAnswers || 0) + newQuiz.score;
        overall.averageScore = Math.round((overall.correctAnswers / overall.totalQuestions) * 100);
        overall.lastQuizDate = new Date().toISOString();
        
        // بهترین نمره
        if (newQuiz.percentage > (overall.bestScore || 0)) {
            overall.bestScore = newQuiz.percentage;
        }
        
        // آمار بر اساس دسته‌بندی (نوع آزمون)
        const type = newQuiz.mode || newQuiz.type || 'comprehensive';
        if (!overall.byType) overall.byType = {};
        if (!overall.byType[type]) {
            overall.byType[type] = {
                attempts: 0,
                totalQuestions: 0,
                correctAnswers: 0,
                averageScore: 0,
                bestScore: 0
            };
        }
        
        const typeStats = overall.byType[type];
        typeStats.attempts++;
        typeStats.totalQuestions += newQuiz.total;
        typeStats.correctAnswers += newQuiz.score;
        typeStats.averageScore = Math.round((typeStats.correctAnswers / typeStats.totalQuestions) * 100);
        typeStats.bestScore = Math.max(typeStats.bestScore, newQuiz.percentage);
        
        // آمار بر اساس دسته‌بندی قدیمی (برای سازگاری)
        newQuiz.categories.forEach(category => {
            if (!overall.byCategory[category]) {
                overall.byCategory[category] = {
                    attempts: 0,
                    correct: 0,
                    average: 0
                };
            }
            
            overall.byCategory[category].attempts++;
            overall.byCategory[category].correct += newQuiz.score;
            overall.byCategory[category].average = Math.round(
                (overall.byCategory[category].correct / (overall.byCategory[category].attempts * newQuiz.total)) * 100
            );
        });
        
        // آمار هفتگی
        this.updateWeeklyStats(progress, newQuiz);
    }

    updateWeeklyStats(progress, newQuiz) {
        const now = new Date();
        const weekStart = this.getWeekStart(now);
        const weekKey = weekStart.toISOString().split('T')[0];
        
        if (!progress.weekly) progress.weekly = {};
        
        if (!progress.weekly[weekKey]) {
            progress.weekly[weekKey] = {
                startDate: weekStart.toISOString(),
                quizzes: 0,
                questions: 0,
                correct: 0,
                average: 0,
                byType: {} // اضافه شده
            };
        }
        
        const week = progress.weekly[weekKey];
        week.quizzes++;
        week.questions += newQuiz.total;
        week.correct += newQuiz.score;
        week.average = Math.round((week.correct / week.questions) * 100);
        
        // آمار هفتگی بر اساس نوع
        const type = newQuiz.mode || newQuiz.type || 'comprehensive';
        if (!week.byType[type]) {
            week.byType[type] = {
                quizzes: 0,
                questions: 0,
                correct: 0,
                average: 0
            };
        }
        
        const typeWeek = week.byType[type];
        typeWeek.quizzes++;
        typeWeek.questions += newQuiz.total;
        typeWeek.correct += newQuiz.score;
        typeWeek.average = Math.round((typeWeek.correct / typeWeek.questions) * 100);
        
        // محدود کردن به 10 هفته اخیر
        const weekKeys = Object.keys(progress.weekly).sort().reverse();
        if (weekKeys.length > 10) {
            const toRemove = weekKeys.slice(10);
            toRemove.forEach(key => delete progress.weekly[key]);
        }
    }

    getWeekStart(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // شنبه شروع هفته
        return new Date(d.setDate(diff));
    }

    // ==============================================
    // 📊 آمار پیشرفت آزمون بر اساس نوع
    // ==============================================

    /**
     * دریافت آمار آزمون بر اساس نوع (لغت، گرامر، جامع)
     */
    getQuizStatsByType(quizType) {
        const progress = this.getProgress();
        const quizzes = progress.quizzes || [];
        
        // فیلتر بر اساس نوع آزمون
        const typeQuizzes = quizzes.filter(q => 
            q.mode === quizType || 
            q.type === quizType || 
            (q.categories && q.categories.includes(quizType))
        );
        
        if (typeQuizzes.length === 0) {
            return {
                type: quizType,
                totalQuizzes: 0,
                averageScore: 0,
                bestScore: 0,
                totalQuestions: 0,
                correctAnswers: 0,
                accuracy: 0,
                lastQuizDate: null,
                trend: []
            };
        }
        
        const totalQuestions = typeQuizzes.reduce((sum, q) => sum + q.total, 0);
        const correctAnswers = typeQuizzes.reduce((sum, q) => sum + q.score, 0);
        const bestScore = Math.max(...typeQuizzes.map(q => q.percentage));
        const averageScore = Math.round(
            typeQuizzes.reduce((sum, q) => sum + q.percentage, 0) / typeQuizzes.length
        );
        
        return {
            type: quizType,
            totalQuizzes: typeQuizzes.length,
            averageScore,
            bestScore,
            totalQuestions,
            correctAnswers,
            accuracy: totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0,
            lastQuizDate: typeQuizzes[0]?.date || null,
            trend: this.calculateQuizTrend(typeQuizzes.slice(0, 5))
        };
    }

    /**
     * دریافت آمار تمام انواع آزمون‌ها
     */
    getAllQuizTypesStats() {
        return {
            vocabulary: this.getQuizStatsByType('vocabulary'),
            grammar: this.getQuizStatsByType('grammar'),
            comprehensive: this.getQuizStatsByType('comprehensive'),
            reading: this.getQuizStatsByType('reading'),
            listening: this.getQuizStatsByType('listening')
        };
    }

    /**
     * محاسبه روند پیشرفت در ۵ آزمون آخر
     */
    calculateQuizTrend(quizzes) {
        if (!quizzes || quizzes.length === 0) return [];
        
        return quizzes.map((q, index) => ({
            index: index + 1,
            score: q.percentage,
            date: new Date(q.date).toLocaleDateString('fa-IR')
        }));
    }

    /**
     * دریافت بهترین عملکرد در هر نوع آزمون
     */
    getBestPerformances() {
        const progress = this.getProgress();
        const overall = progress.overall || {};
        const byType = overall.byType || {};
        
        const bestPerformances = [];
        
        Object.keys(byType).forEach(type => {
            bestPerformances.push({
                type: type,
                bestScore: byType[type].bestScore,
                averageScore: byType[type].averageScore,
                attempts: byType[type].attempts
            });
        });
        
        return bestPerformances.sort((a, b) => b.bestScore - a.bestScore);
    }

    /**
     * دریافت نقاط ضعف بر اساس نتایج آزمون‌ها
     */
    getQuizWeaknesses(threshold = 60) {
        const progress = this.getProgress();
        const overall = progress.overall || {};
        const byType = overall.byType || {};
        
        const weaknesses = [];
        
        Object.keys(byType).forEach(type => {
            const stats = byType[type];
            if (stats.averageScore < threshold && stats.attempts >= 2) {
                weaknesses.push({
                    type: type,
                    averageScore: stats.averageScore,
                    attempts: stats.attempts,
                    suggestion: this.getCategorySuggestion(type)
                });
            }
        });
        
        return weaknesses;
    }

    // ==============================================
    // 📈 گزارش‌های تحلیلی
    // ==============================================

    /**
     * دریافت گزارش تحلیل عملکرد
     */
    getAnalysisReport() {
        const progress = this.getProgress();
        const overall = progress.overall || {};
        
        return {
            summary: {
                totalQuizzes: overall.totalQuizzes || 0,
                totalQuestions: overall.totalQuestions || 0,
                averageScore: overall.averageScore || 0,
                bestScore: overall.bestScore || 0,
                accuracy: overall.averageScore || 0
            },
            weeklyTrend: this.getWeeklyTrend(progress),
            categoryAnalysis: this.getCategoryAnalysis(progress),
            typeAnalysis: this.getAllQuizTypesStats(), // اضافه شده
            recommendations: this.getRecommendations(progress),
            strengths: this.getStrengths(), // اضافه شده
            weaknesses: this.getQuizWeaknesses() // اضافه شده
        };
    }

    getWeeklyTrend(progress) {
        const weekly = progress.weekly || {};
        const weeks = Object.keys(weekly).sort().slice(-5); // 5 هفته اخیر
        
        return weeks.map(weekKey => ({
            week: weekKey,
            average: weekly[weekKey].average,
            quizzes: weekly[weekKey].quizzes,
            byType: weekly[weekKey].byType || {}
        }));
    }

    getCategoryAnalysis(progress) {
        const overall = progress.overall || {};
        const categories = overall.byCategory || {};
        
        const analysis = {};
        Object.keys(categories).forEach(cat => {
            const catData = categories[cat];
            analysis[cat] = {
                attempts: catData.attempts,
                average: catData.average,
                strength: catData.average >= 70 ? 'قوی' : catData.average >= 50 ? 'متوسط' : 'ضعیف'
            };
        });
        
        return analysis;
    }

    /**
     * دریافت نقاط قوت
     */
    getStrengths(threshold = 70) {
        const progress = this.getProgress();
        const overall = progress.overall || {};
        const byType = overall.byType || {};
        
        const strengths = [];
        
        Object.keys(byType).forEach(type => {
            const stats = byType[type];
            if (stats.averageScore >= threshold && stats.attempts >= 2) {
                strengths.push({
                    type: type,
                    averageScore: stats.averageScore,
                    attempts: stats.attempts
                });
            }
        });
        
        return strengths.sort((a, b) => b.averageScore - a.averageScore);
    }

    getRecommendations(progress) {
        const analysis = this.getCategoryAnalysis(progress);
        const weaknesses = this.getQuizWeaknesses();
        const recommendations = [];
        
        // توصیه‌های بر اساس نقاط ضعف
        weaknesses.forEach(weakness => {
            recommendations.push({
                type: 'ضعف',
                category: weakness.type,
                message: `نیاز به تمرین بیشتر در ${this.getCategoryName(weakness.type)}`,
                suggestion: weakness.suggestion,
                priority: 'بالا'
            });
        });
        
        // توصیه‌های بر اساس دسته‌بندی قدیمی
        Object.keys(analysis).forEach(cat => {
            const catData = analysis[cat];
            if (catData.average < 70) {
                recommendations.push({
                    type: 'ضعف',
                    category: cat,
                    message: `نیاز به تمرین بیشتر در ${this.getCategoryName(cat)}`,
                    suggestion: this.getCategorySuggestion(cat),
                    priority: catData.average < 50 ? 'فوری' : 'متوسط'
                });
            }
        });
        
        if (recommendations.length === 0) {
            recommendations.push({
                type: 'تبریک',
                message: 'عالی! عملکرد خوبی دارید. ادامه دهید!',
                suggestion: 'می‌توانید آزمون‌های سخت‌تر را امتحان کنید.',
                priority: 'پایین'
            });
        }
        
        return recommendations;
    }

    // ==============================================
    // 🔧 ابزارهای کمکی
    // ==============================================

    /**
     * دریافت تمام پیشرفت
     */
    getProgress() {
        const data = localStorage.getItem(this.storageKey);
        return data ? JSON.parse(data) : {};
    }

    /**
     * ذخیره پیشرفت
     */
    saveProgress(progress) {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(progress));
        } catch (error) {
            console.error('خطا در ذخیره پیشرفت:', error);
        }
    }

    /**
     * پاک کردن تمام پیشرفت
     */
    clearProgress() {
        localStorage.removeItem(this.storageKey);
        console.log('🗑️ تمام پیشرفت‌ها پاک شد');
    }

    /**
     * ایجاد پیشرفت اولیه
     */
    initializeProgress() {
        const progress = {
            version: '1.1.0',
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
            lessons: {},
            quizzes: [],
            overall: {
                totalQuizzes: 0,
                averageScore: 0,
                bestScore: 0,
                totalQuestions: 0,
                correctAnswers: 0,
                byCategory: {},
                byType: {},
                lastQuizDate: null
            },
            weekly: {},
            settings: {
                sound: true,
                notifications: true,
                darkMode: false,
                language: 'fa'
            }
        };
        
        // ایجاد پیشرفت برای 12 درس
        for (let i = 1; i <= 12; i++) {
            const lessonKey = `lesson_${i}`;
            progress.lessons[lessonKey] = {
                lessonId: i,
                completion: 0,
                lastAccessed: i === 1 ? new Date().toISOString() : null,
                sections: {},
                score: 0,
                timeSpent: 0,
                completed: false,
                locked: i > 1,
                quizStats: {
                    totalAttempts: 0,
                    averageScore: 0,
                    bestScore: 0,
                    lastScore: 0,
                    byType: {}
                }
            };
        }
        
        this.saveProgress(progress);
        return progress;
    }

    /**
     * بررسی و بروزرسانی ساختار پیشرفت
     */
    checkAndUpdateProgress() {
        let progress = this.getProgress();
        
        // اگر پیشرفت وجود ندارد، ایجاد کن
        if (!progress.version) {
            progress = this.initializeProgress();
            return progress;
        }
        
        // بروزرسانی به نسخه جدید
        if (progress.version !== '1.1.0') {
            console.log(`🔄 بروزرسانی پیشرفت از نسخه ${progress.version} به 1.1.0`);
            
            // اضافه کردن فیلدهای جدید
            if (!progress.lessons) {
                progress.lessons = {};
                for (let i = 1; i <= 12; i++) {
                    const lessonKey = `lesson_${i}`;
                    progress.lessons[lessonKey] = {
                        lessonId: i,
                        completion: 0,
                        lastAccessed: i === 1 ? new Date().toISOString() : null,
                        sections: {},
                        score: 0,
                        timeSpent: 0,
                        completed: false,
                        locked: i > 1
                    };
                }
            }
            
            // اضافه کردن quizStats به درس‌ها
            Object.keys(progress.lessons).forEach(lessonKey => {
                if (!progress.lessons[lessonKey].quizStats) {
                    progress.lessons[lessonKey].quizStats = {
                        totalAttempts: 0,
                        averageScore: 0,
                        bestScore: 0,
                        lastScore: 0,
                        byType: {}
                    };
                }
            });
            
            if (!progress.overall) {
                progress.overall = {
                    totalQuizzes: 0,
                    averageScore: 0,
                    bestScore: 0,
                    totalQuestions: 0,
                    correctAnswers: 0,
                    byCategory: {},
                    byType: {},
                    lastQuizDate: null
                };
            } else if (!progress.overall.byType) {
                progress.overall.byType = {};
            }
            
            if (!progress.weekly) {
                progress.weekly = {};
            } else {
                // اضافه کردن byType به آمار هفتگی
                Object.keys(progress.weekly).forEach(weekKey => {
                    if (!progress.weekly[weekKey].byType) {
                        progress.weekly[weekKey].byType = {};
                    }
                });
            }
            
            if (!progress.settings) {
                progress.settings = {
                    sound: true,
                    notifications: true,
                    darkMode: false,
                    language: 'fa'
                };
            }
            
            progress.version = '1.1.0';
            progress.lastUpdated = new Date().toISOString();
            
            this.saveProgress(progress);
        }
        
        return progress;
    }

    // ==============================================
    // 🎯 نام‌گذاری و پیشنهادات
    // ==============================================

    getCategoryName(category) {
        const names = {
            'Vocabulary': 'واژگان',
            'Grammar': 'گرامر',
            'Conversation': 'مکالمه',
            'Listening': 'شنیداری',
            'Speaking': 'گفتاری',
            'Reading': 'درک مطلب',
            'vocabulary': 'واژگان',
            'grammar': 'گرامر',
            'comprehensive': 'جامع',
            'reading': 'درک مطلب',
            'listening': 'شنیداری'
        };
        return names[category] || category;
    }

    getCategorySuggestion(category) {
        const suggestions = {
            'Vocabulary': 'فلش‌کارت‌های درس را بیشتر مرور کنید. از بخش لغت بیشتر تمرین کنید.',
            'Grammar': 'تمرین‌های گرامری را دوباره انجام دهید. به مثال‌ها دقت بیشتری کنید.',
            'Conversation': 'به دیالوگ‌ها بیشتر گوش دهید و تکرار کنید. مکالمات را بلند بخوانید.',
            'Listening': 'تمرین‌های شنیداری را با دقت بیشتری انجام دهید. چندبار گوش دهید.',
            'Speaking': 'تمرین‌های گفتاری را بیشتر تکرار کنید. صدای خود را ضبط کنید.',
            'Reading': 'متن‌ها را با دقت بیشتری بخوانید. سعی کنید خلاصه کنید.',
            'vocabulary': 'فلش‌کارت‌ها را مرور کنید و جملات مثال را بخوانید.',
            'grammar': 'قواعد گرامری را دوباره مطالعه کنید و مثال‌های بیشتری بزنید.',
            'comprehensive': 'به ترکیب لغت و گرامر دقت کنید. متن‌های بیشتری بخوانید.',
            'reading': 'متن‌ها را با دقت بخوانید و به جزئیات توجه کنید.',
            'listening': 'فایل‌های صوتی را چند بار گوش دهید و زیرنویس را دنبال کنید.'
        };
        return suggestions[category] || 'بخش مربوطه را بیشتر تمرین کنید.';
    }

    // ==============================================
    // 🏆 سیستم دستاوردها
    // ==============================================

    /**
     * بررسی دستاوردها
     */
    checkAchievements() {
        const progress = this.getProgress();
        const achievements = [];
        
        // درس اول کامل شده
        const lesson1 = progress.lessons?.lesson_1;
        if (lesson1 && lesson1.completed) {
            achievements.push({
                id: 'first_lesson',
                title: 'پایان درس اول',
                description: 'شما درس اول را با موفقیت به پایان رساندید!',
                icon: '🏆',
                unlockedAt: lesson1.completedAt
            });
        }
        
        // اولین آزمون
        if (progress.quizzes && progress.quizzes.length > 0) {
            achievements.push({
                id: 'first_quiz',
                title: 'اولین آزمون',
                description: 'شما اولین آزمون خود را انجام دادید!',
                icon: '📝',
                unlockedAt: progress.quizzes[0].date
            });
        }
        
        // نمره کامل در یک آزمون
        const perfectQuiz = progress.quizzes?.find(q => q.percentage === 100);
        if (perfectQuiz) {
            achievements.push({
                id: 'perfect_score',
                title: 'نمره کامل',
                description: 'شما در یک آزمون نمره کامل گرفتید!',
                icon: '💯',
                unlockedAt: perfectQuiz.date
            });
        }
        
        // 5 درس کامل شده
        const completedLessons = Object.values(progress.lessons || {}).filter(l => l.completed).length;
        if (completedLessons >= 5) {
            achievements.push({
                id: 'five_lessons',
                title: '۵ درس کامل',
                description: 'شما ۵ درس را کامل کردید!',
                icon: '⭐',
                unlockedAt: new Date().toISOString()
            });
        }
        
        // ۱۰ آزمون انجام شده
        if (progress.quizzes && progress.quizzes.length >= 10) {
            achievements.push({
                id: 'ten_quizzes',
                title: '۱۰ آزمون',
                description: 'شما ۱۰ آزمون مختلف را انجام دادید!',
                icon: '🎯',
                unlockedAt: new Date().toISOString()
            });
        }
        
        // پیشرفت در همه انواع آزمون
        const byType = progress.overall?.byType || {};
        if (Object.keys(byType).length >= 3) {
            achievements.push({
                id: 'all_quiz_types',
                title: 'انواع آزمون',
                description: 'شما در انواع مختلف آزمون شرکت کردید!',
                icon: '🌈',
                unlockedAt: new Date().toISOString()
            });
        }
        
        return achievements;
    }

    /**
     * دریافت دستاوردهای کسب شده
     */
    getAchievements() {
        return this.checkAchievements();
    }

    // ==============================================
    // 📱 مدیریت تنظیمات
    // ==============================================

    getSettings() {
        const progress = this.getProgress();
        return progress.settings || {
            sound: true,
            notifications: true,
            darkMode: false,
            language: 'fa',
            fontSize: 'medium',
            autoPlayAudio: true,
            showTranslations: true,
            difficulty: 'medium'
        };
    }

    updateSettings(newSettings) {
        const progress = this.getProgress();
        progress.settings = {
            ...progress.settings,
            ...newSettings
        };
        this.saveProgress(progress);
        return progress.settings;
    }

    // ==============================================
    // ⏱️ مدیریت زمان مطالعه
    // ==============================================

    recordStudyTime(lessonId, sectionId, minutes) {
        const progress = this.getProgress();
        const lessonKey = `lesson_${lessonId}`;
        
        if (!progress.lessons) progress.lessons = {};
        if (!progress.lessons[lessonKey]) {
            progress.lessons[lessonKey] = {
                lessonId: lessonId,
                completion: 0,
                lastAccessed: new Date().toISOString(),
                sections: {},
                score: 0,
                timeSpent: 0,
                completed: false
            };
        }
        
        const lesson = progress.lessons[lessonKey];
        lesson.timeSpent = (lesson.timeSpent || 0) + minutes;
        
        if (sectionId) {
            if (!lesson.sections[sectionId]) {
                lesson.sections[sectionId] = {};
            }
            lesson.sections[sectionId].timeSpent = (lesson.sections[sectionId].timeSpent || 0) + minutes;
        }
        
        this.saveProgress(progress);
        
        // به‌روزرسانی آمار روزانه
        this.updateDailyStats(minutes);
        
        return lesson.timeSpent;
    }

    updateDailyStats(minutes) {
        const today = new Date().toISOString().split('T')[0];
        const progress = this.getProgress();
        
        if (!progress.dailyStats) progress.dailyStats = {};
        if (!progress.dailyStats[today]) {
            progress.dailyStats[today] = {
                date: today,
                studyTime: 0,
                lessonsStudied: 0,
                quizzesTaken: 0
            };
        }
        
        progress.dailyStats[today].studyTime += minutes;
        this.saveProgress(progress);
    }

    getStudyStats() {
        const progress = this.getProgress();
        const dailyStats = progress.dailyStats || {};
        
        const last7Days = Object.values(dailyStats)
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 7);
        
        const totalStudyTime = Object.values(dailyStats).reduce((sum, day) => sum + day.studyTime, 0);
        const averageDailyTime = last7Days.length > 0 
            ? Math.round(totalStudyTime / last7Days.length) 
            : 0;
        
        return {
            totalStudyTime,
            averageDailyTime,
            last7Days,
            streak: this.calculateStreak(dailyStats)
        };
    }

    calculateStreak(dailyStats) {
        const dates = Object.keys(dailyStats).sort().reverse();
        let streak = 0;
        let currentDate = new Date();
        
        for (let i = 0; i < dates.length; i++) {
            const statDate = new Date(dates[i]);
            const diffDays = Math.floor((currentDate - statDate) / (1000 * 60 * 60 * 24));
            
            if (diffDays === i) {
                streak++;
            } else {
                break;
            }
        }
        
        return streak;
    }

    // ==============================================
    // 🆕 متدهای جدید برای بخش آزمون
    // ==============================================

    /**
     * دریافت آخرین نتایج آزمون
     */
    getLatestQuizResults(limit = 5) {
        const progress = this.getProgress();
        const quizzes = progress.quizzes || [];
        return quizzes.slice(0, limit);
    }

    /**
     * دریافت آمار پیشرفت در بازه زمانی مشخص
     */
    getProgressInDateRange(startDate, endDate) {
        const progress = this.getProgress();
        const quizzes = progress.quizzes || [];
        
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        const filteredQuizzes = quizzes.filter(q => {
            const qDate = new Date(q.date);
            return qDate >= start && qDate <= end;
        });
        
        if (filteredQuizzes.length === 0) {
            return {
                totalQuizzes: 0,
                averageScore: 0,
                bestScore: 0,
                totalQuestions: 0,
                correctAnswers: 0,
                quizzes: []
            };
        }
        
        const totalQuestions = filteredQuizzes.reduce((sum, q) => sum + q.total, 0);
        const correctAnswers = filteredQuizzes.reduce((sum, q) => sum + q.score, 0);
        const bestScore = Math.max(...filteredQuizzes.map(q => q.percentage));
        const averageScore = Math.round(
            filteredQuizzes.reduce((sum, q) => sum + q.percentage, 0) / filteredQuizzes.length
        );
        
        return {
            totalQuizzes: filteredQuizzes.length,
            averageScore,
            bestScore,
            totalQuestions,
            correctAnswers,
            accuracy: Math.round((correctAnswers / totalQuestions) * 100),
            quizzes: filteredQuizzes
        };
    }

    /**
     * مقایسه پیشرفت دو درس
     */
    compareLessonsProgress(lessonId1, lessonId2) {
        const lesson1 = this.getLessonProgress(lessonId1);
        const lesson2 = this.getLessonProgress(lessonId2);
        
        return {
            lesson1: {
                id: lessonId1,
                completion: lesson1.completion,
                score: lesson1.score,
                quizStats: lesson1.quizStats || { averageScore: 0, totalAttempts: 0 }
            },
            lesson2: {
                id: lessonId2,
                completion: lesson2.completion,
                score: lesson2.score,
                quizStats: lesson2.quizStats || { averageScore: 0, totalAttempts: 0 }
            },
            comparison: {
                completionDiff: lesson1.completion - lesson2.completion,
                scoreDiff: (lesson1.score || 0) - (lesson2.score || 0)
            }
        };
    }

    /**
     * دریافت توصیه‌های شخصی‌سازی شده بر اساس عملکرد
     */
    getPersonalizedRecommendations() {
        const weaknesses = this.getQuizWeaknesses(65);
        const strengths = this.getStrengths(75);
        const recommendations = [];
        
        // اگر هیچ نقطه ضعفی نیست، تبریک بگو
        if (weaknesses.length === 0) {
            recommendations.push({
                type: 'success',
                title: '🎉 عملکرد عالی!',
                message: 'شما در همه زمینه‌ها عملکرد خوبی دارید.',
                suggestion: 'می‌توانید سطح سختی را افزایش دهید یا آزمون‌های ترکیبی بیشتری حل کنید.'
            });
        }
        
        // برای هر نقطه ضعف، یک توصیه خاص
        weaknesses.forEach(weakness => {
            recommendations.push({
                type: 'warning',
                title: `📚 تقویت ${this.getCategoryName(weakness.type)}`,
                message: `میانگین نمره شما در ${this.getCategoryName(weakness.type)}: ${weakness.averageScore}%`,
                suggestion: weakness.suggestion,
                action: `رفتن به بخش ${this.getCategoryName(weakness.type)}`
            });
        });
        
        // اگر حداقل ۵ آزمون داده، روند را نشان بده
        const latestQuizzes = this.getLatestQuizResults(5);
        if (latestQuizzes.length >= 3) {
            const trend = latestQuizzes.map(q => q.percentage);
            const isImproving = trend[0] > trend[trend.length - 1];
            
            recommendations.push({
                type: 'info',
                title: isImproving ? '📈 روند صعودی' : '📉 نیاز به تمرکز بیشتر',
                message: isImproving 
                    ? 'نمرات شما در حال افزایش است. به همین روند ادامه دهید!'
                    : 'نمرات اخیر شما کمی کاهش داشته. پیشنهاد می‌کنم بیشتر تمرین کنید.',
                suggestion: isImproving
                    ? 'عالی است. به تمرین ادامه دهید.'
                    : 'روی مباحث پایه‌ای بیشتر کار کنید.'
            });
        }
        
        return recommendations;
    }

    /**
     * صادر کردن گزارش پیشرفت به صورت JSON
     */
    exportProgress() {
        const progress = this.getProgress();
        const report = {
            exportDate: new Date().toISOString(),
            version: progress.version,
            summary: this.getOverallStats(),
            quizStats: this.getAllQuizTypesStats(),
            achievements: this.getAchievements(),
            studyStats: this.getStudyStats(),
            recommendations: this.getPersonalizedRecommendations(),
            raw: progress
        };
        
        return JSON.stringify(report, null, 2);
    }

    /**
     * وارد کردن گزارش پیشرفت
     */
    importProgress(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            if (data.raw) {
                this.saveProgress(data.raw);
                return true;
            } else if (data.version) {
                this.saveProgress(data);
                return true;
            }
            return false;
        } catch (error) {
            console.error('خطا در وارد کردن پیشرفت:', error);
            return false;
        }
    }
}

export default ProgressManager;