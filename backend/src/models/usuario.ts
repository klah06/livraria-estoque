
import mongoose, { Schema, Document } from "mongoose";
import uploadFotoPerfil from "../config/uploadFotoPerfil";

export type CargoUsuario =
    | "administrador"
    | "gerente"
    | "colaborador"
    | "funcionario";

export interface IUsuario extends Document {
    nome: string;
    identificador: string;
    senhaHash: string;
    cargo: CargoUsuario;
    ativo: boolean;
    fotoPerfil: string;
    fotoPerfilPublicId: string;
}

const UsuarioSchema = new Schema<IUsuario>(
    {
        nome: {
            type: String,
            required: true,
            trim: true
        },

        identificador: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },

        senhaHash: {
            type: String,
            required: true
        },

        cargo: {
            type: String,
            enum: ["administrador", "gerente", "colaborador"],
            default: "colaborador",
            required: true
        },

        ativo: {
            type: Boolean,
            default: true
        },

        fotoPerfil: {
            type: String,
            default: ""
        },

        fotoPerfilPublicId: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

const Usuario = mongoose.model<IUsuario>("Usuario", UsuarioSchema);

export default Usuario;
