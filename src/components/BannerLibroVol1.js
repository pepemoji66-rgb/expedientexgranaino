import React from 'react';

const LIBRO_AMAZON_URL = 'https://www.amazon.es/dp/B0HWPMG7X4?tag=expedientexg-21';

const BannerLibroVol1 = ({ variant = 'full', language = 'es' }) => {
    const isEn = language === 'en';
    const isCompact = variant === 'compact';

    return (
        <aside
            aria-label="Libro oficial Expediente X Granaíno Volumen I"
            style={{
                margin: isCompact ? '32px 0 24px 0' : '28px auto',
                maxWidth: isCompact ? '100%' : '1180px',
                background: 'linear-gradient(135deg, #071022 0%, #0d1d3a 55%, #060b16 100%)',
                border: '1px solid rgba(201, 174, 116, 0.45)',
                borderRadius: '10px',
                padding: isCompact ? '22px 24px' : '28px 34px',
                boxShadow: '0 10px 28px rgba(4, 9, 20, 0.28)',
                color: '#f5efe2',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isCompact ? '22px' : '34px',
                position: 'relative',
                overflow: 'hidden'
            }}
        >
            {/* Portada real 3D del libro */}
            <a
                href={LIBRO_AMAZON_URL}
                target="_blank"
                rel="noopener noreferrer sponsored"
                style={{
                    flex: '0 0 auto',
                    display: 'block',
                    textDecoration: 'none',
                    transition: 'transform 0.25s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.03)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
            >
                <img
                    src="/libro-vol1-portada.jpg"
                    alt="Portada de Expediente X Granaíno (Vol. I) de José Moreno Jiménez"
                    loading="lazy"
                    style={{
                        width: isCompact ? '125px' : '155px',
                        height: 'auto',
                        borderRadius: '4px 8px 8px 4px',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        boxShadow: '-8px 14px 26px rgba(0, 0, 0, 0.72)',
                        display: 'block'
                    }}
                />
            </a>

            {/* Texto editorial y botón de compra */}
            <div style={{ flex: '1 1 300px', textAlign: 'left' }}>
                <div
                    style={{
                        display: 'inline-block',
                        fontSize: '0.72rem',
                        fontWeight: '800',
                        letterSpacing: '2px',
                        textTransform: 'uppercase',
                        color: '#09101d',
                        background: 'linear-gradient(90deg, #c9ae74, #efdca8, #c9ae74)',
                        padding: '4px 12px',
                        borderRadius: '3px',
                        marginBottom: '10px',
                        fontFamily: "'Segoe UI', Arial, sans-serif"
                    }}
                >
                    {isEn ? 'NEW OFFICIAL BOOK · AMAZON' : '📖 PRIMER LIBRO OFICIAL · YA EN AMAZON'}
                </div>

                <h3
                    style={{
                        margin: '0 0 8px 0',
                        fontSize: isCompact ? '1.22rem' : '1.48rem',
                        lineHeight: '1.25',
                        color: '#fbf6eb',
                        fontFamily: "'Merriweather', Georgia, serif",
                        fontWeight: 'bold'
                    }}
                >
                    Expediente X Granaíno (Vol. I)
                </h3>

                <p
                    style={{
                        margin: '0 0 12px 0',
                        fontSize: isCompact ? '0.9rem' : '0.96rem',
                        lineHeight: '1.55',
                        color: '#d4def0',
                        fontFamily: "'Merriweather', Georgia, serif"
                    }}
                >
                    {isEn
                        ? 'UFOs, haunted houses, and real prodigies in the history of Granada. 25 documented dossiers with original illustrations by José Moreno Jiménez.'
                        : 'OVNIs, casas encantadas y prodigios reales en la historia de Granada. 25 expedientes documentados en hemeroteca e ilustrados por José Moreno Jiménez.'}
                </p>

                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '12px',
                        marginTop: '14px'
                    }}
                >
                    <a
                        href={LIBRO_AMAZON_URL}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'linear-gradient(135deg, #d8b566 0%, #b98f3b 100%)',
                            color: '#09101d',
                            padding: '11px 22px',
                            borderRadius: '6px',
                            fontWeight: '800',
                            fontSize: '0.88rem',
                            letterSpacing: '0.5px',
                            textDecoration: 'none',
                            fontFamily: "'Segoe UI', Arial, sans-serif",
                            boxShadow: '0 4px 14px rgba(216, 181, 102, 0.35)'
                        }}
                    >
                        🛒 {isEn ? 'VIEW BOOK ON AMAZON.ES ↗' : 'VER EL LIBRO EN AMAZON.ES ↗'}
                    </a>

                    <span
                        style={{
                            fontSize: '0.8rem',
                            color: '#b7c7e2',
                            fontFamily: "'Segoe UI', Arial, sans-serif"
                        }}
                    >
                        {isEn
                            ? 'Paperback (Prime) · Kindle · Kindle Unlimited'
                            : 'Disponible en Tapa blanda (Prime), Kindle y Kindle Unlimited'}
                    </span>
                </div>
            </div>
        </aside>
    );
};

export default BannerLibroVol1;
