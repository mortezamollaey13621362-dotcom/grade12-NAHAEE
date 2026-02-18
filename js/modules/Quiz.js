// D:\dic-10\nahaee\English12App\js\modules\Quiz.js
import { QuizGenerator } from './QuizGenerator.js';

export default class Quiz {
    constructor() {
        this.generator = new QuizGenerator();
        this.currentQuestions = [];
        this.currentIndex = 0;
        this.score = 0;
        this.userAnswers = [];
        this.feedbacks = {};
        this.quizId = null;
        this.startTime = null;
        this.endTime = null;
        this.mode = 'practice';
        this.isTeacherMode = false;
        this.teacherPin = '3192';
        this.config = {
            showFeedback: true,
            shuffleQuestions: true,
            saveProgress: true
        };
        this.container = null;
        this.savedQuizzes = this.loadSavedQuizzes();
        this.quizHistory = this.loadQuizHistory();
        
        // خودش رو به window اختصاص بده
        window.quizInstance = this;
        
        setTimeout(() => {
            if (document.getElementById('quiz-module-root')) {
                this.bindEvents();
            }
        }, 1000);
    }

    // ========== ذخیره و بارگذاری ==========
    loadSavedQuizzes() {
        try {
            return JSON.parse(localStorage.getItem('saved_quizzes') || '[]');
        } catch {
            return [];
        }
    }

    loadQuizHistory() {
        try {
            return JSON.parse(localStorage.getItem('quiz_history') || '[]');
        } catch {
            return [];
        }
    }

    saveQuizToStorage(quizData) {
        this.savedQuizzes.unshift(quizData);
        if (this.savedQuizzes.length > 50) this.savedQuizzes.pop();
        localStorage.setItem('saved_quizzes', JSON.stringify(this.savedQuizzes));
    }

    saveToHistory() {
        const result = this.getResult();
        this.quizHistory.unshift(result);
        if (this.quizHistory.length > 30) this.quizHistory.pop();
        localStorage.setItem('quiz_history', JSON.stringify(this.quizHistory));
    }

    // ========== ذخیره آزمون با پاسخنامه ==========
    saveQuizWithAnswerKey() {
        if (this.currentQuestions.length === 0) {
            alert('❌ ابتدا یک آزمون ایجاد کنید');
            return null;
        }

        const now = new Date();
        const quizData = {
            id: `quiz_${Date.now()}`,
            title: this.getQuizTitle(),
            date: now.toISOString(),
            persianDate: now.toLocaleDateString('fa-IR'),
            persianTime: now.toLocaleTimeString('fa-IR'),
            creator: this.isTeacherMode ? 'دبیر' : 'دانش‌آموز',
            mode: this.mode,
            category: this.currentQuestions[0]?.category || 'mixed',
            questions: this.currentQuestions.map(q => ({
                id: q.id,
                question: q.question,
                options: q.options || [],
                correctAnswer: q.correctAnswer,
                explanation: q.explanation || 'توضیحی ثبت نشده',
                category: q.category,
                difficulty: q.difficulty,
                lesson: q.lesson,
                passage: q.passage || null
            })),
            userAnswers: this.userAnswers.map(a => ({
                questionId: a.questionId,
                userAnswer: a.userAnswer,
                isCorrect: a.isCorrect
            })),
            stats: {
                total: this.currentQuestions.length,
                answered: this.userAnswers.length,
                correct: this.score,
                wrong: this.userAnswers.length - this.score,
                percentage: this.currentQuestions.length ? 
                    Math.round((this.score / this.currentQuestions.length) * 100) : 0
            },
            hasAnswerKey: true,
            answerKey: this.generateAnswerKey()
        };

        this.saveQuizToStorage(quizData);
        return quizData;
    }

    // ========== تولید پاسخنامه تحلیلی ==========
    generateAnswerKey() {
        return this.currentQuestions.map((q, index) => {
            const userAnswer = this.userAnswers.find(a => a.questionId === q.id);
            return {
                number: index + 1,
                question: q.question.substring(0, 100) + (q.question.length > 100 ? '...' : ''),
                correctAnswer: q.correctAnswer,
                userAnswer: userAnswer?.userAnswer || 'پاسخ داده نشده',
                isCorrect: userAnswer?.isCorrect || false,
                explanation: q.explanation || 'توضیحی ثبت نشده',
                category: this.getCategoryName(q.category),
                difficulty: this.getDifficultyName(q.difficulty)
            };
        });
    }

    // ========== خروجی PDF ==========
    generatePDF(includeAnswerKey = true) {
        const quizData = this.saveQuizWithAnswerKey();
        if (!quizData) return;

        const pdfContent = this.createPDFContent(quizData, includeAnswerKey);
        this.downloadPDF(pdfContent);
    }

    createPDFContent(quizData, includeAnswerKey) {
        const answerKey = this.generateAnswerKey();
        const correctCount = quizData.stats.correct;
        const totalCount = quizData.stats.total;
        const percentage = quizData.stats.percentage;

        let html = `
            <!DOCTYPE html>
            <html dir="rtl">
            <head>
                <meta charset="UTF-8">
                <title>${quizData.title}</title>
                <style>
                    body { font-family: 'Vazirmatn', Tahoma, Arial, sans-serif; margin: 40px; line-height: 1.8; }
                    h1 { color: #1e3c72; text-align: center; margin-bottom: 10px; }
                    .header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #1e3c72; }
                    .info { display: flex; justify-content: space-between; background: #f0f4f8; padding: 15px; border-radius: 8px; margin-bottom: 30px; }
                    .question { margin-bottom: 30px; padding: 20px; background: #fff; border: 1px solid #e0e0e0; border-radius: 8px; }
                    .q-num { background: #1e3c72; color: white; width: 35px; height: 35px; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; margin-left: 10px; }
                    .options { margin-right: 30px; }
                    .option { padding: 8px; margin: 5px 0; border: 1px solid #e0e0e0; border-radius: 4px; }
                    .correct { background: #d4edda; border-color: #28a745; }
                    .wrong { background: #f8d7da; border-color: #dc3545; }
                    .explanation { background: #e7f3ff; padding: 15px; border-radius: 8px; margin-top: 15px; border-right: 4px solid #1e3c72; }
                    .answer-key { margin-top: 50px; padding: 20px; background: #f8f9fa; border-radius: 8px; }
                    table { width: 100%; border-collapse: collapse; }
                    th { background: #1e3c72; color: white; padding: 10px; }
                    td { padding: 10px; border: 1px solid #dee2e6; }
                    .badge { padding: 5px 10px; border-radius: 20px; font-size: 12px; }
                    .badge-success { background: #28a745; color: white; }
                    .badge-danger { background: #dc3545; color: white; }
                    .footer { margin-top: 50px; text-align: center; color: #666; font-size: 12px; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>📄 ${quizData.title}</h1>
                    <p>تاریخ: ${quizData.persianDate} - ساعت: ${quizData.persianTime}</p>
                    <p>ایجاد کننده: ${quizData.creator} | حالت: ${quizData.mode === 'practice' ? 'تمرینی' : 'آزمون'}</p>
                </div>

                <div class="info">
                    <div><strong>کل سوالات:</strong> ${totalCount}</div>
                    <div><strong>پاسخ داده:</strong> ${quizData.stats.answered}</div>
                    <div><strong>پاسخ صحیح:</strong> ${correctCount}</div>
                    <div><strong>درصد:</strong> ${percentage}%</div>
                </div>
        `;

        if (includeAnswerKey) {
            html += `
                <div class="answer-key">
                    <h2 style="color: #1e3c72;">📋 پاسخنامه تحلیلی</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>سوال</th>
                                <th>پاسخ صحیح</th>
                                <th>پاسخ شما</th>
                                <th>نتیجه</th>
                            </tr>
                        </thead>
                        <tbody>
            `;

            answerKey.forEach(item => {
                html += `
                    <tr>
                        <td>${item.number}</td>
                        <td>${item.question}</td>
                        <td>${item.correctAnswer}</td>
                        <td>${item.userAnswer}</td>
                        <td>
                            <span class="badge ${item.isCorrect ? 'badge-success' : 'badge-danger'}">
                                ${item.isCorrect ? '✓ صحیح' : '✗ غلط'}
                            </span>
                        </td>
                    </tr>
                `;
            });

            html += `
                        </tbody>
                    </table>
                </div>
            `;

            // اضافه کردن توضیحات تشریحی
            html += `<h2 style="margin-top: 40px;">📝 توضیحات تشریحی</h2>`;
            answerKey.forEach(item => {
                html += `
                    <div class="explanation">
                        <strong>سوال ${item.number}:</strong> ${item.explanation}
                    </div>
                `;
            });
        }

        html += `
                <div class="footer">
                    ایجاد شده توسط English12App - ${new Date().toLocaleDateString('fa-IR')}
                </div>
            </body>
            </html>
        `;

        return html;
    }

    downloadPDF(htmlContent) {
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `آزمون_${Date.now()}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        alert('✅ فایل PDF با موفقیت ساخته شد (به صورت HTML ذخیره شد)');
    }

    // ========== آزمون‌ساز پیشرفته برای دبیر ==========
    renderTeacherPanel() {
        const stats = this.generator.getStats() || { 
            total: 0, byCategory: {}, byLesson: {}, byDifficulty: {} 
        };
        
        const lessons = [1, 2, 3, 4, 5, 6, 7, 8];
        const categories = [
            { id: 'vocabulary', name: 'لغت', icon: '📖' },
            { id: 'grammar', name: 'گرامر', icon: '📝' },
            { id: 'reading', name: 'درک مطلب', icon: '📚' },
            { id: 'comprehensive', name: 'جامع', icon: '📊' }
        ];
        const difficulties = ['easy', 'medium', 'hard'];

        return `
            <div class="quiz-settings-container">
                <div class="quiz-settings-card" style="max-width: 1000px; margin: 0 auto;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px;">
                        <h2 style="color: #7209b7;">
                            <i class="fas fa-chalkboard-teacher"></i> پنل دبیر - ساخت آزمون پیشرفته
                        </h2>
                        <button onclick="window.quizInstance?.exitTeacherMode()" 
                                style="padding: 8px 16px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;">
                            بازگشت به حالت عادی
                        </button>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px;">
                        <!-- ستون راست: انتخاب موضوعات -->
                        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px;">
                            <h3 style="margin-bottom: 20px;">📌 انتخاب موضوعات</h3>
                            
                            <div style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 10px; font-weight: bold;">📚 دروس:</label>
                                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
                                    ${lessons.map(l => `
                                        <label style="display: flex; align-items: center; gap: 5px;">
                                            <input type="checkbox" class="lesson-checkbox" value="${l}" checked>
                                            درس ${l} (${stats.byLesson?.[l] || 0} سوال)
                                        </label>
                                    `).join('')}
                                </div>
                            </div>

                            <div style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 10px; font-weight: bold;">📋 دسته‌بندی:</label>
                                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
                                    ${categories.map(c => `
                                        <label style="display: flex; align-items: center; gap: 5px;">
                                            <input type="checkbox" class="category-checkbox" value="${c.id}" checked>
                                            ${c.icon} ${c.name} (${stats.byCategory?.[c.id] || 0})
                                        </label>
                                    `).join('')}
                                </div>
                            </div>

                            <div style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 10px; font-weight: bold;">📊 سطح سختی:</label>
                                <div style="display: flex; gap: 15px;">
                                    ${difficulties.map(d => `
                                        <label style="display: flex; align-items: center; gap: 5px;">
                                            <input type="checkbox" class="difficulty-checkbox" value="${d}" checked>
                                            ${this.getDifficultyName(d)} (${stats.byDifficulty?.[d] || 0})
                                        </label>
                                    `).join('')}
                                </div>
                            </div>
                        </div>

                        <!-- ستون چپ: تنظیمات آزمون -->
                        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px;">
                            <h3 style="margin-bottom: 20px;">⚙️ تنظیمات آزمون</h3>
                            
                            <div style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 8px; font-weight: bold;">عنوان آزمون:</label>
                                <input type="text" id="quiz-title" value="آزمون پیشرفته زبان" 
                                       style="width: 100%; padding: 10px; border: 2px solid #e0e0e0; border-radius: 6px;">
                            </div>

                            <div style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 8px; font-weight: bold;">تعداد سوالات:</label>
                                <input type="number" id="quiz-count" min="5" max="100" value="20" 
                                       style="width: 100%; padding: 10px; border: 2px solid #e0e0e0; border-radius: 6px;">
                                <small style="color: #666;">حداکثر: 100 سوال</small>
                            </div>

                            <div style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 8px; font-weight: bold;">حالت آزمون:</label>
                                <select id="quiz-mode" style="width: 100%; padding: 10px; border: 2px solid #e0e0e0; border-radius: 6px;">
                                    <option value="practice">🎯 تمرینی (نمایش پاسخ بعد هر سوال)</option>
                                    <option value="exam">📝 آزمون (بدون نمایش پاسخ تا پایان)</option>
                                </select>
                            </div>

                            <div style="margin-bottom: 20px;">
                                <label style="display: block; margin-bottom: 8px; font-weight: bold;">زمان (دقیقه):</label>
                                <input type="number" id="quiz-time" min="0" max="180" value="30" 
                                       style="width: 100%; padding: 10px; border: 2px solid #e0e0e0; border-radius: 6px;">
                                <small>0 = بدون محدودیت زمان</small>
                            </div>

                            <div style="margin-top: 30px; display: flex; gap: 15px;">
                                <button onclick="window.quizInstance?.startTeacherQuiz()" 
                                        style="flex: 2; padding: 14px; background: #28a745; color: white; border: none; border-radius: 8px; font-weight: bold; cursor: pointer;">
                                    <i class="fas fa-play"></i> شروع آزمون آنلاین
                                </button>
                                <button onclick="window.quizInstance?.saveTeacherQuiz()" 
                                        style="flex: 1; padding: 14px; background: #1e3c72; color: white; border: none; border-radius: 8px; font-weight: bold; cursor: pointer;">
                                    <i class="fas fa-save"></i> ذخیره
                                </button>
                            </div>
                        </div>
                    </div>

                    <div style="margin-top: 30px; background: #e8f0fe; padding: 15px; border-radius: 8px;">
                        <h4>📊 آمار بانک سوالات:</h4>
                        <div style="display: flex; gap: 20px; margin-top: 10px;">
                            <div>کل: <strong>${stats.total || 0}</strong></div>
                            <div>لغت: <strong>${stats.byCategory?.vocabulary || 0}</strong></div>
                            <div>گرامر: <strong>${stats.byCategory?.grammar || 0}</strong></div>
                            <div>درک مطلب: <strong>${stats.byCategory?.reading || 0}</strong></div>
                            <div>جامع: <strong>${stats.byCategory?.comprehensive || 0}</strong></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    startTeacherQuiz() {
        const selectedLessons = Array.from(document.querySelectorAll('.lesson-checkbox:checked')).map(cb => parseInt(cb.value));
        const selectedCategories = Array.from(document.querySelectorAll('.category-checkbox:checked')).map(cb => cb.value);
        const selectedDifficulties = Array.from(document.querySelectorAll('.difficulty-checkbox:checked')).map(cb => cb.value);
        const count = parseInt(document.getElementById('quiz-count')?.value) || 20;
        const mode = document.getElementById('quiz-mode')?.value || 'practice';
        const title = document.getElementById('quiz-title')?.value || 'آزمون پیشرفته';

        if (selectedLessons.length === 0 || selectedCategories.length === 0 || selectedDifficulties.length === 0) {
            alert('❌ حداقل یک گزینه از هر بخش انتخاب کنید');
            return;
        }

        // تولید سوالات ترکیبی از موضوعات انتخاب شده
        let allQuestions = [];
        
        selectedCategories.forEach(category => {
            const questions = this.generator.generateQuestions({
                quizType: category,
                count: Math.ceil(count / selectedCategories.length),
                lessons: selectedLessons,
                difficulty: 'all'
            });
            allQuestions = [...allQuestions, ...questions];
        });

        // اعمال سطح سختی
        allQuestions = allQuestions.filter(q => selectedDifficulties.includes(q.difficulty));
        
        // محدود کردن به تعداد درخواستی
        if (allQuestions.length > count) {
            allQuestions = this.generator.shuffleArray(allQuestions).slice(0, count);
        }

        if (allQuestions.length === 0) {
            alert('❌ سوالی با این فیلترها یافت نشد');
            return;
        }

        this.currentQuestions = allQuestions;
        this.currentIndex = 0;
        this.score = 0;
        this.userAnswers = [];
        this.feedbacks = {};
        this.mode = mode;
        this.isTeacherMode = true;

        // ذخیره عنوان در quizId (برای نمایش)
        this.quizId = `teacher_${title}_${Date.now()}`;

        const container = document.getElementById('quiz-module-root');
        if (container) {
            container.innerHTML = this.renderQuestion();
        }
    }

    saveTeacherQuiz() {
        if (this.currentQuestions.length === 0) {
            alert('❌ ابتدا یک آزمون ایجاد کنید');
            return;
        }

        const quizData = this.saveQuizWithAnswerKey();
        if (quizData) {
            alert(`✅ آزمون "${quizData.title}" با ${quizData.questions.length} سوال و پاسخنامه ذخیره شد`);
            this.showSavedQuizzes();
        }
    }

    exitTeacherMode() {
        this.isTeacherMode = false;
        this.showSettings();
    }

    // ========== نمایش آزمون‌های ذخیره شده ==========
    renderSavedQuizzes() {
        const quizzes = this.savedQuizzes;
        
        if (quizzes.length === 0) {
            return `
                <div style="text-align: center; padding: 50px;">
                    <i class="fas fa-save" style="font-size: 48px; color: #ccc;"></i>
                    <h3 style="margin: 20px 0;">هیچ آزمونی ذخیره نشده</h3>
                    <p style="color: #666;">پس از شرکت در آزمون، می‌توانید آن را ذخیره کنید</p>
                    <button onclick="window.quizInstance?.showSettings()" 
                            style="margin-top: 20px; padding: 12px 30px; background: #4361ee; color: white; border: none; border-radius: 8px; cursor: pointer;">
                        بازگشت به تنظیمات
                    </button>
                </div>
            `;
        }

        return `
            <div style="max-width: 900px; margin: 0 auto;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px;">
                    <h2 style="color: #4361ee;">
                        <i class="fas fa-save"></i> آزمون‌های ذخیره شده (${quizzes.length})
                    </h2>
                    <button onclick="window.quizInstance?.showSettings()" 
                            style="padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer;">
                        بازگشت
                    </button>
                </div>
                
                <div style="display: grid; gap: 15px;">
                    ${quizzes.map((quiz, index) => `
                        <div style="background: white; border-radius: 10px; padding: 20px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <div>
                                    <div style="font-size: 18px; font-weight: bold; color: #1e3c72;">
                                        ${quiz.title || 'آزمون ذخیره شده'}
                                    </div>
                                    <div style="display: flex; gap: 15px; margin-top: 10px; flex-wrap: wrap;">
                                        <span style="background: #e8f0fe; padding: 5px 10px; border-radius: 20px; font-size: 12px;">
                                            📅 ${quiz.persianDate || new Date(quiz.date).toLocaleDateString('fa-IR')}
                                        </span>
                                        <span style="background: #e8f0fe; padding: 5px 10px; border-radius: 20px; font-size: 12px;">
                                            📊 ${quiz.stats?.total || quiz.questions?.length || 0} سوال
                                        </span>
                                        <span style="background: ${quiz.stats?.percentage >= 70 ? '#d4edda' : '#fff3cd'}; padding: 5px 10px; border-radius: 20px; font-size: 12px;">
                                            🎯 ${quiz.stats?.percentage || 0}%
                                        </span>
                                        <span style="background: #e8f0fe; padding: 5px 10px; border-radius: 20px; font-size: 12px;">
                                            ${quiz.creator || 'کاربر'}
                                        </span>
                                        ${quiz.hasAnswerKey ? `
                                            <span style="background: #cce5ff; color: #004085; padding: 5px 10px; border-radius: 20px; font-size: 12px;">
                                                📋 دارای پاسخنامه
                                            </span>
                                        ` : ''}
                                    </div>
                                </div>
                                <div style="display: flex; gap: 5px;">
                                    <button onclick="window.quizInstance?.loadSavedQuiz('${quiz.id}')" 
                                            style="padding: 8px 15px; background: #4361ee; color: white; border: none; border-radius: 4px; cursor: pointer;">
                                        ادامه
                                    </button>
                                    <button onclick="window.quizInstance?.downloadQuizPDF('${quiz.id}')" 
                                            style="padding: 8px 15px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer;">
                                        PDF
                                    </button>
                                    <button onclick="window.quizInstance?.deleteSavedQuiz('${quiz.id}')" 
                                            style="padding: 8px 15px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer;">
                                        حذف
                                    </button>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    downloadQuizPDF(quizId) {
        const quiz = this.savedQuizzes.find(q => q.id === quizId);
        if (!quiz) return;

        // موقتاً این آزمون رو به عنوان فعلی قرار بده
        const originalQuestions = this.currentQuestions;
        const originalAnswers = this.userAnswers;
        
        this.currentQuestions = quiz.questions || [];
        this.userAnswers = quiz.userAnswers || [];
        this.score = quiz.stats?.correct || 0;
        
        const pdfContent = this.createPDFContent(quiz, true);
        this.downloadPDF(pdfContent);
        
        // برگرداندن وضعیت قبلی
        this.currentQuestions = originalQuestions;
        this.userAnswers = originalAnswers;
    }

    loadSavedQuiz(quizId) {
        const quiz = this.savedQuizzes.find(q => q.id === quizId);
        if (!quiz) return;

        this.currentQuestions = quiz.questions || [];
        this.userAnswers = quiz.userAnswers || [];
        this.score = quiz.stats?.correct || 0;
        this.currentIndex = 0;
        this.mode = quiz.mode || 'practice';
        
        const container = document.getElementById('quiz-module-root');
        if (container) {
            container.innerHTML = this.renderQuestion();
        }
    }

    deleteSavedQuiz(quizId) {
        if (confirm('آیا از حذف این آزمون اطمینان دارید؟')) {
            this.savedQuizzes = this.savedQuizzes.filter(q => q.id !== quizId);
            localStorage.setItem('saved_quizzes', JSON.stringify(this.savedQuizzes));
            this.showSavedQuizzes();
        }
    }

    getQuizTitle() {
        if (this.isTeacherMode && this.quizId?.startsWith('teacher_')) {
            return this.quizId.replace('teacher_', '').split('_')[0];
        }
        const category = this.currentQuestions[0]?.category || 'mixed';
        return `آزمون ${this.getCategoryName(category)}`;
    }

    // ========== رندر تنظیمات اصلی ==========
    renderSettings() {
        const stats = this.generator.getStats() || {
            total: 0,
            byCategory: {},
            byLesson: {},
            byDifficulty: { easy: 0, medium: 0, hard: 0 }
        };
        
        const lessons = [1, 2, 3, 4, 5, 6, 7, 8];
        const savedCount = this.savedQuizzes.length;
        
        return `
            <div class="quiz-settings-container">
                <div class="quiz-settings-card">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                        <h2 class="settings-title" style="margin-bottom: 0;">
                            <i class="fas fa-clipboard-list"></i> تنظیمات آزمون
                        </h2>
                        <div style="display: flex; gap: 10px;">
                            ${this.isTeacherMode ? `
                                <span style="background: #7209b7; color: white; padding: 5px 15px; border-radius: 20px; font-size: 14px;">
                                    <i class="fas fa-chalkboard-teacher"></i> حالت دبیر
                                </span>
                            ` : `
                                <button id="teacher-mode-btn" class="btn" 
                                        style="background: #7209b7; color: white; padding: 10px 20px; border: none; border-radius: 8px; cursor: pointer;">
                                    <i class="fas fa-chalkboard-teacher"></i> پنل دبیر
                                </button>
                            `}
                        </div>
                    </div>
                    
                    <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 30px; background: #f8f9fa; padding: 20px; border-radius: 8px;">
                        <div style="text-align: center;">
                            <div style="font-size: 28px; font-weight: bold; color: #4361ee;">${stats.total || 0}</div>
                            <div style="font-size: 13px; color: #666;">کل سوالات</div>
                        </div>
                        <div style="text-align: center;">
                            <div style="font-size: 28px; font-weight: bold; color: #28a745;">${stats.byCategory?.vocabulary || 0}</div>
                            <div style="font-size: 13px; color: #666;">لغت</div>
                        </div>
                        <div style="text-align: center;">
                            <div style="font-size: 28px; font-weight: bold; color: #dc3545;">${stats.byCategory?.grammar || 0}</div>
                            <div style="font-size: 13px; color: #666;">گرامر</div>
                        </div>
                        <div style="text-align: center;">
                            <div style="font-size: 28px; font-weight: bold; color: #ffc107;">${stats.byCategory?.comprehensive || 0}</div>
                            <div style="font-size: 13px; color: #666;">جامع</div>
                        </div>
                    </div>
                    
                    ${savedCount > 0 ? `
                        <div style="background: #e8f0fe; padding: 15px; border-radius: 8px; margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between;">
                            <div>
                                <i class="fas fa-save" style="color: #4361ee;"></i>
                                <span style="margin-right: 10px;">${savedCount} آزمون ذخیره شده موجود است</span>
                            </div>
                            <button id="view-saved-btn" style="background: #4361ee; color: white; padding: 8px 15px; border: none; border-radius: 6px; cursor: pointer;">
                                مشاهده
                            </button>
                        </div>
                    ` : ''}
                    
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 8px; font-weight: bold;">📚 نوع آزمون:</label>
                        <select id="quiz-type" style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px;">
                            <option value="comprehensive">📊 جامع (همه موارد)</option>
                            <option value="vocabulary">📖 لغت</option>
                            <option value="grammar">📝 گرامر</option>
                            <option value="reading">📚 درک مطلب</option>
                            <option value="mixed">🎯 ترکیبی متوازن</option>
                        </select>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 8px; font-weight: bold;">📖 دروس (Ctrl+Click برای چند انتخاب):</label>
                        <select id="quiz-lessons" multiple size="4" style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px;">
                            ${lessons.map(l => {
                                const hasQuestions = stats.byLesson && stats.byLesson[l] > 0;
                                return `<option value="${l}" ${l <= 3 ? 'selected' : ''} ${!hasQuestions ? 'disabled' : ''} style="${!hasQuestions ? 'color: #999;' : ''}">
                                    درس ${l} ${!hasQuestions ? '(بدون سوال)' : `(${stats.byLesson[l] || 0} سوال)`}
                                </option>`;
                            }).join('')}
                        </select>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 8px; font-weight: bold;">🔢 تعداد سوالات:</label>
                        <input type="number" id="quiz-count" min="5" max="50" value="10" style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px;">
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 8px; font-weight: bold;">📊 سطح سختی:</label>
                        <select id="quiz-difficulty" style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px;">
                            <option value="all">همه سطوح</option>
                            <option value="easy">آسان</option>
                            <option value="medium">متوسط</option>
                            <option value="hard">سخت</option>
                        </select>
                    </div>
                    
                    <div style="margin-bottom: 20px;">
                        <label style="display: block; margin-bottom: 8px; font-weight: bold;">🎯 حالت:</label>
                        <select id="quiz-mode" style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px;">
                            <option value="practice">🎯 تمرین (نمایش پاسخ بلافاصله)</option>
                            <option value="exam">📝 آزمون (بدون نمایش پاسخ)</option>
                        </select>
                    </div>
                    
                    <div style="margin-top: 30px;">
                        <button id="start-quiz-btn" style="width: 100%; padding: 16px; background: linear-gradient(135deg, #4361ee, #3a56d4); color: white; border: none; border-radius: 8px; font-size: 18px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px;">
                            <i class="fas fa-play"></i> شروع آزمون آنلاین
                        </button>
                    </div>
                    
                    <div style="margin-top: 20px; text-align: center; font-size: 13px; color: #666; background: #f8f9fa; padding: 10px; border-radius: 8px;">
                        <i class="fas fa-info-circle"></i> 
                        پس از هر سوال، پاسخ صحیح و توضیحات نمایش داده می‌شود
                    </div>
                </div>
            </div>
        `;
    }

    renderQuestion() {
        const q = this.getCurrentQuestion();
        if (!q) return '<div style="text-align: center; padding: 50px;">❌ سوالی یافت نشد</div>';

        const progress = ((this.currentIndex + 1) / this.currentQuestions.length) * 100;
        const hasAnswer = this.userAnswers.some(a => a.questionId === q.id);
        const feedback = this.feedbacks[q.id];

        return `
            <div style="max-width: 800px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #4361ee, #3a56d4); color: white; padding: 20px; border-radius: 12px 12px 0 0;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 15px;">
                        <div><i class="fas fa-question-circle"></i> سوال ${this.currentIndex + 1} از ${this.currentQuestions.length}</div>
                        <div><i class="fas fa-star"></i> امتیاز: ${this.score}</div>
                    </div>
                    <div style="height: 8px; background: rgba(255,255,255,0.3); border-radius: 4px;">
                        <div style="height: 100%; width: ${progress}%; background: #00b894; border-radius: 4px;"></div>
                    </div>
                </div>
                
                <div style="background: white; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                    <div style="display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap;">
                        <span style="background: #e8f0fe; color: #4361ee; padding: 5px 10px; border-radius: 20px; font-size: 12px;">
                            <i class="fas fa-tag"></i> ${this.getCategoryName(q.category)}
                        </span>
                        <span style="background: #f8f9fa; padding: 5px 10px; border-radius: 20px; font-size: 12px;">
                            <i class="fas fa-book"></i> درس ${q.lesson}
                        </span>
                        <span style="background: ${q.difficulty === 'easy' ? '#d4edda' : q.difficulty === 'medium' ? '#fff3cd' : '#f8d7da'}; color: ${q.difficulty === 'easy' ? '#155724' : q.difficulty === 'medium' ? '#856404' : '#721c24'}; padding: 5px 10px; border-radius: 20px; font-size: 12px;">
                            <i class="fas fa-chart-line"></i> ${this.getDifficultyName(q.difficulty)}
                        </span>
                    </div>
                    
                    <div style="font-size: 18px; margin-bottom: 25px; line-height: 1.8;">${q.question}</div>
                    
                    ${q.passage ? `
                        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 25px; border-right: 4px solid #4361ee; font-style: italic;">
                            ${q.passage}
                        </div>
                    ` : ''}
                    
                    <div style="margin-bottom: 30px;">
                        ${this.renderOptions(q, hasAnswer)}
                    </div>
                    
                    ${feedback ? `
                        <div style="margin-top: 20px; padding: 20px; border-radius: 8px; background: ${feedback.isCorrect ? '#d4edda' : '#f8d7da'}; border: 1px solid ${feedback.isCorrect ? '#c3e6cb' : '#f5c6cb'};">
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
                                <span style="font-size: 24px;">${feedback.isCorrect ? '✅' : '❌'}</span>
                                <span style="font-weight: bold; color: ${feedback.isCorrect ? '#155724' : '#721c24'};">
                                    ${feedback.isCorrect ? 'پاسخ صحیح است!' : 'پاسخ نادرست است'}
                                </span>
                            </div>
                            <div style="margin-top: 10px; color: ${feedback.isCorrect ? '#155724' : '#721c24'};">
                                <strong>پاسخ صحیح:</strong> ${feedback.correctAnswer}
                            </div>
                            <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(0,0,0,0.1);">
                                <strong>📝 توضیح تحلیلی:</strong> ${feedback.explanation}
                            </div>
                        </div>
                    ` : ''}
                    
                    <div style="display: flex; justify-content: space-between; margin-top: 30px; padding-top: 20px; border-top: 2px solid #e0e0e0;">
                        <button class="nav-btn" onclick="window.quizInstance?.prevQuestion()" ${this.currentIndex === 0 ? 'disabled' : ''}
                                style="padding: 12px 25px; border: none; border-radius: 8px; background: ${this.currentIndex === 0 ? '#ccc' : '#6c757d'}; color: white; cursor: ${this.currentIndex === 0 ? 'not-allowed' : 'pointer'};">
                            <i class="fas fa-arrow-right"></i> قبلی
                        </button>
                        
                        <div style="display: flex; gap: 10px;">
                            <button class="nav-btn" onclick="window.quizInstance?.saveCurrentQuiz()"
                                    style="padding: 12px 25px; border: none; border-radius: 8px; background: #28a745; color: white; cursor: pointer;">
                                <i class="fas fa-save"></i> ذخیره
                            </button>
                            <button class="nav-btn" onclick="window.quizInstance?.generatePDF(true)"
                                    style="padding: 12px 25px; border: none; border-radius: 8px; background: #dc3545; color: white; cursor: pointer;">
                                <i class="fas fa-file-pdf"></i> PDF
                            </button>
                        </div>
                        
                        <button class="nav-btn" onclick="window.quizInstance?.nextQuestion()"
                                style="padding: 12px 25px; border: none; border-radius: 8px; background: #4361ee; color: white; cursor: pointer;">
                            ${this.currentIndex === this.currentQuestions.length - 1 ? 'پایان آزمون' : 'بعدی'} 
                            ${this.currentIndex < this.currentQuestions.length - 1 ? '<i class="fas fa-arrow-left"></i>' : ''}
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderOptions(q, hasAnswer) {
        if (!q.options || q.options.length === 0) {
            return `
                <div style="display: flex; gap: 10px;">
                    <input type="text" id="fill-blank-input" placeholder="پاسخ خود را وارد کنید..." 
                           style="flex: 1; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 16px;">
                    <button onclick="window.quizInstance?.submitFillBlank()" 
                            style="padding: 12px 25px; background: #28a745; color: white; border: none; border-radius: 8px; cursor: pointer;">
                        ثبت
                    </button>
                </div>
            `;
        }

        return q.options.map((opt, idx) => {
            const letter = String.fromCharCode(65 + idx);
            const isSelected = this.userAnswers.some(a => a.questionId === q.id && a.userAnswer === opt);
            const feedback = this.feedbacks[q.id];
            
            let bgColor = 'white';
            let borderColor = '#e0e0e0';
            
            if (isSelected) {
                borderColor = '#4361ee';
                bgColor = '#e8f0fe';
            }
            
            if (feedback) {
                if (opt === q.correctAnswer) {
                    borderColor = '#28a745';
                    bgColor = '#d4edda';
                } else if (isSelected && opt !== q.correctAnswer) {
                    borderColor = '#dc3545';
                    bgColor = '#f8d7da';
                }
            }
            
            return `
                <div onclick="window.quizInstance?.selectOption('${opt.replace(/'/g, "\\'")}')"
                     style="padding: 15px; border: 2px solid ${borderColor}; border-radius: 8px; margin-bottom: 10px; cursor: pointer; background: ${bgColor}; display: flex; align-items: center;">
                    <span style="width: 30px; height: 30px; background: ${isSelected ? '#4361ee' : '#6c757d'}; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-left: 15px;">
                        ${letter}
                    </span>
                    <span style="flex: 1;">${opt}</span>
                    ${feedback && opt === q.correctAnswer ? '<span style="color: #28a745;"><i class="fas fa-check"></i></span>' : ''}
                </div>
            `;
        }).join('');
    }

    // ========== متدهای عملیاتی ==========
    bindEvents() {
        console.log('🔗 Binding Quiz events...');
        
        const startBtn = document.getElementById('start-quiz-btn');
        if (startBtn) {
            const newBtn = startBtn.cloneNode(true);
            startBtn.parentNode.replaceChild(newBtn, startBtn);
            
            newBtn.addEventListener('click', async () => {
                const type = document.getElementById('quiz-type')?.value || 'comprehensive';
                const lessonsSelect = document.getElementById('quiz-lessons');
                const lessons = lessonsSelect ? 
                    Array.from(lessonsSelect.selectedOptions).map(opt => parseInt(opt.value)) : [1];
                const count = parseInt(document.getElementById('quiz-count')?.value) || 10;
                const difficulty = document.getElementById('quiz-difficulty')?.value || 'all';
                const mode = document.getElementById('quiz-mode')?.value || 'practice';
                
                try {
                    await this.startNewQuiz({
                        quizType: type,
                        count,
                        lessons,
                        difficulty,
                        mode
                    });
                    
                    const container = document.getElementById('quiz-module-root');
                    if (container) {
                        container.innerHTML = this.renderQuestion();
                    }
                } catch (error) {
                    alert(error.message);
                }
            });
        }

        const teacherBtn = document.getElementById('teacher-mode-btn');
        if (teacherBtn) {
            const newTeacherBtn = teacherBtn.cloneNode(true);
            teacherBtn.parentNode.replaceChild(newTeacherBtn, teacherBtn);
            
            newTeacherBtn.addEventListener('click', () => {
                const pin = prompt('لطفاً کد دبیر را وارد کنید:');
                if (pin === this.teacherPin) {
                    this.isTeacherMode = true;
                    const container = document.getElementById('quiz-module-root');
                    if (container) {
                        container.innerHTML = this.renderTeacherPanel();
                    }
                } else {
                    alert('❌ کد دبیر اشتباه است');
                }
            });
        }

        const viewSavedBtn = document.getElementById('view-saved-btn');
        if (viewSavedBtn) {
            const newViewBtn = viewSavedBtn.cloneNode(true);
            viewSavedBtn.parentNode.replaceChild(newViewBtn, viewSavedBtn);
            
            newViewBtn.addEventListener('click', () => {
                this.showSavedQuizzes();
            });
        }
    }

    saveCurrentQuiz() {
        if (this.currentQuestions.length > 0) {
            const quizData = this.saveQuizWithAnswerKey();
            alert(`✅ آزمون با پاسخنامه ذخیره شد`);
        }
    }

    showSettings() {
        this.currentQuestions = [];
        this.currentIndex = 0;
        this.score = 0;
        this.userAnswers = [];
        this.feedbacks = {};
        
        const container = document.getElementById('quiz-module-root');
        if (container) {
            container.innerHTML = this.renderSettings();
        }
    }

    showSavedQuizzes() {
        const container = document.getElementById('quiz-module-root');
        if (container) {
            container.innerHTML = this.renderSavedQuizzes();
        }
    }

    async startNewQuiz(params) {
        const {
            quizType = 'comprehensive',
            count = 10,
            lessons = [1],
            difficulty = 'all',
            mode = 'practice',
            shuffle = true
        } = params;

        this.mode = mode;
        this.currentQuestions = this.generator.generateQuestions({
            quizType,
            count,
            lessons,
            difficulty
        });

        if (this.currentQuestions.length === 0) {
            throw new Error('❌ سوالی برای آزمون یافت نشد');
        }

        if (shuffle) {
            this.currentQuestions = this.generator.shuffleArray(this.currentQuestions);
        }

        this.currentIndex = 0;
        this.score = 0;
        this.userAnswers = [];
        this.feedbacks = {};
        this.quizId = `quiz_${Date.now()}`;
        this.startTime = new Date();
        this.endTime = null;

        if (this.config.saveProgress) {
            this.saveProgress();
        }

        return this.currentQuestions;
    }

    getCurrentQuestion() {
        return this.currentQuestions[this.currentIndex] || null;
    }

    submitAnswer(answer) {
        const question = this.getCurrentQuestion();
        if (!question) return null;

        const isCorrect = this.checkAnswer(question, answer);
        
        const feedback = {
            questionId: question.id,
            userAnswer: answer,
            isCorrect,
            correctAnswer: question.correctAnswer,
            explanation: question.explanation || 'توضیحی ثبت نشده',
            timestamp: new Date().toISOString()
        };

        // اگر قبلاً پاسخ داده، حذفش کن
        this.userAnswers = this.userAnswers.filter(a => a.questionId !== question.id);
        this.userAnswers.push(feedback);
        this.feedbacks[question.id] = feedback;

        if (isCorrect) {
            this.score++;
        }

        if (this.config.saveProgress) {
            this.saveProgress();
        }

        return feedback;
    }

    submitFillBlank() {
        const input = document.getElementById('fill-blank-input');
        if (input && input.value.trim()) {
            this.selectOption(input.value.trim());
        }
    }

    selectOption(option) {
        if (this.mode === 'exam' && this.userAnswers.some(a => a.questionId === this.getCurrentQuestion().id)) {
            return;
        }
        
        const feedback = this.submitAnswer(option);
        
        // همیشه بعد از پاسخ، رندر را به‌روز کن (برای نمایش توضیحات)
        const container = document.getElementById('quiz-module-root');
        if (container) {
            container.innerHTML = this.renderQuestion();
        }
    }

    checkAnswer(question, answer) {
        if (!question || !answer) return false;

        switch(question.type) {
            case 'multiple_choice':
                return question.correctAnswer === answer;
            case 'fill_blank':
                return question.correctAnswer.toLowerCase().trim() === answer.toLowerCase().trim();
            case 'matching':
                return JSON.stringify(question.correctAnswer) === JSON.stringify(answer);
            default:
                return question.correctAnswer === answer;
        }
    }

    nextQuestion() {
        if (this.currentIndex < this.currentQuestions.length - 1) {
            this.currentIndex++;
            const container = document.getElementById('quiz-module-root');
            if (container) {
                container.innerHTML = this.renderQuestion();
            }
            return true;
        } else {
            this.endQuiz();
            this.showResults();
            return false;
        }
    }

    prevQuestion() {
        if (this.currentIndex > 0) {
            this.currentIndex--;
            const container = document.getElementById('quiz-module-root');
            if (container) {
                container.innerHTML = this.renderQuestion();
            }
            return true;
        }
        return false;
    }

    showResults() {
        const result = this.getResult();
        const container = document.getElementById('quiz-module-root');
        
        if (!container) return;
        
        const percentage = result.percentage;
        const answerKey = this.generateAnswerKey();
        
        container.innerHTML = `
            <div style="max-width: 800px; margin: 40px auto; background: white; border-radius: 12px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                <div style="font-size: 64px; margin-bottom: 20px; text-align: center;">
                    ${percentage >= 70 ? '🎉' : percentage >= 50 ? '👍' : '💪'}
                </div>
                
                <h2 style="text-align: center; margin-bottom: 30px;">نتیجه آزمون</h2>
                
                <div style="display: flex; justify-content: center; gap: 40px; margin-bottom: 40px;">
                    <div style="text-align: center;">
                        <div style="font-size: 36px; font-weight: bold; color: #4361ee;">${result.correctCount}</div>
                        <div style="color: #666;">پاسخ صحیح</div>
                    </div>
                    <div style="text-align: center;">
                        <div style="font-size: 36px; font-weight: bold; color: #dc3545;">${result.wrongCount}</div>
                        <div style="color: #666;">پاسخ غلط</div>
                    </div>
                    <div style="text-align: center;">
                        <div style="font-size: 36px; font-weight: bold; color: #28a745;">${percentage}%</div>
                        <div style="color: #666;">درصد موفقیت</div>
                    </div>
                </div>

                <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
                    <h3 style="margin-bottom: 15px;">📋 پاسخنامه تحلیلی</h3>
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #1e3c72; color: white;">
                                <th style="padding: 10px; text-align: center;">#</th>
                                <th style="padding: 10px; text-align: right;">سوال</th>
                                <th style="padding: 10px; text-align: center;">پاسخ شما</th>
                                <th style="padding: 10px; text-align: center;">نتیجه</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${answerKey.map(item => `
                                <tr style="border-bottom: 1px solid #dee2e6;">
                                    <td style="padding: 10px; text-align: center;">${item.number}</td>
                                    <td style="padding: 10px; text-align: right;">${item.question}</td>
                                    <td style="padding: 10px; text-align: center;">${item.userAnswer}</td>
                                    <td style="padding: 10px; text-align: center;">
                                        <span style="background: ${item.isCorrect ? '#28a745' : '#dc3545'}; color: white; padding: 5px 10px; border-radius: 4px;">
                                            ${item.isCorrect ? '✓' : '✗'}
                                        </span>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>

                <div style="background: #e7f3ff; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
                    <h3 style="margin-bottom: 15px;">📝 توضیحات تشریحی</h3>
                    ${answerKey.map(item => `
                        <div style="margin-bottom: 15px; padding: 10px; background: white; border-radius: 4px;">
                            <strong>سوال ${item.number}:</strong> ${item.explanation}
                        </div>
                    `).join('')}
                </div>
                
                <div style="display: flex; gap: 15px; justify-content: center;">
                    <button onclick="window.quizInstance?.saveCurrentQuiz()" 
                            style="padding: 12px 30px; background: #28a745; color: white; border: none; border-radius: 8px; cursor: pointer;">
                        <i class="fas fa-save"></i> ذخیره آزمون
                    </button>
                    <button onclick="window.quizInstance?.generatePDF(true)" 
                            style="padding: 12px 30px; background: #dc3545; color: white; border: none; border-radius: 8px; cursor: pointer;">
                        <i class="fas fa-file-pdf"></i> دریافت PDF
                    </button>
                    <button onclick="window.quizInstance?.newQuiz()" 
                            style="padding: 12px 30px; background: #4361ee; color: white; border: none; border-radius: 8px; cursor: pointer;">
                        آزمون جدید
                    </button>
                </div>
            </div>
        `;
    }

    newQuiz() {
        this.showSettings();
    }

    endQuiz() {
        this.endTime = new Date();
        this.saveToHistory();
        localStorage.removeItem(`quiz_progress_${this.quizId}`);
    }

    getResult() {
        const totalQuestions = this.currentQuestions.length;
        const correctCount = this.score;
        const percentage = totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0;

        return {
            quizId: this.quizId,
            mode: this.mode,
            totalQuestions,
            correctCount,
            wrongCount: totalQuestions - correctCount,
            percentage: Math.round(percentage),
            duration: this.endTime ? (this.endTime - this.startTime) / 1000 : null,
            startTime: this.startTime?.toISOString(),
            endTime: this.endTime?.toISOString(),
            answers: this.userAnswers,
            questions: this.currentQuestions
        };
    }

    saveProgress() {
        const progress = {
            quizId: this.quizId,
            mode: this.mode,
            currentIndex: this.currentIndex,
            score: this.score,
            userAnswers: this.userAnswers,
            questions: this.currentQuestions.map(q => q.id),
            timestamp: new Date().toISOString()
        };
        localStorage.setItem(`quiz_progress_${this.quizId}`, JSON.stringify(progress));
    }

    getCategoryName(cat) {
        const names = {
            'vocabulary': 'لغت',
            'grammar': 'گرامر',
            'comprehensive': 'جامع',
            'reading': 'درک مطلب',
            'fill_blank': 'جای خالی'
        };
        return names[cat] || cat;
    }

    getDifficultyName(diff) {
        const names = {
            'easy': 'آسان',
            'medium': 'متوسط',
            'hard': 'سخت'
        };
        return names[diff] || diff;
    }
}