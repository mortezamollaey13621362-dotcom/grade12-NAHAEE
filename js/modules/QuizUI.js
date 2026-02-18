// js/modules/QuizUI.js
// نسخه جدید: پشتیبانی از آزمون جامع، واژگان، گرامر و دلخواه

export class QuizUI {
    constructor(quizGenerator, appManager) {
        this.quizGenerator = quizGenerator;
        this.appManager = appManager;
        this.currentQuiz = null;
        this.currentQuestionIndex = 0;
        this.userAnswers = {};
        this.timer = null;
        this.timeLeft = 0;
        this.totalTime = 0;
        this.markedQuestions = new Set();
        this.quizState = 'selection'; // selection, in_progress, results, review
    }

    // ==================== بخش ۱: صفحه اصلی انتخاب آزمون ====================
    
    renderQuizSelection() {
        const lessonOptions = this.generateLessonOptions();
        
        return `
            <div class="quiz-selection-page">
                <div class="quiz-header">
                    <h1><i class="icon-quiz"></i> بخش آزمون‌ها</h1>
                    <p class="subtitle">آزمون‌های متنوع برای سنجش دانش انگلیسی شما</p>
                </div>
                
                <div class="quiz-types-container">
                    <!-- کارت آزمون جامع -->
                    <div class="quiz-type-card" data-type="comprehensive" onclick="quizUI.selectQuizType('comprehensive')">
                        <div class="quiz-icon">📊</div>
                        <h3>آزمون جامع</h3>
                        <p>آزمون ترکیبی از همه موضوعات یک درس</p>
                        <div class="quiz-stats">
                            <span><i class="icon-questions"></i> ۲۰+ سوال</span>
                            <span><i class="icon-time"></i> ۳۰ دقیقه</span>
                        </div>
                        <button class="btn-select-quiz">انتخاب</button>
                    </div>
                    
                    <!-- کارت آزمون واژگان -->
                    <div class="quiz-type-card" data-type="vocabulary" onclick="quizUI.selectQuizType('vocabulary')">
                        <div class="quiz-icon">📖</div>
                        <h3>آزمون واژگان</h3>
                        <p>تمرین لغت، معنی و املای انگلیسی</p>
                        <div class="quiz-stats">
                            <span><i class="icon-questions"></i> ۱۵+ سوال</span>
                            <span><i class="icon-time"></i> ۲۰ دقیقه</span>
                        </div>
                        <button class="btn-select-quiz">انتخاب</button>
                    </div>
                    
                    <!-- کارت آزمون گرامر -->
                    <div class="quiz-type-card" data-type="grammar" onclick="quizUI.selectQuizType('grammar')">
                        <div class="quiz-icon">📝</div>
                        <h3>آزمون گرامر</h3>
                        <p>تمرین ساختارهای دستوری و زمان‌ها</p>
                        <div class="quiz-stats">
                            <span><i class="icon-questions"></i> ۱۰+ سوال</span>
                            <span><i class="icon-time"></i> ۱۵ دقیقه</span>
                        </div>
                        <button class="btn-select-quiz">انتخاب</button>
                    </div>
                    
                    <!-- کارت آزمون دلخواه -->
                    <div class="quiz-type-card" data-type="custom" onclick="quizUI.selectQuizType('custom')">
                        <div class="quiz-icon">🎯</div>
                        <h3>آزمون دلخواه</h3>
                        <p>انتخاب درس، تعداد و موضوع سوالات</p>
                        <div class="quiz-stats">
                            <span><i class="icon-questions"></i> قابل تنظیم</span>
                            <span><i class="icon-time"></i> متغیر</span>
                        </div>
                        <button class="btn-select-quiz">انتخاب</button>
                    </div>
                </div>
                
                <!-- تنظیمات آزمون (پس از انتخاب نوع) -->
                <div class="quiz-settings-container" id="quizSettings" style="display: none;">
                    <h3><i class="icon-settings"></i> تنظیمات آزمون</h3>
                    
                    <div class="settings-form">
                        <!-- انتخاب درس -->
                        <div class="setting-group">
                            <label for="lessonSelect"><i class="icon-book"></i> انتخاب درس:</label>
                            <select id="lessonSelect" class="form-select">
                                ${lessonOptions}
                            </select>
                        </div>
                        
                        <!-- تعداد سوالات -->
                        <div class="setting-group">
                            <label for="questionCount"><i class="icon-count"></i> تعداد سوالات:</label>
                            <input type="range" id="questionCount" min="5" max="50" value="20" class="form-range">
                            <span id="countValue" class="count-value">۲۰ سوال</span>
                        </div>
                        
                        <!-- سطح دشواری -->
                        <div class="setting-group">
                            <label for="difficultySelect"><i class="icon-difficulty"></i> سطح دشواری:</label>
                            <select id="difficultySelect" class="form-select">
                                <option value="all">همه سطوح</option>
                                <option value="easy">آسان</option>
                                <option value="medium" selected>متوسط</option>
                                <option value="hard">سخت</option>
                            </select>
                        </div>
                        
                        <!-- زمان آزمون -->
                        <div class="setting-group">
                            <label for="timeLimit"><i class="icon-clock"></i> زمان آزمون (دقیقه):</label>
                            <input type="number" id="timeLimit" min="5" max="120" value="30" class="form-input">
                        </div>
                        
                        <!-- تنظیمات پیشرفته (برای آزمون دلخواه) -->
                        <div class="advanced-settings" id="advancedSettings" style="display: none;">
                            <h4><i class="icon-advanced"></i> تنظیمات پیشرفته</h4>
                            <div class="setting-group">
                                <label>توزیع سوالات:</label>
                                <div class="distribution-controls">
                                    <div class="distribution-item">
                                        <label>واژگان:</label>
                                        <input type="range" id="vocabRatio" min="0" max="100" value="50" class="form-range">
                                        <span id="vocabPercent">۵۰٪</span>
                                    </div>
                                    <div class="distribution-item">
                                        <label>گرامر:</label>
                                        <input type="range" id="grammarRatio" min="0" max="100" value="50" class="form-range">
                                        <span id="grammarPercent">۵۰٪</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- دکمه‌های اقدام -->
                        <div class="action-buttons">
                            <button class="btn-primary" onclick="quizUI.startSelectedQuiz()">
                                <i class="icon-start"></i> شروع آزمون
                            </button>
                            <button class="btn-secondary" onclick="quizUI.cancelSelection()">
                                <i class="icon-cancel"></i> بازگشت
                            </button>
                        </div>
                    </div>
                </div>
                
                <!-- نمایش اطلاعات -->
                <div class="quiz-info-panel">
                    <div class="info-card">
                        <i class="icon-info"></i>
                        <h4>راهنمای آزمون</h4>
                        <ul>
                            <li>هر آزمون به صورت خودکار تصحیح می‌شود</li>
                            <li>پس از آزمون می‌توانید پاسخ‌ها را مرور کنید</li>
                            <li>نتایج در تاریخچه ذخیره می‌شود</li>
                            <li>می‌توانید آزمون را متوقف و ادامه دهید</li>
                        </ul>
                    </div>
                </div>
            </div>
        `;
    }

    // ==================== بخش ۲: صفحه آزمون ====================
    
    renderQuizPage() {
        if (!this.currentQuiz || !this.currentQuiz.quiz) {
            return this.renderError('آزمون یافت نشد');
        }

        const question = this.currentQuiz.quiz[this.currentQuestionIndex];
        const questionNumber = this.currentQuestionIndex + 1;
        const totalQuestions = this.currentQuiz.quiz.length;
        const progressPercent = (questionNumber / totalQuestions) * 100;
        const timePercent = (this.timeLeft / this.totalTime) * 100;

        return `
            <div class="quiz-page">
                <!-- هدر آزمون -->
                <div class="quiz-page-header">
                    <div class="quiz-info">
                        <div class="quiz-title">
                            <h2>${this.getQuizTypeName(this.currentQuiz.config.quizType)}</h2>
                            <span class="quiz-lesson">درس ${this.currentQuiz.config.selectedLessons[0]}</span>
                        </div>
                        <div class="quiz-controls">
                            <button class="btn-icon" onclick="quizUI.pauseQuiz()" title="مکث">
                                <i class="icon-pause"></i>
                            </button>
                            <button class="btn-icon" onclick="quizUI.showQuizSettings()" title="تنظیمات">
                                <i class="icon-settings"></i>
                            </button>
                            <button class="btn-icon btn-exit" onclick="quizUI.exitQuiz()" title="خروج">
                                <i class="icon-exit"></i>
                            </button>
                        </div>
                    </div>
                    
                    <!-- نوار پیشرفت -->
                    <div class="quiz-progress">
                        <div class="progress-section">
                            <span class="progress-label">پیشرفت آزمون</span>
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${progressPercent}%"></div>
                            </div>
                            <span class="progress-text">${questionNumber} از ${totalQuestions}</span>
                        </div>
                        
                        <div class="progress-section">
                            <span class="progress-label">زمان باقی‌مانده</span>
                            <div class="progress-bar time-bar">
                                <div class="progress-fill time-fill" style="width: ${timePercent}%"></div>
                            </div>
                            <span class="progress-text time-text" id="timeDisplay">
                                ${this.formatTime(this.timeLeft)}
                            </span>
                        </div>
                    </div>
                </div>
                
                <!-- محتوای سوال -->
                <div class="question-container">
                    <!-- شماره سوال و علائم -->
                    <div class="question-header">
                        <div class="question-number">
                            <span class="number-circle">${questionNumber}</span>
                            <span class="question-type-badge ${question.category}">
                                ${this.getCategoryName(question.category)}
                            </span>
                        </div>
                        <div class="question-actions">
                            <button class="btn-action ${this.markedQuestions.has(question.id) ? 'active' : ''}" 
                                    onclick="quizUI.toggleMarkQuestion('${question.id}')"
                                    title="علامت‌گذاری">
                                <i class="icon-star"></i>
                            </button>
                            <button class="btn-action" onclick="quizUI.skipQuestion()" title="رد کردن">
                                <i class="icon-skip"></i>
                            </button>
                        </div>
                    </div>
                    
                    <!-- متن سوال -->
                    <div class="question-content">
                        ${this.renderQuestionContent(question)}
                    </div>
                    
                    <!-- گزینه‌ها -->
                    <div class="question-options">
                        ${this.renderQuestionOptions(question)}
                    </div>
                    
                    <!-- راهنمایی (اگر وجود دارد) -->
                    ${question.hint ? `
                        <div class="question-hint">
                            <i class="icon-hint"></i>
                            <span>${question.hint}</span>
                        </div>
                    ` : ''}
                </div>
                
                <!-- ناوبری -->
                <div class="quiz-navigation">
                    <div class="nav-buttons">
                        <button class="btn-nav prev-btn ${this.currentQuestionIndex === 0 ? 'disabled' : ''}" 
                                onclick="quizUI.prevQuestion()" ${this.currentQuestionIndex === 0 ? 'disabled' : ''}>
                            <i class="icon-prev"></i> سوال قبلی
                        </button>
                        
                        <div class="nav-center">
                            <button class="btn-nav skip-btn" onclick="quizUI.skipQuestion()">
                                رد کردن
                            </button>
                            <span class="nav-separator">|</span>
                            <button class="btn-nav review-btn" onclick="quizUI.flagForReview()">
                                نیاز به مرور
                            </button>
                        </div>
                        
                        <button class="btn-nav next-btn ${questionNumber === totalQuestions ? 'finish-btn' : ''}" 
                                onclick="${questionNumber === totalQuestions ? 'quizUI.finishQuiz()' : 'quizUI.nextQuestion()'}">
                            ${questionNumber === totalQuestions ? 
                                '<i class="icon-finish"></i> پایان آزمون' : 
                                'سوال بعدی <i class="icon-next"></i>'}
                        </button>
                    </div>
                    
                    <!-- نمایش پاسخ فعلی -->
                    ${this.userAnswers[question.id] ? `
                        <div class="current-answer">
                            <i class="icon-check"></i>
                            <span>پاسخ انتخاب شده: <strong>${this.userAnswers[question.id]}</strong></span>
                            <button class="btn-clear" onclick="quizUI.clearAnswer('${question.id}')">
                                پاک کردن
                            </button>
                        </div>
                    ` : ''}
                </div>
                
                <!-- پاورقی -->
                <div class="quiz-footer">
                    <div class="footer-stats">
                        <div class="stat-item">
                            <i class="icon-answered"></i>
                            <span>پاسخ داده: ${Object.keys(this.userAnswers).length - this.markedQuestions.size}</span>
                        </div>
                        <div class="stat-item">
                            <i class="icon-marked"></i>
                            <span>علامت‌گذاری: ${this.markedQuestions.size}</span>
                        </div>
                        <div class="stat-item">
                            <i class="icon-remaining"></i>
                            <span>باقی‌مانده: ${totalQuestions - Object.keys(this.userAnswers).length}</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // ==================== بخش ۳: نمایش سوالات ====================
    
    renderQuestionContent(question) {
        let content = '';
        
        // برای سوالات درک مطلب
        if (question.passage) {
            content += `
                <div class="reading-passage">
                    <h4>متن زیر را بخوانید:</h4>
                    <div class="passage-text">${question.passage}</div>
                </div>
            `;
        }
        
        // متن اصلی سوال
        content += `
            <div class="question-text">
                ${question.question}
            </div>
        `;
        
        // برای سوالات Cloze Test
        if (question.blanks) {
            content += this.renderClozeTest(question);
        }
        
        // برای سوالات جمله‌سازی
        if (question.words) {
            content += this.renderSentenceBuild(question);
        }
        
        return content;
    }

    renderQuestionOptions(question) {
        switch(question.type) {
            case 'multiple_choice':
                return this.renderMultipleChoiceOptions(question);
                
            case 'fill_blank':
                return this.renderFillBlankInput(question);
                
            case 'word_match':
                return this.renderWordMatch(question);
                
            case 'reading_comprehension':
                return this.renderReadingQuestions(question);
                
            case 'cloze_test':
                return this.renderClozeOptions(question);
                
            default:
                return '<p>نوع سوال پشتیبانی نمی‌شود</p>';
        }
    }

    renderMultipleChoiceOptions(question) {
        const currentAnswer = this.userAnswers[question.id];
        
        return `
            <div class="options-grid">
                ${question.options.map((option, index) => `
                    <div class="option-card ${currentAnswer === option ? 'selected' : ''}" 
                         onclick="quizUI.selectAnswer('${question.id}', '${this.escapeHtml(option)}', ${index})">
                        <div class="option-letter">${String.fromCharCode(65 + index)}</div>
                        <div class="option-text">${option}</div>
                        ${currentAnswer === option ? 
                            '<div class="option-check"><i class="icon-check"></i></div>' : ''}
                    </div>
                `).join('')}
            </div>
        `;
    }

    renderFillBlankInput(question) {
        const currentAnswer = this.userAnswers[question.id] || '';
        
        return `
            <div class="fill-blank-container">
                <div class="blank-input-group">
                    <input type="text" 
                           id="blank_input_${question.id}"
                           class="blank-input"
                           value="${currentAnswer}"
                           placeholder="پاسخ خود را وارد کنید..."
                           oninput="quizUI.updateBlankAnswer('${question.id}', this.value)"
                           autocomplete="off">
                    <button class="btn-clear-blank" onclick="quizUI.clearAnswer('${question.id}')">
                        ×
                    </button>
                </div>
                
                ${question.options ? `
                    <div class="blank-hints">
                        <small>گزینه‌های ممکن: ${question.options.join(', ')}</small>
                    </div>
                ` : ''}
            </div>
        `;
    }

    renderWordMatch(question) {
        if (!question.pairs) return '';
        
        const shuffledPairs = this.shuffleArray([...question.pairs]);
        const matches = this.userAnswers[question.id] || {};
        
        return `
            <div class="word-match-container">
                <div class="match-instructions">
                    <p>هر کلمه را به تعریف صحیح آن وصل کنید</p>
                </div>
                
                <div class="match-grid">
                    <div class="words-column">
                        ${shuffledPairs.map((pair, index) => `
                            <div class="match-word ${matches[pair.word] ? 'matched' : ''}" 
                                 draggable="true"
                                 data-word="${this.escapeHtml(pair.word)}"
                                 ondragstart="quizUI.dragStart(event, '${this.escapeHtml(pair.word)}')">
                                ${pair.word}
                            </div>
                        `).join('')}
                    </div>
                    
                    <div class="definitions-column">
                        ${shuffledPairs.map((pair, index) => {
                            const matchedWord = Object.keys(matches).find(key => matches[key] === pair.match);
                            return `
                                <div class="match-definition ${matchedWord ? 'matched' : ''}"
                                     data-match="${this.escapeHtml(pair.match)}"
                                     ondragover="quizUI.dragOver(event)"
                                     ondrop="quizUI.dropWord(event, '${this.escapeHtml(pair.word)}', '${this.escapeHtml(pair.match)}')">
                                    ${pair.match}
                                    ${matchedWord ? 
                                        `<span class="matched-word">← ${matchedWord}</span>` : ''}
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    renderReadingQuestions(question) {
        if (!question.questions) return '';
        
        return `
            <div class="reading-questions">
                ${question.questions.map((q, qIndex) => {
                    const qId = `${question.id}_q${qIndex}`;
                    const currentAnswer = this.userAnswers[qId];
                    
                    return `
                        <div class="reading-question">
                            <div class="rq-text">${qIndex + 1}. ${q.question}</div>
                            <div class="rq-options">
                                ${q.options.map((option, oIndex) => `
                                    <label class="rq-option ${currentAnswer === option ? 'selected' : ''}">
                                        <input type="radio" 
                                               name="${qId}"
                                               value="${this.escapeHtml(option)}"
                                               ${currentAnswer === option ? 'checked' : ''}
                                               onchange="quizUI.selectAnswer('${qId}', '${this.escapeHtml(option)}', ${oIndex})">
                                        <span class="option-text">${option}</span>
                                    </label>
                                `).join('')}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    renderClozeTest(question) {
        if (!question.blanks) return '';
        
        let passage = question.passage || '';
        question.blanks.forEach(blank => {
            const currentAnswer = this.userAnswers[`${question.id}_blank${blank.num}`] || '';
            const input = `<span class="cloze-blank">
                <input type="text" 
                       value="${currentAnswer}"
                       placeholder="______"
                       oninput="quizUI.updateClozeBlank('${question.id}', ${blank.num}, this.value)"
                       class="cloze-input">
                ${blank.hint ? `<span class="cloze-hint">${blank.hint}</span>` : ''}
            </span>`;
            
            const placeholder = `______${blank.num}______`;
            passage = passage.replace(placeholder, input);
        });
        
        return `<div class="cloze-passage">${passage}</div>`;
    }

    renderClozeOptions(question) {
        if (!question.blanks) return '';
        
        return `
            <div class="cloze-options">
                ${question.blanks.map(blank => {
                    const currentAnswer = this.userAnswers[`${question.id}_blank${blank.num}`];
                    
                    return `
                        <div class="cloze-option-group">
                            <div class="cloze-number">${blank.num}</div>
                            <div class="cloze-select">
                                ${blank.options.map(option => `
                                    <button class="cloze-option-btn ${currentAnswer === option ? 'selected' : ''}"
                                            onclick="quizUI.selectClozeOption('${question.id}', ${blank.num}, '${this.escapeHtml(option)}')">
                                        ${option}
                                    </button>
                                `).join('')}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    renderSentenceBuild(question) {
        if (!question.words) return '';
        
        const currentAnswer = this.userAnswers[question.id] || '';
        const words = [...question.words];
        const shuffledWords = this.shuffleArray(words);
        
        return `
            <div class="sentence-build-container">
                <div class="sentence-instructions">
                    <p>کلمات زیر را مرتب کنید تا جمله‌ای معنادار بسازید</p>
                </div>
                
                <div class="word-bank">
                    ${shuffledWords.map(word => `
                        <span class="word-chip" onclick="quizUI.addWordToSentence('${question.id}', '${this.escapeHtml(word)}')">
                            ${word}
                        </span>
                    `).join('')}
                </div>
                
                <div class="sentence-area">
                    <div class="sentence-input" id="sentence_${question.id}">
                        ${currentAnswer ? currentAnswer.split(' ').map(word => `
                            <span class="sentence-word">
                                ${word}
                                <button class="remove-word" onclick="quizUI.removeWordFromSentence('${question.id}', '${this.escapeHtml(word)}')">×</button>
                            </span>
                        `).join('') : ''}
                    </div>
                    
                    <div class="sentence-actions">
                        <button class="btn-clear-sentence" onclick="quizUI.clearSentence('${question.id}')">
                            پاک کردن جمله
                        </button>
                        <button class="btn-check-sentence" onclick="quizUI.checkSentence('${question.id}')">
                            بررسی جمله
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    // ==================== بخش ۴: صفحه نتایج ====================
    
    renderResultsPage() {
        const score = this.calculateScore();
        const totalQuestions = this.currentQuiz.quiz.length;
        const percentage = Math.round((score.correct / totalQuestions) * 100);
        const timeSpent = this.formatTime(this.totalTime - this.timeLeft);
        
        return `
            <div class="results-page">
                <!-- هدر نتایج -->
                <div class="results-header">
                    <h1><i class="icon-results"></i> نتایج آزمون</h1>
                    <p class="quiz-info">
                        ${this.getQuizTypeName(this.currentQuiz.config.quizType)} - 
                        درس ${this.currentQuiz.config.selectedLessons[0]} - 
                        ${this.currentQuiz.config.questionCount} سوال
                    </p>
                </div>
                
                <!-- کارت نمره اصلی -->
                <div class="main-score-card">
                    <div class="score-circle-container">
                        <div class="score-circle" style="--percentage: ${percentage}">
                            <div class="score-inner">
                                <span class="score-percentage">${percentage}%</span>
                                <span class="score-label">نمره نهایی</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="score-details">
                        <div class="detail-item correct">
                            <div class="detail-icon">✅</div>
                            <div class="detail-content">
                                <span class="detail-count">${score.correct}</span>
                                <span class="detail-label">صحیح</span>
                            </div>
                        </div>
                        
                        <div class="detail-item incorrect">
                            <div class="detail-icon">❌</div>
                            <div class="detail-content">
                                <span class="detail-count">${score.incorrect}</span>
                                <span class="detail-label">غلط</span>
                            </div>
                        </div>
                        
                        <div class="detail-item unanswered">
                            <div class="detail-icon">⏸️</div>
                            <div class="detail-content">
                                <span class="detail-count">${score.unanswered}</span>
                                <span class="detail-label">بی‌پاسخ</span>
                            </div>
                        </div>
                        
                        <div class="detail-item time">
                            <div class="detail-icon">⏱️</div>
                            <div class="detail-content">
                                <span class="detail-count">${timeSpent}</span>
                                <span class="detail-label">زمان صرف شده</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- نمودار عملکرد -->
                <div class="performance-chart">
                    <h3><i class="icon-chart"></i> عملکرد در بخش‌های مختلف</h3>
                    <div class="chart-container">
                        ${this.renderPerformanceChart(score)}
                    </div>
                </div>
                
                <!-- دکمه‌های اقدام -->
                <div class="results-actions">
                    <button class="btn-action-primary" onclick="quizUI.reviewAnswers()">
                        <i class="icon-review"></i> مرور پاسخ‌ها
                    </button>
                    
                    <button class="btn-action-secondary" onclick="quizUI.startNewQuiz()">
                        <i class="icon-new"></i> آزمون جدید
                    </button>
                    
                    <button class="btn-action-success" onclick="quizUI.saveResults()">
                        <i class="icon-save"></i> ذخیره نتایج
                    </button>
                    
                    <button class="btn-action-info" onclick="quizUI.showDetailedReport()">
                        <i class="icon-report"></i> گزارش کامل
                    </button>
                </div>
                
                <!-- نکات آموزشی -->
                ${this.renderLearningTips(score)}
            </div>
        `;
    }

    // ==================== بخش ۵: توابع مدیریت ====================
    
    selectQuizType(quizType) {
        console.log(`انتخاب نوع آزمون: ${quizType}`);
        
        // پنهان کردن کارت‌ها
        document.querySelectorAll('.quiz-type-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        // انتخاب کارت مربوطه
        const selectedCard = document.querySelector(`[data-type="${quizType}"]`);
        if (selectedCard) {
            selectedCard.classList.add('selected');
        }
        
        // نمایش تنظیمات
        const settingsContainer = document.getElementById('quizSettings');
        if (settingsContainer) {
            settingsContainer.style.display = 'block';
            
            // تنظیمات پیشرفته برای آزمون دلخواه
            const advancedSettings = document.getElementById('advancedSettings');
            if (advancedSettings) {
                advancedSettings.style.display = quizType === 'custom' ? 'block' : 'none';
            }
            
            // به‌روزرسانی مقادیر پیش‌فرض
            this.updateDefaultSettings(quizType);
        }
        
        this.selectedQuizType = quizType;
    }

    async startSelectedQuiz() {
        const lessonId = parseInt(document.getElementById('lessonSelect').value);
        const questionCount = parseInt(document.getElementById('questionCount').value);
        const difficulty = document.getElementById('difficultySelect').value;
        const timeLimit = parseInt(document.getElementById('timeLimit').value);
        
        // بارگذاری داده‌های درس
        const loadingResult = await this.quizGenerator.loadAllData(lessonId);
        if (!loadingResult.success) {
            this.showError('خطا در بارگذاری داده‌های درس');
            return;
        }
        
        // تنظیمات آزمون
        const config = {
            quizType: this.selectedQuizType,
            questionCount: questionCount,
            selectedLessons: [lessonId],
            difficulty: difficulty,
            timeLimit: timeLimit,
            shuffle: true,
            showExplanations: true
        };
        
        // تنظیمات اضافی برای آزمون دلخواه
        if (this.selectedQuizType === 'custom') {
            const vocabRatio = parseInt(document.getElementById('vocabRatio').value) / 100;
            config.customRatio = {
                vocabulary: vocabRatio,
                grammar: 1 - vocabRatio
            };
        }
        
        console.log('شروع آزمون با تنظیمات:', config);
        
        // تولید آزمون
        const quizData = this.quizGenerator.generateQuiz(config);
        
        if (!quizData.quiz || quizData.quiz.length === 0) {
            this.showError('سوال کافی برای تولید آزمون وجود ندارد');
            return;
        }
        
        // ذخیره و شروع آزمون
        this.currentQuiz = quizData;
        this.currentQuestionIndex = 0;
        this.userAnswers = {};
        this.markedQuestions.clear();
        this.timeLeft = config.timeLimit * 60;
        this.totalTime = config.timeLimit * 60;
        this.quizState = 'in_progress';
        
        // شروع تایمر
        this.startTimer();
        
        // رندر صفحه آزمون
        this.renderToDOM(this.renderQuizPage());
        
        // پخش صدا
        this.playSound('start');
    }

    selectAnswer(questionId, answer, optionIndex) {
        this.userAnswers[questionId] = answer;
        
        // ذخیره شاخص برای سوالات چندگزینه‌ای
        if (optionIndex !== undefined) {
            this.userAnswers[`${questionId}_index`] = optionIndex;
        }
        
        // به‌روزرسانی UI
        this.updateQuestionDisplay();
        
        // پخش صدا
        this.playSound('click');
    }

    updateBlankAnswer(questionId, answer) {
        this.userAnswers[questionId] = answer.trim();
    }

    updateClozeBlank(questionId, blankNum, answer) {
        this.userAnswers[`${questionId}_blank${blankNum}`] = answer.trim();
    }

    nextQuestion() {
        if (this.currentQuestionIndex < this.currentQuiz.quiz.length - 1) {
            this.currentQuestionIndex++;
            this.updateQuestionDisplay();
            this.playSound('next');
        }
    }

    prevQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.updateQuestionDisplay();
            this.playSound('prev');
        }
    }

    skipQuestion() {
        const questionId = this.currentQuiz.quiz[this.currentQuestionIndex].id;
        this.userAnswers[`${questionId}_skipped`] = true;
        this.nextQuestion();
    }

    toggleMarkQuestion(questionId) {
        if (this.markedQuestions.has(questionId)) {
            this.markedQuestions.delete(questionId);
        } else {
            this.markedQuestions.add(questionId);
        }
        this.updateQuestionDisplay();
    }

    finishQuiz() {
        clearInterval(this.timer);
        this.quizState = 'results';
        
        // محاسبه و ذخیره نتایج
        const results = this.calculateScore();
        this.saveQuizResults(results);
        
        // رندر صفحه نتایج
        this.renderToDOM(this.renderResultsPage());
        
        // پخش صدا
        this.playSound('finish');
    }

    startTimer() {
        if (this.timer) clearInterval(this.timer);
        
        this.timer = setInterval(() => {
            this.timeLeft--;
            
            // به‌روزرسانی نمایش زمان
            const timeDisplay = document.getElementById('timeDisplay');
            if (timeDisplay) {
                timeDisplay.textContent = this.formatTime(this.timeLeft);
                
                // تغییر رنگ هنگام کمبود زمان
                if (this.timeLeft <= 60) {
                    timeDisplay.classList.add('time-warning');
                }
                if (this.timeLeft <= 10) {
                    timeDisplay.classList.add('time-critical');
                }
            }
            
            // به‌روزرسالی نوار زمان
            const timeFill = document.querySelector('.time-fill');
            if (timeFill) {
                const percent = (this.timeLeft / this.totalTime) * 100;
                timeFill.style.width = `${percent}%`;
            }
            
            // پایان زمان
            if (this.timeLeft <= 0) {
                this.finishQuiz();
            }
        }, 1000);
    }

    calculateScore() {
        const result = {
            correct: 0,
            incorrect: 0,
            unanswered: 0,
            skipped: 0,
            marked: this.markedQuestions.size,
            byCategory: {},
            details: []
        };

        this.currentQuiz.quiz.forEach((question, index) => {
            const userAnswer = this.userAnswers[question.id];
            const category = question.category;
            
            // مقداردهی اولیه دسته
            if (!result.byCategory[category]) {
                result.byCategory[category] = { correct: 0, total: 0 };
            }
            result.byCategory[category].total++;
            
            // بررسی پاسخ
            const detail = {
                questionNumber: index + 1,
                questionId: question.id,
                category: category,
                difficulty: question.difficulty,
                userAnswer: userAnswer,
                correctAnswer: question.correctAnswer,
                isCorrect: false,
                isSkipped: !!this.userAnswers[`${question.id}_skipped`],
                isMarked: this.markedQuestions.has(question.id)
            };
            
            if (!userAnswer) {
                result.unanswered++;
                detail.status = 'unanswered';
            } else if (userAnswer === question.correctAnswer) {
                result.correct++;
                result.byCategory[category].correct++;
                detail.isCorrect = true;
                detail.status = 'correct';
            } else {
                result.incorrect++;
                detail.status = 'incorrect';
            }
            
            result.details.push(detail);
        });

        return result;
    }

    // ==================== بخش ۶: توابع کمکی ====================
    
    generateLessonOptions() {
        const lessons = [1, 2, 3, 4, 5, 6, 7, 8];
        return lessons.map(lesson => `
            <option value="${lesson}">درس ${lesson}</option>
        `).join('');
    }

    updateDefaultSettings(quizType) {
        const defaultSettings = {
            comprehensive: { count: 20, time: 30 },
            vocabulary: { count: 15, time: 20 },
            grammar: { count: 10, time: 15 },
            custom: { count: 20, time: 25 }
        };
        
        const settings = defaultSettings[quizType] || defaultSettings.comprehensive;
        
        const countInput = document.getElementById('questionCount');
        const countValue = document.getElementById('countValue');
        const timeInput = document.getElementById('timeLimit');
        
        if (countInput && countValue && timeInput) {
            countInput.value = settings.count;
            countValue.textContent = `${settings.count} سوال`;
            timeInput.value = settings.time;
        }
    }

    getQuizTypeName(type) {
        const names = {
            comprehensive: 'آزمون جامع',
            vocabulary: 'آزمون واژگان',
            grammar: 'آزمون گرامر',
            custom: 'آزمون دلخواه'
        };
        return names[type] || 'آزمون';
    }

    getCategoryName(category) {
        const names = {
            comprehensive: 'جامع',
            vocabulary: 'لغت',
            grammar: 'گرامر',
            listening: 'شنیداری',
            conversation: 'مکالمه'
        };
        return names[category] || category;
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    shuffleArray(array) {
        const newArray = [...array];
        for (let i = newArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
        }
        return newArray;
    }

    escapeHtml(text) {
        return text.toString()
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    updateQuestionDisplay() {
        if (this.quizState === 'in_progress') {
            this.renderToDOM(this.renderQuizPage());
        }
    }

    renderToDOM(html) {
        const quizContainer = document.getElementById('quizContainer');
        if (quizContainer) {
            quizContainer.innerHTML = html;
        }
    }

    showError(message) {
        alert(`خطا: ${message}`);
    }

    playSound(soundType) {
        // پیاده‌سازی پخش صدا
        try {
            const audio = new Audio(`/sounds/${soundType}.mp3`);
            audio.volume = 0.3;
            audio.play().catch(() => {});
        } catch (error) {
            console.log('خطا در پخش صدا:', error);
        }
    }

    // تابع‌های placeholder برای کلیک‌ها
    cancelSelection() {
        this.selectedQuizType = null;
        const settingsContainer = document.getElementById('quizSettings');
        if (settingsContainer) {
            settingsContainer.style.display = 'none';
        }
        document.querySelectorAll('.quiz-type-card').forEach(card => {
            card.classList.remove('selected');
        });
    }

    pauseQuiz() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
            alert('آزمون متوقف شد. برای ادامه دکمه ادامه را بزنید.');
        } else {
            this.startTimer();
        }
    }

    exitQuiz() {
        if (confirm('آیا مطمئن هستید که می‌خواهید آزمون را ترک کنید؟ پیشرفت شما ذخیره خواهد شد.')) {
            this.saveProgress();
            this.quizState = 'selection';
            this.renderToDOM(this.renderQuizSelection());
        }
    }

    saveProgress() {
        const progress = {
            quiz: this.currentQuiz,
            currentQuestion: this.currentQuestionIndex,
            userAnswers: this.userAnswers,
            markedQuestions: Array.from(this.markedQuestions),
            timeLeft: this.timeLeft,
            timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('quiz_progress', JSON.stringify(progress));
        console.log('پیشرفت آزمون ذخیره شد');
    }

    saveQuizResults(results) {
        const quizResult = {
            quizId: Date.now(),
            quizType: this.currentQuiz.config.quizType,
            lesson: this.currentQuiz.config.selectedLessons[0],
            score: results,
            date: new Date().toISOString(),
            config: this.currentQuiz.config
        };
        
        // ذخیره در localStorage
        let history = JSON.parse(localStorage.getItem('quiz_history') || '[]');
        history.unshift(quizResult);
        if (history.length > 50) history = history.slice(0, 50);
        localStorage.setItem('quiz_history', JSON.stringify(history));
        
        console.log('نتایج آزمون ذخیره شد:', quizResult);
        return quizResult;
    }

    // توابع اضافی برای رندر
    renderPerformanceChart(score) {
        let chartHTML = '<div class="chart-bars">';
        
        Object.keys(score.byCategory).forEach(category => {
            const catScore = score.byCategory[category];
            const percentage = catScore.total > 0 ? 
                Math.round((catScore.correct / catScore.total) * 100) : 0;
            
            chartHTML += `
                <div class="chart-bar">
                    <div class="bar-label">${this.getCategoryName(category)}</div>
                    <div class="bar-container">
                        <div class="bar-fill" style="width: ${percentage}%"></div>
                        <span class="bar-value">${percentage}%</span>
                    </div>
                    <div class="bar-count">${catScore.correct}/${catScore.total}</div>
                </div>
            `;
        });
        
        chartHTML += '</div>';
        return chartHTML;
    }

    renderLearningTips(score) {
        const tips = [];
        
        if (score.byCategory.vocabulary && score.byCategory.vocabulary.correct / score.byCategory.vocabulary.total < 0.7) {
            tips.push('برای بهبود دایره لغات، روزانه ۱۰ کلمه جدید یاد بگیرید و در جملات استفاده کنید.');
        }
        
        if (score.byCategory.grammar && score.byCategory.grammar.correct / score.byCategory.grammar.total < 0.7) {
            tips.push('برای تقویت گرامر، هر روز یک ساختار دستوری جدید را تمرین کنید.');
        }
        
        if (score.unanswered > score.totalQuestions * 0.3) {
            tips.push('سعی کنید به همه سوالات پاسخ دهید، حتی اگر مطمئن نیستید.');
        }
        
        if (tips.length === 0) {
            tips.push('عملکرد خوبی داشتید! به تمرین ادامه دهید.');
        }
        
        return `
            <div class="learning-tips">
                <h3><i class="icon-tips"></i> نکات آموزشی</h3>
                <ul>
                    ${tips.map(tip => `<li>${tip}</li>`).join('')}
                </ul>
            </div>
        `;
    }
}

export default QuizUI;