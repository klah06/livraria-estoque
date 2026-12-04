
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Usuario from "../models/usuario";

export const realizarLogin = async (req: Request, res: Response) => {
    try {
        const corpo = req.body ?? {};
        const { identificador, senha } = corpo;

        if (!identificador || !senha) {
            return res.status(400).json({
                mensagem: "Informe o identificador e a senha."
            });
        }

        const usuario = await Usuario.findOne({
            identificador: String(identificador).trim().toLowerCase()
        });

        if (!usuario || !usuario.ativo) {
            return res.status(401).json({
                mensagem: "Identificador ou senha inválidos."
            });
        }

        const senhaCorreta = await bcrypt.compare(
            String(senha),
            usuario.senhaHash
        );

        if (!senhaCorreta) {
            return res.status(401).json({
                mensagem: "Identificador ou senha inválidos."
            });
        }

        const segredo = process.env.JWT_SECRET;

        if (!segredo) {
            return res.status(500).json({
                mensagem: "Configuração de autenticação indisponível."
            });
        }

        const cargosValidos = [
            "administrador",
            "gerente",
            "colaborador"
        ];

        if (!cargosValidos.includes(usuario.cargo)) {
            return res.status(403).json({
                mensagem: "Cargo do usuário não reconhecido. Entre em contato com o administrador."
            });
        }

        const token = jwt.sign(
            {
                id: usuario._id.toString(),
                cargo: usuario.cargo
            },
            segredo,
            {
                expiresIn: "8h"
            }
        );

        return res.status(200).json({
            mensagem: "Login realizado com sucesso!",
            token,
            usuario: {
            id: usuario._id.toString(),
            nome: usuario.nome,
            identificador: usuario.identificador,
            cargo: usuario.cargo,
            fotoPerfil: usuario.fotoPerfil || ""
}
        });

    } catch (erro) {
        console.error("Erro ao realizar login:", erro);

        return res.status(500).json({
            mensagem: "Erro interno ao realizar login."
        });
    }
};
