
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import Usuario, { IUsuario } from "../models/usuario";
import { Readable } from "stream";
import cloudinary from "../config/cloudinary";

// Cargos aceitos pelo sistema
type Cargo = "administrador" | "gerente" | "colaborador";

// Normaliza o identificador
const normalizarIdentificador = (identificador: string) =>
    identificador.trim().toLowerCase();

// Verifica se pode gerenciar colaboradores
const podeGerenciarColaboradores = (cargo?: string) =>
    cargo === "administrador" || cargo === "gerente";

// Cadastro de gerentes e colaboradores
export const cadastrarUsuario = async (req: Request, res: Response) => {
    try {
        const { nome, identificador, senha, cargo } = req.body ?? {};
        const cargoSolicitante = req.usuario?.cargo;

        if (!podeGerenciarColaboradores(cargoSolicitante)) {
            return res.status(403).json({
                mensagem: "Você não tem permissão para cadastrar usuários."
            });
        }

        if (!nome || !identificador || !senha || !cargo) {
            return res.status(400).json({
                mensagem: "Preencha todos os campos."
            });
        }

        if (!["gerente", "colaborador"].includes(cargo)) {
            return res.status(400).json({
                mensagem: "Cargo inválido."
            });
        }

        if (cargoSolicitante === "gerente" && cargo !== "colaborador") {
            return res.status(403).json({
                mensagem: "Gerentes só podem cadastrar colaboradores."
            });
        }

        if (String(senha).length < 8) {
            return res.status(400).json({
                mensagem: "A senha deve ter pelo menos 8 caracteres."
            });
        }

        const identificadorNormalizado = normalizarIdentificador(
            String(identificador)
        );

        if (!identificadorNormalizado) {
            return res.status(400).json({
                mensagem: "Informe um identificador válido."
            });
        }

        const usuarioExistente = await Usuario.findOne({
            identificador: identificadorNormalizado
        });

        if (usuarioExistente) {
            return res.status(409).json({
                mensagem: "Esse identificador já está cadastrado."
            });
        }

        const senhaHash = await bcrypt.hash(String(senha), 12);

        const novoUsuario = await Usuario.create({
            nome: String(nome).trim(),
            identificador: identificadorNormalizado,
            senhaHash,
            cargo: cargo as Cargo,
            ativo: true
        });

        return res.status(201).json({
            mensagem: "Usuário cadastrado com sucesso!",
            usuario: {
                id: novoUsuario._id.toString(),
                nome: novoUsuario.nome,
                identificador: novoUsuario.identificador,
                cargo: novoUsuario.cargo,
                ativo: novoUsuario.ativo
            }
        });

    } catch (erro) {
        console.error("Erro ao cadastrar usuário:", erro);

        return res.status(500).json({
            mensagem: "Erro ao cadastrar usuário."
        });
    }
};

// Cadastro de colaborador pela rota antiga /funcionario
export const cadastrarFuncionario = async (req: Request, res: Response) => {
    try {
        const { nome, identificador, senha } = req.body ?? {};
        const cargoSolicitante = req.usuario?.cargo;

        if (!podeGerenciarColaboradores(cargoSolicitante)) {
            return res.status(403).json({
                mensagem: "Acesso permitido apenas para gerentes e administradores."
            });
        }

        if (!nome || !identificador || !senha) {
            return res.status(400).json({
                mensagem: "Preencha todos os campos."
            });
        }

        if (String(senha).length < 8) {
            return res.status(400).json({
                mensagem: "A senha deve ter pelo menos 8 caracteres."
            });
        }

        const identificadorNormalizado = normalizarIdentificador(
            String(identificador)
        );

        if (!identificadorNormalizado) {
            return res.status(400).json({
                mensagem: "Informe um identificador válido."
            });
        }

        const usuarioExistente = await Usuario.findOne({
            identificador: identificadorNormalizado
        });

        if (usuarioExistente) {
            return res.status(409).json({
                mensagem: "Esse identificador já está cadastrado."
            });
        }

        const senhaHash = await bcrypt.hash(String(senha), 12);

        const novoColaborador = await Usuario.create({
            nome: String(nome).trim(),
            identificador: identificadorNormalizado,
            senhaHash,
            cargo: "colaborador",
            ativo: true
        });

        return res.status(201).json({
            mensagem: "Conta de colaborador criada com sucesso!",
            usuario: {
                id: novoColaborador._id.toString(),
                nome: novoColaborador.nome,
                identificador: novoColaborador.identificador,
                cargo: novoColaborador.cargo,
                ativo: novoColaborador.ativo
            }
        });

    } catch (erro) {
        console.error("Erro ao cadastrar colaborador:", erro);

        return res.status(500).json({
            mensagem: "Erro ao cadastrar colaborador."
        });
    }
};

// Criação do primeiro administrador
export const criarPrimeiroAdministrador = async (
    req: Request,
    res: Response
) => {
    try {
        const administradorExistente = await Usuario.findOne({
            cargo: "administrador"
        });

        if (administradorExistente) {
            return res.status(403).json({
                mensagem: "Já existe um administrador cadastrado."
            });
        }

        const { nome, identificador, senha } = req.body ?? {};

        if (!nome || !identificador || !senha) {
            return res.status(400).json({
                mensagem: "Preencha todos os campos."
            });
        }

        if (String(senha).length < 8) {
            return res.status(400).json({
                mensagem: "A senha deve ter pelo menos 8 caracteres."
            });
        }

        const identificadorNormalizado = normalizarIdentificador(
            String(identificador)
        );

        const usuarioExistente = await Usuario.findOne({
            identificador: identificadorNormalizado
        });

        if (usuarioExistente) {
            return res.status(409).json({
                mensagem: "Esse identificador já está cadastrado."
            });
        }

        const senhaHash = await bcrypt.hash(String(senha), 12);

        const novoAdministrador = await Usuario.create({
            nome: String(nome).trim(),
            identificador: identificadorNormalizado,
            senhaHash,
            cargo: "administrador",
            ativo: true
        });

        return res.status(201).json({
            mensagem: "Administrador criado com sucesso!",
            usuario: {
                id: novoAdministrador._id.toString(),
                nome: novoAdministrador.nome,
                identificador: novoAdministrador.identificador,
                cargo: novoAdministrador.cargo
            }
        });

    } catch (erro) {
        console.error("Erro ao criar administrador:", erro);

        return res.status(500).json({
            mensagem: "Erro ao criar administrador."
        });
    }
};

// Lista usuários conforme a permissão do solicitante
export const listarFuncionarios = async (req: Request, res: Response) => {
    try {
        const cargoSolicitante = req.usuario?.cargo;

        if (!podeGerenciarColaboradores(cargoSolicitante)) {
            return res.status(403).json({
                mensagem: "Você não tem permissão para listar usuários."
            });
        }

        const usuarios = await Usuario.find()
            .select("-senhaHash")
            .exec() as unknown as IUsuario[];

            console.log("USUÁRIOS ENCONTRADOS:", usuarios.length);

            console.log(
                "CARGOS ENCONTRADOS:",
                usuarios.map((usuario) => ({
                    nome: usuario.nome,
                    cargo: usuario.cargo
                }))
            );

        const funcionariosFiltrados = usuarios.filter((usuario) => {
            if (cargoSolicitante === "administrador") {
                return ["gerente", "colaborador", "funcionario"].includes(
                    usuario.cargo
                );
            }

            return ["colaborador", "funcionario"].includes(usuario.cargo);
        });

        return res.status(200).json({
            funcionarios: funcionariosFiltrados.map((usuario) => ({
                id: usuario._id.toString(),
                nome: usuario.nome,
                identificador: usuario.identificador,
                cargo: usuario.cargo === "funcionario"
                ? "colaborador"
                : usuario.cargo,
                ativo: usuario.ativo,
                fotoPerfil: usuario.fotoPerfil || ""
            }))
        });

    } catch (erro) {
        console.error("Erro ao listar usuários:", erro);

        return res.status(500).json({
            mensagem: "Erro ao carregar usuários."
        });
    }
};

// Edita gerentes e colaboradores respeitando a hierarquia
export const editarFuncionario = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { nome, identificador, senha, ativo, cargo } = req.body ?? {};
        const cargoSolicitante = req.usuario?.cargo;

        if (!podeGerenciarColaboradores(cargoSolicitante)) {
            return res.status(403).json({
                mensagem: "Você não tem permissão para editar usuários."
            });
        }

        const usuario = await Usuario.findById(id);

        if (
            !usuario ||
            !["gerente", "colaborador", "funcionario"].includes(usuario.cargo)
        ) {
            return res.status(404).json({
                mensagem: "Usuário não encontrado."
            });
        }

        // Gerentes só podem editar colaboradores
        if (
            cargoSolicitante === "gerente" &&
            !["colaborador", "funcionario"].includes(usuario.cargo)
        ) {
            return res.status(403).json({
                mensagem: "Gerentes só podem editar colaboradores."
            });
        }

        if (nome !== undefined) {
            if (!String(nome).trim()) {
                return res.status(400).json({
                    mensagem: "O nome não pode ficar vazio."
                });
            }

            usuario.nome = String(nome).trim();
        }

        if (identificador !== undefined) {
            const identificadorNormalizado = normalizarIdentificador(
                String(identificador)
            );

            if (!identificadorNormalizado) {
                return res.status(400).json({
                    mensagem: "O identificador não pode ficar vazio."
                });
            }

            const identificadorExistente = await Usuario.findOne({
                identificador: identificadorNormalizado,
                _id: { $ne: usuario._id }
            });

            if (identificadorExistente) {
                return res.status(409).json({
                    mensagem: "Esse identificador já está cadastrado."
                });
            }

            usuario.identificador = identificadorNormalizado;
        }

        if (senha !== undefined && String(senha).trim() !== "") {
            if (String(senha).length < 8) {
                return res.status(400).json({
                    mensagem: "A senha deve ter pelo menos 8 caracteres."
                });
            }

            usuario.senhaHash = await bcrypt.hash(String(senha), 12);
        }

        if (ativo !== undefined) {
            if (typeof ativo !== "boolean") {
                return res.status(400).json({
                    mensagem: "O campo ativo deve ser verdadeiro ou falso."
                });
            }

            usuario.ativo = ativo;
        }

        if (cargo !== undefined) {
            if (!["gerente", "colaborador"].includes(cargo)) {
                return res.status(400).json({
                    mensagem: "Cargo inválido."
                });
            }

            if (cargoSolicitante === "gerente" && cargo !== "colaborador") {
                return res.status(403).json({
                    mensagem: "Gerentes só podem manter usuários como colaboradores."
                });
            }

            usuario.cargo = cargo as Cargo;
        } else if (usuario.cargo === "funcionario") {
            usuario.cargo = "colaborador";
        }

        await usuario.save();

        return res.status(200).json({
            mensagem: "Usuário atualizado com sucesso!",
            funcionario: {
                id: usuario._id.toString(),
                nome: usuario.nome,
                identificador: usuario.identificador,
                cargo: usuario.cargo,
                ativo: usuario.ativo
            }
        });

    } catch (erro) {
        console.error("Erro ao editar usuário:", erro);

        return res.status(500).json({
            mensagem: "Erro ao atualizar usuário."
        });
    }
};


// Busca os dados do próprio perfil
export const buscarMeuPerfil = async (req: Request, res: Response) => {
    try {
        const usuario = await Usuario.findById(req.usuario?.id)
            .select("-senhaHash");

        if (!usuario) {
            return res.status(404).json({
                mensagem: "Usuário não encontrado."
            });
        }

        return res.status(200).json({
            usuario: {
                id: usuario._id.toString(),
                nome: usuario.nome,
                identificador: usuario.identificador,
                cargo: usuario.cargo === "funcionario"
                    ? "colaborador"
                    : usuario.cargo,
                ativo: usuario.ativo
            }
        });

    } catch (erro) {
        console.error("Erro ao buscar perfil:", erro);

        return res.status(500).json({
            mensagem: "Erro ao carregar perfil."
        });
    }
};

// Atualiza somente os dados do próprio perfil
export const atualizarMeuPerfil = async (req: Request, res: Response) => {
    try {
        const { nome, identificador, senha } = req.body ?? {};

        const usuario = await Usuario.findById(req.usuario?.id);

        if (!usuario) {
            return res.status(404).json({
                mensagem: "Usuário não encontrado."
            });
        }

        if (nome !== undefined) {
            if (!String(nome).trim()) {
                return res.status(400).json({
                    mensagem: "O nome não pode ficar vazio."
                });
            }

            usuario.nome = String(nome).trim();
        }

        if (identificador !== undefined) {
            const identificadorNormalizado = normalizarIdentificador(
                String(identificador)
            );

            if (!identificadorNormalizado) {
                return res.status(400).json({
                    mensagem: "O identificador não pode ficar vazio."
                });
            }

            const identificadorExistente = await Usuario.findOne({
                identificador: identificadorNormalizado,
                _id: { $ne: usuario._id }
            });

            if (identificadorExistente) {
                return res.status(409).json({
                    mensagem: "Esse identificador já está cadastrado."
                });
            }

            usuario.identificador = identificadorNormalizado;
        }

        if (senha !== undefined && String(senha) !== "") {
            if (String(senha).length < 8) {
                return res.status(400).json({
                    mensagem: "A senha deve ter pelo menos 8 caracteres."
                });
            }

            usuario.senhaHash = await bcrypt.hash(String(senha), 12);
        }

        await usuario.save();

        return res.status(200).json({
            mensagem: "Perfil atualizado com sucesso!",
            usuario: {
                id: usuario._id.toString(),
                nome: usuario.nome,
                identificador: usuario.identificador,
                cargo: usuario.cargo === "funcionario"
                    ? "colaborador"
                    : usuario.cargo,
                ativo: usuario.ativo
            }
        });

    } catch (erro) {
        console.error("Erro ao atualizar perfil:", erro);

        return res.status(500).json({
            mensagem: "Erro ao atualizar perfil."
        });
    }
};
// Envia a foto de perfil do usuário autenticado para o Cloudinary
export const atualizarFotoPerfil = async (
    req: Request,
    res: Response
) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                mensagem: "Selecione uma imagem para enviar."
            });
        }

        const usuario = await Usuario.findById(req.usuario?.id);

        if (!usuario) {
            return res.status(404).json({
                mensagem: "Usuário não encontrado."
            });
        }

        const resultado = await new Promise<{
            secure_url: string;
            public_id: string;
        }>((resolve, reject) => {
            const upload = cloudinary.uploader.upload_stream(
                {
                    folder: "cozy-book-store/perfis",
                    resource_type: "image"
                },
                (erro, resultado) => {
                    if (erro || !resultado) {
                        reject(erro || new Error("Falha no envio da imagem."));
                        return;
                    }

                    resolve({
                        secure_url: resultado.secure_url,
                        public_id: resultado.public_id
                    });
                }
            );

            Readable.from(req.file!.buffer).pipe(upload);
        });

        const fotoAntiga = usuario.fotoPerfilPublicId;

        usuario.fotoPerfil = resultado.secure_url;
        usuario.fotoPerfilPublicId = resultado.public_id;

        await usuario.save();

        // Remove a foto anterior depois de salvar a nova
        if (fotoAntiga) {
            try {
                await cloudinary.uploader.destroy(fotoAntiga);
            } catch (erro) {
                console.error("Erro ao remover foto antiga:", erro);
            }
        }

        return res.status(200).json({
            mensagem: "Foto de perfil atualizada com sucesso!",
            usuario: {
                id: usuario._id.toString(),
                nome: usuario.nome,
                identificador: usuario.identificador,
                cargo: usuario.cargo === "funcionario"
                    ? "colaborador"
                    : usuario.cargo,
                ativo: usuario.ativo,
                fotoPerfil: usuario.fotoPerfil
            }
        });

    } catch (erro) {
        console.error("Erro ao atualizar foto de perfil:", erro);

        return res.status(500).json({
            mensagem: "Erro ao enviar a foto de perfil."
        });
    }
};

// Remove a foto de perfil do usuário autenticado
export const removerFotoPerfil = async (
    req: Request,
    res: Response
) => {
    try {
        const usuario = await Usuario.findById(req.usuario?.id);

        if (!usuario) {
            return res.status(404).json({
                mensagem: "Usuário não encontrado."
            });
        }

        const fotoAntiga = usuario.fotoPerfilPublicId;

        usuario.fotoPerfil = "";
        usuario.fotoPerfilPublicId = "";

        await usuario.save();

        if (fotoAntiga) {
            try {
                await cloudinary.uploader.destroy(fotoAntiga, {
                    resource_type: "image"
                });
            } catch (erro) {
                console.error("Erro ao remover foto do Cloudinary:", erro);
            }
        }

        return res.status(200).json({
            mensagem: "Foto de perfil removida com sucesso!",
            usuario: {
                id: usuario._id.toString(),
                nome: usuario.nome,
                identificador: usuario.identificador,
                fotoPerfil: ""
            }
        });

    } catch (erro) {
        console.error("Erro ao remover foto de perfil:", erro);

        return res.status(500).json({
            mensagem: "Erro ao remover a foto de perfil."
        });
    }
};
