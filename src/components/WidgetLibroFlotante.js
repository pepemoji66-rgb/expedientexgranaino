import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const LIBRO_AMAZON_URL = 'https://www.amazon.es/dp/B0HWPMG7X4?tag=expedientexg-21';

const WidgetLibroFlotante = () => {
    const location = useLocation();
    const [visible, setVisible] = useState(false);
    const [minimizado, setMinimizado] = useState(false);

    useEffect(() => {
        try {
            if (sessionStorage.getItem('libro_vol1_widget_cerrado')) return;
        } catch (e) {}

        const timerMostrar = setTimeout(() => setVisible(true), 4000);
        const timerMinimizar = setTimeout(() => setMinimizado(true), 15000);
        return () => {
            clearTimeout(timerMostrar);
            clearTimeout(timerMinimizar);
        };
    }, []);

    // Nunca molestar en el Panel de Mando, acceso o mapa a pantalla completa
    if (
        !visible ||
        location.pathname.startsWith('/panel-mando') ||
        location.pathname.startsWith('/acceso') ||
        location.pathname.startsWith('/lugares')
    ) {
        return null;
    }

    const cerrar = () => {
        setVisible(false);
        try {
            sessionStorage.setItem('libro_vol1_widget_cerrado', '1');
        } catch (e) {}
    };

    if (minimizado) {
        return (
            <div
                style={{
                    position: 'fixed',
                    bottom: '20px',
                    right: '18px',
                    zIndex: 9990,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                }}
            >
                <button
                    type="button"
                    onClick={() => setMinimizado(false)}
                    title="Ver nuestro primer libro oficial en Amazon"
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        background: 'linear-gradient(135deg, #071022 0%, #102447 100%)',
                        color: '#f2dfb0',
                        border: '1px solid rgba(216, 181, 102, 0.7)',
                        borderRadius: '999px',
                        padding: '9px 15px',
                        cursor: 'pointer',
                        fontFamily: "'Segoe UI', Arial, sans-serif",
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        letterSpacing: '0.4px',
                        boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)'
                    }}
                >
                    <span>📖</span>
                    <span>Libro Vol. I</span>
                </button>
                <button
                    type="button"
                    onClick={cerrar}
                    aria-label="Cerrar aviso del libro"
                    title="Cerrar"
                    style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '50%',
                        background: '#0b1426',
                        color: '#94a3b8',
                        border: '1px solid rgba(255,255,255,0.18)',
                        cursor: 'pointer',
                        fontSize: '0.72rem',
                        lineHeight: 1,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                >
                    ✕
                </button>
            </div>
        );
    }

    return (
        <aside
            aria-label="Libro oficial Expediente X Granaíno Volumen I"
            style={{
                position: 'fixed',
                bottom: '20px',
                right: '18px',
                width: '300px',
                maxWidth: 'calc(100vw - 28px)',
                zIndex: 9990,
                background: 'linear-gradient(145deg, #071022 0%, #0d1d3a 60%, #050a14 100%)',
                border: '1px solid rgba(216, 181, 102, 0.65)',
                borderRadius: '10px',
                padding: '13px 14px',
                boxShadow: '0 12px 30px rgba(0, 0, 0, 0.55)',
                color: '#f5efe2',
                fontFamily: "'Segoe UI', Arial, sans-serif"
            }}
        >
            {/* Cabecera discreta con minimizar y cerrar */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                    gap: '8px'
                }}
            >
                <span
                    style={{
                        fontSize: '0.68rem',
                        fontWeight: '800',
                        letterSpacing: '1.2px',
                        textTransform: 'uppercase',
                        color: '#e8cb82'
                    }}
                >
                    📖 YA EN AMAZON · VOL. I
                </span>
                <div style={{ display: 'flex', gap: '5px' }}>
                    <button
                        type="button"
                        onClick={() => setMinimizado(true)}
                        title="Minimizar"
                        aria-label="Minimizar aviso del libro"
                        style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            background: 'rgba(255,255,255,0.08)',
                            color: '#cbd5e1',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '0.85rem',
                            lineHeight: 1
                        }}
                    >
                        −
                    </button>
                    <button
                        type="button"
                        onClick={cerrar}
                        title="Cerrar"
                        aria-label="Cerrar aviso del libro"
                        style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            background: 'rgba(255,255,255,0.08)',
                            color: '#cbd5e1',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '0.72rem',
                            lineHeight: 1
                        }}
                    >
                        ✕
                    </button>
                </div>
            </div>

            {/* Portada chiquita + resumen */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '11px' }}>
                <a
                    href={LIBRO_AMAZON_URL}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    style={{ flex: '0 0 auto', display: 'block' }}
                >
                    <img
                        src="/libro-vol1-portada.jpg"
                        alt="Portada de Expediente X Granaíno Vol. I"
                        style={{
                            width: '58px',
                            height: 'auto',
                            borderRadius: '3px 5px 5px 3px',
                            border: '1px solid rgba(255,255,255,0.2)',
                            boxShadow: '-3px 5px 12px rgba(0,0,0,0.65)',
                            display: 'block'
                        }}
                    />
                </a>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                        style={{
                            fontFamily: "'Merriweather', Georgia, serif",
                            fontSize: '0.86rem',
                            fontWeight: 'bold',
                            color: '#fbf6eb',
                            lineHeight: '1.25',
                            marginBottom: '5px'
                        }}
                    >
                        Expediente X Granaíno (Vol. I)
                    </div>
                    <p
                        style={{
                            margin: 0,
                            fontSize: '0.74rem',
                            lineHeight: '1.4',
                            color: '#c9d7ee'
                        }}
                    >
                        25 misterios reales e ilustrados de Granada. Tapa blanda (Prime), Kindle y Unlimited.
                    </p>
                </div>
            </div>

            {/* Botón CTA */}
            <a
                href={LIBRO_AMAZON_URL}
                target="_blank"
                rel="noopener noreferrer sponsored"
                style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'center',
                    background: 'linear-gradient(135deg, #d8b566 0%, #b98f3b 100%)',
                    color: '#09101d',
                    padding: '9px 12px',
                    borderRadius: '6px',
                    fontWeight: '800',
                    fontSize: '0.78rem',
                    letterSpacing: '0.5px',
                    textDecoration: 'none',
                    boxShadow: '0 3px 10px rgba(216, 181, 102, 0.3)'
                }}
            >
                🛒 VER EL LIBRO EN AMAZON.ES ↗
            </a>
        </aside>
    );
};

export default WidgetLibroFlotante;
