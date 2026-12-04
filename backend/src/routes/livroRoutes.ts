
import { Router } from "express";

import {
    listarLivros,
    buscarLivro,
    cadastrarLivro,
    atualizarLivro,
    excluirLivro
} from "../controllers/livroController";

import {
    atualizarEstoque,
    listarMovimentacoes
} from "../controllers/estoqueController";

import {
    autenticar,
    exigirAdministrador,
    exigirGerenteOuAdministrador
} from "../authMiddleware";

const router = Router();

// Todas as rotas exigem autenticação
router.use(autenticar);

// Movimentações: somente administrador e gerente
router.get(
    "/movimentacoes",
    exigirGerenteOuAdministrador,
    listarMovimentacoes
);

// Consulta de livros: todos os usuários autenticados
router.get("/", listarLivros);
router.get("/:id", buscarLivro);

// Cadastro de livros
router.post("/", cadastrarLivro);

// Atualização do estoque
router.patch("/:id/estoque", atualizarEstoque);

// Edição completa: somente administrador
router.put("/:id", exigirAdministrador, atualizarLivro);

// Exclusão: somente administrador
router.delete("/:id", exigirAdministrador, excluirLivro);

export default router;
