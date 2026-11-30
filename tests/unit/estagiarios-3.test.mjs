// Correções da bateria 2 dos estagiários (30/11/2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { foraDoEscopo } from "../../lib/escopo.js";
import { avaliarAnexo } from "../../lib/conferencia-anexo.js";
import { analisarSuspeita } from "../../lib/antigolpe.js";
import { textoHorario } from "../../lib/atendimento.js";
import * as J from "../../lib/jornadas.js";

test("C2: compra escrita com erros ainda oferece a jornada", () => {
  assert.equal(J.detectarJornada("kero transferi um carro q comprei semana passada"), "compra");
  assert.equal(J.detectarJornada("tranferir meu carro"), "compra");
});

test("C3: futebol é fora do assunto", () => {
  assert.equal(foraDoEscopo("quem ganhou o jogo ontem?"), true);
  assert.equal(foraDoEscopo("qual o placar do Goiás?"), true);
});

test("C4: verificador de golpe diz 'no portal oficial'", () => {
  const r = analisarSuspeita("Para emitir o CRLV-e, use o aplicativo Carteira Digital de Trânsito ou o portal gov.br.", { sigla: "DETRAN-GO", portalUrl: "https://www.goias.gov.br/detran" });
  if (r.aviso) { assert.doesNotMatch(r.aviso, /em o portal/); assert.match(r.aviso, /no portal oficial/); }
});

test("C9: horário aparece mesmo com a trava de horário desligada", () => {
  assert.match(textoHorario({ horario: { ativo: false, dias: [1, 2, 3, 4, 5], inicio: "08:00", fim: "17:00" } }), /de segunda a sexta, das 08:00 às 17:00/);
});

test("N2: foto que não é documento não é chamada de ilegível", () => {
  const r = avaliarAnexo([{ id: "cpf", nome: "CPF" }], { e_documento: false, documento: "paisagem com árvores", legivel: false });
  assert.equal(r.status, "OUTRO");
  assert.match(r.motivo, /não parece ser de um documento/);
});

test("J3/J5/J7: total previsto nunca cresce no caminho", async () => {
  const t = { slug: "unit", sigla: "DETRAN-TT", portalUrl: "https://x.gov.br" };
  for (const id of ["licenciamento", "segundavia", "defesa", "compra", "endereco"]) {
    const prev = J.etapasPrevistas(J.JORNADAS[id]);
    let est = await J.iniciar(t, "web:unit-total-" + id.padEnd(8, "x"), id);
    let ultimo = J.cartao(t, est).progresso.total;
    assert.equal(ultimo, prev, id);
    for (let passo = 0; passo < 12; passo++) {
      const c = J.cartao(t, est); if (c.concluida) break;
      const e = c.etapa;
      const r = e.tipo === "escolha" ? await J.responder(t, est, { acao: "opcao", valor: e.opcoes[e.opcoes.length - 1].id })
        : e.tipo === "data" ? await J.responder(t, est, { acao: "data", valor: "2026-11-20" })
        : await J.responder(t, est, { acao: "feito" });
      est = r.est;
      const tot = J.cartao(t, est).progresso.total;
      assert.ok(tot <= ultimo, `${id}: total subiu de ${ultimo} para ${tot}`);
      ultimo = tot;
    }
    await J.sair(t, est.dono);
  }
});

test("J3/J4: sem WhatsApp, a jornada não promete lembrar", async () => {
  const t = { slug: "unit", sigla: "DETRAN-TT", portalUrl: "https://x.gov.br", integracao: {} };
  const est = await J.iniciar(t, "web:unit-semzap-0001", "licenciamento");
  const r = await J.responder(t, est, { acao: "opcao", valor: "7" });
  const txt = J.cartao(t, r.est).etapa.texto;
  assert.doesNotMatch(txt, /te lembro/);
});
