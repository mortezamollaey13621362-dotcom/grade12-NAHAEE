// D:\dic-10\nahaee\English12App\js\modules\QuizHistoryManager.js

export default class QuizHistoryManager {
    constructor() {
        this.storageKey = 'quiz_history';
    }

    // ذخیره نتیجه آزمون
    saveQuizResult(result) {
        const history = this.getHistory();
        
        const quizRecord = {
            id: Date.now().toString(),
            date: new Date().toLocaleDateString('fa-IR'),
            time: new Date().toLocaleTimeString('fa-IR'),
            ...result,
            timestamp: new Date().getTime()
        };

        history.unshift(quizRecord); // اضافه کردن به اول لیست
        // محدودیت حداکثر 50 آزمون
        if (history.length > 50) {
            history.pop();
        }
        
        localStorage.setItem(this.storageKey, JSON.stringify(history));
        
        return quizRecord;
    }

    // دریافت تاریخچه
    getHistory() {
        try {
            const history = localStorage.getItem(this.storageKey);
            return history ? JSON.parse(history) : [];
        } catch {
            return [];
        }
    }

    // دریافت یک آزمون خاص
    getQuiz(id) {
        const history = this.getHistory();
        return history.find(item => item.id === id);
    }

    // حذف یک آزمون
    deleteQuiz(id) {
        const history = this.getHistory();
        const filtered = history.filter(item => item.id !== id);
        localStorage.setItem(this.storageKey, JSON.stringify(filtered));
        return filtered.length;
    }

    // پاک کردن همه تاریخچه
    clearHistory() {
        localStorage.removeItem(this.storageKey);
    }

    // دریافت آمار کلی
    getStats() {
        const history = this.getHistory();
        
        if (history.length === 0) {
            return {
                totalQuizzes: 0,
                averageScore: 0,
                bestScore: 0,
                vocabularyCount: 0,
                grammarCount: 0,
                comprehensiveCount: 0,
                totalQuestions: 0
            };
        }

        const totalQuestions = history.reduce((acc, curr) => acc + (curr.totalQuestions || 0), 0);
        const totalScore = history.reduce((acc, curr) => acc + (curr.score || 0), 0);
        
        return {
            totalQuizzes: history.length,
            averageScore: history.reduce((acc, curr) => acc + (curr.percentage || 0), 0) / history.length,
            bestScore: Math.max(...history.map(q => q.percentage || 0)),
            vocabularyCount: history.filter(q => q.quizType === 'vocabulary').length,
            grammarCount: history.filter(q => q.quizType === 'grammar').length,
            comprehensiveCount: history.filter(q => q.quizType === 'comprehensive').length,
            totalQuestions: totalQuestions,
            totalCorrect: totalScore,
            overallPercentage: totalQuestions > 0 ? (totalScore / totalQuestions) * 100 : 0
        };
    }

    // دریافت آخرین آزمون‌ها
    getRecentQuizzes(limit = 5) {
        const history = this.getHistory();
        return history.slice(0, limit);
    }
}