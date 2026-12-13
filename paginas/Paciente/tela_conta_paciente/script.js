// Minha Conta: dados do cadastro do paciente (compartilhado/paciente_dados.js), edicao e saida da conta.

var PAGINA_LOGIN = Paciente.url("tela_login/fluxconnect_login_enxuto/index.html");
var cpfVisivel = false;

function preencherDados() {
  var p = Paciente.perfil();
  var texto = function (id, valor) { document.getElementById(id).textContent = valor || "—"; };

  PerfilEdicao.desenharAvatar(document.getElementById("avatarPerfil"), p.foto, p.iniciais);
  texto("perfilNome", p.nomeCurto);
  texto("perfilEmail", p.email);
  texto("perfilDesde", "Paciente desde " + p.desde);

  texto("dadoNome", p.nome);
  texto("dadoNascimento", p.nascimento);
  texto("dadoSexo", p.sexo);
  texto("dadoTelefone", p.telefone);
  texto("dadoEmail", p.email);
  texto("dadoConvenio", p.convenio);
  texto("dadoRua", p.rua);
  texto("dadoNumero", p.numero);
  texto("dadoBairro", p.bairro);
  texto("dadoCidade", p.cidade);
  texto("dadoEstado", p.estado);
  texto("dadoCep", p.cep);
}

// botao Mostrar/Ocultar do CPF
function configurarCpf() {
  var botao = document.getElementById("btnMostrarCpf");
  var campo = document.getElementById("dadoCpf");
  var cpf = Paciente.perfil().cpf;

  function desenhar() {
    campo.textContent = cpfVisivel ? cpf : "***.***.***-**";
    botao.textContent = cpfVisivel ? "Ocultar" : "Mostrar";
    botao.setAttribute("aria-pressed", cpfVisivel);
  }

  botao.addEventListener("click", function () {
    cpfVisivel = !cpfVisivel;
    desenhar();
  });
  desenhar();
}

// janela "Editar dados" (nome, contato, endereco e foto; o CPF nao muda)
function configurarEdicao() {
  document.getElementById("btnEditar").addEventListener("click", function () {
    var p = Paciente.perfil();
    PerfilEdicao.abrir({
      titulo: "Editar dados",
      sub: "Atualize suas informações e a foto do perfil.",
      iniciais: p.iniciais,
      foto: p.foto,
      campos: [
        { id: "nome", rotulo: "Nome completo", valor: p.nome, largo: true, obrigatorio: true, maxlength: 80 },
        { id: "cpf", rotulo: "CPF", valor: p.cpf, bloqueado: true },
        { id: "nascimento", rotulo: "Data de nascimento", tipo: "date", valor: PerfilEdicao.brParaIso(p.nascimento) },
        { id: "sexo", rotulo: "Sexo", tipo: "select", valor: p.sexo, opcoes: ["Masculino", "Feminino", "Outro", "Prefiro não informar"] },
        { id: "telefone", rotulo: "Celular (WhatsApp)", tipo: "tel", valor: p.telefone, mascara: "telefone", maxlength: 15, obrigatorio: true },
        { id: "email", rotulo: "E-mail", tipo: "email", valor: p.email, obrigatorio: true, maxlength: 80 },
        { id: "convenio", rotulo: "Convênio", valor: p.convenio, maxlength: 40 },
        { id: "rua", rotulo: "Rua", valor: p.rua, maxlength: 80 },
        { id: "numero", rotulo: "Número", valor: p.numero, maxlength: 8 },
        { id: "bairro", rotulo: "Bairro", valor: p.bairro, maxlength: 60 },
        { id: "cidade", rotulo: "Cidade", valor: p.cidade, maxlength: 60 },
        { id: "estado", rotulo: "Estado", valor: p.estado, maxlength: 40 },
        { id: "cep", rotulo: "CEP", valor: p.cep, mascara: "cep", maxlength: 9 }
      ],
      aoSalvar: function (v, foto) {
        var novos = {
          nome: v.nome, nascimento: PerfilEdicao.isoParaBr(v.nascimento), sexo: v.sexo, telefone: v.telefone,
          email: v.email, convenio: v.convenio, rua: v.rua, numero: v.numero, bairro: v.bairro,
          cidade: v.cidade, estado: v.estado, cep: v.cep
        };
        if (foto !== undefined) novos.foto = foto;
        if (!Paciente.salvarPerfil(novos)) return "Não foi possível salvar: a foto é grande demais para o navegador. Tente outra imagem.";
        preencherDados();
        PacienteUI.sucesso("Dados atualizados com sucesso!");
      }
    });
  });
}

// confirmacao antes de sair
function configurarSair() {
  document.getElementById("btnSair").addEventListener("click", function () {
    var caixa = PacienteUI.modal({
      titulo: "Deseja sair da sua conta?",
      sub: "Você será levado para a tela de login.",
      icone: "fechar",
      cor: "vermelho",
      corpo: '<p class="texto-modal">Para voltar ao portal você precisará entrar novamente.</p>',
      rodape:
        '<button type="button" class="btn-secundario" data-fechar-modal data-foco>Cancelar</button>' +
        '<button type="button" class="btn-perigo btn-cheio" id="btnConfirmarSair">Sair</button>'
    });
    caixa.querySelector("#btnConfirmarSair").addEventListener("click", function () {
      ["perfil", "nomeUsuario", "emailUsuario"].forEach(function (k) { sessionStorage.removeItem(k); });
      window.location.href = PAGINA_LOGIN;
    });
  });
}

document.addEventListener("DOMContentLoaded", function () {
  preencherDados();
  configurarCpf();
  configurarEdicao();
  configurarSair();
});
