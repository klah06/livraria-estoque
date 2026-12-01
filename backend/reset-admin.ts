
import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import readline from "node:readline";
import Usuario from "./src/models/usuario";

dotenv.config();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function perguntar(mensagem: string): Promise<string> {
    return new Promise((resolve) => {
        rl.question(mensagem, resolve);
    });
}

async function redefinirSenha() {
    try {
        const mongoUri = process.env.MONGO_URI?.trim();

        if (!mongoUri?.startsWith("mongodb://") &&
            !mongoUri?.startsWith("mongodb+srv://")) {
            throw new Error("MONGO_URI não configurada corretamente.");
        }

        await mongoose.connect(mongoUri);

        const administrador = await Usuario.findOne({
            identificador: "maria",
            cargo: "administrador",
            ativo: true
        });

        if (!administrador) {
            throw new Error("Administrador maria não encontrado ou inativo.");
        }

        const senha = await perguntar("Digite a nova senha: ");
        const confirmacao = await perguntar("Confirme a nova senha: ");

        if (senha.length < 8) {
            throw new Error("A senha precisa ter pelo menos 8 caracteres.");
        }

        if (senha !== confirmacao) {
            throw new Error("As senhas não são iguais.");
        }

        const senhaHash = await bcrypt.hash(senha, 12);

        await Usuario.updateOne(
            { _id: administrador._id },
            { $set: { senhaHash } }
        );

        console.log("Senha do administrador maria redefinida com sucesso!");

    } catch (erro) {
        console.error("Erro:", erro);
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
}

redefinirSenha();
