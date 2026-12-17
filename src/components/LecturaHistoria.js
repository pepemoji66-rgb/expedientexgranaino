import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import { renderizarTextoConMedios } from '../utils/renderMedios';
import './lecturahistoria.css';
import './Comentarios.css';
import API_BASE_URL from '../config';
import { useLanguage } from '../context/LanguageContext';
import AdSlot from './AdSlot';
import BannerLibroVol1 from './BannerLibroVol1';
import { MapPin } from 'lucide-react';

// ==========================================
// DETECCIÓN DE FOTOGRAFÍAS REALES / ARCHIVO VS RECREACIONES IA
// ==========================================
const IDS_IMAGEN_REAL = {
    expedientes: [3, 23, 27, 28, 32, 33, 34, 36, 37, 38, 39, 40, 41, 42, 45, 48, 49, 50, 51, 52, 53, 54, 55, 57, 58, 59, 60, 61, 63, 64, 66, 67, 68, 69, 70, 71, 72, 73, 75, 76, 77, 78, 79, 80, 81, 82, 84, 85, 86, 87, 89, 90, 92, 93, 94, 95, 96, 98, 99, 101, 103, 104, 107, 111, 112, 114, 120, 122, 125, 126, 128, 130, 135, 146, 154, 155, 156, 161, 166, 171],
    casos_abiertos: [2, 4, 5, 6, 8, 9, 11, 13, 14, 15, 16, 17, 18, 19, 25, 26, 27, 28, 29, 30, 31, 33, 34, 35, 36, 37, 38, 39, 40, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 61, 63, 64],
    misterios_historicos: [6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 30, 32, 34, 35, 37, 38, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 56, 57, 58, 59, 61, 63, 72, 73, 80, 84, 85, 86, 87, 93, 98, 99, 102, 110, 114, 116, 122],
    noticias: [8, 25, 27, 28, 29, 30, 31, 32, 34, 36, 38, 39, 40, 41, 43, 44, 45, 46, 47, 49, 51, 52, 53, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 67, 68, 69, 70, 71, 72, 74, 75, 76, 83, 85, 86]
};

const esUrlCapturaIA = (rawUrl) => {
    const decoded = decodeURIComponent(String(rawUrl || '').trim());
    const fileName = (decoded.split('/').pop() || '').replace(/^\d{10,14}[-_]/, '').replace(/^\d{10,14}[-_]/, '');
    const low = fileName.toLowerCase();
    if (/(?:^|[-_\s.])(real|archivo|captura|screenshot|whatsapp|pexels|unsplash|getty|gettyimages|wikimedia|wikipedia|hemeroteca|prensa)(?:$|[-_\s.\d])/i.test(fileName)) {
        return false;
    }
    if (/gemini_generated_image|google\s*flow|fotorcreated|chatgpt|dalle|midjourney|leonardo|ideogram|flux/i.test(low)) {
        return true;
    }
    if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(fileName) && !/aspect-ratio|resize-\d+/i.test(fileName)) {
        return true;
    }
    if (/_[0-9a-f]{8}\.(jpg|jpeg|png|webp|avif)$/i.test(fileName)) {
        return true;
    }
    if (/^watermarked_img_\d+/i.test(fileName) || /^\d{4}(\s*\(\d+\))?-cover\./i.test(fileName) || /^unnamed(\s*\(\d+\))?\.(jpg|jpeg|png|webp)$/i.test(fileName)) {
        return true;
    }
    if (/^[a-z0-9]{20}\.(jpg|jpeg|png|webp)$/i.test(fileName)) {
        return true;
    }
    return false;
};

const esImagenRealOArchivo = (seccionKey, itemId, rawUrl) => {
    if (esUrlCapturaIA(rawUrl)) {
        return false;
    }
    if ((IDS_IMAGEN_REAL[seccionKey] || []).includes(Number(itemId))) {
        return true;
    }
    const decoded = decodeURIComponent(String(rawUrl || '').trim()).toLowerCase();
    const fileName = (decoded.split('/').pop() || '').replace(/^\d{10,14}[-_]/, '');
    if (/(?:^|[-_\s.])(real|archivo|captura|screenshot|whatsapp|pexels|unsplash|getty|gettyimages|wikimedia|wikipedia|hemeroteca|prensa)(?:$|[-_\s.\d])/i.test(fileName)) {
        return true;
    }
    if (/^(img|dsc|pxl)[-_]\d+/i.test(fileName)) {
        return true;
    }
    return false;
};

// ==========================================
// COMPONENTES DEL SISTEMA DE AFILIADOS AMAZON
// ==========================================

const AUDIBLE_AFFILIATE_URL = "https://www.amazon.es/hz/audible/mlp/membership/premiumplus?tag=expedientexg-21";

const ReferenceBanner = ({ titulo, descripcion, link }) => (
    <a href={link} target="_blank" rel="noopener noreferrer" className="reference-resource-card">
        <div className="reference-resource-icon">📖</div>
        <div className="reference-resource-content">
            <h4 className="reference-resource-title">{titulo}</h4>
            <p className="reference-resource-desc">{descripcion}</p>
        </div>
        <div className="btn-library-link">VER DETALLES</div>
    </a>
);

const ReferenceBibliography = ({ libros, tituloSeccion, customStyle }) => {
    if (!libros || libros.length === 0) return null;
    const audibleUrl = AUDIBLE_AFFILIATE_URL;

    return (
        <div className="ref-bibliography-section fade-in" style={customStyle}>
            <div className="ref-bibliography-header" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: '#9c4221',
                fontSize: '1.05rem',
                fontFamily: "'Merriweather', Georgia, serif",
                fontWeight: 'bold',
                marginBottom: '20px',
                letterSpacing: '0.5px'
            }}>
                📚 <span>{tituloSeccion || "PARA SABER MÁS (BIBLIOGRAFÍA RECOMENDADA)"}</span>
            </div>
            <div style={{
                background: '#f8fafc',
                borderLeft: '3px solid #9c4221',
                padding: '10px 14px',
                borderRadius: '0 4px 4px 0',
                marginBottom: '18px',
                fontSize: '0.82rem',
                color: '#475569',
                lineHeight: '1.5'
            }}>
                📌 <strong>Índice de investigación:</strong> Este expediente resume los datos y evidencias clave de un caso real. Si deseas profundizar en la investigación forense, histórica o ufológica completa, te recomendamos consultar las obras especializadas a continuación.
            </div>
            <div className="ref-bibliography-grid">
                {libros.map((libro, index) => (
                    <div key={index} className="book-citation-block" style={{ display: 'flex', flexDirection: 'column', height: '100%', cursor: 'default' }}>
                        <div style={{ display: 'flex', flex: '1' }}>
                            <a 
                                href={libro.link} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="book-citation-cover-container"
                                style={{ display: 'flex', textDecoration: 'none' }}
                                title="Ver en Amazon"
                            >
                                <img 
                                    src={libro.imagen_url || '/logoexpedientex.jpeg'} 
                                    alt={libro.titulo} 
                                    className="book-citation-cover"
                                    onError={(e) => { e.target.src = '/logoexpedientex.jpeg'; }}
                                />
                            </a>
                            <div className="book-citation-info" style={{ flex: '1', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                <div>
                                    <a 
                                        href={libro.link} 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        style={{ textDecoration: 'none', color: '#1E293B' }}
                                    >
                                        <h5 className="book-citation-title" style={{ transition: 'color 0.2s ease' }} onMouseEnter={e => e.currentTarget.style.color='#9c4221'} onMouseLeave={e => e.currentTarget.style.color='#1E293B'}>
                                            {libro.titulo}
                                        </h5>
                                    </a>
                                    <p className="book-citation-author">✍️ {libro.autor}</p>
                                    {libro.descripcion && (
                                        <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '4px 0 10px 0', lineHeight: '1.45' }}>
                                            {libro.descripcion}
                                        </p>
                                    )}
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                                    <a 
                                        href={libro.link} 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        className="btn-library-link" 
                                        style={{ 
                                            background: '#9c4221', 
                                            borderColor: '#7a3319', 
                                            textDecoration: 'none', 
                                            display: 'inline-flex', 
                                            alignItems: 'center', 
                                            gap: '5px',
                                            padding: '8px 14px',
                                            fontSize: '0.78rem'
                                        }}
                                    >
                                        📖 VER LIBRO EN AMAZON ↗
                                    </a>
                                    <a 
                                        href={audibleUrl} 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        style={{ 
                                            background: '#0f172a', 
                                            color: '#f59e0b', 
                                            border: '1px solid #334155', 
                                            padding: '8px 14px', 
                                            borderRadius: '4px', 
                                            fontSize: '0.78rem', 
                                            fontWeight: 'bold', 
                                            fontFamily: "'Inter', sans-serif",
                                            letterSpacing: '0.3px', 
                                            textDecoration: 'none', 
                                            display: 'inline-flex', 
                                            alignItems: 'center', 
                                            gap: '6px',
                                            transition: 'all 0.2s ease' 
                                        }}
                                        onMouseEnter={e => { e.currentTarget.style.background='#1e293b'; e.currentTarget.style.borderColor='#f59e0b'; }}
                                        onMouseLeave={e => { e.currentTarget.style.background='#0f172a'; e.currentTarget.style.borderColor='#334155'; }}
                                        title="Escuchar con la prueba gratuita de 30 días de Amazon Audible"
                                    >
                                        🎧 AUDIBLE (30 DÍAS GRATIS) ↗
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            
            {/* DESTACADO PROMO AUDIBLE */}
            <div style={{
                marginTop: '16px',
                padding: '12px 18px',
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                boxShadow: '0 2px 6px rgba(245, 158, 11, 0.08)'
            }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: '1', minWidth: '260px' }}>
                    <span style={{ fontSize: '1.4rem', marginTop: '2px' }}>🎧</span>
                    <span style={{ fontSize: '0.86rem', color: '#92400e', lineHeight: '1.5' }}>
                        Si te gusta el contenido que creamos a diario, una forma enorme de ayudarnos a cubrir los gastos de la web es <strong>probar Audible totalmente gratis durante 30 días</strong>. A ti no te cuesta nada y a nosotros nos permite seguir investigando y documentando nuevos casos. <em>¡Gracias por formar parte del archivo!</em>
                    </span>
                </div>
                <a 
                    href={audibleUrl} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    style={{ 
                        background: '#f59e0b', 
                        color: '#78350f', 
                        fontWeight: '800', 
                        fontSize: '0.78rem',
                        padding: '6px 14px',
                        borderRadius: '4px',
                        textDecoration: 'none',
                        border: '1px solid #d97706',
                        whiteSpace: 'nowrap'
                    }}
                >
                    PROBAR AUDIBLE GRATIS ↗
                </a>
            </div>
        </div>
    );
};

// Helper para extraer ID de YouTube soportando formatos normales, shorts, youtu.be, etc.
const extractYouTubeId = (url) => {
    if (!url || typeof url !== 'string') return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|v\/))([\w-]{11})/i);
    return match ? match[1] : null;
};

// Helper para extraer múltiples vídeos de YouTube separados por coma, punto y coma, espacio o salto de línea
const extractYouTubeVideos = (raw) => {
    if (!raw || typeof raw !== 'string') return [];
    const tokens = raw.split(/[\s,;]+/).map(s => s.trim()).filter(Boolean);
    const seen = new Set();
    const videos = [];
    for (const token of tokens) {
        const id = extractYouTubeId(token);
        if (id && !seen.has(id)) {
            seen.add(id);
            videos.push({
                id,
                isShort: /youtube\.com\/shorts\//i.test(token)
            });
        }
    }
    return videos;
};

// Divide el texto en oraciones/chunks más cortos para que no falle en iOS/Safari móvil
const splitText = (text, maxLen = 180) => {
    const sentences = text.split(/([.!?])/g);
    const chunks = [];
    let currentChunk = '';
    
    for (let i = 0; i < sentences.length; i++) {
        const part = sentences[i];
        if (part === undefined || part === null) continue;
        
        if (part === '.' || part === '!' || part === '?') {
            currentChunk += part;
            continue;
        }
        
        if (currentChunk.length + part.length > maxLen) {
            if (currentChunk.trim()) {
                chunks.push(currentChunk.trim());
            }
            currentChunk = '';
            
            let remaining = part;
            while (remaining.length > maxLen) {
                let sliceIndex = remaining.lastIndexOf(' ', maxLen);
                if (sliceIndex === -1 || sliceIndex < 20) {
                    sliceIndex = maxLen;
                }
                chunks.push(remaining.substring(0, sliceIndex).trim());
                remaining = remaining.substring(sliceIndex).trim();
            }
            currentChunk = remaining;
        } else {
            currentChunk += (currentChunk ? ' ' : '') + part;
        }
    }
    
    if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
    }
    
    return chunks;
};

// ==========================================
// COMPONENTE DE ARTÍCULOS RELACIONADOS
// ==========================================
const ArticulosRelacionados = ({ currentId, currentSrc }) => {
    const { language } = useLanguage();
    const navigate = useNavigate();
    const [relacionados, setRelacionados] = useState([]);

    useEffect(() => {
        let isMounted = true;
        const cargarRelacionados = async () => {
            try {
                const reqs = [
                    axios.get(`${API_BASE_URL}/api/ruleta/aleatorio?categoria=expedientes`),
                    axios.get(`${API_BASE_URL}/api/ruleta/aleatorio?categoria=casos`),
                    axios.get(`${API_BASE_URL}/api/ruleta/aleatorio?categoria=misterios`)
                ];
                const res = await Promise.allSettled(reqs);
                const items = res
                    .filter(r => r.status === 'fulfilled' && r.value && r.value.data)
                    .map(r => r.value.data)
                    .filter(item => String(item.id) !== String(currentId));

                if (isMounted && items.length > 0) {
                    setRelacionados(items.slice(0, 3));
                }
            } catch (err) {
                console.error("Error al cargar relacionados:", err);
            }
        };
        cargarRelacionados();
        return () => { isMounted = false; };
    }, [currentId]);

    if (!relacionados || relacionados.length === 0) return null;

    const resolverImg = (url) => {
        if (!url) return '/assets/ruleta_bunker.jpg';
        if (url.startsWith('http')) return url;
        if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
        return `${API_BASE_URL}/${url}`;
    };

    const nombresCat = {
        expedientes: language === 'en' ? 'DOSSIER' : 'EXPEDIENTE',
        casos: language === 'en' ? 'TRUE CRIME' : 'CRÓNICA NEGRA',
        misterios: language === 'en' ? 'MYSTERY' : 'MISTERIO',
        noticias: language === 'en' ? 'NEWS' : 'NOTICIA'
    };

    const resolverRutaCanonica = (rel) => {
        if (rel.id === 'atarfe-dossier' || rel.src === 'especial-atarfe') return '/especial-atarfe';
        const cat = (rel.src || rel.categoria || '').toLowerCase();
        if (cat === 'casos' || cat === 'caso') return `/casos-abiertos/${rel.id}`;
        if (cat === 'misterios' || cat === 'misterio') return `/misterios-historicos/${rel.id}`;
        if (cat === 'noticias' || cat === 'noticia') return `/noticias/${rel.id}`;
        return `/expedientes/${rel.id}`;
    };

    return (
        <aside className="articulos-relacionados-section fade-in" style={{
            marginTop: '50px',
            padding: '28px 24px',
            background: '#F8FAFC',
            border: '2px solid #E2E8F0',
            borderTop: '4px solid #9c4221',
            borderRadius: '10px',
            width: '100%',
            boxSizing: 'border-box'
        }}>
            <div style={{ textAlign: 'center', marginBottom: '22px' }}>
                <span style={{
                    display: 'inline-block',
                    background: '#9c4221',
                    color: '#FFFFFF',
                    fontSize: '0.68rem',
                    fontFamily: 'monospace',
                    fontWeight: 'bold',
                    letterSpacing: '1.5px',
                    padding: '4px 10px',
                    borderRadius: '4px',
                    marginBottom: '8px',
                    textTransform: 'uppercase'
                }}>
                    {language === 'en' ? 'CLASSIFIED ARCHIVE — RECOMMENDED DOSSIERS' : 'ARCHIVO CLASIFICADO — EXPEDIENTES RECOMENDADOS'}
                </span>
                <h3 style={{
                    color: '#1E293B',
                    fontFamily: "'Merriweather', Georgia, serif",
                    fontSize: '1.15rem',
                    letterSpacing: '0.3px',
                    margin: '0',
                    textTransform: 'uppercase',
                    fontWeight: '800'
                }}>
                    👁️ {language === 'en' ? 'CONTINUE INVESTIGATING IN THE ARCHIVE' : 'SI TE GUSTÓ ESTE CASO, CONTINÚA INVESTIGANDO'}
                </h3>
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '20px'
            }}>
                {relacionados.map((rel, idx) => (
                    <Link
                        key={idx}
                        to={resolverRutaCanonica(rel)}
                        onClick={() => {
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        style={{
                            background: '#FFFFFF',
                            border: '1px solid #CBD5E1',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                            display: 'flex',
                            flexDirection: 'column',
                            textDecoration: 'none',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#9c4221'; e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 24px rgba(156,66,33,0.16)'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#CBD5E1'; e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.06)'; }}
                    >
                        <div style={{ height: '145px', overflow: 'hidden', background: '#F1F5F9', position: 'relative' }}>
                            <span style={{
                                position: 'absolute',
                                top: '8px',
                                left: '8px',
                                background: 'rgba(15,23,42,0.88)',
                                color: '#F8FAFC',
                                border: '1px solid rgba(255,255,255,0.2)',
                                padding: '3px 9px',
                                fontSize: '0.65rem',
                                fontFamily: 'monospace',
                                fontWeight: 'bold',
                                borderRadius: '4px',
                                zIndex: 2
                            }}>
                                {nombresCat[rel.categoria] || rel.categoria}
                            </span>
                            <img
                                src={resolverImg(rel.imagen_url)}
                                alt={rel.titulo}
                                loading="lazy"
                                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: rel.imagen_posicion || 'center center' }}
                                onError={e => { e.target.style.display = 'none'; }}
                            />
                        </div>
                        <div style={{ padding: '16px', flex: '1', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                            <div>
                                <h4 style={{ color: '#0F172A', fontSize: '0.95rem', fontFamily: "'Merriweather', Georgia, serif", margin: '0 0 8px 0', lineHeight: '1.45', fontWeight: '700' }}>
                                    {rel.titulo}
                                </h4>
                                {rel.contenido && (
                                    <p style={{ color: '#475569', fontSize: '0.8rem', lineHeight: '1.45', margin: '0 0 12px 0' }}>
                                        {rel.contenido.length > 95 ? rel.contenido.substring(0, 92) + '...' : rel.contenido}
                                    </p>
                                )}
                            </div>
                            <span style={{
                                background: '#FFF7ED',
                                color: '#9c4221',
                                border: '1px solid #FDBA74',
                                padding: '6px 10px',
                                borderRadius: '5px',
                                fontSize: '0.75rem',
                                fontFamily: 'monospace',
                                textTransform: 'uppercase',
                                fontWeight: 'bold',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px'
                            }}>
                                📄 {language === 'en' ? 'OPEN DOSSIER →' : 'ABRIR EXPEDIENTE →'}
                            </span>
                        </div>
                    </Link>
                ))}
            </div>
        </aside>
    );
};

const LecturaHistoria = ({ userAuth }) => {
    const { language, t, forceTranslationUpdate } = useLanguage();
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const srcQuery = queryParams.get('src');

    // Detección inteligente de la sección por la ruta o el query string
    const pathname = location.pathname || '';
    const src = srcQuery || (
        pathname.includes('/casos-abiertos') || pathname.includes('/caso') ? 'casos' :
        pathname.includes('/noticias') || pathname.includes('/noticia') ? 'noticias' :
        pathname.includes('/misterios-historicos') || pathname.includes('/misterio') ? 'misterios' :
        pathname.includes('/expedientes') || pathname.includes('/expediente') ? 'expedientes' : null
    );
    
    const getInitialHistoria = () => {
        if (typeof window !== 'undefined' && window.__INITIAL_HISTORIA__) {
            const h = window.__INITIAL_HISTORIA__;
            if (String(h.id) === String(id)) {
                return h;
            }
        }
        return null;
    };

    const initialData = getInitialHistoria();
    const initialTypes = (typeof window !== 'undefined' && window.__INITIAL_HISTORIA_TYPE__) || {};

    const [historia, setHistoria] = useState(initialData);
    const [esRelatoAdmin, setEsRelatoAdmin] = useState(initialData ? !!initialTypes.esRelatoAdmin : false);
    const [esNoticia, setEsNoticia] = useState(initialData ? !!initialTypes.esNoticia : (src === 'noticias'));
    const [esMisterio, setEsMisterio] = useState(initialData ? !!initialTypes.esMisterio : (src === 'misterios'));
    const [esCaso, setEsCaso] = useState(initialData ? !!initialTypes.esCaso : (src === 'casos'));
    const [cargando, setCargando] = useState(!initialData);
    
    // ESTADO DE GALERÍA DE EVIDENCIAS / CAPTURAS
    const [capturasEvidencias, setCapturasEvidencias] = useState([]);
    const [capturaExpandida, setCapturaExpandida] = useState(null);
    const [galeriaAbierta, setGaleriaAbierta] = useState(true);

    // ESTADO DE ZOOM Y DESPLAZAMIENTO (PAN) EN EL VISOR DE EVIDENCIAS
    const [zoomNivel, setZoomNivel] = useState(1);
    const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const dragDistanceRef = useRef(0);

    // Sincronización y carga de capturas fotográficas y evidencias del caso
    useEffect(() => {
        if (!historia) return;

        // 1. Si la historia ya cuenta con capturas en su registro propio
        if (historia.capturas && typeof historia.capturas === 'string' && historia.capturas.trim() !== '') {
            let lista = [];
            const raw = historia.capturas.trim();
            if (raw.startsWith('[') && raw.endsWith(']')) {
                try {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed)) lista = parsed;
                } catch(e) {}
            }
            if (lista.length === 0) {
                lista = raw.split(',').map(s => s.trim()).filter(Boolean);
            }
            // Filtrar enlaces a vídeos y deduplicar
            lista = lista.filter(c => c && !c.includes('youtube.com/watch') && !c.includes('youtu.be/'));
            const listaUnica = Array.from(new Set(lista));
            if (listaUnica.length > 0) {
                setCapturasEvidencias(listaUnica.map(c => c.startsWith('http') ? c : `${API_BASE_URL}/imagenes/${c}`));
                return;
            }
        }

        // 2. Evitamos generar fotogramas automáticos de YouTube (maxres1/2/3) para no duplicar contenido
        // cuando el vídeo ya está incrustado. Solo se muestran fotos/evidencias subidas manualmente.
        const ytCandidate = historia.youtube_url || 
                           (historia.fuente_url && /youtu/i.test(historia.fuente_url) ? historia.fuente_url : null) ||
                           (historia.video_url && /youtu/i.test(historia.video_url) ? historia.video_url : null) ||
                           (historia.url && /youtu/i.test(historia.url) ? historia.url : null);
        const currentYtId = extractYouTubeId(ytCandidate);
        setCapturasEvidencias([]);

        // 3. Buscar si en la base de datos de vídeos hay capturas subidas manualmente en alta resolución
        const buscarCapturasEnVideos = async () => {
            try {
                const resVideos = await axios.get(`${API_BASE_URL}/api/videos`);
                if (resVideos.data && Array.isArray(resVideos.data)) {
                    const vidsConCapturas = resVideos.data.filter(v => v.capturas && v.capturas.trim() !== '');

                    let videoEncontrado = null;
                    if (currentYtId) {
                        videoEncontrado = vidsConCapturas.find(v => extractYouTubeId(v.url) === currentYtId);
                    }
                    if (!videoEncontrado && historia.titulo) {
                        const tituloNorm = historia.titulo.toLowerCase().trim();
                        videoEncontrado = vidsConCapturas.find(v => {
                            const vTit = (v.titulo || '').toLowerCase().trim();
                            return vTit && (vTit.includes(tituloNorm) || tituloNorm.includes(vTit));
                        });
                    }

                    if (videoEncontrado && videoEncontrado.capturas) {
                        const caps = videoEncontrado.capturas.split(',')
                            .map(s => s.trim())
                            .filter(s => s !== '' && !s.includes('youtube.com/watch') && !s.includes('youtu.be/'));
                        const capsUnicas = Array.from(new Set(caps));
                        if (capsUnicas.length > 0) {
                            setCapturasEvidencias(capsUnicas.map(c => c.startsWith('http') ? c : `${API_BASE_URL}/imagenes/${c}`));
                        }
                    }
                }
            } catch (err) {
                // Silencioso si falla la búsqueda secundaria
            }
        };

        buscarCapturasEnVideos();
    }, [historia]);
    
    // Navegación entre evidencias en el visor (flechas)
    const irAnteriorEvidencia = (e) => {
        if (e) e.stopPropagation();
        if (!capturasEvidencias || capturasEvidencias.length === 0) return;
        setZoomNivel(1);
        setPanPosition({ x: 0, y: 0 });
        const idx = capturasEvidencias.indexOf(capturaExpandida);
        const prevIdx = idx > 0 ? idx - 1 : capturasEvidencias.length - 1;
        setCapturaExpandida(capturasEvidencias[prevIdx]);
    };

    const irSiguienteEvidencia = (e) => {
        if (e) e.stopPropagation();
        if (!capturasEvidencias || capturasEvidencias.length === 0) return;
        setZoomNivel(1);
        setPanPosition({ x: 0, y: 0 });
        const idx = capturasEvidencias.indexOf(capturaExpandida);
        const nextIdx = idx < capturasEvidencias.length - 1 ? idx + 1 : 0;
        setCapturaExpandida(capturasEvidencias[nextIdx]);
    };

    // Control de Zoom y Panorámica en el visor
    const handleZoomIn = (e) => {
        if (e) e.stopPropagation();
        setZoomNivel(prev => Math.min(Number((prev + 0.5).toFixed(2)), 3.5));
    };

    const handleZoomOut = (e) => {
        if (e) e.stopPropagation();
        setZoomNivel(prev => {
            const next = Math.max(Number((prev - 0.5).toFixed(2)), 1);
            if (next === 1) setPanPosition({ x: 0, y: 0 });
            return next;
        });
    };

    const handleResetZoom = (e) => {
        if (e) e.stopPropagation();
        setZoomNivel(1);
        setPanPosition({ x: 0, y: 0 });
    };

    const handleToggleZoom = (e) => {
        if (e) e.stopPropagation();
        if (zoomNivel === 1) {
            setZoomNivel(2);
        } else {
            setZoomNivel(1);
            setPanPosition({ x: 0, y: 0 });
        }
    };

    const handleWheelZoom = (e) => {
        if (e.deltaY < 0) {
            setZoomNivel(prev => Math.min(Number((prev + 0.25).toFixed(2)), 3.5));
        } else if (e.deltaY > 0) {
            setZoomNivel(prev => {
                const next = Math.max(Number((prev - 0.25).toFixed(2)), 1);
                if (next === 1) setPanPosition({ x: 0, y: 0 });
                return next;
            });
        }
    };

    const handleMouseDownPan = (e) => {
        if (zoomNivel > 1) {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
            dragDistanceRef.current = 0;
            setDragStart({ x: e.clientX - panPosition.x, y: e.clientY - panPosition.y });
        }
    };

    const handleMouseMovePan = (e) => {
        if (isDragging && zoomNivel > 1) {
            e.preventDefault();
            dragDistanceRef.current += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
            setPanPosition({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            });
        }
    };

    const handleMouseUpPan = () => {
        setIsDragging(false);
    };

    const handleTouchStartPan = (e) => {
        if (zoomNivel > 1 && e.touches.length === 1) {
            setIsDragging(true);
            dragDistanceRef.current = 0;
            setDragStart({ x: e.touches[0].clientX - panPosition.x, y: e.touches[0].clientY - panPosition.y });
        }
    };

    const handleTouchMovePan = (e) => {
        if (isDragging && zoomNivel > 1 && e.touches.length === 1) {
            dragDistanceRef.current += 5;
            setPanPosition({
                x: e.touches[0].clientX - dragStart.x,
                y: e.touches[0].clientY - dragStart.y
            });
        }
    };

    const handleTouchEndPan = () => {
        setIsDragging(false);
    };

    const handleImageClickZoom = (e) => {
        e.stopPropagation();
        if (dragDistanceRef.current > 6) {
            return;
        }
        handleToggleZoom(e);
    };

    // Cerrar visor o pasar fotos / hacer zoom con teclado (Escape, Flechas, +, -, 0)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (zoomNivel > 1) {
                    setZoomNivel(1);
                    setPanPosition({ x: 0, y: 0 });
                } else {
                    setCapturaExpandida(null);
                }
            } else if (e.key === 'ArrowLeft') {
                irAnteriorEvidencia();
            } else if (e.key === 'ArrowRight') {
                irSiguienteEvidencia();
            } else if (e.key === '+' || e.key === '=') {
                handleZoomIn();
            } else if (e.key === '-' || e.key === '_') {
                handleZoomOut();
            } else if (e.key === '0') {
                handleResetZoom();
            }
        };
        if (capturaExpandida) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [capturaExpandida, capturasEvidencias, zoomNivel, panPosition]);

    // ESTADO DE AUDIO (ROBOCOP) MULTICHOICE SEQUENTIAL PARA MÓVIL
    const [reproduciendoAudio, setReproduciendoAudio] = useState(false);
    const audioIndexRef = useRef(0);
    const audioChunksRef = useRef([]);
    const reproduciendoAudioRef = useRef(false);
    const currentUtteranceRef = useRef(null);
    const keepAliveRef = useRef(null);

    // Keep-alive para Chrome Android: SpeechSynthesis se detiene tras ~15s sin actividad
    const iniciarKeepAlive = () => {
        if (keepAliveRef.current) clearInterval(keepAliveRef.current);
        keepAliveRef.current = setInterval(() => {
            if (window.speechSynthesis && reproduciendoAudioRef.current) {
                window.speechSynthesis.pause();
                window.speechSynthesis.resume();
            }
        }, 10000);
    };

    const detenerKeepAlive = () => {
        if (keepAliveRef.current) {
            clearInterval(keepAliveRef.current);
            keepAliveRef.current = null;
        }
    };

    // Detener audio al desmontar componente o cambiar de ruta
    useEffect(() => {
        return () => {
            detenerKeepAlive();
            if (window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
            reproduciendoAudioRef.current = false;
        };
    }, []);

    const reproducirSiguienteChunk = () => {
        if (!reproduciendoAudioRef.current) return;
        
        const index = audioIndexRef.current;
        const chunks = audioChunksRef.current;
        
        if (index >= chunks.length) {
            detenerKeepAlive();
            setReproduciendoAudio(false);
            reproduciendoAudioRef.current = false;
            audioIndexRef.current = 0;
            return;
        }
        
        const texto = chunks[index];
        if (!texto) {
            audioIndexRef.current = index + 1;
            reproducirSiguienteChunk();
            return;
        }
        
        const ut = new SpeechSynthesisUtterance(texto);
        ut.lang = language === 'en' ? 'en-US' : 'es-ES';
        ut.rate = 0.95;
        ut.pitch = 0.95;
        
        if (window.speechSynthesis) {
            const voces = window.speechSynthesis.getVoices();
            const langPrefix = language === 'en' ? 'en' : 'es';
            const maleNames = ['Pablo', 'Jorge', 'Alvaro', 'David', 'Mark', 'Guy', 'Male'];
            const vozElegida = voces.find(v => v.lang.startsWith(langPrefix) && maleNames.some(name => v.name.includes(name)));
            if (vozElegida) {
                ut.voice = vozElegida;
            }
        }
        
        ut.onend = () => {
            if (!reproduciendoAudioRef.current) return;
            audioIndexRef.current = index + 1;
            reproducirSiguienteChunk();
        };
        
        ut.onerror = (e) => {
            console.error("SpeechSynthesis error:", e);
            if (!reproduciendoAudioRef.current) return;
            audioIndexRef.current = index + 1;
            reproducirSiguienteChunk();
        };
        
        currentUtteranceRef.current = ut;
        window.speechSynthesis.speak(ut);
    };
    
    const [amazonConfig, setAmazonConfig] = useState(null);

    // ESTADO DE COMENTARIOS
    const [comentarios, setComentarios] = useState([]);
    const [nick, setNick] = useState('');
    const [nuevoComentario, setNuevoComentario] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [widgetAudibleVisible, setWidgetAudibleVisible] = useState(false);
    const [widgetAudibleMinimizado, setWidgetAudibleMinimizado] = useState(false);

    // Mostrar widget Audible flotante tras 4 segundos y minimizar suavemente a los 16s para no tapar texto
    useEffect(() => {
        const cerrado = sessionStorage.getItem('audible_widget_cerrado');
        if (cerrado) return;
        const timerAparicion = setTimeout(() => setWidgetAudibleVisible(true), 4000);
        const timerMinimizar = setTimeout(() => setWidgetAudibleMinimizado(true), 16000);
        return () => {
            clearTimeout(timerAparicion);
            clearTimeout(timerMinimizar);
        };
    }, []);

    const isAdmin = userAuth && (userAuth.email === 'archipegv2@gmail.com' || userAuth.rol === 'admin');
    const currentItemKey = (esMisterio ? 'misterio-' : esNoticia ? 'noticia-' : esCaso ? 'caso-' : 'exp-') + id;

    // Cargar Nick guardado o pre-llenar con el nombre del usuario
    useEffect(() => {
        if (userAuth && userAuth.nombre) {
            setNick(userAuth.nombre);
        } else {
            const savedNick = localStorage.getItem('agente_nick');
            if (savedNick) {
                setNick(savedNick);
            }
        }
    }, [userAuth]);

    // Cargar Comentarios del expediente
    const cargarComentarios = async () => {
        if (!id) return;
        try {
            const key = currentItemKey;
            const res = await axios.get(`${API_BASE_URL}/api/comentarios/${key}`);
            setComentarios(res.data);
        } catch (err) {
            console.error("Error al cargar comentarios del expediente:", err);
        }
    };

    useEffect(() => {
        if (historia) {
            cargarComentarios();
        }
    }, [historia, id, esMisterio, esNoticia, esCaso]);

    // DATOS DINÁMICOS DE AMAZON DESDE API
    // Respaldo: si el artículo no tiene libros propios, se muestran hasta 3 de la Biblioteca (/api/amazon/todos)
    const [amazonListo, setAmazonListo] = useState(false);
    const [librosRespaldo, setLibrosRespaldo] = useState([]);
    useEffect(() => {
        if (id) {
            setAmazonConfig(null); // Limpiar datos anteriores al cambiar de artículo
            setAmazonListo(false);
            setLibrosRespaldo([]);
            axios.get(`${API_BASE_URL}/api/amazon/${currentItemKey}`).then(res => {
                setAmazonConfig(res.data || null);
                setAmazonListo(true);
            }).catch(e => {
                console.error("Error amazon config:", e);
                setAmazonConfig(null);
                setAmazonListo(true);
            });
        }
    }, [id, currentItemKey]);

    // Helpers para normalizar cualquier variante de campo que venga de Amazon (retrocompatibilidad total)
    const sanitizarEnlaceAmazonFrontend = (url) => {
        if (!url || typeof url !== 'string') return url;
        const u = url.trim();
        const asinMatch = u.match(/\/(?:dp|gp\/product|gp\/aw\/d|d)\/([A-Z0-9]{10})(?=[\/?&#]|$)/i);
        if (asinMatch) {
            return `https://www.amazon.es/dp/${asinMatch[1].toUpperCase()}?tag=expedientexg-21`;
        }
        if (/^https?:\/\/(?:www\.)?amazon\.[a-z.]+/i.test(u)) {
            try {
                const parsed = new URL(u);
                parsed.hostname = 'www.amazon.es';
                parsed.searchParams.set('tag', 'expedientexg-21');
                return parsed.toString();
            } catch (e) {
                return u;
            }
        }
        return u;
    };

    const extraerLinkAmazon = (obj) => {
        if (!obj || typeof obj !== 'object') return null;
        let link = obj.amazon_url 
            || obj.enlace 
            || obj.enlace_amazon 
            || obj.enlace_afiliado 
            || obj.link 
            || obj.url 
            || obj.url_afiliado 
            || obj.codigo 
            || obj.codigo_amazon 
            || obj.codigo_afiliado 
            || obj.libro_enlace 
            || null;
        
        if (!link && obj.id && typeof obj.id === 'string' && /^[0-9a-zA-Z_-]{6,12}$/.test(obj.id)) {
            link = `https://amzn.to/${obj.id}`;
        }
        return (link && typeof link === 'string' && link.trim() !== '') ? sanitizarEnlaceAmazonFrontend(link) : null;
    };

    const extraerTituloAmazon = (obj) => {
        if (!obj || typeof obj !== 'object') return 'Libro Recomendado';
        return obj.titulo || obj.titulo_libro || obj.libro_titulo || obj.title || 'Libro Recomendado';
    };

    const extraerAutorAmazon = (obj) => {
        if (!obj || typeof obj !== 'object') return 'Redacción Búnker';
        return obj.autor || obj.autor_libro || obj.libro_autor || obj.author || 'Redacción Búnker';
    };

    const extraerImagenAmazon = (obj) => {
        if (!obj || typeof obj !== 'object') return '/logoexpedientex.jpeg';
        return obj.imagen_url || obj.libro_imagen || obj.image || obj.imagen || '/logoexpedientex.jpeg';
    };

    let bannerData = null;
    let biblioData = null;
    try {
        if (amazonConfig) {
            // Caso 1: amazonConfig es un Array directamente [...]
            if (Array.isArray(amazonConfig) && amazonConfig.length > 0) {
                biblioData = amazonConfig.map(item => ({
                    titulo: extraerTituloAmazon(item),
                    autor: extraerAutorAmazon(item),
                    descripcion: item.descripcion || item.sinopsis || '',
                    imagen_url: extraerImagenAmazon(item),
                    link: extraerLinkAmazon(item) || '#'
                })).filter(item => item.link && item.link !== '#');
            } else if (typeof amazonConfig === 'object') {
                // Caso 2: Contiene campo banner
                if (amazonConfig.banner && typeof amazonConfig.banner === 'object') {
                    const bannerLink = extraerLinkAmazon(amazonConfig.banner) || extraerLinkAmazon(amazonConfig);
                    if (bannerLink) {
                        bannerData = {
                            titulo: amazonConfig.banner.titulo || extraerTituloAmazon(amazonConfig),
                            descripcion: amazonConfig.banner.descripcion || amazonConfig.descripcion || '',
                            link: bannerLink
                        };
                    }
                }

                // Caso 3: Contiene bibliografia (array o json string)
                let rawBiblio = amazonConfig.bibliografia;
                if (rawBiblio && typeof rawBiblio === 'string') {
                    try { rawBiblio = JSON.parse(rawBiblio); } catch(e) {}
                }

                if (Array.isArray(rawBiblio) && rawBiblio.length > 0) {
                    biblioData = rawBiblio.map(item => ({
                        titulo: extraerTituloAmazon(item),
                        autor: extraerAutorAmazon(item),
                        descripcion: item.descripcion || item.sinopsis || '',
                        imagen_url: extraerImagenAmazon(item),
                        link: extraerLinkAmazon(item) || extraerLinkAmazon(amazonConfig) || '#'
                    })).filter(item => item.link && item.link !== '#');
                }

                // Caso 4: Contiene recomendacion_libro
                if ((!biblioData || biblioData.length === 0) && amazonConfig.recomendacion_libro) {
                    const rec = amazonConfig.recomendacion_libro;
                    const recLink = extraerLinkAmazon(rec);
                    if (recLink) {
                        biblioData = [{
                            titulo: extraerTituloAmazon(rec),
                            autor: extraerAutorAmazon(rec),
                            descripcion: rec.descripcion || '',
                            imagen_url: extraerImagenAmazon(rec),
                            link: recLink
                        }];
                    }
                }

                // Caso 5: Es un objeto directo con titulo, autor, link/enlace/amazon_url
                const fallbackLink = extraerLinkAmazon(amazonConfig);
                if ((!biblioData || biblioData.length === 0) && fallbackLink) {
                    biblioData = [{
                        titulo: extraerTituloAmazon(amazonConfig),
                        autor: extraerAutorAmazon(amazonConfig),
                        descripcion: amazonConfig.descripcion || amazonConfig.sinopsis || '',
                        imagen_url: extraerImagenAmazon(amazonConfig),
                        link: fallbackLink
                    }];
                }
            }
        }
    } catch (e) {
        console.error("Error procesando datos de referencia:", e);
        bannerData = null;
        biblioData = null;
    }

    // Bloques Amazon / Audible activos al 100%
    const PAUSAR_AFILIADOS_ADSENSE = false;
    if (PAUSAR_AFILIADOS_ADSENSE) {
        bannerData = null;
        biblioData = null;
    }

    // RESPALDO AUTOMÁTICO: artículo sin libros ni banner propios -> hasta 3 libros de la Biblioteca
    const sinLibrosPropios = amazonListo && (!biblioData || biblioData.length === 0) && !bannerData;
    useEffect(() => {
        if (!sinLibrosPropios) return;
        let cancelado = false;
        axios.get(`${API_BASE_URL}/api/amazon/todos`).then(res => {
            if (cancelado) return;
            const datos = Array.isArray(res.data) ? res.data : [];
            let todos = [];
            datos.forEach(item => {
                let biblio = item && item.bibliografia;
                if (biblio && typeof biblio === 'string') {
                    try { biblio = JSON.parse(biblio); } catch (e) { biblio = null; }
                }
                if (Array.isArray(biblio)) {
                    todos = todos.concat(biblio);
                } else if (item && item.enlace_amazon) {
                    todos.push({
                        titulo: item.titulo,
                        autor: item.autor || 'Redacción Búnker',
                        link: item.enlace_amazon,
                        imagen_url: item.imagen_url
                    });
                }
            });
            const vistos = new Set();
            const normalizados = todos
                .map(libro => ({
                    titulo: extraerTituloAmazon(libro),
                    autor: extraerAutorAmazon(libro),
                    descripcion: (libro && (libro.descripcion || libro.sinopsis)) || '',
                    imagen_url: extraerImagenAmazon(libro),
                    link: extraerLinkAmazon(libro) || '#'
                }))
                .filter(libro => {
                    if (!libro.link || libro.link === '#' || vistos.has(libro.link)) return false;
                    vistos.add(libro.link);
                    return true;
                });
            for (let i = normalizados.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [normalizados[i], normalizados[j]] = [normalizados[j], normalizados[i]];
            }
            setLibrosRespaldo(normalizados.slice(0, 3));
        }).catch(e => console.error("Error cargando libros de respaldo:", e));
        return () => { cancelado = true; };
    }, [sinLibrosPropios, currentItemKey]);

    if (sinLibrosPropios && librosRespaldo.length > 0) {
        biblioData = librosRespaldo;
    }

    const obtenerHistoria = async (silencioso = false) => {
        try {
            if (!silencioso) setCargando(true);
            console.log(`📡 ESCANEANDO ARCHIVO ID: ${id}...`);

            const traducirAlVuelo = async (objeto, campoContenido = 'contenido') => {
                if (language !== 'en') return { ...objeto };
                
                let finalTitulo = objeto.titulo;
                let finalContenido = objeto[campoContenido] || objeto.contenido || objeto.cuerpo || '';

                if (objeto.titulo_en) finalTitulo = objeto.titulo_en;
                if (objeto.contenido_en) finalContenido = objeto.contenido_en;

                if (!objeto.titulo_en && !objeto.contenido_en) {
                    try {
                        const controller = new AbortController();
                        const timeoutId = setTimeout(() => controller.abort(), 3500);
                        const resTrans = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=en&dt=t&q=${encodeURIComponent(finalContenido)}`, { signal: controller.signal });
                        clearTimeout(timeoutId);
                        const dataTrans = await resTrans.json();
                        finalContenido = dataTrans[0].map(x => x[0]).join("");

                        if (finalTitulo) {
                            const resTit = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=en&dt=t&q=${encodeURIComponent(finalTitulo)}`);
                            const dataTit = await resTit.json();
                            finalTitulo = dataTit[0].map(x => x[0]).join("");
                        }
                    } catch (e) {
                        console.error("Auto translation error/timeout:", e);
                    }
                }

                return { 
                    ...objeto, 
                    titulo: finalTitulo, 
                    [campoContenido]: finalContenido,
                    contenido: finalContenido,
                    cuerpo: finalContenido
                };
            };

            // Si viene especificado que es un caso abierto (True Crime), lo buscamos con prioridad
            if (src === 'casos') {
                try {
                    const resCaso = await axios.get(`${API_BASE_URL}/api/casos/detalle/${id}`);
                    if (resCaso.data && resCaso.data.id) {
                        const hist = await traducirAlVuelo(resCaso.data);
                        setHistoria(hist);
                        setEsRelatoAdmin(false);
                        setEsNoticia(false);
                        setEsMisterio(false);
                        setEsCaso(true);
                        setCargando(false);
                        return;
                    }
                } catch (errC) {
                    console.warn("Intento rápido en /api/casos/detalle falló, buscando en colección:", errC.message);
                }
            }

            // Si viene especificado que es un misterio histórico, lo buscamos con máxima prioridad
            if (src === 'misterios') {
                try {
                    const resMisterio = await axios.get(`${API_BASE_URL}/api/misterios-historicos/${id}`);
                    if (resMisterio.data && resMisterio.data.id) {
                        const hist = await traducirAlVuelo(resMisterio.data);
                        setHistoria(hist);
                        setEsRelatoAdmin(false);
                        setEsNoticia(false);
                        setEsMisterio(true);
                        setEsCaso(false);
                        setCargando(false);
                        return;
                    }
                } catch (errM) {
                    console.warn("Intento rápido en /api/misterios falló, buscando en colección:", errM.message);
                }
            }

            // Si viene especificado que es una noticia, la buscamos con prioridad
            if (src === 'noticias') {
                try {
                    const resNoticia = await axios.get(`${API_BASE_URL}/api/galeria/noticias/detalle/${id}`);
                    if (resNoticia.data && resNoticia.data.id) {
                        const hist = await traducirAlVuelo(resNoticia.data, 'cuerpo');
                        setHistoria(hist);
                        setEsRelatoAdmin(false);
                        setEsNoticia(true);
                        setEsMisterio(false);
                        setEsCaso(false);
                        setCargando(false);
                        return;
                    }
                } catch (errN) {
                    console.warn("Intento rápido en noticias/detalle falló:", errN.message);
                }
            }

            // Si viene especificado que es un expediente (admin o público), lo buscamos con prioridad
            if (src === 'expedientes') {
                try {
                    const resExp = await axios.get(`${API_BASE_URL}/api/expedientes/detalle/${id}`);
                    if (resExp.data && resExp.data.id) {
                        const hist = await traducirAlVuelo(resExp.data);
                        setHistoria(hist);
                        setEsRelatoAdmin(resExp.data.tipo === 'jefe');
                        setEsNoticia(false);
                        setEsMisterio(false);
                        setEsCaso(false);
                        setCargando(false);
                        return;
                    }
                } catch (errE) {
                    console.warn("Intento rápido en expedientes/detalle falló:", errE.message);
                }
            }

            // 1. Intentamos buscar primero en los Relatos del Administrador
            const resAdmin = await axios.get(`${API_BASE_URL}/api/expedientes/relatos-admin-publicos`);
            const encontradaAdmin = resAdmin.data.find(h => h.id == id);

            if (encontradaAdmin) {
                const hist = await traducirAlVuelo(encontradaAdmin);
                setHistoria(hist);
                setEsRelatoAdmin(true);
                setEsNoticia(false);
                setEsMisterio(false);
                setEsCaso(false);
            } else {
                // 2. Si no es de admin, buscamos en los expedientes públicos de usuarios
                const resPublicos = await axios.get(`${API_BASE_URL}/api/expedientes/expedientes-publicos`);
                const encontradaPublica = resPublicos.data.find(h => h.id == id);
                
                if (encontradaPublica) {
                    const hist = await traducirAlVuelo(encontradaPublica);
                    setHistoria(hist);
                    setEsRelatoAdmin(false);
                    setEsNoticia(false);
                    setEsMisterio(false);
                    setEsCaso(false);
                } else {
                    // 3. ¡EL PARCHE! Si no es expediente, buscamos en las NOTICIAS
                    const resNoticias = await axios.get(`${API_BASE_URL}/api/galeria/noticias-publicas`);
                    const encontradaNoticia = resNoticias.data.find(h => h.id == id);
                    
                    if (encontradaNoticia) {
                        const hist = await traducirAlVuelo(encontradaNoticia, 'cuerpo');
                        setHistoria(hist);
                        setEsRelatoAdmin(false); // Tratamos noticia como registro estándar
                        setEsNoticia(true);
                        setEsMisterio(false);
                        setEsCaso(false);
                    } else {
                        // 4. Si no es noticia, buscamos en los MISTERIOS HISTÓRICOS
                        try {
                            const resMisterios = await axios.get(`${API_BASE_URL}/api/misterios-historicos`);
                            const encontradaMisterio = resMisterios.data.find(h => h.id == id);
                            if (encontradaMisterio) {
                                const hist = await traducirAlVuelo(encontradaMisterio);
                                setHistoria(hist);
                                setEsRelatoAdmin(false);
                                setEsNoticia(false);
                                setEsMisterio(true);
                                setEsCaso(false);
                            } else {
                                // 5. Si no es misterio, buscamos en los casos (True Crime)
                                const resCasos = await axios.get(`${API_BASE_URL}/api/casos`);
                                const encontradaCaso = resCasos.data.find(h => h.id == id);
                                if (encontradaCaso) {
                                    const hist = await traducirAlVuelo(encontradaCaso);
                                    setHistoria(hist);
                                    setEsRelatoAdmin(false);
                                    setEsNoticia(false);
                                    setEsMisterio(false);
                                    setEsCaso(true);
                                } else {
                                    setHistoria(null);
                                }
                            }
                        } catch (errM) {
                            // Intentar casos en catch de misterios
                            try {
                                const resCasos = await axios.get(`${API_BASE_URL}/api/casos`);
                                const encontradaCaso = resCasos.data.find(h => h.id == id);
                                if (encontradaCaso) {
                                    const hist = await traducirAlVuelo(encontradaCaso);
                                    setHistoria(hist);
                                    setEsRelatoAdmin(false);
                                    setEsNoticia(false);
                                    setEsMisterio(false);
                                    setEsCaso(true);
                                } else {
                                    setHistoria(null);
                                }
                            } catch (e) {
                                setHistoria(null);
                            }
                        }
                    }
                }
            }
        } catch (err) {
            console.error("❌ Error al recuperar el relato del búnker", err);
            const initialH = getInitialHistoria();
            if (initialH && String(initialH.id) === String(id)) {
                setHistoria(initialH);
            }
        } finally {
            setCargando(false);
            if (forceTranslationUpdate) forceTranslationUpdate();
        }
    };

    useEffect(() => {
        window.scrollTo(0, 0); // SUBIDA AUTOMÁTICA AL CARGAR
        const initialH = getInitialHistoria();
        if (initialH && String(initialH.id) === String(id) && language !== 'en') {
            setHistoria(initialH);
            setCargando(false);
            // Refrescar siempre en segundo plano desde la API para reflejar ediciones recientes del panel admin
            obtenerHistoria(true);
        } else {
            obtenerHistoria(false);
        }
        
        // Prime the voices database on mobile/Safari
        if (window.speechSynthesis) {
            window.speechSynthesis.getVoices();
        }
        
        return () => {
            if (window.speechSynthesis) {
                reproduciendoAudioRef.current = false;
                window.speechSynthesis.cancel();
            }
        };
    }, [id, language, src]);

    const enviarComentario = async (e) => {
        e.preventDefault();
        if (!nick.trim() || !nuevoComentario.trim()) return;

        setEnviando(true);
        try {
            await axios.post(`${API_BASE_URL}/api/comentarios/${currentItemKey}`, {
                agente: nick,
                mensaje: nuevoComentario
            });
            setNuevoComentario('');
            localStorage.setItem('agente_nick', nick);
            cargarComentarios();
        } catch (err) {
            alert("Error al enviar la transmisión.");
        } finally {
            setEnviando(false);
        }
    };

    const borrarComentario = async (id) => {
        if (!window.confirm("¿ELIMINAR ESTA COMUNICACIÓN DEL ARCHIVO?")) return;
        try {
            await axios.delete(`${API_BASE_URL}/api/comentarios/${id}`);
            cargarComentarios();
        } catch (err) {
            alert("Error al borrar.");
        }
    };

    const renderComentariosBox = (isSideBySide = false) => {
        if (!comentarios || comentarios.length === 0) return null;
        return (
            <div className="comentarios-container" style={isSideBySide ? {
                flex: '1.5 1 400px',
                minWidth: '300px',
                margin: 0,
                maxWidth: 'none',
                width: '100%',
                boxSizing: 'border-box'
            } : {
                marginTop: '40px',
                borderTop: '1px solid rgba(0, 0, 0, 0.08)',
                paddingTop: '25px'
            }}>
                <h4 style={{ fontSize: '0.85rem', color: '#9c4221', fontFamily: 'monospace', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '15px' }}>
                    💬 {language === 'en' ? 'ARCHIVED COMMUNICATIONS' : 'COMUNICACIONES DEL EXPEDIENTE'}
                </h4>

                <div className="lista-comentarios">
                    {comentarios.map((c) => (
                        <div key={c.id} className="comentario-card fade-in">
                            <div className="comentario-header">
                                <span className="comentario-agente">👤 {c.agente?.toUpperCase()}</span>
                                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                                    <span className="comentario-fecha">{new Date(c.fecha).toLocaleString()}</span>
                                    {isAdmin && (
                                        <button onClick={() => borrarComentario(c.id)} className="btn-borrar-comentario">
                                            🗑️
                                        </button>
                                    )}
                                </div>
                            </div>
                            <p className="comentario-mensaje">{c.mensaje}</p>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    // TÍTULO DINÁMICO: Analytics y pestaña registran el título exacto de cada artículo
    useEffect(() => {
        if (!historia || !historia.titulo) return;
        document.title = `${historia.titulo} | Expediente X Granaíno`;
        return () => {
            document.title = 'Expediente X Granaíno | Investigación OVNI y Fenómenos Paranormales en Granada';
        };
    }, [historia]);

    // AVISO VISUAL DE "ENLACE COPIADO"
    const [avisoCopiado, setAvisoCopiado] = useState('');
    const avisoTimerRef = useRef(null);
    const mostrarAvisoCopiado = (mensaje) => {
        setAvisoCopiado(mensaje);
        if (avisoTimerRef.current) clearTimeout(avisoTimerRef.current);
        avisoTimerRef.current = setTimeout(() => setAvisoCopiado(''), 2500);
    };
    useEffect(() => () => { if (avisoTimerRef.current) clearTimeout(avisoTimerRef.current); }, []);

    const compartirHistoria = (red) => {
        if (!historia) return;

        // URL limpia y canónica por sección para compartir directamente en Facebook, Pinterest, WhatsApp, etc.
        let url = `${window.location.origin}/expedientes/${historia.id}`;
        if (esCaso || src === 'casos') url = `${window.location.origin}/casos-abiertos/${historia.id}`;
        else if (esMisterio || src === 'misterios') url = `${window.location.origin}/misterios-historicos/${historia.id}`;
        else if (esNoticia || src === 'noticias') url = `${window.location.origin}/noticias/${historia.id}`;

        // Inteligencia de Etiquetas por Categoría
        let tagsTexto = '';
        let hashtagsTwitter = 'ExpedienteXGranaino,Misterio,Granada';

        if (esCaso) {
            tagsTexto = '#TrueCrime #CronicaNegra #CasosReales #MisterioGranada #Investigacion #Granada #ExpedienteXGranaino';
            hashtagsTwitter = 'TrueCrime,CronicaNegra,CasosReales,MisterioGranada,ExpedienteXGranaino,Granada';
        } else if (esMisterio) {
            tagsTexto = '#MisteriosHistoricos #HistoriaOculta #Leyendas #AndaluciaMagica #Granada #ExpedienteXGranaino #Secretos';
            hashtagsTwitter = 'MisteriosHistoricos,HistoriaOculta,Leyendas,AndaluciaMagica,Granada,ExpedienteX';
        } else if (esNoticia) {
            tagsTexto = '#UltimaHora #NoticiasMisterio #AlertaParanormal #Granada #ExpedienteXGranaino #FenomenoOVNI';
            hashtagsTwitter = 'UltimaHora,NoticiasMisterio,AlertaParanormal,Granada,ExpedienteXGranaino';
        } else {
            tagsTexto = '#OVNI #Ufologia #FenomenoParanormal #Misterio #Granada #ExpedienteXGranaino #Desclasificado #UFO';
            hashtagsTwitter = 'OVNI,Ufologia,FenomenoParanormal,Misterio,Granada,ExpedienteXGranaino,UFO';
        }

        const tituloLimpio = (historia.titulo || 'Expediente X Granaíno').toUpperCase();
        const textoCompartir = `🛸 ¡EVIDENCIA DESCLASIFICADA! "${tituloLimpio}"\n\n👁️ Léelo y analízalo en el Búnker:\n\n${tagsTexto}`;
        const textoTwitter = `🛸 ¡EVIDENCIA DESCLASIFICADA! "${tituloLimpio}"\n\n👁️ Léelo en el Búnker de Expediente X:`;

        if (red === 'copiar') {
            try {
                navigator.clipboard.writeText(url)
                    .then(() => mostrarAvisoCopiado('✅ ¡Enlace copiado!'))
                    .catch(() => mostrarAvisoCopiado('No se pudo copiar. Cópialo de la barra del navegador.'));
            } catch (err) {
                mostrarAvisoCopiado('No se pudo copiar. Cópialo de la barra del navegador.');
            }
            return;
        }

        // Pinterest: SIEMPRE enlace directo (PC y móvil) con la imagen del expediente en URL absoluta
        if (red === 'pinterest') {
            const rawImg = historia.imagen_url || historia.url_imagen || '';
            let imgAbsoluta = 'https://expedientexgranaino.com/social-preview.png';
            if (rawImg) {
                const rutaImg = rawImg.startsWith('http') ? rawImg : `${API_BASE_URL}/imagenes/${rawImg.split('/').pop()}`;
                try {
                    imgAbsoluta = new URL(rutaImg, window.location.origin).href;
                } catch (e) {
                    imgAbsoluta = rutaImg;
                }
            }
            const descPin = `${tituloLimpio} — Expediente X Granaíno`;
            const linkPin = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&media=${encodeURIComponent(imgAbsoluta)}&description=${encodeURIComponent(descPin)}`;
            window.open(linkPin, '_blank', 'noopener,noreferrer');
            return;
        }

        // En móviles: Si el navegador soporta navigator.share, usar el menú nativo del teléfono
        // Esto permite compartir directamente a la APP OFICIAL de Facebook (Grupos, Feed, Historias) con imagen
        const esMovil = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        if (esMovil && navigator.share && (red === 'facebook' || red === 'fbhistoria')) {
            navigator.share({
                title: historia.titulo || 'Expediente X Granaíno',
                url: url
            }).catch(() => {});
            return;
        }

        // Para el resto de redes en móvil (WhatsApp, etc.)
        if (esMovil && navigator.share && red !== 'facebook' && red !== 'whatsapp') {
            try {
                navigator.share({
                    title: historia.titulo || 'Expediente X Granaíno',
                    text: textoCompartir,
                    url: url
                });
                return;
            } catch (err) {
                console.log("Fallo al usar navigator.share nativo", err);
            }
        }

        // Enlaces directos para PC o navegadores sin share nativo
        let link = '';
        if (red === 'fbhistoria') {
            link = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
        } else if (red === 'whatsapp') {
            link = `https://api.whatsapp.com/send?text=${encodeURIComponent(textoCompartir + '\n' + url)}`;
        } else if (red === 'facebook') {
            link = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
        } else if (red === 'twitter') {
            link = `https://x.com/intent/tweet?text=${encodeURIComponent(textoTwitter)}&url=${encodeURIComponent(url)}&hashtags=${encodeURIComponent(hashtagsTwitter)}`;
        } else if (red === 'pinterest') {
            const imgUrl = encodeURIComponent(historia.imagen_url || 'https://expedientexgranaino.com/social-preview.png');
            const descPinterest = encodeURIComponent(`${tituloLimpio} — Expediente X Granaíno`);
            link = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&media=${imgUrl}&description=${descPinterest}`;
        }

        if (link) {
            window.open(link, '_blank', 'noopener,noreferrer');
        }
    };

    if (cargando) return (
        <div className="admin-dashboard">
            <div className="radar-loader-container" style={{ marginTop: '100px' }}>
                <div className="radar-loader"></div>
                <p style={{ color: 'var(--color-principal)', textAlign: 'center', fontFamily: 'Courier New' }}>
                    {t('readDecrypting')}
                </p>
            </div>
        </div>
    );

    if (!historia) return (
        <div className="admin-dashboard">
            <div className="glass-card" style={{ marginTop: '100px', textAlign: 'center' }}>
                <p style={{ color: '#ff4444' }}>{t('readNotFound')}</p>
                <button onClick={() => navigate(-1)} className="forms-btn-submit" style={{ width: 'auto', marginTop: '20px' }}>
                    {t('readBack')}
                </button>
            </div>
        </div>
    );

    return (
        <div className="admin-dashboard fade-in lectura-page-wrapper" style={{ background: '#F8F9FA', minHeight: '100vh', padding: '20px 10px' }}>
            <div className="glass-card full-width lectura-card-centered" style={{ textAlign: 'left', marginTop: '20px', maxWidth: '840px', margin: '20px auto 40px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '35px 30px', boxShadow: '0 4px 25px rgba(0,0,0,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', gap: '10px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                            onClick={() => navigate(-1)}
                            className="btn-nav-tactico"
                            style={{ background: '#FFF7ED', color: '#9c4221', padding: '8px 16px', cursor: 'pointer', border: '1px solid #fed7aa', borderRadius: '4px', fontWeight: 'bold', fontSize: '0.78rem', fontFamily: 'monospace', display: 'inline-flex', alignItems: 'center', gap: '6px', transition: '0.2s ease' }}
                        >
                            ⬅ {t('readBack')}
                        </button>
                        <button
                            onClick={() => navigate('/')}
                            className="btn-nav-tactico"
                            style={{ background: '#FFF7ED', color: '#9c4221', padding: '8px 16px', cursor: 'pointer', border: '1px solid #fed7aa', borderRadius: '4px', fontWeight: 'bold', fontSize: '0.78rem', fontFamily: 'monospace', display: 'inline-flex', alignItems: 'center', gap: '6px', transition: '0.2s ease' }}
                        >
                            🏠 {language === 'en' ? 'HOME' : 'VOLVER A INICIO'}
                        </button>
                    </div>
                </div>

                <h1 style={{ textAlign: 'left', color: '#9c4221', borderBottom: '2px solid #9c4221', paddingBottom: '15px', fontFamily: "'Merriweather', Georgia, serif", fontSize: '1.85rem', fontWeight: '800', letterSpacing: '-0.5px', margin: '15px 0' }}>
                    {historia.titulo ? historia.titulo.toUpperCase() : t('readNoTitle')}
                </h1>

                <div className="meta-lectura" style={{ color: '#64748B', fontFamily: 'monospace', marginBottom: '25px', fontSize: '0.85rem', lineHeight: '1.8' }}>
                    <p style={{ margin: '4px 0' }}>EXPEDIENTE: <span style={{ color: '#9c4221', fontWeight: 'bold' }}>#{historia.id}</span></p>
                    <p style={{ margin: '4px 0' }}>SECCIÓN: <span style={{ color: '#9c4221', fontWeight: 'bold' }}>
                        {esRelatoAdmin ? t('readAdminStory') : esCaso ? 'CASO REAL / TRUE CRIME' : esMisterio ? 'MISTERIO HISTÓRICO' : esNoticia ? 'NOTICIA' : t('readAgentRegistry')}
                    </span></p>
                    <p style={{ margin: '4px 0' }}>INVESTIGACIÓN Y REDACCIÓN: <span style={{ color: '#1E293B', fontWeight: 'bold' }}>
                        {(() => {
                            const raw = (historia.usuario_nombre || historia.agente || '').trim();
                            if (!raw || raw.toLowerCase() === 'administrador' || raw.toLowerCase() === 'admin' || raw.toUpperCase() === 'ALTO MANDO') {
                                return 'JOSÉ MORENO JIMÉNEZ';
                            }
                            return raw.toUpperCase();
                        })()}
                    </span></p>
                    {(historia.fecha || historia.created_at) && (
                        <p style={{ margin: '4px 0' }}>DOCUMENTADO: <span style={{ color: '#475569' }}>
                            {new Date(historia.fecha || historia.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })}
                        </span></p>
                    )}
                    {comentarios.length > 0 && (
                        <p style={{ marginTop: '8px' }}>
                            <span 
                                onClick={() => {
                                    const el = document.querySelector('.comentarios-container');
                                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                                }} 
                                style={{ 
                                    color: '#9c4221', 
                                    cursor: 'pointer', 
                                    textDecoration: 'underline',
                                    fontWeight: 'bold',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                            >
                                💬 {language === 'en' ? 'ARCHIVED COMMENTS:' : 'COMUNICACIONES REGISTRADAS:'} {comentarios.length}
                            </span>
                        </p>
                    )}
                    {capturasEvidencias && capturasEvidencias.length > 0 && (
                        <div style={{ marginTop: '12px' }}>
                            <button
                                type="button"
                                className="btn-galeria-header"
                                onClick={() => {
                                    setGaleriaAbierta(true);
                                    setTimeout(() => {
                                        const el = document.querySelector('.galeria-evidencias-seccion');
                                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                                    }, 60);
                                }}
                            >
                                <span style={{ fontSize: '1.05rem', lineHeight: 1 }}>📷</span>
                                <span>
                                    {language === 'en' ? 'VISUAL GALLERY' : 'GALERÍA VISUAL'}
                                </span>
                                <span className="btn-galeria-header-count">
                                    {capturasEvidencias.length} {language === 'en' ? 'PHOTOS' : 'FOTOS'}
                                </span>
                                <span style={{ fontSize: '0.85rem', opacity: 0.85 }}>↓</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* IMAGEN PRINCIPAL DE LA NOTICIA / EXPEDIENTE — EFECTO CINEMATOGRÁFICO AMBIENTAL */}
                {(historia.imagen_url || historia.url_imagen) && (() => {
                    const rawImg = historia.imagen_url || historia.url_imagen || '';
                    const imgUrl = (historia.imagen_url && historia.imagen_url.startsWith('http')) 
                        ? historia.imagen_url 
                        : (historia.url_imagen && historia.url_imagen.startsWith('http'))
                        ? historia.url_imagen
                        : `${API_BASE_URL}/imagenes/${rawImg.split('/').pop()}`;
                    const seccionKey = esMisterio ? 'misterios_historicos' : esNoticia ? 'noticias' : esCaso ? 'casos_abiertos' : 'expedientes';
                    const mostrarPieIA = !esImagenRealOArchivo(seccionKey, historia.id, rawImg);

                    return (
                        <figure style={{ margin: '0 auto 30px auto', maxWidth: '820px', width: '100%' }}>
                            <div className="portada-lectura" style={{ marginBottom: mostrarPieIA ? '6px' : 0 }}>
                                <div className="portada-backdrop-ambient" style={{ backgroundImage: `url(${imgUrl})` }} />
                                {/* MARCADOR TIPO PIN / CHUPACHUPS PARA LOCALIZAR EN MAPA SIN TAPAR LA CARA */}
                                {historia.latitud && historia.longitud && parseFloat(historia.latitud) !== 0 && (
                                    <button
                                        onClick={() => navigate('/lugares', { state: { lat: historia.latitud, lng: historia.longitud, noticiaId: (esMisterio ? 'misterio-' : esNoticia ? 'noticia-' : esCaso ? 'caso-' : 'exp-') + historia.id } })}
                                        className="btn-localizar-portada"
                                        title={t('readLocateRadar') || "Localizar en el radar"}
                                        aria-label={t('readLocateRadar') || "Localizar en el radar"}
                                    >
                                        <MapPin size={20} className="icono-pin-radar" />
                                    </button>
                                )}
                                <img 
                                    src={imgUrl} 
                                    alt="Portada de la Evidencia"
                                    className="lectura-imagen-portada"
                                    style={{ objectPosition: historia.imagen_posicion || 'center center' }}
                                    onLoad={(e) => { e.target.style.opacity = 1; }}
                                    onError={(e) => { 
                                        console.error("Fallo carga imagen:", e.target.src);
                                        e.target.style.display = 'none'; 
                                    }}
                                />
                            </div>
                            {mostrarPieIA && (
                                <figcaption style={{
                                    textAlign: 'right',
                                    fontSize: '0.73rem',
                                    color: '#6b7280',
                                    fontStyle: 'italic',
                                    fontFamily: "'Merriweather', Georgia, serif",
                                    padding: '2px 4px 0 4px',
                                    lineHeight: 1.4
                                }}>
                                    {language === 'en' ? 'Image recreated by AI' : 'Imagen recreada por IA'}
                                </figcaption>
                            )}
                        </figure>
                    );
                })()}

                {/* BOTÓN DE ACCESO DIRECTO / DESPLEGABLE A LA GALERÍA DE EVIDENCIAS */}
                {capturasEvidencias && capturasEvidencias.length > 0 && (
                    <div style={{
                        display: 'flex',
                        justifyContent: 'center',
                        margin: '14px 0 10px 0'
                    }}>
                        <button
                            type="button"
                            onClick={() => {
                                setGaleriaAbierta(true);
                                setTimeout(() => {
                                    const el = document.getElementById('seccion-galeria-evidencias');
                                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                                }, 80);
                            }}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                background: '#FFF7ED',
                                color: '#9c4221',
                                border: '1px solid #FDBA74',
                                padding: '10px 22px',
                                borderRadius: '30px',
                                fontWeight: '800',
                                fontFamily: "'Inter', sans-serif",
                                fontSize: '0.82rem',
                                letterSpacing: '0.3px',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                boxShadow: '0 2px 8px rgba(156, 66, 33, 0.12)'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background = '#FFEDD5'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = '#FFF7ED'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                            📷 <span>{language === 'en' ? 'VIEW VISUAL GALLERY OF THE CASE' : 'VER GALERÍA VISUAL DEL CASO'} ({capturasEvidencias.length} {language === 'en' ? 'IMAGES' : 'IMÁGENES'}) ↓</span>
                        </button>
                    </div>
                )}

                {/* BOTÓN AMAZON DESTACADO BAJO LA IMAGEN — SIEMPRE VISIBLE SI HAY LIBRO */}
                {(biblioData && biblioData.length > 0) && (
                    <div style={{
                        display: 'flex',
                        justifyContent: 'center',
                        margin: '18px 0 10px 0'
                    }}>
                        <a
                            href={biblioData[0].link}
                            target="_blank"
                            rel="noopener noreferrer"
                            id="ref-cta-portada"
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '10px',
                                background: '#2D5A43',
                                color: '#fff',
                                fontWeight: '700',
                                fontFamily: "'Merriweather', Georgia, serif",
                                fontSize: '0.85rem',
                                letterSpacing: '0.5px',
                                padding: '12px 28px',
                                borderRadius: '4px',
                                textDecoration: 'none',
                                border: '1px solid #3a7a5a',
                                transition: 'all 0.2s ease',
                                textTransform: 'uppercase'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background='#3a7a5a'; e.currentTarget.style.transform='scale(1.02)'; }}
                            onMouseLeave={e => { e.currentTarget.style.background='#2D5A43'; e.currentTarget.style.transform='scale(1)'; }}
                        >
                            📚 <span>{language === 'en' ? 'RECOMMENDED BOOK — VIEW DETAILS' : 'LIBRO RECOMENDADO — VER DETALLES'}</span>
                        </a>
                    </div>
                )}
                {(!biblioData || biblioData.length === 0) && bannerData && (
                    <div style={{
                        display: 'flex',
                        justifyContent: 'center',
                        margin: '18px 0 10px 0'
                    }}>
                        <a
                            href={bannerData.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            id="ref-banner-cta-portada"
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '10px',
                                background: '#9c4221',
                                color: '#fff',
                                fontWeight: '700',
                                fontFamily: "'Merriweather', Georgia, serif",
                                fontSize: '0.85rem',
                                letterSpacing: '0.5px',
                                padding: '12px 28px',
                                borderRadius: '4px',
                                textDecoration: 'none',
                                border: '1px solid #7a3319',
                                transition: 'all 0.2s ease',
                                textTransform: 'uppercase'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background='#7a3319'; e.currentTarget.style.transform='scale(1.02)'; }}
                            onMouseLeave={e => { e.currentTarget.style.background='#9c4221'; e.currentTarget.style.transform='scale(1)'; }}
                        >
                            📚 <span>{language === 'en' ? 'RECOMMENDED BOOK — VIEW DETAILS' : 'LIBRO RECOMENDADO — VER DETALLES'}</span>
                        </a>
                    </div>
                )}

                <div className="cuerpo-historia" style={{
                    color: '#1E293B',
                    lineHeight: '1.85',
                    fontSize: '1.15rem',
                    whiteSpace: 'normal',
                    overflowWrap: 'break-word',
                    fontFamily: "'Merriweather', Georgia, serif",
                    background: '#FFFFFF',
                    padding: '20px 0',
                    maxWidth: '100%',
                    margin: '0 auto'
                }}>


                    {/* BOTÓN ROBOCOP (TTS) */}
                    <div style={{ marginBottom: '25px', textAlign: 'center' }}>
                        <button
                            onClick={() => {
                                if (!window.speechSynthesis) return;
                                
                                if (reproduciendoAudio) {
                                    detenerKeepAlive();
                                    window.speechSynthesis.cancel();
                                    reproduciendoAudioRef.current = false;
                                    setReproduciendoAudio(false);
                                    audioIndexRef.current = 0;
                                } else {
                                    window.speechSynthesis.cancel(); // Flush stuck state
                                    
                                    const textoAConversar = historia.contenido || historia.cuerpo || "";
                                    const textoLimpio = textoAConversar
                                        .replace(/<[^>]*>?/gm, '')
                                        .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
                                        .replace(/\s+/g, ' ').trim();
                                    
                                    if (!textoLimpio) return;
                                    
                                    const chunks = splitText(textoLimpio, 180);
                                    audioChunksRef.current = chunks;
                                    audioIndexRef.current = 0;
                                    reproduciendoAudioRef.current = true;
                                    setReproduciendoAudio(true);
                                    iniciarKeepAlive();
                                    
                                    reproducirSiguienteChunk();
                                }
                            }}
                            style={{
                                background: reproduciendoAudio ? '#fee2e2' : '#FFF7ED',
                                color: reproduciendoAudio ? '#dc2626' : '#9c4221',
                                border: reproduciendoAudio ? '1px solid #dc2626' : '1px solid #fed7aa',
                                padding: '10px 20px',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                fontFamily: "'Merriweather', Georgia, serif",
                                fontSize: '0.8rem',
                                width: '100%',
                                borderRadius: '4px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px'
                            }}
                        >
                            {reproduciendoAudio ? (
                                <>⏹️ {language === 'en' ? 'STOP AUDIO (A.I. VOICE)' : 'DETENER AUDIO (VOZ I.A.)'}</>
                            ) : (
                                <>🔊 {language === 'en' ? 'LISTEN AUDIO (A.I. VOICE)' : 'ESCUCHAR RELATO (VOZ I.A.)'}</>
                            )}
                        </button>
                    </div>

                    {/* BANNER AMAZON DINÁMICO */}
                    {bannerData && <ReferenceBanner {...bannerData} />}

                    {renderizarTextoConMedios(historia.contenido || historia.cuerpo || t('readNoContent'))}
                    
                    {/* ENLACE Y FUENTE OFICIAL DEL CASO (DOCUMENTACIÓN EXTERNA) */}
                    {(() => {
                        const fuenteReal = historia.fuente_url || historia.url_externa || historia.fuente || null;
                        if (!fuenteReal) return null;
                        const esYt = extractYouTubeId(fuenteReal);
                        // Si es YouTube y además ya tenemos youtube_url específica diferente, podemos seguir mostrando la fuente
                        let dominioFuente = '';
                        try {
                            const urlObj = new URL(fuenteReal.startsWith('http') ? fuenteReal : `https://${fuenteReal}`);
                            dominioFuente = urlObj.hostname.replace('www.', '');
                        } catch (e) {
                            dominioFuente = 'Fuente oficial';
                        }

                        return (
                            <div style={{
                                marginTop: '35px',
                                marginBottom: '25px',
                                padding: '18px 22px',
                                background: '#FFFDF9',
                                border: '1px solid #fed7aa',
                                borderLeft: '4px solid #9c4221',
                                borderRadius: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: '15px',
                                boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
                            }}>
                                <div>
                                    <span style={{ display: 'block', color: '#9c4221', fontSize: '0.75rem', fontFamily: 'monospace', fontWeight: 'bold', letterSpacing: '1px', textTransform: 'uppercase' }}>
                                        📑 DOCUMENTACIÓN Y FUENTE OFICIAL
                                    </span>
                                    <span style={{ color: '#555', fontSize: '0.88rem', fontFamily: 'Merriweather, Georgia, serif' }}>
                                        {dominioFuente ? `Referencia externa verificada: ${dominioFuente}` : 'Acceso a la fuente original del informe'}
                                    </span>
                                </div>
                                <a 
                                    href={fuenteReal} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        textDecoration: 'none',
                                        padding: '10px 20px',
                                        background: '#9c4221',
                                        color: '#FFFFFF',
                                        fontWeight: 'bold',
                                        fontSize: '0.82rem',
                                        letterSpacing: '0.5px',
                                        borderRadius: '4px',
                                        fontFamily: 'monospace',
                                        boxShadow: '0 2px 8px rgba(156, 66, 33, 0.25)',
                                        transition: 'all 0.2s ease'
                                    }}
                                    onMouseEnter={e => { e.currentTarget.style.background = '#7c3318'; }}
                                    onMouseLeave={e => { e.currentTarget.style.background = '#9c4221'; }}
                                >
                                    🌐 {language === 'en' ? 'VIEW ORIGINAL SOURCE ↗' : 'CONSULTAR FUENTE ORIGINAL ↗'}
                                </a>
                            </div>
                        );
                    })()}
                    
                    {/* ARCHIVO FOTOGRÁFICO Y GALERÍA DE EVIDENCIAS DEL CASO */}
                    {capturasEvidencias && capturasEvidencias.length > 0 && (
                        <div className="galeria-evidencias-seccion" id="seccion-galeria-evidencias">
                            <div 
                                className="galeria-evidencias-header" 
                                onClick={() => setGaleriaAbierta(!galeriaAbierta)}
                                style={{ cursor: 'pointer', userSelect: 'none' }}
                                title="Haz clic para plegar o desplegar la galería fotográfica"
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                    <span style={{ color: '#9c4221' }}>📷 {language === 'en' ? 'VISUAL GALLERY AND CASE ARCHIVE' : 'GALERÍA VISUAL Y ARCHIVO DEL CASO'}</span>
                                    <span style={{ fontSize: '0.75rem', color: '#64748B', fontFamily: 'monospace', fontWeight: 'bold', background: '#F1F5F9', padding: '2px 8px', borderRadius: '4px', border: '1px solid #E2E8F0' }}>
                                        {capturasEvidencias.length} {language === 'en' ? 'IMAGES' : 'IMÁGENES'}
                                    </span>
                                </div>
                                <button 
                                    type="button" 
                                    style={{ 
                                        background: '#9c4221', 
                                        color: '#FFFFFF', 
                                        border: '1px solid #7c3318', 
                                        borderRadius: '4px', 
                                        padding: '6px 14px', 
                                        fontFamily: 'monospace', 
                                        fontSize: '0.75rem', 
                                        fontWeight: 'bold', 
                                        cursor: 'pointer' 
                                    }}
                                >
                                    {galeriaAbierta ? (language === 'en' ? '▲ FOLD GALLERY' : '▲ PLEGAR GALERÍA') : (language === 'en' ? '▼ VIEW IMAGES' : '▼ VER IMÁGENES')}
                                </button>
                            </div>
                            
                            {galeriaAbierta && (
                                <>
                                    <div className="galeria-evidencias-grid fade-in">
                                        {capturasEvidencias.map((url, idx) => {
                                            const esCapIA = esUrlCapturaIA(url);
                                            return (
                                                <figure 
                                                    key={idx} 
                                                    className="galeria-evidencia-item"
                                                    style={{ margin: 0 }}
                                                    onClick={() => {
                                                        setZoomNivel(1);
                                                        setPanPosition({ x: 0, y: 0 });
                                                        setCapturaExpandida(url);
                                                    }}
                                                    title={language === 'en' ? 'Click to enlarge image' : 'Clic para ampliar imagen'}
                                                >
                                                    <img 
                                                        src={url} 
                                                        alt={esCapIA ? `Imagen recreada por IA ${idx + 1}` : `Fotografía documental ${idx + 1}`} 
                                                        referrerPolicy="no-referrer"
                                                        onError={(e) => { 
                                                            if (e.target.src && e.target.src.includes('maxres')) {
                                                                e.target.src = e.target.src.replace('maxres', 'hq');
                                                            } else {
                                                                console.error("Fallo carga evidencia:", e.target.src);
                                                                e.target.style.opacity = '0.3';
                                                            }
                                                        }}
                                                    />
                                                    <figcaption className="galeria-evidencia-badge" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                                        <span>🔍 {language === 'en' ? `IMAGE #${idx + 1} · ENLARGE` : `IMAGEN #${idx + 1} · AMPLIAR`}</span>
                                                        {esCapIA && (
                                                            <span style={{ fontSize: '0.68rem', color: '#6b7280', fontStyle: 'italic', fontWeight: 'normal', textTransform: 'none' }}>
                                                                {language === 'en' ? 'Image recreated by AI' : 'Imagen recreada por IA'}
                                                            </span>
                                                        )}
                                                    </figcaption>
                                                </figure>
                                            );
                                        })}
                                    </div>
                                    <div style={{ marginTop: '18px', textAlign: 'center' }}>
                                        <button 
                                            type="button" 
                                            onClick={() => setGaleriaAbierta(false)}
                                            style={{ 
                                                background: '#FFFFFF', 
                                                color: '#475569', 
                                                border: '1px solid #CBD5E1', 
                                                borderRadius: '4px', 
                                                padding: '7px 18px', 
                                                fontFamily: 'monospace', 
                                                fontSize: '0.75rem', 
                                                fontWeight: 'bold',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s ease'
                                            }}
                                            onMouseEnter={e => { e.currentTarget.style.color = '#9c4221'; e.currentTarget.style.borderColor = '#9c4221'; }}
                                            onMouseLeave={e => { e.currentTarget.style.color = '#475569'; e.currentTarget.style.borderColor = '#CBD5E1'; }}
                                        >
                                            ▲ {language === 'en' ? 'FOLD PHOTO GALLERY' : 'PLEGAR GALERÍA DE FOTOS'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                    
                    {/* REPRODUCTOR DE VÍDEO YOUTUBE OFICIAL (SOPORTA 1 O VARIOS VÍDEOS SEPARADOS POR COMA) */}
                    {(() => {
                        const ytCandidate = historia.youtube_url || 
                                           (historia.fuente_url && /youtu/i.test(historia.fuente_url) ? historia.fuente_url : null) ||
                                           (historia.video_url && /youtu/i.test(historia.video_url) ? historia.video_url : null) ||
                                           (historia.url && /youtu/i.test(historia.url) ? historia.url : null);
                        const videosYt = extractYouTubeVideos(ytCandidate);
                        const ytSubscribeBtn = (
                            <div style={{ marginTop: '14px' }}>
                                <a
                                    href="https://www.youtube.com/channel/UCmxaLFbbNA6O2FtIYvZ6yUA?sub_confirmation=1"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-youtube-suscribirse"
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        background: '#CC0000',
                                        color: '#ffffff',
                                        padding: '12px 24px',
                                        borderRadius: '8px',
                                        fontFamily: "'Merriweather', Georgia, serif",
                                        fontWeight: 'bold',
                                        fontSize: '0.9rem',
                                        letterSpacing: '0.4px',
                                        textDecoration: 'none',
                                        boxShadow: '0 4px 12px rgba(204, 0, 0, 0.3)'
                                    }}
                                >
                                    ▶ {language === 'en' ? 'SUBSCRIBE TO OUR OFFICIAL YOUTUBE CHANNEL' : 'SUSCRÍBETE GRATIS AL CANAL DE YOUTUBE'}
                                </a>
                            </div>
                        );
                        if (videosYt.length === 0) {
                            return (
                                <div style={{ margin: '30px 0', padding: '18px 22px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px', textAlign: 'center' }}>
                                    <p style={{ margin: '0 0 6px 0', fontSize: '0.95rem', fontWeight: 'bold', color: '#991B1B', fontFamily: 'Merriweather, serif' }}>
                                        🎬 {language === 'en' ? 'Expediente X Granaíno on YouTube' : 'Expediente X Granaíno en YouTube'}
                                    </p>
                                    <p style={{ margin: '0 0 10px 0', fontSize: '0.85rem', color: '#444', fontFamily: 'Merriweather, serif', lineHeight: '1.5' }}>
                                        {language === 'en'
                                            ? 'Watch our cases in video format and support the research by subscribing for free.'
                                            : 'Descubre nuestros expedientes en vídeo y apoya la investigación suscribiéndote gratis a nuestro canal oficial.'}
                                    </p>
                                    {ytSubscribeBtn}
                                </div>
                            );
                        }
                        if (videosYt.length === 1) {
                            return (
                                <div style={{ margin: '30px 0', textAlign: 'center' }}>
                                    <div style={{
                                        position: 'relative',
                                        paddingBottom: '56.25%',
                                        height: 0,
                                        overflow: 'hidden',
                                        borderRadius: '8px',
                                        border: '1px solid #E2E8F0',
                                        boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
                                        maxWidth: '680px',
                                        margin: '0 auto',
                                        background: '#000'
                                    }}>
                                        <iframe 
                                            style={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                width: '100%',
                                                height: '100%',
                                                border: 0
                                            }}
                                            src={`https://www.youtube.com/embed/${videosYt[0].id}`}
                                            title="Video YouTube - Expediente X Granaíno"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        />
                                    </div>
                                    <p style={{ color: '#9c4221', fontSize: '0.8rem', marginTop: '10px', marginBottom: '4px', fontFamily: 'monospace', letterSpacing: '1px', fontWeight: 'bold' }}>
                                        🎬 VÍDEO DEL EXPEDIENTE (CANAL OFICIAL)
                                    </p>
                                    {ytSubscribeBtn}
                                </div>
                            );
                        }
                        return (
                            <div style={{ margin: '30px 0', textAlign: 'center' }}>
                                <p style={{ color: '#9c4221', fontSize: '0.85rem', marginBottom: '16px', fontFamily: 'monospace', letterSpacing: '1px', fontWeight: 'bold' }}>
                                    🎬 {language === 'en' ? 'CASE VIDEOS (OFFICIAL CHANNEL)' : `VÍDEOS DEL EXPEDIENTE (${videosYt.length} PARTES)`}
                                </p>
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                                    gap: '18px',
                                    maxWidth: '720px',
                                    margin: '0 auto',
                                    alignItems: 'start'
                                }}>
                                    {videosYt.map((vid, idx) => (
                                        <div key={vid.id} style={{ width: '100%' }}>
                                            <div style={{
                                                fontSize: '0.78rem',
                                                fontWeight: 'bold',
                                                fontFamily: 'monospace',
                                                letterSpacing: '1px',
                                                color: '#1E293B',
                                                marginBottom: '8px'
                                            }}>
                                                ▶ {language === 'en' ? `PART ${idx + 1}` : `PARTE ${idx + 1}`}
                                            </div>
                                            <div style={{
                                                position: 'relative',
                                                paddingBottom: vid.isShort ? '145%' : '56.25%',
                                                height: 0,
                                                overflow: 'hidden',
                                                borderRadius: '8px',
                                                border: '1px solid #E2E8F0',
                                                boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
                                                background: '#000'
                                            }}>
                                                <iframe
                                                    style={{
                                                        position: 'absolute',
                                                        top: 0,
                                                        left: 0,
                                                        width: '100%',
                                                        height: '100%',
                                                        border: 0
                                                    }}
                                                    src={`https://www.youtube.com/embed/${vid.id}`}
                                                    title={`Video YouTube Parte ${idx + 1} - Expediente X Granaíno`}
                                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                    allowFullScreen
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                {ytSubscribeBtn}
                            </div>
                        );
                    })()}

                    {/* BANNER DEL PRIMER LIBRO OFICIAL DEL PROYECTO */}
                    <BannerLibroVol1 variant="compact" language={language} />

                    {/* SECCIÓN DE APOYO / PROPINA KO-FI */}
                    <div style={{ marginTop: '35px', padding: '22px 24px', background: '#FFF7ED', border: '1px solid #fed7aa', borderRadius: '8px', textAlign: 'center' }}>
                        <p style={{ margin: '0 0 6px 0', fontSize: '1rem', fontWeight: 'bold', color: '#9c4221', fontFamily: 'Merriweather, serif' }}>
                            ☕ ¿Te ha gustado este artículo?
                        </p>
                        <p style={{ margin: '0 0 16px 0', fontSize: '0.88rem', color: '#444', fontFamily: 'Merriweather, serif', lineHeight: '1.6' }}>
                            Si puedes y quieres, una pequeña propina ayuda mucho a mantener el servidor y seguir investigando. ¡Gracias por tu apoyo!
                        </p>
                        <a
                            href="https://ko-fi.com/expedientexgranaino"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-kofi-cafe"
                            style={{ display: 'inline-block', background: '#9c4221', color: '#fff', padding: '10px 24px', borderRadius: '6px', fontFamily: 'monospace', fontWeight: 'bold', fontSize: '0.82rem', letterSpacing: '0.5px', textDecoration: 'none' }}
                        >
                            ☕ INVÍTANOS A UN CAFÉ
                        </a>
                    </div>

                    {/* SECCIÓN DE COMPARTIR EDITORIAL */}
                    <div style={{ marginTop: '35px', paddingTop: '25px', borderTop: '1px solid rgba(0,0,0,0.08)', textAlign: 'center' }}>
                        <p style={{ color: '#64748B', fontSize: '0.78rem', marginBottom: '14px', fontFamily: 'monospace', fontWeight: 'bold', letterSpacing: '1px', textTransform: 'uppercase' }}>
                            {language === 'en' ? 'SHARE THIS INVESTIGATION' : 'DIFUNDIR ESTA INVESTIGACIÓN'}
                        </p>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                            <button onClick={() => compartirHistoria('whatsapp')} className="btn-share-editorial share-whatsapp" title="Compartir en WhatsApp">
                                <span style={{ color: '#25D366', fontSize: '0.95rem' }}>💬</span> WhatsApp
                            </button>
                            <button onClick={() => compartirHistoria('facebook')} className="btn-share-editorial share-facebook" title="Compartir en Facebook">
                                <span style={{ color: '#1877F2', fontSize: '0.95rem' }}>📘</span> Facebook
                            </button>
                            <button onClick={() => compartirHistoria('fbhistoria')} className="btn-share-editorial share-fbhistoria" title="Compartir en Historia">
                                <span style={{ color: '#0084FF', fontSize: '0.95rem' }}>📖</span> Historia
                            </button>
                            <button onClick={() => compartirHistoria('twitter')} className="btn-share-editorial share-twitter" title="Publicar en X (Twitter)">
                                <span style={{ color: '#1E293B', fontSize: '0.9rem' }}>𝕏</span> X (Twitter)
                            </button>
                            <button onClick={() => compartirHistoria('pinterest')} className="btn-share-editorial share-pinterest" title="Guardar en Pinterest">
                                <span style={{ color: '#E60023', fontSize: '0.95rem' }}>📌</span> Pinterest
                            </button>
                            <a 
                                href="https://www.tiktok.com/@expedientexgranaino" 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="btn-share-editorial share-tiktok"
                                style={{ textDecoration: 'none', color: '#1E293B' }}
                                title="Síguenos en TikTok"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="#010101"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.47 6.27 6.27 0 0 0 1.96-4.47V8.52a8.27 8.27 0 0 0 4.81 1.54V6.69z"/></svg> TikTok
                            </a>
                            <a 
                                href="https://www.youtube.com/@expedientexgranaino" 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="btn-share-editorial share-youtube"
                                style={{ textDecoration: 'none', color: '#1E293B' }}
                                title="Canal oficial en YouTube"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="#CC0000"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/></svg> YouTube
                            </a>
                            <button onClick={() => compartirHistoria('copiar')} className="btn-share-editorial share-copiar" title="Copiar enlace al portapapeles">
                                <span style={{ color: '#64748B', fontSize: '0.95rem' }}>🔗</span> Copiar Enlace
                            </button>
                        </div>
                        {avisoCopiado && (
                            <div
                                role="status"
                                aria-live="polite"
                                style={{
                                    position: 'fixed',
                                    bottom: '24px',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    background: avisoCopiado.startsWith('✅') ? '#1e3a2b' : '#b91c1c',
                                    color: '#FFFFFF',
                                    padding: '10px 22px',
                                    borderRadius: '4px',
                                    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    letterSpacing: '0.3px',
                                    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.18)',
                                    zIndex: 10000,
                                    maxWidth: '90vw',
                                    textAlign: 'center'
                                }}
                            >
                                {avisoCopiado}
                            </div>
                        )}
                    </div>

                    {/* 🎰 BANNER COMPACTO, RELATIVO Y MODERNO: LA RULETA DEL BÚNKER */}
                    <p style={{
                        marginTop: '24px',
                        marginBottom: '18px',
                        paddingTop: '12px',
                        borderTop: '1px dashed rgba(0, 0, 0, 0.12)',
                        fontSize: '0.75rem',
                        color: '#6b7280',
                        fontStyle: 'italic',
                        fontFamily: "'Merriweather', Georgia, serif",
                        lineHeight: 1.5,
                        textAlign: 'center'
                    }}>
                        {language === 'en'
                            ? 'Editorial note: Some images in this archive may be illustrative AI recreations when no original photograph of the event is available.'
                            : 'Nota editorial: Algunas imágenes de este archivo pueden ser recreaciones ilustrativas generadas por IA cuando no se dispone de fotografía original del suceso.'}
                    </p>

                    <div className="ruleta-strip-banner">
                        <div className="ruleta-strip-info">
                            <div className="ruleta-strip-icon">🎲</div>
                            <div>
                                <div className="ruleta-strip-tag">
                                    {language === 'en' ? 'BUNKER RADAR · RANDOM ACCESS' : 'RADAR DEL BÚNKER · ACCESO ALEATORIO'}
                                </div>
                                <h4 className="ruleta-strip-title">
                                    {language === 'en' ? 'Let the Bunker pick your next secret dossier' : '¿Dejar que el azar elija tu próximo misterio?'}
                                </h4>
                                <p className="ruleta-strip-sub">
                                    {language === 'en' ? 'Spin the wheel and declassify an unexpected case' : 'Gira la ruleta y desclasifica un expediente al azar'}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => {
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                                navigate('/la-ruleta');
                            }}
                            className="ruleta-strip-btn"
                        >
                            {language === 'en' ? 'GIRAR RULETA ➔' : 'GIRAR RULETA ➔'}
                        </button>
                    </div>
                </div>
                
                {/* LAYOUT DE PIE DE EXPEDIENTE: LIBROS RECOMENDADOS */}
                {biblioData && (
                    <div className="lectura-historia-footer-layout" style={{
                        marginTop: '40px',
                        width: '100%',
                        borderTop: '1px solid rgba(0, 0, 0, 0.08)',
                        paddingTop: '25px'
                    }}>
                        <ReferenceBibliography libros={biblioData} customStyle={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }} />
                    </div>
                )}
                {renderComentariosBox(false)}

                {/* SI TE GUSTÓ ESTE MISTERIO... ARTÍCULOS RELACIONADOS */}
                <ArticulosRelacionados currentId={id} currentSrc={src} />

            </div>

            {/* MODAL LIGHTBOX DE INSPECCIÓN DE EVIDENCIA CON NAVEGACIÓN */}
            {capturaExpandida && (() => {
                const indiceActual = capturasEvidencias.indexOf(capturaExpandida);
                const total = capturasEvidencias.length;

                return (
                    <div 
                        className="modal-evidencia-lightbox fade-in" 
                        onClick={() => {
                            setZoomNivel(1);
                            setPanPosition({ x: 0, y: 0 });
                            setCapturaExpandida(null);
                        }}
                        style={{ cursor: 'pointer' }}
                    >
                        {/* Botón flotante siempre visible y fijo en la esquina superior derecha */}
                        <button 
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setZoomNivel(1);
                                setPanPosition({ x: 0, y: 0 });
                                setCapturaExpandida(null);
                            }}
                            style={{
                                position: 'fixed',
                                top: '20px',
                                right: '25px',
                                background: '#9c4221',
                                color: '#ffffff',
                                border: '2px solid #ffffff',
                                width: '46px',
                                height: '46px',
                                borderRadius: '50%',
                                fontSize: '1.3rem',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.7)',
                                zIndex: 9999999,
                                transition: 'all 0.2s ease'
                            }}
                            title={language === 'en' ? 'Close (Esc)' : 'Cerrar (Esc)'}
                            aria-label="Cerrar"
                        >
                            ✕
                        </button>

                        {/* FLECHA ANTERIOR (◀) */}
                        {total > 1 && (
                            <button
                                type="button"
                                onClick={irAnteriorEvidencia}
                                style={{
                                    position: 'fixed',
                                    left: '20px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'rgba(15, 23, 42, 0.85)',
                                    color: '#FFFFFF',
                                    border: '2px solid rgba(255, 255, 255, 0.4)',
                                    width: '54px',
                                    height: '54px',
                                    borderRadius: '50%',
                                    fontSize: '1.6rem',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '0 4px 20px rgba(0,0,0,0.6)',
                                    zIndex: 9999999,
                                    transition: 'all 0.2s ease'
                                }}
                                onMouseEnter={e => { e.currentTarget.style.background = '#9c4221'; e.currentTarget.style.borderColor = '#FFFFFF'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(15, 23, 42, 0.85)'; e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.4)'; }}
                                title={language === 'en' ? 'Previous photo (←)' : 'Fotografía anterior (←)'}
                                aria-label="Anterior"
                            >
                                ◀
                            </button>
                        )}

                        {/* FLECHA SIGUIENTE (▶) */}
                        {total > 1 && (
                            <button
                                type="button"
                                onClick={irSiguienteEvidencia}
                                style={{
                                    position: 'fixed',
                                    right: '20px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'rgba(15, 23, 42, 0.85)',
                                    color: '#FFFFFF',
                                    border: '2px solid rgba(255, 255, 255, 0.4)',
                                    width: '54px',
                                    height: '54px',
                                    borderRadius: '50%',
                                    fontSize: '1.6rem',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '0 4px 20px rgba(0,0,0,0.6)',
                                    zIndex: 9999999,
                                    transition: 'all 0.2s ease'
                                }}
                                onMouseEnter={e => { e.currentTarget.style.background = '#9c4221'; e.currentTarget.style.borderColor = '#FFFFFF'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(15, 23, 42, 0.85)'; e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.4)'; }}
                                title={language === 'en' ? 'Next photo (→)' : 'Fotografía siguiente (→)'}
                                aria-label="Siguiente"
                            >
                                ▶
                            </button>
                        )}

                        <div 
                            className="modal-evidencia-box" 
                            onClick={e => e.stopPropagation()} 
                            style={{ cursor: 'default', textAlign: 'center', position: 'relative' }}
                        >
                            {/* BARRA DE HERRAMIENTAS DE ZOOM */}
                            <div 
                                style={{
                                    marginBottom: '12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '10px',
                                    background: 'rgba(15, 23, 42, 0.92)',
                                    padding: '7px 18px',
                                    borderRadius: '30px',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                                    backdropFilter: 'blur(8px)',
                                    userSelect: 'none'
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={handleZoomOut}
                                    disabled={zoomNivel <= 1}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: zoomNivel <= 1 ? '#64748B' : '#F8FAFC',
                                        fontSize: '1.1rem',
                                        fontWeight: 'bold',
                                        cursor: zoomNivel <= 1 ? 'not-allowed' : 'pointer',
                                        padding: '2px 8px',
                                        borderRadius: '4px'
                                    }}
                                    title="Alejar Zoom (-)"
                                >
                                    🔍－
                                </button>

                                <span style={{
                                    color: '#FDBA74',
                                    fontFamily: 'monospace',
                                    fontSize: '0.85rem',
                                    fontWeight: 'bold',
                                    minWidth: '50px',
                                    textAlign: 'center'
                                }}>
                                    {Math.round(zoomNivel * 100)}%
                                </span>

                                <button
                                    type="button"
                                    onClick={handleZoomIn}
                                    disabled={zoomNivel >= 3.5}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: zoomNivel >= 3.5 ? '#64748B' : '#F8FAFC',
                                        fontSize: '1.1rem',
                                        fontWeight: 'bold',
                                        cursor: zoomNivel >= 3.5 ? 'not-allowed' : 'pointer',
                                        padding: '2px 8px',
                                        borderRadius: '4px'
                                    }}
                                    title="Acercar Zoom (+)"
                                >
                                    🔍＋
                                </button>

                                {zoomNivel > 1 && (
                                    <button
                                        type="button"
                                        onClick={handleResetZoom}
                                        style={{
                                            background: '#9c4221',
                                            border: '1px solid #FDBA74',
                                            color: '#ffffff',
                                            fontSize: '0.72rem',
                                            fontFamily: 'monospace',
                                            fontWeight: 'bold',
                                            cursor: 'pointer',
                                            padding: '3px 9px',
                                            borderRadius: '12px',
                                            marginLeft: '4px'
                                        }}
                                        title="Restablecer tamaño normal (100%)"
                                    >
                                        ↺ 100%
                                    </button>
                                )}

                                <span style={{ color: '#CBD5E1', fontSize: '0.75rem', marginLeft: '6px', fontFamily: "'Inter', sans-serif" }}>
                                    {zoomNivel > 1 ? '🖱 Arrastra para mover' : '💡 Clic o rueda para ampliar'}
                                </span>
                            </div>

                            {/* CONTENEDOR DE IMAGEN CON SOPORTE DE ZOOM Y PAN */}
                            <div
                                style={{
                                    position: 'relative',
                                    overflow: 'hidden',
                                    borderRadius: '8px',
                                    maxWidth: '90vw',
                                    maxHeight: '80vh',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: zoomNivel > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
                                    border: '1px solid rgba(255, 255, 255, 0.22)',
                                    boxShadow: '0 15px 50px rgba(0,0,0,0.85)',
                                    background: '#0F172A'
                                }}
                                onWheel={handleWheelZoom}
                                onMouseDown={handleMouseDownPan}
                                onMouseMove={handleMouseMovePan}
                                onMouseUp={handleMouseUpPan}
                                onTouchStart={handleTouchStartPan}
                                onTouchMove={handleTouchMovePan}
                                onTouchEnd={handleTouchEndPan}
                                onClick={handleImageClickZoom}
                            >
                                <img 
                                    src={capturaExpandida} 
                                    alt="Fotografía ampliada" 
                                    draggable={false}
                                    onError={(e) => {
                                        if (e.target.src && e.target.src.includes('maxres')) {
                                            e.target.src = e.target.src.replace('maxres', 'hq');
                                        }
                                    }}
                                    style={{ 
                                        maxHeight: '80vh', 
                                        maxWidth: '88vw', 
                                        width: 'auto',
                                        height: 'auto',
                                        objectFit: 'contain', 
                                        borderRadius: '6px',
                                        transform: `translate(${panPosition.x}px, ${panPosition.y}px) scale(${zoomNivel})`,
                                        transformOrigin: 'center center',
                                        transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.2, 0, 0.2, 1)',
                                        userSelect: 'none',
                                        pointerEvents: 'auto'
                                    }}
                                />
                            </div>
                            
                            {/* INDICADOR DE FOTOGRAMA Y BOTONES INFERIORES */}
                            <div style={{ marginTop: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
                                {total > 1 && (
                                    <button
                                        type="button"
                                        onClick={irAnteriorEvidencia}
                                        style={{
                                            background: '#1E293B',
                                            color: '#FFFFFF',
                                            border: '1px solid rgba(255, 255, 255, 0.3)',
                                            padding: '8px 18px',
                                            borderRadius: '20px',
                                            fontWeight: 'bold',
                                            fontFamily: 'monospace',
                                            cursor: 'pointer',
                                            fontSize: '0.8rem'
                                        }}
                                    >
                                        ◀ ANTERIOR
                                    </button>
                                )}

                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                                    <span style={{ color: '#F8FAFC', fontFamily: "'Merriweather', Georgia, serif", fontSize: '0.88rem', fontWeight: 'bold', letterSpacing: '0.5px' }}>
                                        {esUrlCapturaIA(capturaExpandida)
                                            ? `${language === 'en' ? 'Image' : 'Imagen'} ${indiceActual !== -1 ? indiceActual + 1 : 1} de ${total}`
                                            : `${language === 'en' ? 'Photograph' : 'Fotografía'} ${indiceActual !== -1 ? indiceActual + 1 : 1} de ${total}`}
                                    </span>
                                    {esUrlCapturaIA(capturaExpandida) && (
                                        <span style={{ color: '#94A3B8', fontFamily: "'Merriweather', Georgia, serif", fontSize: '0.73rem', fontStyle: 'italic' }}>
                                            {language === 'en' ? 'Image recreated by AI' : 'Imagen recreada por IA'}
                                        </span>
                                    )}
                                </div>

                                {total > 1 && (
                                    <button
                                        type="button"
                                        onClick={irSiguienteEvidencia}
                                        style={{
                                            background: '#1E293B',
                                            color: '#FFFFFF',
                                            border: '1px solid rgba(255, 255, 255, 0.3)',
                                            padding: '8px 18px',
                                            borderRadius: '20px',
                                            fontWeight: 'bold',
                                            fontFamily: 'monospace',
                                            cursor: 'pointer',
                                            fontSize: '0.8rem'
                                        }}
                                    >
                                        SIGUIENTE ▶
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => {
                                        setZoomNivel(1);
                                        setPanPosition({ x: 0, y: 0 });
                                        setCapturaExpandida(null);
                                    }}
                                    style={{
                                        background: '#9c4221',
                                        color: '#ffffff',
                                        border: '1px solid #FDBA74',
                                        padding: '8px 20px',
                                        borderRadius: '20px',
                                        fontWeight: '800',
                                        fontFamily: 'monospace',
                                        cursor: 'pointer',
                                        fontSize: '0.8rem',
                                        letterSpacing: '0.5px',
                                        marginLeft: '6px'
                                    }}
                                >
                                    ✕ CERRAR
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* WIDGET FLOTANTE DE AUDIBLE (ESQUINA INFERIOR DERECHA) */}
            {widgetAudibleVisible && (
                widgetAudibleMinimizado ? (
                    <button
                        type="button"
                        onClick={() => setWidgetAudibleMinimizado(false)}
                        title="Ver promoción de Audible (30 días gratis)"
                        aria-label="Ver promoción de Audible"
                        style={{
                            position: 'fixed',
                            bottom: '16px',
                            right: '16px',
                            zIndex: 99999,
                            background: '#111827',
                            border: '1.5px solid #f59e0b',
                            borderRadius: '30px',
                            padding: '8px 16px',
                            boxShadow: '0 8px 25px rgba(0, 0, 0, 0.6), 0 0 15px rgba(245, 158, 11, 0.25)',
                            color: '#f59e0b',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontWeight: '800',
                            fontSize: '0.78rem',
                            fontFamily: "'Inter', sans-serif",
                            transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.04)'; e.currentTarget.style.boxShadow = '0 10px 30px rgba(245, 158, 11, 0.4)'; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.6), 0 0 15px rgba(245, 158, 11, 0.25)'; }}
                    >
                        <span style={{ fontSize: '1.1rem' }}>🎧</span>
                        <span>AUDIBLE · 30 DÍAS GRATIS</span>
                        <span style={{ 
                            fontSize: '0.65rem', 
                            background: '#f59e0b', 
                            color: '#000', 
                            borderRadius: '50%', 
                            width: '18px', 
                            height: '18px', 
                            display: 'inline-flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            fontWeight: 'bold'
                        }}>▲</span>
                    </button>
                ) : (
                    <div 
                        style={{
                            position: 'fixed',
                            bottom: '16px',
                            right: '16px',
                            zIndex: 99999,
                            maxWidth: '315px',
                            width: 'calc(100vw - 32px)',
                            background: '#111827',
                            border: '1.5px solid #f59e0b',
                            borderRadius: '12px',
                            padding: '12px 14px',
                            boxShadow: '0 12px 35px rgba(0, 0, 0, 0.65), 0 0 20px rgba(245, 158, 11, 0.2)',
                            color: '#F3F4F6',
                            fontFamily: "'Inter', sans-serif"
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '1.15rem' }}>🎧</span>
                                <span style={{ color: '#f59e0b', fontWeight: '800', fontSize: '0.78rem', letterSpacing: '0.5px' }}>
                                    AUDIBLE · 30 DÍAS GRATIS
                                </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                {/* Botón Minimizar */}
                                <button
                                    type="button"
                                    onClick={() => setWidgetAudibleMinimizado(true)}
                                    title="Plegar / Minimizar"
                                    aria-label="Plegar"
                                    style={{
                                        background: 'rgba(255,255,255,0.08)',
                                        border: 'none',
                                        color: '#9CA3AF',
                                        cursor: 'pointer',
                                        fontSize: '0.75rem',
                                        borderRadius: '50%',
                                        width: '24px',
                                        height: '24px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        padding: 0
                                    }}
                                    onMouseEnter={e => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.color = '#9CA3AF'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
                                >
                                    —
                                </button>
                                {/* Botón Cerrar */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setWidgetAudibleVisible(false);
                                        sessionStorage.setItem('audible_widget_cerrado', '1');
                                    }}
                                    title="Cerrar definitivamente"
                                    aria-label="Cerrar aviso"
                                    style={{
                                        background: 'rgba(255,255,255,0.08)',
                                        border: 'none',
                                        color: '#9CA3AF',
                                        cursor: 'pointer',
                                        fontSize: '0.85rem',
                                        borderRadius: '50%',
                                        width: '24px',
                                        height: '24px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        padding: 0
                                    }}
                                    onMouseEnter={e => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.color = '#9CA3AF'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
                                >
                                    ✕
                                </button>
                            </div>
                        </div>

                        <p style={{
                            fontSize: '0.76rem',
                            color: '#E5E7EB',
                            lineHeight: '1.42',
                            margin: '0 0 10px 0'
                        }}>
                            Si te gusta el contenido que creamos a diario, una forma enorme de ayudarnos a cubrir los gastos de la web es <strong>probar Audible totalmente gratis durante 30 días</strong>. A ti no te cuesta nada y a nosotros nos permite seguir investigando y documentando nuevos casos. ¡Gracias por formar parte del archivo!
                        </p>

                        <a
                            href={AUDIBLE_AFFILIATE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'block',
                                textAlign: 'center',
                                background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                                color: '#111827',
                                fontWeight: '800',
                                fontSize: '0.8rem',
                                padding: '8px 12px',
                                borderRadius: '7px',
                                textDecoration: 'none',
                                letterSpacing: '0.5px',
                                boxShadow: '0 3px 10px rgba(245, 158, 11, 0.3)',
                                transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 5px 14px rgba(245, 158, 11, 0.45)'; }}
                            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 3px 10px rgba(245, 158, 11, 0.3)'; }}
                        >
                            🎧 PROBAR AUDIBLE 30 DÍAS GRATIS ↗
                        </a>

                        <span style={{ display: 'block', textAlign: 'center', fontSize: '0.67rem', color: '#9CA3AF', marginTop: '5px' }}>
                            Sin permanencia · Cancela online en 1 clic
                        </span>
                    </div>
                )
            )}
        </div>
    );
};

export default LecturaHistoria;
