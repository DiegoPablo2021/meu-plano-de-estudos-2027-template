import test from "node:test";
import assert from "node:assert/strict";
import { initial, normalizeState } from "../src/model.js";
import { createXlsx } from "../src/xlsx.js";

test("dados opcionais do perfil sobrevivem à migração e links inseguros são descartados", () => {
  const old = initial();
  delete old.settings.profile;
  assert.equal(normalizeState(old).settings.profile.phone, "");

  old.settings.profile = {
    phone: "+55 84 99999-0000",
    birthDate: "1990-05-12",
    linkedin: "https://linkedin.com/in/exemplo",
    github: "javascript:alert(1)",
    photo: "data:image/png;base64,AAAA",
  };
  const profile = normalizeState(old).settings.profile;
  assert.equal(profile.phone, "+55 84 99999-0000");
  assert.equal(profile.birthDate, "1990-05-12");
  assert.equal(profile.linkedin, "https://linkedin.com/in/exemplo");
  assert.equal(profile.github, "");
  assert.equal(profile.photo, "");
});

test("exportação Excel gera um arquivo XLSX com abas de perfil e registros", async () => {
  const state = initial();
  state.settings.name = "Ana & Bia";
  state.books = [{ id: "b1", title: "=SUM(1,2)", current: 2, total: 10 }];
  const bytes = new Uint8Array(await createXlsx(state).arrayBuffer());
  assert.equal(new TextDecoder().decode(bytes.slice(0, 2)), "PK");
  const text = new TextDecoder().decode(bytes);
  assert.match(text, /xl\/workbook\.xml/);
  assert.match(text, /Ana &amp; Bia/);
  assert.match(text, /t="inlineStr"><is><t xml:space="preserve">=SUM\(1,2\)/);
});
