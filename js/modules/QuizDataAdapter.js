// js/modules/QuizDataAdapter.js
// استاندارد سوال‌ها:
// {
//   id: string,
//   type: 'multiple_choice' | 'fill_blank',
//   category: 'vocab' | 'synonym' | 'antonym' | 'grammar' | 'quiz',
//   prompt: string,
//   options?: string[],
//   answer: string,
//   explanation?: string,
//   source: { lessonId: number, file: 'vocab'|'grammar'|'quiz', ref?: string|number }
// }

export default class QuizDataAdapter {
  constructor({ basePath = 'data' } = {}) {
    this.basePath = basePath;
  }

  async loadLesson(lessonId) {
    const base = `${this.basePath}/lesson${lessonId}`;
    const [vocab, grammar, quiz] = await Promise.all([
      this.safeFetch(`${base}/vocab.json`),
      this.safeFetch(`${base}/grammar.json`),
      this.safeFetch(`${base}/quiz.json`),
    ]);
    return { vocab, grammar, quiz, lessonId };
  }

  // ---------- PUBLIC: Adapted question pools per category ----------
  async buildPools(lessonId) {
    const { vocab, grammar, quiz } = await this.loadLesson(lessonId);

    const vocabPool = this.adaptVocabToMC(vocab, lessonId);
    const synonymPool = this.adaptSynonymsToMC(vocab, lessonId);
    const antonymPool = this.adaptAntonymsToMC(vocab, lessonId);

    const grammarPool = this.adaptGrammarQuestions(grammar, lessonId);
    const quizPool = this.adaptGenericQuiz(quiz, lessonId);

    return {
      vocab: vocabPool,
      synonym: synonymPool,
      antonym: antonymPool,
      grammar: grammarPool,
      quiz: quizPool,
    };
  }

  // ---------- Vocab: meaning MC ----------
  adaptVocabToMC(vocabData, lessonId) {
    if (!Array.isArray(vocabData)) return [];
    // استخراج معانی کوتاه برای گزینه‌های پرت
    const glosses = vocabData
      .map((e) => this.getGloss(e))
      .filter(Boolean);

    return vocabData
      .map((entry, idx) => {
        const word = entry.word || entry.id || `word_${idx}`;
        const correct = this.getGloss(entry);
        if (!correct) return null;

        // ساخت گزینه‌ها با 3 پرت
        const distractors = this.sample(glosses.filter((g) => g !== correct), 3);
        const options = this.shuffle([correct, ...distractors]);

        return this.normQuestion({
          id: `vocab-${lessonId}-${word}`,
          type: 'multiple_choice',
          category: 'vocab',
          prompt: `Choose the best meaning of: ${word}`,
          options,
          answer: correct,
          explanation: this.getExplanationFromEntry(entry),
          source: { lessonId, file: 'vocab', ref: word },
        });
      })
      .filter(Boolean);
  }

  // ---------- Synonyms MC ----------
  adaptSynonymsToMC(vocabData, lessonId) {
    if (!Array.isArray(vocabData)) return [];
    const allWords = vocabData.map((e) => e.word).filter(Boolean);

    return vocabData
      .map((entry, idx) => {
        const word = entry.word || entry.id || `word_${idx}`;
        const synonyms = this.getSynonyms(entry);
        if (!synonyms || synonyms.length === 0) return null;

        const correct = this.sample(synonyms, 1)[0];
        // distractors از سایر واژگان
        const distractors = this.sample(
          allWords.filter((w) => w !== correct && w !== word),
          3
        );
        const options = this.shuffle([correct, ...distractors]);

        return this.normQuestion({
          id: `syn-${lessonId}-${word}`,
          type: 'multiple_choice',
          category: 'synonym',
          prompt: `Choose the synonym of: ${word}`,
          options,
          answer: correct,
          explanation: this.getExplanationFromEntry(entry, 'synonym'),
          source: { lessonId, file: 'vocab', ref: word },
        });
      })
      .filter(Boolean);
  }

  // ---------- Antonyms MC ----------
  adaptAntonymsToMC(vocabData, lessonId) {
    if (!Array.isArray(vocabData)) return [];
    const allWords = vocabData.map((e) => e.word).filter(Boolean);

    return vocabData
      .map((entry, idx) => {
        const word = entry.word || entry.id || `word_${idx}`;
        const antonyms = this.getAntonyms(entry);
        if (!antonyms || antonyms.length === 0) return null;

        const correct = this.sample(antonyms, 1)[0];
        const distractors = this.sample(
          allWords.filter((w) => w !== correct && w !== word),
          3
        );
        const options = this.shuffle([correct, ...distractors]);

        return this.normQuestion({
          id: `ant-${lessonId}-${word}`,
          type: 'multiple_choice',
          category: 'antonym',
          prompt: `Choose the antonym of: ${word}`,
          options,
          answer: correct,
          explanation: this.getExplanationFromEntry(entry, 'antonym'),
          source: { lessonId, file: 'vocab', ref: word },
        });
      })
      .filter(Boolean);
  }

  // ---------- Grammar ----------
  adaptGrammarQuestions(grammarData, lessonId) {
    if (!grammarData || typeof grammarData !== 'object') return [];
    const q = grammarData.quiz?.questions;
    if (!Array.isArray(q)) return [];

    return q
      .map((item, i) => {
        const base = {
          id: `gram-${lessonId}-${item.id ?? i}`,
          category: 'grammar',
          source: { lessonId, file: 'grammar', ref: item.id ?? i },
        };

        if (item.type === 'multiple_choice' && Array.isArray(item.options)) {
          return this.normQuestion({
            ...base,
            type: 'multiple_choice',
            prompt: this.clean(item.question ?? item.prompt ?? ''),
            options: item.options.map((o) => this.clean(o)),
            answer: this.clean(item.answer),
            explanation: this.clean(item.explanation ?? ''),
          });
        }

        if (item.type === 'fill_blank' && item.text && item.answer) {
          return this.normQuestion({
            ...base,
            type: 'fill_blank',
            prompt: this.clean(item.text),
            answer: this.clean(item.answer),
            explanation: this.clean(item.explanation ?? ''),
          });
        }

        return null;
      })
      .filter(Boolean);
  }

  // ---------- quiz.json (generic) ----------
  adaptGenericQuiz(quizData, lessonId) {
    if (!quizData || typeof quizData !== 'object') return [];

    const buckets = [];
    const questions = quizData.questions ?? {};
    const arrays = Object.keys(questions)
      .map((k) => Array.isArray(questions[k]) ? questions[k] : [])
      .filter((arr) => Array.isArray(arr));

    arrays.forEach((arr, bi) => {
      arr.forEach((item, i) => {
        const base = {
          id: `q-${lessonId}-${bi}-${item.id ?? i}`,
          category: 'quiz',
          source: { lessonId, file: 'quiz', ref: item.id ?? i },
        };

        if (Array.isArray(item.options) && item.answer != null) {
          buckets.push(
            this.normQuestion({
              ...base,
              type: 'multiple_choice',
              prompt: this.clean(item.prompt ?? item.question ?? item.text ?? ''),
              options: item.options.map((o) => this.clean(o)),
              answer: this.clean(item.answer),
              explanation: this.clean(item.explanation ?? ''),
            })
          );
          return;
        }

        if (item.text && item.answer != null) {
          buckets.push(
            this.normQuestion({
              ...base,
              type: 'fill_blank',
              prompt: this.clean(item.text),
              answer: this.clean(item.answer),
              explanation: this.clean(item.explanation ?? ''),
            })
          );
        }
      });
    });

    return buckets;
  }

  // ---------- Helpers ----------
  normQuestion({ id, type, category, prompt, options, answer, explanation, source }) {
    return {
      id: String(id),
      type,
      category,
      prompt: this.clean(prompt),
      options: options ? options.map((o) => this.clean(o)) : undefined,
      answer: this.clean(answer),
      explanation: this.clean(explanation ?? ''),
      source,
    };
  }

  getGloss(entry) {
    // تلاش برای یافتن معادل/معنی فارسی کوتاه
    const p = entry.persian ?? {};
    const candidates = [
      p.short,
      p.fa,
      p.gloss,
      Array.isArray(entry.meanings) ? entry.meanings[0]?.fa : undefined,
      Array.isArray(entry.meanings) ? entry.meanings[0] : undefined,
    ].filter(Boolean);

    const gloss = candidates.find((c) => typeof c === 'string');
    return gloss ? this.clean(gloss) : null;
  }

  getSynonyms(entry) {
    const p = entry.persian ?? {};
    const candidates =
      entry.synonyms ||
      p.synonyms ||
      (Array.isArray(entry.meanings) ? entry.meanings[0]?.synonyms : undefined) ||
      [];
    return Array.isArray(candidates)
      ? candidates.map((s) => this.clean(String(s))).filter(Boolean)
      : [];
  }

  getAntonyms(entry) {
    const p = entry.persian ?? {};
    const candidates =
      entry.antonyms ||
      p.antonyms ||
      (Array.isArray(entry.meanings) ? entry.meanings[0]?.antonyms : undefined) ||
      [];
    return Array.isArray(candidates)
      ? candidates.map((s) => this.clean(String(s))).filter(Boolean)
      : [];
  }

  getExplanationFromEntry(entry, kind) {
    // توضیح کوتاه از معنی/هم‌معنی/متضاد
    const base =
      (kind === 'synonym' && (entry.noteSynonym || entry.note)) ||
      (kind === 'antonym' && (entry.noteAntonym || entry.note)) ||
      entry.note ||
      '';
    return this.clean(base);
  }

  clean(str) {
    if (str == null) return '';
    return String(str)
      .replace(/[<>&"'`]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));
  }

  shuffle(arr) {
    return [...arr].sort(() => Math.random() - 0.5);
  }

  sample(arr, n = 1) {
    const a = [...arr];
    const res = [];
    while (n-- > 0 && a.length) {
      const i = Math.floor(Math.random() * a.length);
      res.push(a.splice(i, 1)[0]);
    }
    return res;
  }

  async safeFetch(url) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Fetch failed: ${url} ${res.status}`);
      return await res.json();
    } catch (e) {
      console.warn('safeFetch error', url, e.message);
      return null;
    }
  }
}
