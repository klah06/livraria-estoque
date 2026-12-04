
import { Router, Request, Response, NextFunction } from "express";

import {
    cadastrarUsuario,
    cadastrarFuncionario,
    criarPrimeiroAdministrador,
    listarFuncionarios,
    editarFuncionario,
    buscarMeuPerfil,
    atualizarMeuPerfil,
    atualizarFotoPerfil,
    removerFotoPerfil
} from "../controllers/usuarioController";

import {
    autenticar,
    exigirGerenteOuAdministrador
} from "../authMiddleware";

import uploadFotoPerfil from "../config/uploadFotoPerfil";

const router = Router();

// Rotas do próprio perfil
router.get("/perfil", autenticar, buscarMeuPerfil);
router.put("/perfil", autenticar, atualizarMeuPerfil);

router.put(
    "/perfil/foto",
    autenticar,
    uploadFotoPerfil.single("foto"),
    atualizarFotoPerfil
);

router.delete(
    "/perfil/foto",
    autenticar,
    removerFotoPerfil
);

const protegerCriacaoInicial = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const chaveConfiguracao = process.env.ADMIN_SETUP_KEY;
    const chaveEnviada = req.header("x-admin-setup-key");

    if (!chaveConfiguracao || chaveEnviada !== chaveConfiguracao) {
        return res.status(403).json({
            mensagem: "Autorização para configuração inicial inválida."
        });
    }

    next();
};

// Criação do primeiro administrador
router.post(
    "/primeiro-administrador",
    protegerCriacaoInicial,
    criarPrimeiroAdministrador
);

// Cadastro de colaboradores
router.post(
    "/funcionario",
    autenticar,
    exigirGerenteOuAdministrador,
    cadastrarFuncionario
);

// Listagem de colaboradores
router.get(
    "/funcionarios",
    autenticar,
    exigirGerenteOuAdministrador,
    listarFuncionarios
);

// Edição de colaboradores
router.put(
    "/funcionarios/:id",
    autenticar,
    exigirGerenteOuAdministrador,
    editarFuncionario
);

// Cadastro de gerentes e colaboradores
router.post(
    "/",
    autenticar,
    exigirGerenteOuAdministrador,
    cadastrarUsuario
);

export default router;
