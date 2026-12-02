
import { Request, Response } from "express";
import Livro from "../models/livro";
import Usuario from "../models/usuario";

export const atualizarEstoque = async (req: Request, res: Response) => {
    try {
        // Protege o controller caso o corpo não seja enviado
        const corpo = req.body ?? {};
        const { quantidade } = corpo;

        // Valida a quantidade recebida
        if (
            typeof quantidade !== "number" ||
            !Number.isInteger(quantidade) ||
            quantidade < 0
        ) {
            return res.status(400).json({
                mensagem: "Informe uma quantidade inteira igual ou maior que zero."
            });
        }

        // Identifica o usuário autenticado
        const usuarioId = req.usuario?.id;

        if (!usuarioId) {
            return res.status(401).json({
                mensagem: "Usuário não autenticado."
            });
        }

        const usuario = await Usuario.findById(usuarioId);

        if (!usuario || !usuario.ativo) {
            return res.status(401).json({
                mensagem: "Usuário não encontrado ou inativo."
            });
        }

        // Busca o livro
        const livro = await Livro.findById(req.params.id);

        if (!livro) {
            return res.status(404).json({
                mensagem: "Livro não encontrado."
            });
        }

        const quantidadeAnterior = livro.estoque;
        const quantidadeNova = quantidade;

        // Identifica o tipo de movimentação
        let tipo: "entrada" | "saida" | "ajuste";

        if (quantidadeNova > quantidadeAnterior) {
            tipo = "entrada";
        } else if (quantidadeNova < quantidadeAnterior) {
            tipo = "saida";
        } else {
            tipo = "ajuste";
        }

        // Atualiza o estoque
        livro.estoque = quantidadeNova;

        // Registra quem realizou a movimentação
        livro.historicoEstoque.push({
            usuarioId: usuario._id.toString(),
            nomeUsuario: usuario.nome,
            tipo,
            quantidadeAnterior,
            quantidadeNova,
            data: new Date()
        });

        await livro.save();

        return res.status(200).json({
            mensagem: "Estoque atualizado com sucesso!",
            livro
        });

    } catch (erro) {
        console.error("Erro ao atualizar estoque:", erro);

        return res.status(500).json({
            mensagem: "Erro interno ao atualizar estoque."
        });
    }
};


export const listarMovimentacoes = async (req: Request, res: Response) => {
    try {
        const livros = await Livro.find()
            .select("title author sku estoque historicoEstoque")
            .lean();

        const movimentacoes = livros.flatMap((livro) =>
            (livro.historicoEstoque || []).map((movimentacao) => ({
                ...movimentacao,
                livroId: livro._id,
                tituloLivro: livro.title,
                autorLivro: livro.author,
                sku: livro.sku
            }))
        );

        movimentacoes.sort(
            (a, b) =>
                new Date(b.data).getTime() - new Date(a.data).getTime()
        );

        return res.status(200).json(movimentacoes);

    } catch (erro) {
        console.error("Erro ao listar movimentações:", erro);

        return res.status(500).json({
            mensagem: "Erro ao consultar movimentações."
        });
    }
};
