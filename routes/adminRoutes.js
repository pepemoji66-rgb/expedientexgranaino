const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

module.exports = (db) => {

  // --- CONFIGURACIÓN DE ALMACENAMIENTO HÍBRIDO ---
  const storageLocal = multer.diskStorage({
    destination: (req, file, cb) => {
      let folder = 'uploads/';
      if (file.mimetype.includes('video')) folder += 'videos/';
      else if (file.mimetype.includes('audio')) folder += 'audios/';
      else if (file.mimetype.includes('image')) folder += 'imagenes/';
      else folder += 'archivos/';
      if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });
      cb(null, folder);
    },
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${file.originalname}`);
    }
  });

  const storageCloud = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => ({
        folder: 'admin_uploads',
        resource_type: file.mimetype.includes('audio') ? 'video' : 'auto',
        public_id: `${Date.now()}-${file.originalname.split('.')[0]}`,
        format: file.mimetype.includes('audio') ? 'mp3' : undefined
    })
  });

  const upload = multer({ 
    storage: (process.env.CLOUDINARY_API_KEY) ? storageCloud : storageLocal,
    limits: { fileSize: 100 * 1024 * 1024 }
  });

  const cleanFloat = (val) => {
    if (val === undefined || val === null || val === '') return 0;
    const cleanStr = String(val).replace(',', '.');
    const parsed = parseFloat(cleanStr);
    return isNaN(parsed) ? 0 : parsed;
  };

  // --- RUTA DE SUBIDA MÚLTIPLE DE EVIDENCIAS / FOTOS (DESDE EL PC) ---
  router.post('/upload-evidencias', (req, res, next) => {
    upload.array('evidencias', 15)(req, res, function (err) {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: `⚠️ Límite de archivos excedido: ${err.message}` });
      } else if (err) {
        return res.status(500).json({ error: `⚠️ Error al subir imágenes: ${err.message}` });
      }
      next();
    });
  }, (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ error: 'No se ha seleccionado ningún archivo de imagen.' });
      }
      const urls = req.files.map(f => f.path || f.filename);
      res.json({
        mensaje: `${urls.length} imágenes subidas correctamente al búnker.`,
        urls: urls
      });
    } catch (err) {
      console.error("Error al procesar subida de evidencias:", err);
      res.status(500).json({ error: "Fallo en el procesamiento de imágenes." });
    }
  });

  // --- RUTA DE CARGA PARA EL ADMIN ---
  router.post('/admin/upload', (req, res, next) => {
    upload.single('archivo')(req, res, function (err) {
      if (err instanceof multer.MulterError) {
        return res.status(400).send({ message: `⚠️ Límite excedido o error de archivo: ${err.message}` });
      } else if (err) {
        return res.status(500).send({ message: `⚠️ Error de Cloudinary/Servidor: El archivo es demasiado pesado o el formato no es válido.` });
      }
      next();
    });
  }, async (req, res) => {
    const { tipo, titulo, contenido, url_externa } = req.body;
    const latitud = cleanFloat(req.body.latitud);
    const longitud = cleanFloat(req.body.longitud);
    
    if (!req.file && tipo !== 'expedientes' && tipo !== 'casos_abiertos' && tipo !== 'misterios_historicos' && !url_externa) {
      return res.status(400).send({ message: '⚠️ No se ha recibido ningún archivo ni URL.' });
    }

    // Usamos path (URL completa de Cloudinary) o filename (nombre local) o url externa
    let nombreArchivo = req.file ? (req.file.path || req.file.filename) : (url_externa || null);

    // PARCHE CLOUDINARY: para audios, si la URL no tiene extensión, añadirla
    // Cloudinary devuelve URLs sin .mp3 para archivos de audio, el browser no puede reproducirlos
    if (req.file && nombreArchivo && nombreArchivo.includes('cloudinary.com') && tipo === 'audios') {
        const ext = path.extname(req.file.originalname).toLowerCase() || '.mp3';
        if (!nombreArchivo.includes('.mp3') && !nombreArchivo.includes('.wav') && !nombreArchivo.includes('.ogg')) {
            nombreArchivo = nombreArchivo + ext;
        }
    }

    // Mapeo inteligente de columnas según tu DB de Aiven
    let sql = "";
    let params = [];

    if (tipo === 'videos') {
      const { contenido, capturas } = req.body;
      sql = "INSERT INTO videos (titulo, url, estado, latitud, longitud, descripcion, capturas, fecha) VALUES (?, ?, 'aprobado', ?, ?, ?, ?, NOW())";
      params = [titulo, nombreArchivo, latitud || 0, longitud || 0, contenido || '', capturas || ''];
    } else if (tipo === 'audios') {
      const { imagen_url } = req.body;
      sql = "INSERT INTO audios (titulo, ruta, aprobado, fecha_subida, imagen_url) VALUES (?, ?, 1, NOW(), ?)";
      params = [titulo, nombreArchivo, imagen_url || null];
    } else if (tipo === 'noticias') {
      const { contenido, ubicacion, nivel_alerta, capturas } = req.body;
      const fuente_url = req.body.fuente_url || req.body.url_externa || null;
      const esPropioAuto = (contenido || '').trim().length >= 3300 ? 1 : 0;
      sql = "INSERT INTO noticias (titulo, cuerpo, imagen_url, estado, fecha, fuente_url, latitud, longitud, ubicacion, nivel_alerta, youtube_url, capturas, imagen_posicion, contenido_propio) VALUES (?, ?, ?, 'aprobado', NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?)";
      params = [titulo, contenido || '', nombreArchivo, fuente_url || '', latitud || 0, longitud || 0, ubicacion || '', nivel_alerta || 'Bajo', req.body.youtube_url || null, capturas || null, req.body.imagen_posicion || 'center center', esPropioAuto];
    } else if (tipo === 'imagenes') {
      const es_atarfe = req.body.es_atarfe || 0;
      sql = "INSERT INTO imagenes (titulo, url_imagen, estado, es_atarfe, fecha) VALUES (?, ?, 'publica', ?, NOW())";
      params = [titulo, nombreArchivo, es_atarfe];
    } else if (tipo === 'lugares') {
      sql = "INSERT INTO lugares (nombre, descripcion, imagen_url, latitud, longitud, estado, fecha) VALUES (?, ?, ?, ?, ?, 'aprobado', NOW())";
      params = [titulo, 'Registro desde Panel de Mando', nombreArchivo, latitud || 0, longitud || 0];
    } else if (tipo === 'expedientes') {
      const tipo_relato = req.body.tipo_relato || 'jefe';
      const fuente_url = req.body.url_externa || null;
      const capturas = req.body.capturas || null;
      const esPropioAuto = (contenido || '').trim().length >= 3300 ? 1 : 0;
      sql = "INSERT INTO expedientes (titulo, contenido, usuario_nombre, estado, tipo, imagen_url, latitud, longitud, fecha, fuente_url, youtube_url, capturas, imagen_posicion, contenido_propio) VALUES (?, ?, ?, 'aprobado', ?, ?, ?, ?, NOW(), ?, ?, ?, ?, ?)";
      params = [titulo, contenido, (tipo_relato === 'jefe' ? 'ADMINISTRADOR' : 'AGENTE'), tipo_relato, req.file ? nombreArchivo : null, latitud || 0, longitud || 0, fuente_url, req.body.youtube_url || null, capturas, req.body.imagen_posicion || 'center center', esPropioAuto];
    } else if (tipo === 'casos_abiertos') {
      const titulo_en = req.body.titulo_en || null;
      const contenido_en = req.body.contenido_en || null;
      const fuente_url = req.body.url_externa || null;
      const capturas = req.body.capturas || null;
      const esPropioAuto = (contenido || '').trim().length >= 3300 ? 1 : 0;
      sql = "INSERT INTO casos_abiertos (titulo, contenido, titulo_en, contenido_en, imagen_url, latitud, longitud, estado, fecha, fuente_url, youtube_url, capturas, imagen_posicion, contenido_propio) VALUES (?, ?, ?, ?, ?, ?, ?, 'aprobado', NOW(), ?, ?, ?, ?, ?)";
      params = [titulo, contenido || '', titulo_en, contenido_en, req.file ? nombreArchivo : null, latitud || 0, longitud || 0, fuente_url, req.body.youtube_url || null, capturas, req.body.imagen_posicion || 'center center', esPropioAuto];
    } else if (tipo === 'misterios_historicos') {
      const titulo_en = req.body.titulo_en || null;
      const contenido_en = req.body.contenido_en || null;
      const fuente_url = req.body.fuente_url || req.body.url_externa || null;
      const capturas = req.body.capturas || null;
      const esPropioAuto = (contenido || '').trim().length >= 3300 ? 1 : 0;
      sql = "INSERT INTO misterios_historicos (titulo, contenido, titulo_en, contenido_en, imagen_url, latitud, longitud, estado, fecha, fuente_url, youtube_url, capturas, imagen_posicion, contenido_propio) VALUES (?, ?, ?, ?, ?, ?, ?, 'aprobado', NOW(), ?, ?, ?, ?, ?)";
      params = [titulo, contenido || '', titulo_en, contenido_en, nombreArchivo, latitud || 0, longitud || 0, fuente_url, req.body.youtube_url || null, capturas, req.body.imagen_posicion || 'center center', esPropioAuto];
    }

    if (!sql) {
      return res.status(400).send({ message: '❌ Sector del búnker no válido.' });
    }

    try {
      const [result] = await db.execute(sql, params);
      res.send({
        message: '¡Archivo clasificado y guardado!',
        ruta: nombreArchivo,
        id: result ? result.insertId : null
      });
    } catch (err) {
      console.error("❌ Error en DB al subir:", err);
      return res.status(500).send({ message: 'Error al registrar en el búnker.' });
    }
  });

  return router;
};