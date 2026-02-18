// D:\dic-10\nahaee\English12App\js\utils\PDFGenerator.js

export default class PDFGenerator {
    constructor() {
        this.useJSPDF = false;
        // بررسی وجود jsPDF (اگر از قبل لود شده باشد)
        if (typeof window.jspdf !== 'undefined' && window.jspdf.jsPDF) {
            this.useJSPDF = true;
            this.jsPDF = window.jspdf.jsPDF;
        }
    }

    // تولید PDF آزمون
    async generateQuizPDF(quizData, includeAnswers = true) {
        try {
            // اگر jsPDF موجود نباشد، از روش HTML استفاده کن
            if (!this.useJSPDF) {
                return this.generateHTMLBlob(quizData, includeAnswers);
            }

            // روش با jsPDF
            return this.generateWithJSPDF(quizData, includeAnswers);
        } catch (error) {
            console.error('خطا در تولید PDF:', error);
            return this.generateHTMLBlob(quizData, includeAnswers);
        }
    }

    // تولید HTML (روش جایگزین بدون نیاز به jsPDF)
    generateHTMLBlob(quizData, includeAnswers) {
        const quizTypeMap = {
            'vocabulary': 'لغت',
            'grammar': 'گرامر',
            'comprehensive': 'جامع',
            'reading': 'درک مطلب',
            'listening': 'شنیداری'
        };

        const questionsHTML = quizData.questions.map((q, index) => {
            let optionsHTML = '';
            if (q.options && q.options.length > 0) {
                optionsHTML = '<div style="margin-top: 10px;">';
                q.options.forEach((opt, optIndex) => {
                    optionsHTML += `<div style="margin-right: 20px; margin-bottom: 5px; color: #555;">
                        ${String.fromCharCode(65 + optIndex)}) ${opt}
                    </div>`;
                });
                optionsHTML += '</div>';
            }

            let answerHTML = '';
            if (includeAnswers) {
                answerHTML = `
                    <div style="color: #28a745; margin-top: 10px; padding: 8px; background: #f0fff0; border-radius: 4px;">
                        <strong>✅ پاسخ صحیح:</strong> ${q.correctAnswer}
                    </div>
                    <div style="color: #666; margin-top: 8px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
                        <strong>📝 توضیح:</strong> ${q.explanation || 'توضیحی ثبت نشده است.'}
                    </div>
                `;
            }

            return `
                <div style="margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #e0e0e0;">
                    <div style="font-weight: bold; font-size: 16px; margin-bottom: 10px; color: #2c3e50;">
                        ${index + 1}. ${q.question}
                    </div>
                    ${q.passage ? `<div style="background: #f0f7ff; padding: 15px; margin-bottom: 15px; border-right: 4px solid #4361ee; font-style: italic;">${q.passage}</div>` : ''}
                    ${optionsHTML}
                    ${answerHTML}
                </div>
            `;
        }).join('');

        const html = `
        <!DOCTYPE html>
        <html dir="rtl" lang="fa">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>آزمون زبان انگلیسی</title>
            <style>
                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                }
                body { 
                    font-family: 'Vazir', 'Tahoma', Arial, sans-serif; 
                    margin: 30px; 
                    line-height: 1.8;
                    background: #ffffff;
                    color: #333;
                }
                .header { 
                    text-align: center; 
                    margin-bottom: 30px;
                    padding: 25px;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    border-radius: 12px;
                }
                .header h1 {
                    font-size: 28px;
                    margin-bottom: 10px;
                }
                .quiz-info { 
                    display: flex; 
                    justify-content: space-between; 
                    color: #666; 
                    margin-bottom: 30px;
                    padding: 15px;
                    background: #f8f9fa;
                    border-radius: 8px;
                    font-size: 14px;
                }
                .footer { 
                    text-align: center; 
                    color: #999; 
                    font-size: 12px; 
                    margin-top: 50px;
                    padding: 20px;
                    border-top: 1px solid #ddd;
                }
                @media print {
                    body { margin: 0; padding: 15px; }
                    .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>📝 آزمون زبان انگلیسی</h1>
                <p>پایه دوازدهم - آموزشگاه زبان</p>
            </div>
            
            <div class="quiz-info">
                <span><strong>📚 نوع آزمون:</strong> ${quizTypeMap[quizData.quizType] || quizData.quizType}</span>
                <span><strong>📅 تاریخ:</strong> ${new Date().toLocaleDateString('fa-IR')}</span>
                <span><strong>🔢 تعداد سوال:</strong> ${quizData.questions.length}</span>
            </div>
            
            <div style="margin-top: 30px;">
                ${questionsHTML}
            </div>
            
            <div class="footer">
                <p>تهیه شده در اپلیکیشن آموزش زبان انگلیسی</p>
                <p>www.english12app.ir</p>
            </div>
        </body>
        </html>
        `;

        return new Blob([html], { type: 'text/html' });
    }

    // ذخیره فایل
    async saveQuiz(quizData, filename = 'quiz', includeAnswers = true) {
        const blob = await this.generateQuizPDF(quizData, includeAnswers);
        
        // تشخیص نوع فایل
        const isHTML = blob.type === 'text/html';
        const extension = isHTML ? 'html' : 'pdf';
        const fullFilename = filename.endsWith(`.${extension}`) ? filename : `${filename}.${extension}`;
        
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fullFilename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        return fullFilename;
    }

    // ذخیره به صورت HTML
    saveAsHTML(quizData, filename = 'quiz.html', includeAnswers = true) {
        return this.saveQuiz(quizData, filename, includeAnswers);
    }

    // ذخیره به صورت PDF (تلاش با jsPDF اگر موجود باشد)
    async saveAsPDF(quizData, filename = 'quiz.pdf', includeAnswers = true) {
        return this.saveQuiz(quizData, filename, includeAnswers);
    }
}