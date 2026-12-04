
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  BookOpen,
  LayoutDashboard,
  Package,
  Plus,
  Search,
  AlertTriangle,
  TrendingUp,
  ShoppingBag,
  Menu,
  Pencil,
  Trash2,
  X,
  Save,
  LogOut,
  Eye,
  EyeOff,
  History,
  UserCircle,
  Camera
} from "lucide-react";
import "./App.css";

interface Livro {
  _id: string;
  title: string;
  author: string;
  ano_pub: number;
  classificacao: number;
  num_paginas: number;
  estoque: number;
  genero: string;
  preco: number;
  sku: string;
}

interface FormularioLivro {
  title: string;
  author: string;
  ano_pub: string;
  classificacao: string;
  num_paginas: string;
  estoque: string;
  genero: string;
  preco: string;
  sku: string;
}

type Cargo = "administrador" | "gerente" | "colaborador" | "funcionario";

interface UsuarioLogado {
  id: string;
  nome: string;
  identificador: string;
  cargo: Cargo;
  fotoPerfil?: string;
}

interface RespostaLogin {
  mensagem: string;
  token: string;
  usuario: UsuarioLogado;
}

interface Funcionario {
  id: string;
  nome: string;
  identificador: string;
  cargo: Cargo;
  ativo: boolean;
}

interface FormularioFuncionario {
  nome: string;
  identificador: string;
  senha: string;
  cargo: "gerente" | "colaborador";
  ativo: boolean;
}

interface FormularioPerfil {
  nome: string;
  identificador: string;
  senha: string;
}

interface Movimentacao {
  usuarioId: string;
  nomeUsuario: string;
  tipo: "entrada" | "saida" | "ajuste";
  quantidadeAnterior: number;
  quantidadeNova: number;
  data: string;
  livroId: string;
  tituloLivro: string;
  autorLivro: string;
  sku: string;
}

type Pagina =
  | "dashboard"
  | "livros"
  | "estoque"
  | "funcionarios"
  | "movimentacoes"
  | "perfil";

type TipoModal = "cadastro" | "edicao" | "estoque";

const API = "http://localhost:3000";

const formularioInicial: FormularioLivro = {
  title: "",
  author: "",
  ano_pub: "",
  classificacao: "",
  num_paginas: "",
  estoque: "",
  genero: "",
  preco: "",
  sku: ""
};

const formularioFuncionarioInicial: FormularioFuncionario = {
  nome: "",
  identificador: "",
  senha: "",
  cargo: "colaborador",
  ativo: true
};

function recuperarUsuario(): UsuarioLogado | null {
  try {
    const usuario = sessionStorage.getItem("usuario");
    return usuario ? JSON.parse(usuario) as UsuarioLogado : null;
  } catch {
    return null;
  }
}

// GERA SUGESTÕES DE IDENTIFICADORES A PARTIR DO NOME
function gerarSugestoesUsuario(
  nome: string,
  identificadoresExistentes: string[]
): string[] {
  const partes = nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .filter((parte) =>
      !["de", "da", "do", "das", "dos", "e"].includes(parte)
    );

  if (partes.length === 0) return [];

  const primeiro = partes[0];
  const segundo = partes[1] || "";
  const ultimo = partes[partes.length - 1];
  const sobrenomes = partes.slice(1);
  const iniciais = partes.map((parte) => parte[0]).join("");

  const sugestoes = [
    primeiro + segundo,
    primeiro + "." + segundo,
    primeiro + ultimo,
    primeiro + "." + ultimo,
    primeiro + sobrenomes.join(""),
    primeiro + "." + sobrenomes.join(""),
    primeiro[0] + sobrenomes.join(""),
    iniciais + ultimo,
    segundo + ultimo,
    segundo + "." + ultimo,
    primeiro + segundo[0] + ultimo,
    primeiro + "." + segundo + "." + ultimo
  ];

  const existentes = identificadoresExistentes.map((item) =>
    item.trim().toLowerCase()
  );

  return [...new Set(sugestoes)]
    .filter(
      (sugestao) =>
        sugestao.length >= 3 &&
        !existentes.includes(sugestao) &&
        sugestao !== ""
    )
    .slice(0, 10);
}

function App() {
  const [token, setToken] = useState(
    () => sessionStorage.getItem("token") || ""
  );

  const [usuario, setUsuario] = useState<UsuarioLogado | null>(
    recuperarUsuario
  );

  const [identificador, setIdentificador] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [entrando, setEntrando] = useState(false);

  const [menuPerfilAberto, setMenuPerfilAberto] = useState(false);
  const [menuAberto, setMenuAberto] = useState(true);

  const [livros, setLivros] = useState<Livro[]>([]);
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [carregandoFuncionarios, setCarregandoFuncionarios] = useState(false);

  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([]);
  const [carregandoMovimentacoes, setCarregandoMovimentacoes] = useState(false);

  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(
    () => Boolean(sessionStorage.getItem("token"))
  );

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [pagina, setPagina] = useState<Pagina>("dashboard");

  const [modalAberto, setModalAberto] = useState(false);
  const [tipoModal, setTipoModal] = useState<TipoModal>("cadastro");
  const [livroEditando, setLivroEditando] = useState<string | null>(null);
  const [formulario, setFormulario] =
    useState<FormularioLivro>(formularioInicial);
  const [quantidadeEstoque, setQuantidadeEstoque] = useState("");

  const [modalFuncionarioAberto, setModalFuncionarioAberto] = useState(false);
  const [funcionarioEditando, setFuncionarioEditando] =
    useState<string | null>(null);
  const [formularioFuncionario, setFormularioFuncionario] =
    useState<FormularioFuncionario>(formularioFuncionarioInicial);

  const [mostrarSenhaFuncionario, setMostrarSenhaFuncionario] = useState(false);

  const [formularioPerfil, setFormularioPerfil] = useState<FormularioPerfil>({
    nome: usuario?.nome || "",
    identificador: usuario?.identificador || "",
    senha: ""
  });

  const [carregandoPerfil, setCarregandoPerfil] = useState(false);
  const [mostrarSenhaPerfil, setMostrarSenhaPerfil] = useState(false);

  const [fotoPerfil, setFotoPerfil] = useState(usuario?.fotoPerfil || "");
  const [fotoSelecionada, setFotoSelecionada] = useState<File | null>(null);
  const [previaFoto, setPreviaFoto] = useState("");
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [removendoFoto, setRemovendoFoto] = useState(false);

  const ehAdministrador = usuario?.cargo === "administrador";

  const podeGerenciarEquipe =
    ehAdministrador || usuario?.cargo === "gerente";

  // SUGESTÕES DISPONÍVEIS PARA O NOVO FUNCIONÁRIO
  const sugestoesIdentificador = funcionarioEditando
    ? []
    : gerarSugestoesUsuario(
        formularioFuncionario.nome,
        funcionarios.map((funcionario) => funcionario.identificador)
      );

  useEffect(() => {
    if (!fotoSelecionada) {
      setPreviaFoto("");
      return;
    }

    const url = URL.createObjectURL(fotoSelecionada);
    setPreviaFoto(url);

    return () => URL.revokeObjectURL(url);
  }, [fotoSelecionada]);

  useEffect(() => {
    if (!menuPerfilAberto) return;

    const fecharMenu = (evento: MouseEvent) => {
      const alvo = evento.target as HTMLElement;

      if (!alvo.closest(".area-menu-perfil")) {
        setMenuPerfilAberto(false);
      }
    };

    document.addEventListener("mousedown", fecharMenu);

    return () => {
      document.removeEventListener("mousedown", fecharMenu);
    };
  }, [menuPerfilAberto]);

  const sair = useCallback(() => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("usuario");

    setToken("");
    setUsuario(null);
    setLivros([]);
    setFuncionarios([]);
    setMovimentacoes([]);
    setSenha("");
    setIdentificador("");
    setErro("");
    setCarregando(false);
    setCarregandoFuncionarios(false);
    setCarregandoMovimentacoes(false);
    setPagina("dashboard");
    setBusca("");
    setMenuPerfilAberto(false);

    setModalAberto(false);
    setModalFuncionarioAberto(false);

    setFotoPerfil("");
    setFotoSelecionada(null);
    setPreviaFoto("");

    setFormularioPerfil({
      nome: "",
      identificador: "",
      senha: ""
    });
  }, []);

  const carregarLivros = useCallback(async () => {
    if (!token) {
      setCarregando(false);
      return;
    }

    try {
      const resposta = await fetch(`${API}/livros`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (resposta.status === 401) {
        sair();
        setErro("Sua sessão expirou. Faça login novamente.");
        return;
      }

      if (!resposta.ok) {
        throw new Error("Não foi possível carregar os livros.");
      }

      const dados: Livro[] = await resposta.json();
      setLivros(Array.isArray(dados) ? dados : []);
    } catch (error) {
      console.error("Erro ao carregar livros:", error);
      setErro("Não foi possível conectar ao servidor.");
    } finally {
      setCarregando(false);
    }
  }, [token, sair]);

  useEffect(() => {
    if (token && usuario) {
      carregarLivros();
    } else {
      setCarregando(false);
    }
  }, [token, usuario?.id, carregarLivros]);

  const carregarFuncionarios = useCallback(async () => {
    if (!token || !podeGerenciarEquipe) {
      setFuncionarios([]);
      setCarregandoFuncionarios(false);
      return;
    }

    setCarregandoFuncionarios(true);

    try {
      const resposta = await fetch(`${API}/usuarios/funcionarios`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (resposta.status === 401) {
        sair();
        return;
      }

      const dados = await resposta.json().catch(() => null);

      if (!resposta.ok) {
        throw new Error(
          dados?.mensagem || "Não foi possível carregar os funcionários."
        );
      }

      const lista = Array.isArray(dados)
        ? dados
        : dados?.funcionarios || [];

      setFuncionarios(lista);
    } catch (error) {
      console.error("Erro ao carregar funcionários:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao carregar funcionários."
      );
    } finally {
      setCarregandoFuncionarios(false);
    }
  }, [token, podeGerenciarEquipe, sair]);

  useEffect(() => {
    if (token && podeGerenciarEquipe) {
      carregarFuncionarios();
    } else {
      setFuncionarios([]);
      setCarregandoFuncionarios(false);
    }
  }, [token, podeGerenciarEquipe, carregarFuncionarios]);

  const carregarMovimentacoes = useCallback(async () => {
    if (!token || !podeGerenciarEquipe) {
      setMovimentacoes([]);
      setCarregandoMovimentacoes(false);
      return;
    }

    setCarregandoMovimentacoes(true);

    try {
      const resposta = await fetch(`${API}/livros/movimentacoes`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (resposta.status === 401) {
        sair();
        setErro("Sua sessão expirou. Faça login novamente.");
        return;
      }

      const dados = await resposta.json().catch(() => null);

      if (resposta.status === 403) {
        throw new Error(
          "Você não tem permissão para visualizar as movimentações."
        );
      }

      if (!resposta.ok) {
        throw new Error(
          dados?.mensagem || "Não foi possível carregar as movimentações."
        );
      }

      setMovimentacoes(Array.isArray(dados) ? dados : []);
    } catch (error) {
      console.error("Erro ao carregar movimentações:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar as movimentações."
      );
    } finally {
      setCarregandoMovimentacoes(false);
    }
  }, [token, podeGerenciarEquipe, sair]);

  useEffect(() => {
    if (
      token &&
      usuario &&
      pagina === "movimentacoes" &&
      podeGerenciarEquipe
    ) {
      carregarMovimentacoes();
    }

    if (usuario && !podeGerenciarEquipe && pagina === "movimentacoes") {
      setPagina("dashboard");
      setMovimentacoes([]);
    }
  }, [
    token,
    usuario?.id,
    pagina,
    podeGerenciarEquipe,
    carregarMovimentacoes
  ]);

  const carregarPerfil = useCallback(async () => {
    if (!token) return;

    setCarregandoPerfil(true);

    try {
      const resposta = await fetch(`${API}/usuarios/perfil`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (resposta.status === 401) {
        sair();
        setErro("Sua sessão expirou. Faça login novamente.");
        return;
      }

      const dados = await resposta.json().catch(() => null);

      if (!resposta.ok) {
        throw new Error(
          dados?.mensagem || "Não foi possível carregar seu perfil."
        );
      }

      const dadosUsuario = dados?.usuario || dados;

      if (
        !dadosUsuario ||
        typeof dadosUsuario !== "object" ||
        !dadosUsuario.nome
      ) {
        throw new Error(
          "O servidor não retornou os dados do perfil corretamente."
        );
      }

      const fotoAtual = dadosUsuario.fotoPerfil || usuario?.fotoPerfil || "";

      setFotoPerfil(fotoAtual);

      setFormularioPerfil({
        nome: dadosUsuario.nome || "",
        identificador: dadosUsuario.identificador || "",
        senha: ""
      });

      setUsuario((anterior) => {
        if (!anterior) return anterior;

        const atualizado: UsuarioLogado = {
          ...anterior,
          id: dadosUsuario.id || dadosUsuario._id || anterior.id,
          nome: dadosUsuario.nome || anterior.nome,
          identificador:
            dadosUsuario.identificador || anterior.identificador,
          cargo: dadosUsuario.cargo || anterior.cargo,
          fotoPerfil: fotoAtual
        };

        sessionStorage.setItem("usuario", JSON.stringify(atualizado));

        return atualizado;
      });
    } catch (error) {
      console.error("Erro ao carregar perfil:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar seu perfil."
      );
    } finally {
      setCarregandoPerfil(false);
    }
  }, [token, sair, usuario?.fotoPerfil]);

  useEffect(() => {
    if (token && usuario) {
      carregarPerfil();
    }
  }, [token, usuario?.id, carregarPerfil]);

  const enviarFotoPerfil = async () => {
    if (!fotoSelecionada || !token || !usuario) {
      setErro("Selecione uma imagem antes de continuar.");
      return;
    }

    if (fotoSelecionada.size > 5 * 1024 * 1024) {
      setErro("A imagem deve ter no máximo 5 MB.");
      return;
    }

    const tiposPermitidos = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!tiposPermitidos.includes(fotoSelecionada.type)) {
      setErro("Formato inválido. Use JPG, PNG ou WEBP.");
      return;
    }

    setEnviandoFoto(true);
    setErro("");

    try {
      const formularioImagem = new FormData();
      formularioImagem.append("foto", fotoSelecionada);

      const resposta = await fetch(`${API}/usuarios/perfil/foto`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formularioImagem
      });

      if (resposta.status === 401) {
        sair();
        throw new Error("Sua sessão expirou. Faça login novamente.");
      }

      const dados = await resposta.json().catch(() => null);

      if (!resposta.ok) {
        throw new Error(
          dados?.mensagem || "Não foi possível enviar sua foto."
        );
      }

      const dadosUsuario = dados?.usuario || dados;
      const novaFoto = dadosUsuario?.fotoPerfil;

      if (!novaFoto) {
        throw new Error(
          "A foto foi enviada, mas o servidor não retornou o endereço da imagem."
        );
      }

      setFotoPerfil(novaFoto);
      setFotoSelecionada(null);
      setPreviaFoto("");

      setUsuario((anterior) => {
        if (!anterior) return anterior;

        const atualizado: UsuarioLogado = {
          ...anterior,
          fotoPerfil: novaFoto
        };

        sessionStorage.setItem("usuario", JSON.stringify(atualizado));

        return atualizado;
      });

      setErro("");
    } catch (error) {
      console.error("Erro ao enviar foto:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar sua foto de perfil."
      );
    } finally {
      setEnviandoFoto(false);
    }
  };

  const removerFotoPerfil = async () => {
  if (!token || !usuario || !fotoPerfil) return;

  const confirmou = window.confirm(
    "Tem certeza que deseja remover sua foto de perfil?"
  );

  if (!confirmou) return;

  setRemovendoFoto(true);
  setErro("");

  try {
    const resposta = await fetch(`${API}/usuarios/perfil/foto`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (resposta.status === 401) {
      sair();
      throw new Error("Sua sessão expirou. Faça login novamente.");
    }

    const dados = await resposta.json().catch(() => null);

    if (!resposta.ok) {
      throw new Error(
        dados?.mensagem || "Não foi possível remover sua foto."
      );
    }

    setFotoPerfil("");
    setFotoSelecionada(null);
    setPreviaFoto("");

    setUsuario((anterior) => {
      if (!anterior) return anterior;

      const atualizado: UsuarioLogado = {
        ...anterior,
        fotoPerfil: ""
      };

      sessionStorage.setItem("usuario", JSON.stringify(atualizado));

      return atualizado;
    });

    setErro("");
  } catch (error) {
    console.error("Erro ao remover foto:", error);

    setErro(
      error instanceof Error
        ? error.message
        : "Não foi possível remover sua foto de perfil."
    );
  } finally {
    setRemovendoFoto(false);
  }
};

  const salvarPerfil = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();

    if (!usuario) return;

    const nome = formularioPerfil.nome.trim();
    const identificadorPerfil = formularioPerfil.identificador.trim();

    if (!nome || !identificadorPerfil) {
      setErro("Preencha seu nome e identificador.");
      return;
    }

    if (formularioPerfil.senha && formularioPerfil.senha.length < 8) {
      setErro("A nova senha deve ter pelo menos 8 caracteres.");
      return;
    }

    setSalvando(true);
    setErro("");

    try {
      const dadosEnvio: {
        nome: string;
        identificador: string;
        senha?: string;
      } = {
        nome,
        identificador: identificadorPerfil
      };

      if (formularioPerfil.senha) {
        dadosEnvio.senha = formularioPerfil.senha;
      }

      const resposta = await fetch(`${API}/usuarios/perfil`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(dadosEnvio)
      });

      if (resposta.status === 401) {
        sair();
        throw new Error("Sua sessão expirou. Faça login novamente.");
      }

      const dados = await resposta.json().catch(() => null);

      if (!resposta.ok) {
        throw new Error(
          dados?.mensagem || "Não foi possível atualizar seu perfil."
        );
      }

      const dadosUsuario = dados?.usuario || dados;

      if (!dadosUsuario?.nome || !dadosUsuario?.identificador) {
        throw new Error(
          "O servidor não retornou os dados atualizados corretamente."
        );
      }

      const usuarioAtualizado: UsuarioLogado = {
        ...usuario,
        id: dadosUsuario.id || dadosUsuario._id || usuario.id,
        nome: dadosUsuario.nome,
        identificador: dadosUsuario.identificador,
        cargo: dadosUsuario.cargo || usuario.cargo,
        fotoPerfil: dadosUsuario.fotoPerfil || fotoPerfil
      };

      setUsuario(usuarioAtualizado);
      sessionStorage.setItem("usuario", JSON.stringify(usuarioAtualizado));

      setFotoPerfil(usuarioAtualizado.fotoPerfil || "");

      setFormularioPerfil({
        nome: usuarioAtualizado.nome,
        identificador: usuarioAtualizado.identificador,
        senha: ""
      });

      setMostrarSenhaPerfil(false);
      setErro("");
    } catch (error) {
      console.error("Erro ao atualizar perfil:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar seu perfil."
      );
    } finally {
      setSalvando(false);
    }
  };

  const realizarLogin = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();

    setEntrando(true);
    setErro("");

    try {
      const resposta = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ identificador, senha })
      });

      const dados = await resposta.json().catch(() => null);

      if (!resposta.ok) {
        throw new Error(
          dados?.mensagem || "Não foi possível realizar o login."
        );
      }

      if (!dados?.token || !dados?.usuario) {
        throw new Error("O servidor retornou dados de login inválidos.");
      }

      sessionStorage.setItem("token", dados.token);
      sessionStorage.setItem("usuario", JSON.stringify(dados.usuario));

      setToken(dados.token);
      setUsuario(dados.usuario);
      setFotoPerfil(dados.usuario.fotoPerfil || "");

      setFormularioPerfil({
        nome: dados.usuario.nome || "",
        identificador: dados.usuario.identificador || "",
        senha: ""
      });

      setFotoSelecionada(null);
      setSenha("");
      setMostrarSenha(false);
      setPagina("dashboard");
      setBusca("");
      setCarregando(true);
      setMenuPerfilAberto(false);
    } catch (error) {
      console.error("Erro ao realizar login:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível realizar o login."
      );
    } finally {
      setEntrando(false);
    }
  };

  const totalLivros = livros.length;

  const totalUnidades = livros.reduce(
    (total, livro) => total + Number(livro.estoque || 0),
    0
  );

  const estoqueBaixo = livros.filter(
    (livro) => livro.estoque <= 5
  ).length;

  const valorEstoque = livros.reduce(
    (total, livro) =>
      total + Number(livro.preco || 0) * Number(livro.estoque || 0),
    0
  );

  const formatarMoeda = (valor: number) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL"
    }).format(valor);

  const livrosFiltrados = livros.filter((livro) => {
    const termo = busca.toLowerCase();

    const correspondeBusca =
      livro.title.toLowerCase().includes(termo) ||
      livro.author.toLowerCase().includes(termo) ||
      livro.sku.toLowerCase().includes(termo);

    const correspondeEstoque =
      pagina !== "estoque" || livro.estoque <= 5;

    return correspondeBusca && correspondeEstoque;
  });

  const funcionariosFiltrados = funcionarios.filter((funcionario) => {
    const termo = busca.toLowerCase();

    return (
      funcionario.nome.toLowerCase().includes(termo) ||
      funcionario.identificador.toLowerCase().includes(termo)
    );
  });

  const movimentacoesFiltradas = movimentacoes.filter((movimentacao) => {
    const termo = busca.toLowerCase();

    return (
      movimentacao.tituloLivro.toLowerCase().includes(termo) ||
      movimentacao.autorLivro.toLowerCase().includes(termo) ||
      movimentacao.sku.toLowerCase().includes(termo) ||
      movimentacao.nomeUsuario.toLowerCase().includes(termo)
    );
  });

  const abrirCadastro = () => {
    setTipoModal("cadastro");
    setLivroEditando(null);
    setFormulario(formularioInicial);
    setErro("");
    setModalAberto(true);
  };

  const abrirEdicao = (livro: Livro) => {
    if (!ehAdministrador) return;

    setTipoModal("edicao");
    setLivroEditando(livro._id);

    setFormulario({
      title: livro.title,
      author: livro.author,
      ano_pub: String(livro.ano_pub),
      classificacao: String(livro.classificacao),
      num_paginas: String(livro.num_paginas),
      estoque: String(livro.estoque),
      genero: livro.genero,
      preco: String(livro.preco),
      sku: livro.sku
    });

    setErro("");
    setModalAberto(true);
  };

  const abrirAtualizacaoEstoque = (livro: Livro) => {
    setTipoModal("estoque");
    setLivroEditando(livro._id);
    setQuantidadeEstoque(String(livro.estoque));
    setErro("");
    setModalAberto(true);
  };

  const atualizarCampo = (
    campo: keyof FormularioLivro,
    valor: string
  ) => {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor
    }));
  };

  const salvarLivro = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();

    setSalvando(true);
    setErro("");

    try {
      let resposta: Response;

      if (tipoModal === "estoque") {
        const quantidade = Number(quantidadeEstoque);

        if (!Number.isInteger(quantidade) || quantidade < 0) {
          throw new Error(
            "Informe uma quantidade inteira igual ou maior que zero."
          );
        }

        resposta = await fetch(
          `${API}/livros/${livroEditando}/estoque`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ quantidade })
          }
        );
      } else {
        const dadosLivro = {
          title: formulario.title.trim(),
          author: formulario.author.trim(),
          ano_pub: Number(formulario.ano_pub),
          classificacao: Number(formulario.classificacao),
          num_paginas: Number(formulario.num_paginas),
          estoque: Number(formulario.estoque),
          genero: formulario.genero.trim(),
          preco: Number(formulario.preco),
          sku: formulario.sku.trim()
        };

        resposta = await fetch(
          tipoModal === "edicao"
            ? `${API}/livros/${livroEditando}`
            : `${API}/livros`,
          {
            method: tipoModal === "edicao" ? "PUT" : "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(dadosLivro)
          }
        );
      }

      if (resposta.status === 401) {
        sair();
        throw new Error("Sua sessão expirou. Faça login novamente.");
      }

      if (resposta.status === 403) {
        throw new Error("Você não tem permissão para realizar esta ação.");
      }

      if (!resposta.ok) {
        const dados = await resposta.json().catch(() => null);

        throw new Error(
          dados?.mensagem || "Não foi possível salvar as informações."
        );
      }

      setModalAberto(false);
      setFormulario(formularioInicial);
      setLivroEditando(null);
      setQuantidadeEstoque("");

      await carregarLivros();
    } catch (error) {
      console.error("Erro ao salvar:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar as informações."
      );
    } finally {
      setSalvando(false);
    }
  };

  const excluirLivro = async (livro: Livro) => {
    if (!ehAdministrador) return;

    const confirmou = window.confirm(
      `Tem certeza que deseja excluir "${livro.title}"?`
    );

    if (!confirmou) return;

    try {
      setErro("");

      const resposta = await fetch(`${API}/livros/${livro._id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (resposta.status === 401) {
        sair();
        return;
      }

      if (resposta.status === 403) {
        throw new Error("Apenas administradores podem excluir livros.");
      }

      if (!resposta.ok) {
        const dados = await resposta.json().catch(() => null);
        throw new Error(dados?.mensagem || "Não foi possível excluir o livro.");
      }

      await carregarLivros();
    } catch (error) {
      console.error("Erro ao excluir livro:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o livro."
      );
    }
  };

  const abrirCadastroFuncionario = () => {
    if (!podeGerenciarEquipe) return;

    setFuncionarioEditando(null);
    setFormularioFuncionario(formularioFuncionarioInicial);
    setMostrarSenhaFuncionario(false);
    setErro("");
    setModalFuncionarioAberto(true);
  };

  const abrirEdicaoFuncionario = (funcionario: Funcionario) => {
    if (!podeGerenciarEquipe) return;

    if (!ehAdministrador && funcionario.cargo === "gerente") {
      setErro("Gerentes só podem editar colaboradores.");
      return;
    }

    setFuncionarioEditando(funcionario.id);

    setFormularioFuncionario({
      nome: funcionario.nome,
      identificador: funcionario.identificador,
      senha: "",
      cargo: funcionario.cargo === "gerente" ? "gerente" : "colaborador",
      ativo: funcionario.ativo
    });

    setMostrarSenhaFuncionario(false);
    setErro("");
    setModalFuncionarioAberto(true);
  };

  const salvarFuncionario = async (
    evento: FormEvent<HTMLFormElement>
  ) => {
    evento.preventDefault();

    if (!podeGerenciarEquipe) return;

    setSalvando(true);
    setErro("");

    try {
      const nome = formularioFuncionario.nome.trim();
      const identificadorFuncionario =
        formularioFuncionario.identificador.trim();
      const senhaFuncionario = formularioFuncionario.senha;

      if (!nome || !identificadorFuncionario) {
        throw new Error("Preencha o nome e o identificador.");
      }

      if (!senhaFuncionario.trim() && !funcionarioEditando) {
        throw new Error("Informe uma senha para o funcionário.");
      }

      if (senhaFuncionario.trim() && senhaFuncionario.length < 8) {
        throw new Error(
          funcionarioEditando
            ? "A nova senha deve ter pelo menos 8 caracteres."
            : "A senha deve ter pelo menos 8 caracteres."
        );
      }

      if (
        !ehAdministrador &&
        formularioFuncionario.cargo !== "colaborador"
      ) {
        throw new Error("Gerentes só podem gerenciar colaboradores.");
      }

      const dadosFuncionario: {
        nome: string;
        identificador: string;
        senha?: string;
        cargo: "gerente" | "colaborador";
        ativo: boolean;
      } = {
        nome,
        identificador: identificadorFuncionario,
        cargo: formularioFuncionario.cargo,
        ativo: formularioFuncionario.ativo
      };

      if (senhaFuncionario.trim()) {
        dadosFuncionario.senha = senhaFuncionario;
      }

      const resposta = funcionarioEditando
        ? await fetch(
            `${API}/usuarios/funcionarios/${funcionarioEditando}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
              },
              body: JSON.stringify(dadosFuncionario)
            }
          )
        : await fetch(`${API}/usuarios/funcionario`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(dadosFuncionario)
          });

      if (resposta.status === 401) {
        sair();
        throw new Error("Sua sessão expirou. Faça login novamente.");
      }

      const dados = await resposta.json().catch(() => null);

      if (resposta.status === 403) {
        throw new Error(
          dados?.mensagem ||
          "Você não tem permissão para realizar essa ação."
        );
      }

      if (!resposta.ok) {
        throw new Error(
          dados?.mensagem ||
          (funcionarioEditando
            ? "Não foi possível atualizar o usuário."
            : "Não foi possível cadastrar o usuário.")
        );
      }

      setModalFuncionarioAberto(false);
      setFuncionarioEditando(null);
      setFormularioFuncionario(formularioFuncionarioInicial);
      setMostrarSenhaFuncionario(false);

      await carregarFuncionarios();
    } catch (error) {
      console.error("Erro ao salvar funcionário:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar o usuário."
      );
    } finally {
      setSalvando(false);
    }
  };

  const fecharModal = () => {
    setModalAberto(false);
    setLivroEditando(null);
    setFormulario(formularioInicial);
    setQuantidadeEstoque("");
    setErro("");
  };

  const fecharModalFuncionario = () => {
    setModalFuncionarioAberto(false);
    setFuncionarioEditando(null);
    setFormularioFuncionario(formularioFuncionarioInicial);
    setMostrarSenhaFuncionario(false);
    setErro("");
  };

  const abrirPaginaPerfil = () => {
    setPagina("perfil");
    setMenuPerfilAberto(false);
    setBusca("");
    setErro("");
    setMostrarSenhaPerfil(false);
  };

  const tituloPagina: Record<Pagina, string> = {
    dashboard: "Painel",
    livros: "Livros",
    estoque: "Estoque",
    funcionarios: "Funcionários",
    movimentacoes: "Movimentações",
    perfil: "Meu Perfil"
  };

  const cargoFormatado =
    usuario?.cargo === "administrador"
      ? "Administrador"
      : usuario?.cargo === "gerente"
        ? "Gerente"
        : "Colaborador";

  if (!token || !usuario) {
    return (
      <div className="tela-login">
        <div className="login-card">
          <div className="login-logo">
            <img src="/cozy-logo.png" alt="Cozy Book Store" />
          </div>

          <div className="login-titulo">
            <span className="subtitulo">COZY BOOK STORE</span>
            <h1>Bem-vindo de volta!</h1>
            <p>Entre na sua conta para acessar a livraria.</p>
          </div>

          <form onSubmit={realizarLogin} className="formulario-login">
            <label>
              Identificador
              <input
                type="text"
                value={identificador}
                onChange={(e) => setIdentificador(e.target.value)}
                placeholder="Digite seu usuário"
                autoComplete="username"
                required
              />
            </label>

            <label>
              Senha
              <div className="campo-senha">
                <input
                  type={mostrarSenha ? "text" : "password"}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  title={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenha ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </label>

            {erro && <p className="mensagem-erro">{erro}</p>}

            <button
              type="submit"
              className="botao-principal login-botao"
              disabled={entrando}
            >
              {entrando ? "Entrando..." : "Entrar na minha conta"}
            </button>
          </form>

          <p className="login-rodape">
            Um cantinho especial para cuidar dos seus livros.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <aside className={`sidebar ${menuAberto ? "" : "fechada"}`}>
        <div className="logo">
          <img src="/cozy-logo.png" alt="Cozy Book Store" />
        </div>

        {/* MENU LATERAL */}
        <nav>
          <p className="nav-titulo">MENU PRINCIPAL</p>

          <a
            href="#dashboard"
            className={pagina === "dashboard" ? "ativo" : ""}
            onClick={(e) => {
              e.preventDefault();
              setPagina("dashboard");
              setBusca("");
              setErro("");
            }}
          >
            <LayoutDashboard size={19} />
            <span>Painel</span>
          </a>

          <a
            href="#livros"
            className={pagina === "livros" ? "ativo" : ""}
            onClick={(e) => {
              e.preventDefault();
              setPagina("livros");
              setBusca("");
              setErro("");
            }}
          >
            <BookOpen size={19} />
            <span>Livros</span>
          </a>

          <a
            href="#estoque"
            className={pagina === "estoque" ? "ativo" : ""}
            onClick={(e) => {
              e.preventDefault();
              setPagina("estoque");
              setBusca("");
              setErro("");
            }}
          >
            <Package size={19} />
            <span>Estoque</span>
          </a>

          {/* Meu Perfil foi removido daqui. */}

          {podeGerenciarEquipe && (
            <a
              href="#funcionarios"
              className={pagina === "funcionarios" ? "ativo" : ""}
              onClick={(e) => {
                e.preventDefault();
                setPagina("funcionarios");
                setBusca("");
                setErro("");
                carregarFuncionarios();
              }}
            >
              <ShoppingBag size={19} />
              <span>Funcionários</span>
            </a>
          )}

          {podeGerenciarEquipe && (
            <a
              href="#movimentacoes"
              className={pagina === "movimentacoes" ? "ativo" : ""}
              onClick={(e) => {
                e.preventDefault();
                setPagina("movimentacoes");
                setBusca("");
                setErro("");
              }}
            >
              <History size={19} />
              <span>Movimentações</span>
            </a>
          )}
        </nav>

        <div className="sidebar-footer">
          <span>📚</span>
          <div>
            <strong>Cozy Book Store</strong>
            <small>Gestão inteligente</small>
          </div>
        </div>
      </aside>

      <main className="conteudo">
        <header className="topbar">
          <button
            className="menu-btn"
            type="button"
            onClick={() => setMenuAberto(!menuAberto)}
            aria-label="Abrir ou fechar menu"
          >
            <Menu size={22} />
          </button>

          <div className="perfil">
            <div className="perfil-info">
              <strong>{usuario.nome}</strong>
              <span>{cargoFormatado}</span>
            </div>

            <div
              className="area-menu-perfil"
              style={{ position: "relative" }}
            >
              <button
                type="button"
                className="avatar"
                style={{
                  overflow: "hidden",
                  padding: 0,
                  cursor: "pointer",
                  border: "none"
                }}
                onClick={() =>
                  setMenuPerfilAberto((aberto) => !aberto)
                }
                title="Abrir menu do perfil"
                aria-expanded={menuPerfilAberto}
                aria-label="Abrir menu do perfil"
              >
                {fotoPerfil || usuario.fotoPerfil ? (
                  <img
                    src={fotoPerfil || usuario.fotoPerfil}
                    alt={`Foto de perfil de ${usuario.nome}`}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: "50%"
                    }}
                  />
                ) : (
                  usuario.nome.charAt(0).toUpperCase()
                )}
              </button>

              {menuPerfilAberto && (
                <div
                  className="menu-perfil"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 10px)",
                    right: 0,
                    zIndex: 1000
                  }}
                >
                  <div className="menu-perfil-info">
                    <strong>{usuario.nome}</strong>
                    <span>{cargoFormatado}</span>
                  </div>

                  <div className="menu-perfil-divisor" />

                  <button
                    type="button"
                    onClick={abrirPaginaPerfil}
                  >
                    <UserCircle size={17} />
                    Meu Perfil
                  </button>

                  <button
                    type="button"
                    onClick={sair}
                  >
                    <LogOut size={17} />
                    Sair
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="menu-btn"
              onClick={sair}
              title="Sair da conta"
              aria-label="Sair da conta"
            >
              <LogOut size={19} />
            </button>
          </div>
        </header>

        <section className="pagina">
          <div className="titulo-pagina">
            <div>
              <span className="subtitulo">
                {pagina === "dashboard"
                  ? "VISÃO GERAL"
                  : pagina === "funcionarios"
                    ? "EQUIPE"
                    : pagina === "movimentacoes"
                      ? "HISTÓRICO DO ESTOQUE"
                      : pagina === "perfil"
                        ? "MINHA CONTA"
                        : "GERENCIAMENTO"}
              </span>

              <h1>{tituloPagina[pagina]}</h1>

              <p>
                {pagina === "dashboard"
                  ? "Acompanhe o desempenho da sua livraria."
                  : pagina === "livros"
                    ? "Consulte, cadastre e gerencie seus livros."
                    : pagina === "funcionarios"
                      ? "Consulte, cadastre e edite os funcionários da livraria."
                      : pagina === "movimentacoes"
                        ? "Consulte as entradas, saídas e ajustes realizados no estoque."
                        : pagina === "perfil"
                          ? "Visualize e atualize suas informações pessoais e de acesso."
                          : "Acompanhe os livros que precisam de reposição."}
              </p>
            </div>

            {pagina === "funcionarios" && podeGerenciarEquipe ? (
              <button
                type="button"
                className="botao-principal"
                onClick={abrirCadastroFuncionario}
              >
                <Plus size={18} /> Cadastrar funcionário
              </button>
            ) : pagina === "dashboard" ||
              pagina === "livros" ||
              pagina === "estoque" ? (
              <button
                type="button"
                className="botao-principal"
                onClick={abrirCadastro}
              >
                <Plus size={18} /> Novo livro
              </button>
            ) : null}
          </div>

          {erro && <p className="mensagem-erro">{erro}</p>}

          {/* PÁGINA MEU PERFIL */}
          {pagina === "perfil" && (
            <div className="secao-livros">
              <div className="secao-header">
                <div>
                  <h2>Informações da minha conta</h2>
                  <p>
                    Atualize seus dados de acesso e mantenha seu perfil em dia.
                  </p>
                </div>
              </div>

              {carregandoPerfil ? (
                <div className="estado-vazio">
                  <p>Carregando seu perfil...</p>
                </div>
              ) : (
                <>
                  <div
                    className="perfil-foto-area"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "24px",
                      flexWrap: "wrap",
                      marginBottom: "28px",
                      padding: "20px",
                      borderRadius: "14px",
                      background: "#F8F3EC"
                    }}
                  >
                    <div
                      style={{
                        width: "112px",
                        height: "112px",
                        minWidth: "112px",
                        borderRadius: "50%",
                        overflow: "hidden",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "#E7D8C8",
                        color: "#76533F"
                      }}
                    >
                      {previaFoto || fotoPerfil ? (
                        <img
                          src={previaFoto || fotoPerfil}
                          alt="Pré-visualização da foto de perfil"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover"
                          }}
                        />
                      ) : (
                        <UserCircle size={64} />
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: "220px" }}>
                      <h3 style={{ margin: "0 0 8px" }}>
                        Foto de perfil
                      </h3>

                      <p style={{ margin: "0 0 14px" }}>
                        Escolha uma imagem JPG, PNG ou WEBP de até 5 MB.
                      </p>

                      <label
                        className="botao-cancelar"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          cursor: "pointer",
                          marginBottom: "12px"
                        }}
                      >
                        <Camera size={17} />
                        Escolher imagem

                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const arquivo = e.target.files?.[0] || null;

                            if (!arquivo) return;

                            if (arquivo.size > 5 * 1024 * 1024) {
                              setErro("A imagem deve ter no máximo 5 MB.");
                              e.target.value = "";
                              return;
                            }

                            const formatos = [
                              "image/jpeg",
                              "image/png",
                              "image/webp"
                            ];

                            if (!formatos.includes(arquivo.type)) {
                              setErro(
                                "Formato inválido. Escolha JPG, PNG ou WEBP."
                              );
                              e.target.value = "";
                              return;
                            }

                            setErro("");
                            setFotoSelecionada(arquivo);
                          }}
                        />
                      </label>

                      {fotoSelecionada && (
                        <p style={{ margin: "0 0 12px", fontSize: "13px" }}>
                          Imagem selecionada: {fotoSelecionada.name}
                        </p>
                      )}

                    <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      flexWrap: "wrap",
                      alignItems: "center"
                    }}
                  >
                    <button
                      type="button"
                      className="botao-principal"
                      onClick={enviarFotoPerfil}
                      disabled={!fotoSelecionada || enviandoFoto || removendoFoto}
                    >
                      <Camera size={17} />
                      {enviandoFoto ? "Enviando foto..." : "Salvar foto"}
                    </button>

                    {fotoPerfil && (
                      <button
                        type="button"
                        className="botao-cancelar"
                        onClick={removerFotoPerfil}
                        disabled={enviandoFoto || removendoFoto}
                      >
                        <Trash2 size={17} />
                        {removendoFoto ? "Removendo..." : "Remover foto"}
                      </button>
                    )}
                  </div>
                  </div>
                  </div>

                  <form onSubmit={salvarPerfil}>
                    <div className="formulario-grid">
                      <label className="campo-completo">
                        Nome completo
                        <input
                          type="text"
                          required
                          value={formularioPerfil.nome}
                          onChange={(e) =>
                            setFormularioPerfil((anterior) => ({
                              ...anterior,
                              nome: e.target.value
                            }))
                          }
                          placeholder="Seu nome completo"
                        />
                      </label>

                      <label className="campo-completo">
                        Identificador
                        <input
                          type="text"
                          required
                          value={formularioPerfil.identificador}
                          onChange={(e) =>
                            setFormularioPerfil((anterior) => ({
                              ...anterior,
                              identificador: e.target.value
                            }))
                          }
                          placeholder="Seu usuário de acesso"
                          autoComplete="username"
                        />
                      </label>

                      <label className="campo-completo">
                        Nova senha

                        <div className="campo-senha">
                          <input
                            type={mostrarSenhaPerfil ? "text" : "password"}
                            value={formularioPerfil.senha}
                            onChange={(e) =>
                              setFormularioPerfil((anterior) => ({
                                ...anterior,
                                senha: e.target.value
                              }))
                            }
                            placeholder="Deixe vazio para manter a senha atual"
                            autoComplete="new-password"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setMostrarSenhaPerfil(!mostrarSenhaPerfil)
                            }
                            aria-label={
                              mostrarSenhaPerfil
                                ? "Ocultar senha"
                                : "Mostrar senha"
                            }
                            title={
                              mostrarSenhaPerfil
                                ? "Ocultar senha"
                                : "Mostrar senha"
                            }
                          >
                            {mostrarSenhaPerfil
                              ? <EyeOff size={19} />
                              : <Eye size={19} />}
                          </button>
                        </div>

                        <small>
                          Se quiser trocar a senha, informe uma nova com pelo
                          menos 8 caracteres.
                        </small>
                      </label>

                      <label className="campo-completo">
                        Cargo
                        <input
                          type="text"
                          value={cargoFormatado}
                          readOnly
                        />
                        <small>
                          O cargo é definido pela administração e não pode ser
                          alterado nesta página.
                        </small>
                      </label>
                    </div>

                    <div className="modal-acoes">
                      <button
                        type="submit"
                        className="botao-principal"
                        disabled={salvando}
                      >
                        <Save size={17} />
                        {salvando ? "Salvando..." : "Salvar alterações"}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          )}

          {/* PAINEL */}
          {pagina === "dashboard" && (
            <div className="cards">
              <div className="card">
                <div className="card-icone roxo">
                  <BookOpen />
                </div>
                <span className="card-label">Total de livros</span>
                <h2 className="card-valor">
                  {carregando ? "..." : totalLivros}
                </h2>
                <small className="card-descricao">Livros cadastrados</small>
              </div>

              <div className="card">
                <div className="card-icone verde">
                  <Package />
                </div>
                <span className="card-label">Unidades em estoque</span>
                <h2 className="card-valor">
                  {carregando ? "..." : totalUnidades}
                </h2>
                <small className="card-descricao">
                  Exemplares disponíveis
                </small>
              </div>

              <div className="card">
                <div className="card-icone amarelo">
                  <AlertTriangle />
                </div>
                <span className="card-label">Estoque baixo</span>
                <h2 className="card-valor">
                  {carregando ? "..." : estoqueBaixo}
                </h2>
                <small className="card-descricao">
                  Precisam de reposição
                </small>
              </div>

              <div className="card">
                <div className="card-icone azul">
                  <TrendingUp />
                </div>
                <span className="card-label">Valor em estoque</span>
                <h2 className="card-valor">
                  {carregando ? "..." : formatarMoeda(valorEstoque)}
                </h2>
                <small className="card-descricao">
                  Valor dos exemplares
                </small>
              </div>
            </div>
          )}

          {/* FUNCIONÁRIOS */}
          {pagina === "funcionarios" && podeGerenciarEquipe && (
            <div className="secao-livros">
              <div className="secao-header">
                <div>
                  <h2>Funcionários cadastrados</h2>
                  <p>Consulte e gerencie os usuários da sua equipe.</p>
                </div>

                <strong>{funcionarios.length} funcionário(s)</strong>
              </div>

              <div className="busca">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Buscar funcionário..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
              </div>

              {carregandoFuncionarios ? (
                <div className="estado-vazio">
                  <p>Carregando funcionários...</p>
                </div>
              ) : funcionariosFiltrados.length > 0 ? (
                <div className="lista-livros">
                  {funcionariosFiltrados.map((funcionario) => (
                    <div className="item-livro" key={funcionario.id}>
                      <div className="livro-info">
                        <strong>{funcionario.nome}</strong>
                        <span>{funcionario.identificador}</span>
                      </div>

                      <span className="livro-genero">
                        {funcionario.cargo === "gerente"
                          ? "Gerente"
                          : "Colaborador"}
                      </span>

                      <span className="livro-estoque">
                        {funcionario.ativo ? "Ativo" : "Inativo"}
                      </span>

                      <div className="acoes-livro">
                        <button
                          type="button"
                          onClick={() =>
                            abrirEdicaoFuncionario(funcionario)
                          }
                          aria-label={`Editar ${funcionario.nome}`}
                          title="Editar funcionário"
                        >
                          <Pencil size={17} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="estado-vazio">
                  <div className="livro-ilustracao">
                    <ShoppingBag size={35} />
                  </div>

                  <h3>
                    {busca
                      ? "Nenhum funcionário encontrado"
                      : "Nenhum funcionário cadastrado"}
                  </h3>

                  <p>
                    {busca
                      ? "Tente buscar por outro nome ou identificador."
                      : "Adicione funcionários para que eles apareçam nesta seção."}
                  </p>

                  {!busca && (
                    <button
                      type="button"
                      className="botao-principal"
                      onClick={abrirCadastroFuncionario}
                    >
                      <Plus size={18} /> Adicionar funcionário
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* MOVIMENTAÇÕES */}
          {pagina === "movimentacoes" && podeGerenciarEquipe && (
            <div className="secao-livros">
              <div className="secao-header">
                <div>
                  <h2>Histórico de movimentações</h2>
                  <p>
                    Veja quem alterou o estoque e quais foram as quantidades.
                  </p>
                </div>

                <strong>
                  {movimentacoesFiltradas.length} registro(s)
                </strong>
              </div>

              <div className="busca">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Buscar por livro, SKU ou funcionário..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
              </div>

              {carregandoMovimentacoes ? (
                <div className="estado-vazio">
                  <p>Carregando movimentações...</p>
                </div>
              ) : movimentacoesFiltradas.length > 0 ? (
                <div className="lista-livros">
                  {movimentacoesFiltradas.map((movimentacao, indice) => (
                    <div
                      className="item-livro"
                      key={`${movimentacao.livroId}-${movimentacao.data}-${indice}`}
                    >
                      <div className="livro-info">
                        <strong>{movimentacao.tituloLivro}</strong>
                        <span>
                          {movimentacao.autorLivro} · SKU: {movimentacao.sku}
                        </span>
                        <span>
                          Responsável: {movimentacao.nomeUsuario}
                        </span>
                      </div>

                      <span className="livro-genero">
                        {movimentacao.tipo === "entrada"
                          ? "Entrada"
                          : movimentacao.tipo === "saida"
                            ? "Saída"
                            : "Ajuste"}
                      </span>

                      <span className="livro-estoque">
                        {movimentacao.quantidadeAnterior} →{" "}
                        {movimentacao.quantidadeNova} un.
                      </span>

                      <span className="livro-preco">
                        {new Intl.DateTimeFormat("pt-BR", {
                          dateStyle: "short",
                          timeStyle: "short"
                        }).format(new Date(movimentacao.data))}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="estado-vazio">
                  <div className="livro-ilustracao">
                    <History size={35} />
                  </div>

                  <h3>
                    {busca
                      ? "Nenhuma movimentação encontrada"
                      : "Nenhuma movimentação registrada"}
                  </h3>

                  <p>
                    {busca
                      ? "Tente buscar por outro livro, SKU ou funcionário."
                      : "As alterações de estoque aparecerão aqui."}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* LIVROS E ESTOQUE */}
          {pagina !== "funcionarios" &&
            pagina !== "movimentacoes" &&
            pagina !== "perfil" && (
              <div className="secao-livros">
                <div className="secao-header">
                  <div>
                    <h2>
                      {pagina === "estoque"
                        ? "Livros com estoque baixo"
                        : pagina === "livros"
                          ? "Todos os livros"
                          : "Seus livros"}
                    </h2>

                    <p>
                      {pagina === "estoque"
                        ? "Livros com 5 unidades ou menos."
                        : "Gerencie os livros cadastrados na livraria."}
                    </p>
                  </div>

                  <div className="busca">
                    <Search size={18} />
                    <input
                      type="text"
                      placeholder="Buscar livro..."
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                    />
                  </div>
                </div>

                {carregando ? (
                  <div className="estado-vazio">
                    <p>Carregando livros...</p>
                  </div>
                ) : livrosFiltrados.length > 0 ? (
                  <div className="lista-livros">
                    {livrosFiltrados.map((livro) => (
                      <div className="item-livro" key={livro._id}>
                        <div className="livro-info">
                          <strong>{livro.title}</strong>
                          <span>{livro.author}</span>
                        </div>

                        <span className="livro-genero">
                          {livro.genero}
                        </span>

                        <span className="livro-estoque">
                          {livro.estoque === 0
                            ? "Esgotado"
                            : `${livro.estoque} unidades`}
                        </span>

                        <strong className="livro-preco">
                          {formatarMoeda(livro.preco)}
                        </strong>

                        <div className="acoes-livro">
                          {ehAdministrador && (
                            <button
                              type="button"
                              onClick={() => abrirEdicao(livro)}
                              aria-label={`Editar ${livro.title}`}
                              title="Editar dados do livro"
                            >
                              <Pencil size={17} />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              abrirAtualizacaoEstoque(livro)
                            }
                            aria-label={`Atualizar estoque de ${livro.title}`}
                            title="Atualizar estoque"
                          >
                            <Package size={17} />
                          </button>

                          {ehAdministrador && (
                            <button
                              type="button"
                              onClick={() => excluirLivro(livro)}
                              aria-label={`Excluir ${livro.title}`}
                              title="Excluir livro"
                            >
                              <Trash2 size={17} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="estado-vazio">
                    <div className="livro-ilustracao">
                      <ShoppingBag size={35} />
                    </div>

                    <h3>
                      {busca
                        ? "Nenhum livro encontrado"
                        : pagina === "estoque"
                          ? "Nenhum livro com estoque baixo"
                          : "Nenhum livro por aqui ainda"}
                    </h3>

                    <p>
                      {busca
                        ? "Tente pesquisar por outro título, autor ou SKU."
                        : pagina === "estoque"
                          ? "Todos os livros estão com estoque acima de 5 unidades."
                          : "Seus livros cadastrados aparecerão nesta seção."}
                    </p>

                    {pagina !== "estoque" && !busca && (
                      <button
                        type="button"
                        className="botao-principal"
                        onClick={abrirCadastro}
                      >
                        <Plus size={18} /> Cadastrar primeiro livro
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
        </section>
      </main>

      {/* MODAL DE LIVROS */}
      {modalAberto && (
        <div className="modal-fundo" onClick={fecharModal}>
          <div
            className="modal-livro"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="subtitulo">COZY BOOK STORE</span>

                <h2>
                  {tipoModal === "estoque"
                    ? "Atualizar estoque"
                    : tipoModal === "edicao"
                      ? "Editar livro"
                      : "Novo livro"}
                </h2>

                <p>
                  {tipoModal === "estoque"
                    ? "Informe a nova quantidade disponível."
                    : "Preencha as informações do livro."}
                </p>
              </div>

              <button
                type="button"
                className="modal-fechar"
                onClick={fecharModal}
                aria-label="Fechar formulário"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={salvarLivro}>
              {tipoModal === "estoque" ? (
                <div className="formulario-grid">
                  <label className="campo-completo">
                    Nova quantidade em estoque
                    <input
                      required
                      type="number"
                      min="0"
                      step="1"
                      value={quantidadeEstoque}
                      onChange={(e) =>
                        setQuantidadeEstoque(e.target.value)
                      }
                      placeholder="Informe a quantidade"
                    />
                  </label>
                </div>
              ) : (
                <div className="formulario-grid">
                  <label>
                    Título
                    <input
                      required
                      value={formulario.title}
                      onChange={(e) =>
                        atualizarCampo("title", e.target.value)
                      }
                      placeholder="Nome do livro"
                    />
                  </label>

                  <label>
                    Autor
                    <input
                      required
                      value={formulario.author}
                      onChange={(e) =>
                        atualizarCampo("author", e.target.value)
                      }
                      placeholder="Nome do autor"
                    />
                  </label>

                  <label>
                    Ano de publicação
                    <input
                      required
                      type="number"
                      min="0"
                      value={formulario.ano_pub}
                      onChange={(e) =>
                        atualizarCampo("ano_pub", e.target.value)
                      }
                    />
                  </label>

                  <label>
                    Classificação indicativa
                    <input
                      required
                      type="number"
                      min="0"
                      value={formulario.classificacao}
                      onChange={(e) =>
                        atualizarCampo("classificacao", e.target.value)
                      }
                    />
                  </label>

                  <label>
                    Número de páginas
                    <input
                      required
                      type="number"
                      min="1"
                      value={formulario.num_paginas}
                      onChange={(e) =>
                        atualizarCampo("num_paginas", e.target.value)
                      }
                    />
                  </label>

                  {tipoModal === "cadastro" && (
                    <label>
                      Quantidade em estoque
                      <input
                        required
                        type="number"
                        min="0"
                        value={formulario.estoque}
                        onChange={(e) =>
                          atualizarCampo("estoque", e.target.value)
                        }
                      />
                    </label>
                  )}

                  <label>
                    Gênero
                    <input
                      required
                      value={formulario.genero}
                      onChange={(e) =>
                        atualizarCampo("genero", e.target.value)
                      }
                      placeholder="Ex.: Romance"
                    />
                  </label>

                  <label>
                    Preço (R$)
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={formulario.preco}
                      onChange={(e) =>
                        atualizarCampo("preco", e.target.value)
                      }
                      placeholder="0,00"
                    />
                  </label>

                  <label className="campo-completo">
                    SKU
                    <input
                      required
                      value={formulario.sku}
                      onChange={(e) =>
                        atualizarCampo("sku", e.target.value)
                      }
                      placeholder="Ex.: LIV-0003"
                    />
                  </label>
                </div>
              )}

              {erro && <p className="mensagem-erro">{erro}</p>}

              <div className="modal-acoes">
                <button
                  type="button"
                  className="botao-cancelar"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="botao-principal"
                  disabled={salvando}
                >
                  <Save size={17} />

                  {salvando
                    ? "Salvando..."
                    : tipoModal === "estoque"
                      ? "Atualizar estoque"
                      : tipoModal === "edicao"
                        ? "Salvar alterações"
                        : "Cadastrar livro"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE FUNCIONÁRIOS */}
      {modalFuncionarioAberto && (
        <div
          className="modal-fundo"
          onClick={fecharModalFuncionario}
        >
          <div
            className="modal-livro"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="subtitulo">COZY BOOK STORE</span>

                <h2>
                  {funcionarioEditando
                    ? "Editar funcionário"
                    : "Adicionar funcionário"}
                </h2>

                <p>
                  {funcionarioEditando
                    ? "Atualize os dados de acesso do funcionário."
                    : "Preencha os dados para cadastrar um novo funcionário."}
                </p>
              </div>

              <button
                type="button"
                className="modal-fechar"
                onClick={fecharModalFuncionario}
                aria-label="Fechar formulário"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={salvarFuncionario}>
              <div className="formulario-grid">
                <label className="campo-completo">
                  Nome completo
                  <input
                    required
                    value={formularioFuncionario.nome}
                    onChange={(e) =>
                      setFormularioFuncionario((anterior) => ({
                        ...anterior,
                        nome: e.target.value
                      }))
                    }
                    placeholder="Nome do funcionário"
                  />
                </label>

                {/* IDENTIFICADOR COM SUGESTÕES AUTOMÁTICAS */}
                <div className="campo-completo">
                  <label htmlFor="identificador-funcionario">
                    Identificador
                  </label>

                  <input
                    id="identificador-funcionario"
                    required
                    value={formularioFuncionario.identificador}
                    onChange={(e) =>
                      setFormularioFuncionario((anterior) => ({
                        ...anterior,
                        identificador: e.target.value
                      }))
                    }
                    placeholder="Usuário de acesso"
                    autoComplete="username"
                  />

                  {!funcionarioEditando &&
                    formularioFuncionario.nome.trim() && (
                      <div className="sugestoes-usuario">
                        <small>Sugestões de usuário:</small>

                        {sugestoesIdentificador.length > 0 ? (
                          <div className="lista-sugestoes-usuario">
                            {sugestoesIdentificador.map((sugestao) => (
                              <button
                                key={sugestao}
                                type="button"
                                className="sugestao-usuario"
                                onClick={() =>
                                  setFormularioFuncionario((anterior) => ({
                                    ...anterior,
                                    identificador: sugestao
                                  }))
                                }
                              >
                                {sugestao}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <small>
                            Não há sugestões disponíveis. Você pode digitar
                            um usuário manualmente.
                          </small>
                        )}
                      </div>
                    )}
                </div>

                <label className="campo-completo">
                  {funcionarioEditando
                    ? "Nova senha"
                    : "Senha do funcionário"}

                  <div className="campo-senha">
                    <input
                      type={mostrarSenhaFuncionario ? "text" : "password"}
                      value={formularioFuncionario.senha}
                      onChange={(e) =>
                        setFormularioFuncionario((anterior) => ({
                          ...anterior,
                          senha: e.target.value
                        }))
                      }
                      placeholder={
                        funcionarioEditando
                          ? "Deixe vazio para manter a senha atual"
                          : "Crie uma senha com pelo menos 8 caracteres"
                      }
                      autoComplete="new-password"
                      required={!funcionarioEditando}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setMostrarSenhaFuncionario(
                          !mostrarSenhaFuncionario
                        )
                      }
                      aria-label={
                        mostrarSenhaFuncionario
                          ? "Ocultar senha"
                          : "Mostrar senha"
                      }
                      title={
                        mostrarSenhaFuncionario
                          ? "Ocultar senha"
                          : "Mostrar senha"
                      }
                    >
                      {mostrarSenhaFuncionario
                        ? <EyeOff size={19} />
                        : <Eye size={19} />}
                    </button>
                  </div>

                  {funcionarioEditando && (
                    <small>
                      Preencha somente se desejar alterar a senha.
                    </small>
                  )}
                </label>

                {funcionarioEditando && (
                  <label className="campo-completo">
                    Situação do funcionário

                    <select
                      value={
                        formularioFuncionario.ativo ? "ativo" : "inativo"
                      }
                      onChange={(e) =>
                        setFormularioFuncionario((anterior) => ({
                          ...anterior,
                          ativo: e.target.value === "ativo"
                        }))
                      }
                    >
                      <option value="ativo">Ativo</option>
                      <option value="inativo">Inativo</option>
                    </select>
                  </label>
                )}

                {ehAdministrador && (
                  <label className="campo-completo">
                    Cargo do usuário

                    <select
                      value={formularioFuncionario.cargo}
                      onChange={(e) =>
                        setFormularioFuncionario((anterior) => ({
                          ...anterior,
                          cargo: e.target.value as
                            | "gerente"
                            | "colaborador"
                        }))
                      }
                    >
                      <option value="colaborador">Colaborador</option>
                      <option value="gerente">Gerente</option>
                    </select>
                  </label>
                )}
              </div>

              {erro && <p className="mensagem-erro">{erro}</p>}

              <div className="modal-acoes">
                <button
                  type="button"
                  className="botao-cancelar"
                  onClick={fecharModalFuncionario}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="botao-principal"
                  disabled={salvando}
                >
                  <Save size={17} />

                  {salvando
                    ? "Salvando..."
                    : funcionarioEditando
                      ? "Salvar alterações"
                      : "Cadastrar funcionário"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
