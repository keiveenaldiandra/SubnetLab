const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadTs } = require("./load-ts.cjs");

const { quizQuestions, getPublicQuestions, gradeAnswers } = loadTs("data/quizzes.ts");

test("bank soal memiliki soal valid dengan id unik dan opsi berbeda", () => {
  assert.ok(quizQuestions.length >= 5);
  const ids = new Set();
  for (const question of quizQuestions) {
    assert.ok(question.id);
    assert.equal(ids.has(question.id), false, `id duplikat: ${question.id}`);
    ids.add(question.id);
    assert.ok(question.options.length >= 2);
    assert.equal(new Set(question.options).size, question.options.length);
    assert.ok(Number.isInteger(question.correctIndex));
    assert.ok(question.correctIndex >= 0 && question.correctIndex < question.options.length);
    assert.ok(question.explanation.trim().length > 0);
  }
});

test("getPublicQuestions tidak membocorkan kunci atau pembahasan", () => {
  const questions = getPublicQuestions();
  assert.equal(questions.length, quizQuestions.length);
  for (const question of questions) {
    assert.equal(Object.hasOwn(question, "correctIndex"), false);
    assert.equal(Object.hasOwn(question, "explanation"), false);
  }
});

test("semua jawaban benar menghasilkan skor penuh", () => {
  const answers = Object.fromEntries(quizQuestions.map((question) => [question.id, question.correctIndex]));
  const report = gradeAnswers(answers);
  assert.equal(report.score, quizQuestions.length);
  assert.equal(report.total, quizQuestions.length);
  assert.equal(report.percent, 100);
  assert.equal(report.answered, quizQuestions.length);
  assert.ok(report.results.every((result) => result.isCorrect));
});

test("semua jawaban salah menghasilkan skor nol", () => {
  const answers = Object.fromEntries(
    quizQuestions.map((question) => [question.id, (question.correctIndex + 1) % question.options.length])
  );
  const report = gradeAnswers(answers);
  assert.equal(report.score, 0);
  assert.equal(report.percent, 0);
  assert.ok(report.results.every((result) => !result.isCorrect));
});

test("jawaban sebagian, kosong, dan indeks tidak valid dihitung salah", () => {
  const first = quizQuestions[0];
  const report = gradeAnswers({
    [first.id]: first.correctIndex,
    [quizQuestions[1].id]: quizQuestions[1].options.length,
    [quizQuestions[2].id]: "0",
  });
  assert.equal(report.score, 1);
  assert.equal(report.answered, 1);
  assert.equal(report.results[1].selectedIndex, null);
  assert.equal(report.results[2].selectedIndex, null);
  assert.ok(report.results.slice(1).every((result) => !result.isCorrect));
});

test("payload kosong mendapat skor nol tanpa error", () => {
  const report = gradeAnswers({});
  assert.equal(report.score, 0);
  assert.equal(report.total, quizQuestions.length);
  assert.equal(report.percent, 0);
  assert.equal(report.answered, 0);
});
