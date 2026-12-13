// Historico Medico: consultas ja realizadas, com busca, filtro por ano, ordem e paginas.
// Os dados vem de compartilhado/paciente_dados.js.

var POR_PAGINA = 4;
var estado = { pagina: 1, busca: "", ano: "", ordem: "recente" };

function semAcento(texto) {
  return String(texto).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function filtrarEOrdenar(lista) {
  var termo = semAcento(estado.busca.trim());
  var filtradas = lista.filter(function (c) {
    if (estado.ano && c.data.slice(0, 4) !== estado.ano) return false;
    return !termo || semAcento(c.medico + " " + c.especialidade + " " + c.local).indexOf(termo) !== -1;
  });
  return filtradas.sort(function (a, b) {
    if (estado.ordem === "az") return a.medico.localeCompare(b.medico);
    if (estado.ordem === "za") return b.medico.localeCompare(a.medico);
    var ordem = (a.data + a.hora).localeCompare(b.data + b.hora);
    return estado.ordem === "antigo" ? ordem : -ordem;
  });
}

// anos que aparecem no filtro: so os que tem consulta
function preencherAnos(lista) {
  var anos = [];
  lista.forEach(function (c) {
    var ano = c.data.slice(0, 4);
    if (anos.indexOf(ano) === -1) anos.push(ano);
  });
  anos.sort().reverse();
  document.getElementById("filtroAno").innerHTML = '<option value="">Todos os anos</option>' +
    anos.map(function (a) { return '<option value="' + a + '">' + a + "</option>"; }).join("");
}

function renderizarResumo(todas) {
  var especialidades = [];
  todas.forEach(function (c) { if (especialidades.indexOf(c.especialidade) === -1) especialidades.push(c.especialidade); });
  document.getElementById("numTotal").textContent = todas.length;
  document.getElementById("numEspecialidades").textContent = especialidades.length;

  var meses = Paciente.serieMeses(todas, 6);
  RecepcaoComp.grafico(document.getElementById("grafTotal"), meses.valores, { rotulos: meses.rotulos, unidade: ["consulta", "consultas"] });

  var ultima = todas[0]; // realizadas() vem da mais recente para a mais antiga
  document.getElementById("numUltimo").textContent = ultima ? Paciente.formatarData(ultima.data).slice(0, 5) : "—";
  document.getElementById("subUltimo").textContent = ultima ? ultima.especialidade + " · " + ultima.medico : "nenhum registro";
}

function renderizar() {
  var filtradas = filtrarEOrdenar(Paciente.realizadas());
  var totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  if (estado.pagina > totalPaginas) estado.pagina = totalPaginas;
  var inicio = (estado.pagina - 1) * POR_PAGINA;
  var daPagina = filtradas.slice(inicio, inicio + POR_PAGINA);

  document.getElementById("listaHistorico").innerHTML = daPagina.map(function (c) { return PacienteUI.cartaoConsulta(c); }).join("") ||
    '<li class="estado-vazio"><strong>Nenhuma consulta encontrada</strong>' +
    (estado.busca.trim() || estado.ano ? "Tente outro nome ou limpe os filtros." : "Suas consultas realizadas aparecerão aqui.") + "</li>";

  document.getElementById("chipRegistros").textContent = filtradas.length + (filtradas.length === 1 ? " consulta" : " consultas");
  document.getElementById("textoRodape").textContent = filtradas.length
    ? "Mostrando " + (inicio + 1) + "–" + (inicio + daPagina.length) + " de " + filtradas.length
    : "";
  RecepcaoComp.paginacao(document.getElementById("paginacao"), estado.pagina, totalPaginas);
}

function mudar(campo, valor) {
  estado[campo] = valor;
  estado.pagina = 1;
  renderizar();
}

document.addEventListener("DOMContentLoaded", function () {
  var todas = Paciente.realizadas();
  renderizarResumo(todas);
  preencherAnos(todas);
  renderizar();

  document.getElementById("busca").addEventListener("input", function (ev) { mudar("busca", ev.target.value); });
  document.getElementById("filtroAno").addEventListener("change", function (ev) { mudar("ano", ev.target.value); });
  document.getElementById("ordenar").addEventListener("change", function (ev) { mudar("ordem", ev.target.value); });
  document.getElementById("paginacao").addEventListener("click", function (ev) {
    var botao = ev.target.closest("[data-pag]");
    if (!botao || botao.disabled) return;
    estado.pagina = +botao.dataset.pag;
    renderizar();
  });

  // "Ver detalhes" abre o resumo e a receita
  PacienteUI.ligarAcoes(document.getElementById("listaHistorico"), renderizar);
});
