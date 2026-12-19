// Utilidad robusta de lectura por voz (Web Speech API)
// Optimizada para Chrome Android, Safari iOS y navegadores de escritorio.

let sesionActivaId = 0;
let reproduciendo = false;
let watchdogTimer = null;
let onEstadoGlobal = null;

// Precargar voces en cuanto el navegador las tenga listas
if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => {
            try { window.speechSynthesis.getVoices(); } catch (e) {}
        };
    } catch (e) {}
}

export function limpiarTextoParaVoz(rawText) {
    if (!rawText || typeof rawText !== 'string') return '';
    return rawText
        .replace(/<[^>]*>?/gm, ' ')
        .replace(/https?:\/\/\S+/gi, ' ')
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, ' ')
        .replace(/[#*_~`>|]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export function dividirEnFrases(texto, maxLen = 170) {
    if (!texto) return [];
    const partes = texto.split(/(?<=[.!?;:])\s+/);
    const chunks = [];
    let actual = '';

    for (const parte of partes) {
        const limpia = parte.trim();
        if (!limpia) continue;

        if (limpia.length > maxLen) {
            if (actual) {
                chunks.push(actual);
                actual = '';
            }
            // Subdividir frase muy larga por comas o espacios
            const palabras = limpia.split(/\s+/);
            let sub = '';
            for (const pal of palabras) {
                if ((sub + ' ' + pal).trim().length > maxLen) {
                    if (sub) chunks.push(sub.trim());
                    sub = pal;
                } else {
                    sub = (sub + ' ' + pal).trim();
                }
            }
            if (sub) chunks.push(sub.trim());
            continue;
        }

        if ((actual + ' ' + limpia).trim().length > maxLen) {
            if (actual) chunks.push(actual.trim());
            actual = limpia;
        } else {
            actual = (actual + ' ' + limpia).trim();
        }
    }

    if (actual.trim()) chunks.push(actual.trim());
    return chunks;
}

function elegirVoz(lang = 'es') {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    const voces = window.speechSynthesis.getVoices() || [];
    if (!voces.length) return null;

    const isEn = lang === 'en';
    const prefijo = isEn ? 'en' : 'es';
    const candidatas = voces.filter(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith(prefijo));
    if (!candidatas.length) return null;

    const maleNames = isEn
        ? ['Daniel', 'Alex', 'David', 'Mark', 'Guy', 'George', 'Male']
        : ['Alvaro', 'Álvaro', 'Jorge', 'Pablo', 'Alonso', 'Diego', 'Enrique', 'Male'];

    // 1. Preferir es-ES / en-US masculina
    const regionPref = isEn ? 'en-us' : 'es-es';
    const exactaMasculina = candidatas.find(v =>
        v.lang.toLowerCase().replace('_', '-').startsWith(regionPref) &&
        maleNames.some(n => v.name.includes(n))
    );
    if (exactaMasculina) return exactaMasculina;

    // 2. Cualquier voz masculina del idioma
    const masculina = candidatas.find(v => maleNames.some(n => v.name.includes(n)));
    if (masculina) return masculina;

    // 3. Voz local de España (o US) antes que remota
    const localRegion = candidatas.find(v =>
        v.lang.toLowerCase().replace('_', '-').startsWith(regionPref) && v.localService
    );
    if (localRegion) return localRegion;

    // 4. Cualquier voz es-ES / en-US
    const region = candidatas.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(regionPref));
    if (region) return region;

    return candidatas[0];
}

export function detenerLecturaVoz() {
    sesionActivaId += 1;
    reproduciendo = false;
    if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
    }
    if (typeof window !== 'undefined') {
        window.__expVozUtterance = null;
        if (window.speechSynthesis) {
            try {
                window.speechSynthesis.cancel();
            } catch (e) {}
        }
    }
    if (onEstadoGlobal) {
        const cb = onEstadoGlobal;
        onEstadoGlobal = null;
        cb(false, null);
    }
}

export function estaLeyendoVoz() {
    return reproduciendo;
}

export function iniciarLecturaVoz({ texto, language = 'es', onEstado }) {
    const isEn = language === 'en';
    const msgNoSoportado = isEn
        ? 'Your in-app browser blocks voice playback. Open this page in Chrome or Safari to listen.'
        : 'Este navegador (o el visor interno de Facebook/TikTok) bloquea la voz. Ábrelo en Chrome o Safari para escucharlo.';

    if (typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance === 'undefined') {
        if (onEstado) onEstado(false, msgNoSoportado);
        return false;
    }

    const textoLimpio = limpiarTextoParaVoz(texto);
    if (!textoLimpio) {
        if (onEstado) onEstado(false, null);
        return false;
    }

    const chunks = dividirEnFrases(textoLimpio, 170);
    if (!chunks.length) {
        if (onEstado) onEstado(false, null);
        return false;
    }

    // Cerrar cualquier sesión previa sin notificar error
    const synth = window.speechSynthesis;
    const estabaHablando = synth.speaking || synth.pending;

    sesionActivaId += 1;
    const miSesion = sesionActivaId;
    if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
    }
    if (onEstadoGlobal && onEstadoGlobal !== onEstado) {
        try { onEstadoGlobal(false, null); } catch (e) {}
    }

    onEstadoGlobal = onEstado || null;
    reproduciendo = true;
    if (onEstado) onEstado(true, null);

    let indice = 0;
    let erroresConsecutivos = 0;
    let haArrancado = false;

    const finalizar = (mensajeError = null) => {
        if (miSesion !== sesionActivaId) return;
        reproduciendo = false;
        if (watchdogTimer) {
            clearTimeout(watchdogTimer);
            watchdogTimer = null;
        }
        window.__expVozUtterance = null;
        const cb = onEstadoGlobal;
        onEstadoGlobal = null;
        if (cb) cb(false, mensajeError);
    };

    const hablarChunk = () => {
        if (miSesion !== sesionActivaId || !reproduciendo) return;
        if (indice >= chunks.length) {
            finalizar(null);
            return;
        }

        const frase = chunks[indice];
        const ut = new SpeechSynthesisUtterance(frase);
        ut.lang = isEn ? 'en-US' : 'es-ES';
        ut.rate = 0.98;
        ut.pitch = 1.0;

        const voz = elegirVoz(language);
        if (voz) {
            ut.voice = voz;
        }

        // Mantener referencia global para evitar que Chrome GC destruya onend
        window.__expVozUtterance = ut;

        ut.onstart = () => {
            if (miSesion !== sesionActivaId) return;
            haArrancado = true;
            erroresConsecutivos = 0;
            if (watchdogTimer) {
                clearTimeout(watchdogTimer);
                watchdogTimer = null;
            }
        };

        ut.onend = () => {
            if (miSesion !== sesionActivaId || !reproduciendo) return;
            indice += 1;
            hablarChunk();
        };

        ut.onerror = (ev) => {
            if (miSesion !== sesionActivaId || !reproduciendo) return;
            const errType = ev && ev.error ? ev.error : '';
            // Si fue cancelado intencionadamente, detener sin error
            if (errType === 'canceled' || errType === 'interrupted') {
                finalizar(null);
                return;
            }
            erroresConsecutivos += 1;
            if (erroresConsecutivos >= 2 || errType === 'not-allowed' || errType === 'synthesis-unavailable') {
                finalizar(msgNoSoportado);
                return;
            }
            indice += 1;
            hablarChunk();
        };

        try {
            // En Android/iOS resume() tras pausa atascada del SO ayuda sin romper nada si no llamamos a pause()
            if (synth.paused) synth.resume();
            synth.speak(ut);
        } catch (e) {
            finalizar(msgNoSoportado);
            return;
        }

        // Si en 4 segundos del primer trozo el navegador no arrancó (típico WebView de Facebook/TikTok)
        if (!haArrancado && indice === 0) {
            watchdogTimer = setTimeout(() => {
                if (miSesion !== sesionActivaId || !reproduciendo || haArrancado) return;
                if (!synth.speaking) {
                    try { synth.cancel(); } catch (e) {}
                    finalizar(msgNoSoportado);
                }
            }, 4000);
        }
    };

    if (estabaHablando) {
        try { synth.cancel(); } catch (e) {}
        setTimeout(() => {
            if (miSesion === sesionActivaId && reproduciendo) {
                hablarChunk();
            }
        }, 120);
    } else {
        // Llamada síncrona directa dentro del gesto de clic (clave en iOS Safari y Chrome Android)
        hablarChunk();
    }

    return true;
}
