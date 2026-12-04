
import multer from "multer";

const uploadFotoPerfil = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (_req, file, callback) => {
        const tiposPermitidos = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (tiposPermitidos.includes(file.mimetype)) {
            callback(null, true);
        } else {
            callback(
                new Error("Formato inválido. Use JPG, PNG ou WEBP.")
            );
        }
    }
});

export default uploadFotoPerfil;
