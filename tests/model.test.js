import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  normalizeState,
  bookPct,
  bookStatus,
  calculateWeekPages,
  calculateWeekHours,
  calculateNextForecast,
  calculateGrowthStats,
} from "../src/model.js";

test("a instalação começa vazia e sem progresso inventado", () => {
  const state = initial();
  assert.equal(state.settings.goal, 3);
  assert.equal(state.settings.name, "");
  assert.deepEqual(state.books, []);
  assert.deepEqual(state.courses, []);
  assert.equal(state.sessions.length, 0);
  assert.equal(state.growthSessions.length, 0);
});

test("um backup preserva livros, cursos e leituras", () => {
  const old = initial();
  old.settings.name = "Ana Lima";
  old.books.push({ id: "b1", title: "Livro", total: 200, current: 12 });
  old.courses.push({
    id: "c1",
    title: "Curso",
    progress: 42,
    link: "https://example.com",
  });
  old.sessions.push({
    id: "s1",
    bookId: "b1",
    date: "2027-01-04",
    pages: 3,
    note: "",
  });
  delete old.growthSessions;
  delete old.studySessions;
  const migrated = normalizeState(old);
  assert.equal(migrated.sessions[0].pages, 3);
  assert.equal(migrated.books[0].total, 200);
  assert.equal(migrated.books[0].current, 12);
  assert.equal(migrated.books[0].format, "physical");
  assert.equal(migrated.courses[0].progress, 42);
  assert.equal(migrated.courses[0].link, "https://example.com");
  assert.equal(migrated.settings.name, "Ana Lima");
  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.growthSessions, []);
  assert.deepEqual(migrated.studySessions, []);
  assert.throws(() => normalizeState({ ...old, books: "invalid" }), TypeError);
});

test("meta semanal considera apenas os lançamentos da semana e de 2027", () => {
  const readings = [
    { date: "2027-01-04", pages: 3 },
    { date: "2027-01-08", pages: 5 },
    { date: "2027-01-11", pages: 7 },
    { date: "2026-12-31", pages: 9 },
  ];
  assert.equal(calculateWeekPages(readings, "2027-01-06"), 8);
  assert.equal(calculateWeekPages(readings, "2027-01-11"), 7);
  assert.equal(
    calculateWeekHours([{ date: "2027-01-04", minutes: 90 }], "2027-01-06"),
    1.5,
  );
});

test("previsão de leitura pula o fim de semana", () => {
  const forecast = calculateNextForecast(
    [{ title: "Livro", total: 20, current: 14, status: "reading" }],
    3,
    "2027-01-08",
  );
  assert.equal(forecast.date, "2027-01-12");
  assert.equal(forecast.left, 6);
});

test("indicadores de comunicação usam somente ações marcadas", () => {
  const records = [
    { spoke: true, asked: true, highlighted: false, assertive: false },
    { spoke: false, asked: false, highlighted: false, assertive: false },
    { spoke: false, asked: false, highlighted: true, assertive: true },
  ];
  assert.deepEqual(calculateGrowthStats(records), {
    meetings: 3,
    participated: 2,
    questions: 1,
    points: 1,
  });
});

test("progresso e situação do livro respeitam o total de páginas", () => {
  const book = { total: 200, current: 100, status: "reading" };
  assert.equal(bookPct(book), 50);
  assert.equal(bookStatus(book), "reading");
  assert.equal(bookStatus({ ...book, current: 200 }), "done");
});
