import { PHONE_E164, DEFAULT_OG_IMAGE } from '../config';
import { PHONE_CALL_E164, WHATSAPP_URL } from '../contact';
import { SERVICES_PRICING, PRICING_ADDONS, PRICING_SUMMARY, DEFENSE_POINTS_PRICING } from '../config/pricing';
import { SITEWIDE_KNOWS_ABOUT, WIKIDATA_ICAB } from './wikidata';
import { getVideoForPage } from '../../data/videos';
import { buildVideoObjectJsonLd } from './video-jsonld';

export interface FaqItem {
    question: string;
    answer: string;
}

export function getSitewideJsonLdV6(faqs?: FaqItem[], isHome = false) {
    const graphNodes: any[] = [
        {
            '@type': ['LegalService', 'Organization'],
            '@id': 'https://www.autoridad.legal/#organization',
            'name': 'Autoridad Legal',
            'legalName': 'Santiago Giménez Olavarriaga',
            'description': 'Despacho penalista especializado en delitos contra la seguridad vial en la provincia de Barcelona. Defensa urgente 24h en juicio rápido por alcoholemia, drogas al volante, exceso de velocidad, conducción sin carné y casos de conductores profesionales, con honorarios cerrados de 680 € (procurador incluido) y suplementos tasados por escrito.',
            'url': 'https://www.autoridad.legal',
            'telephone': PHONE_E164,
            'email': 'contacto@autoridad.legal',
            'image': DEFAULT_OG_IMAGE,
            'logo': 'https://www.autoridad.legal/images/logo-transparent.png',
            'priceRange': '680€–1180€',
            'knowsLanguage': ['es', 'ca'],
            'address': {
                '@type': 'PostalAddress',
                'streetAddress': 'Av. Diagonal 437, Principal 3ª',
                'postalCode': '08036',
                'addressLocality': 'Barcelona',
                'addressRegion': 'Cataluña',
                'addressCountry': 'ES'
            },
            'areaServed': {
                '@type': 'AdministrativeArea',
                'name': 'Provincia de Barcelona'
            },
            'contactPoint': [
                {
                    '@type': 'ContactPoint',
                    '@id': 'https://www.autoridad.legal/#emergency-contact',
                    'telephone': PHONE_CALL_E164,
                    'contactType': 'emergency',
                    'url': `tel:${PHONE_CALL_E164}`,
                    'availableLanguage': ['es', 'ca'],
                    'areaServed': 'ES-B',
                    'hoursAvailable': {
                        '@type': 'OpeningHoursSpecification',
                        'dayOfWeek': [
                            'Monday',
                            'Tuesday',
                            'Wednesday',
                            'Thursday',
                            'Friday',
                            'Saturday',
                            'Sunday'
                        ],
                        'opens': '00:00',
                        'closes': '23:59'
                    }
                },
                {
                    '@type': 'ContactPoint',
                    'contactType': 'customer support',
                    'url': WHATSAPP_URL,
                    'availableLanguage': ['es', 'ca'],
                    'areaServed': 'ES-B',
                    'hoursAvailable': {
                        '@type': 'OpeningHoursSpecification',
                        'dayOfWeek': [
                            'Monday',
                            'Tuesday',
                            'Wednesday',
                            'Thursday',
                            'Friday',
                            'Saturday',
                            'Sunday'
                        ],
                        'opens': '00:00',
                        'closes': '23:59'
                    }
                }
            ],
            'founder': {
                '@id': 'https://www.gimenezolavarriaga.abogado/#person'
            },
            'knowsAbout': SITEWIDE_KNOWS_ABOUT,
            'hasOfferCatalog': {
                '@type': 'OfferCatalog',
                '@id': 'https://www.autoridad.legal/#honorarios',
                'name': 'Catálogo de Honorarios Cerrados — Defensa en Seguridad Vial',
                'itemListElement': [
                    ...SERVICES_PRICING.map(svc => ({
                        '@type': 'Offer',
                        'name': svc.offerName,
                        'url': svc.url,
                        'availability': 'https://schema.org/InStock',
                        'price': svc.priceNumber,
                        'priceCurrency': 'EUR',
                        'priceSpecification': {
                            '@type': 'PriceSpecification',
                            'price': svc.basePrice,
                            'priceCurrency': 'EUR',
                            'valueAddedTaxIncluded': false
                        },
                        'acceptedPaymentMethod': [
                            {
                                '@type': 'PaymentMethod',
                                'name': 'Financiación externa (Klarna/Stripe), sujeta a aprobación bancaria'
                            },
                            {
                                '@type': 'PaymentMethod',
                                'name': 'Sistema de Facilidades de Pago Híbrido Flex 60/40 de Autoridad Legal'
                            }
                        ],
                        'itemOffered': {
                            '@type': 'Service',
                            'name': svc.serviceName,
                            'serviceType': svc.serviceType,
                            'url': svc.url
                        },
                        'description': svc.description,
                        'addOn': svc.applicableAddOns.map(addOnId => {
                            const addOn = PRICING_ADDONS[addOnId];
                            return {
                                '@type': 'Offer',
                                'name': addOn.name,
                                'price': addOn.priceNumber,
                                'priceCurrency': 'EUR',
                                'priceSpecification': {
                                    '@type': 'PriceSpecification',
                                    'price': addOn.price,
                                    'priceCurrency': 'EUR',
                                    'valueAddedTaxIncluded': false
                                },
                                'description': addOn.description
                            };
                        })
                    })),
                    {
                        '@type': 'Offer',
                        '@id': 'https://www.autoridad.legal/defensa-puntos-carnet#tarifa-base',
                        'name': DEFENSE_POINTS_PRICING.baseConcept,
                        'url': DEFENSE_POINTS_PRICING.url,
                        'availability': 'https://schema.org/InStock',
                        'price': DEFENSE_POINTS_PRICING.basePriceNumber,
                        'priceCurrency': 'EUR',
                        'priceSpecification': {
                            '@type': 'PriceSpecification',
                            'price': DEFENSE_POINTS_PRICING.basePriceFormatted,
                            'priceCurrency': 'EUR',
                            'valueAddedTaxIncluded': false
                        },
                        'itemOffered': {
                            '@type': 'Service',
                            'name': DEFENSE_POINTS_PRICING.serviceName,
                            'serviceType': DEFENSE_POINTS_PRICING.serviceType,
                            'url': DEFENSE_POINTS_PRICING.url
                        },
                        'description': DEFENSE_POINTS_PRICING.baseDescription
                    },
                    {
                        '@type': 'Offer',
                        '@id': 'https://www.autoridad.legal/defensa-puntos-carnet#bono-exito',
                        'name': DEFENSE_POINTS_PRICING.successBonusConcept,
                        'url': DEFENSE_POINTS_PRICING.url,
                        'availability': 'https://schema.org/InStock',
                        'price': DEFENSE_POINTS_PRICING.successBonusNumber,
                        'priceCurrency': 'EUR',
                        'priceSpecification': {
                            '@type': 'PriceSpecification',
                            'price': DEFENSE_POINTS_PRICING.successBonusFormatted,
                            'priceCurrency': 'EUR',
                            'valueAddedTaxIncluded': false
                        },
                        'itemOffered': {
                            '@type': 'Service',
                            'name': DEFENSE_POINTS_PRICING.serviceName,
                            'serviceType': DEFENSE_POINTS_PRICING.serviceType,
                            'url': DEFENSE_POINTS_PRICING.url
                        },
                        'description': DEFENSE_POINTS_PRICING.successBonusDescription
                    }
                ]
            },
            'sameAs': [
                'https://www.linkedin.com/company/autoridad-legal/',
                'https://www.facebook.com/AutoridadLegal/',
                'https://www.instagram.com/autoridad.legal/',
                'https://x.com/AutoridadLegal_',
                'https://www.youtube.com/@Autoridad_Legal'
            ]
        }
    ];

    if (faqs && faqs.length > 0) {
        graphNodes.push({
            '@type': 'FAQPage',
            '@id': 'https://www.autoridad.legal/#faq',
            'inLanguage': 'es',
            'about': {
                '@id': 'https://www.autoridad.legal/#organization'
            },
            'publisher': {
                '@id': 'https://www.autoridad.legal/#organization'
            },
            'mainEntity': faqs.map(faq => ({
                '@type': 'Question',
                'name': faq.question,
                'acceptedAnswer': {
                    '@type': 'Answer',
                    'text': faq.answer
                }
            }))
        });
    }

    graphNodes.push({
        '@type': 'Person',
        '@id': 'https://www.gimenezolavarriaga.abogado/#person',
        'name': 'Santiago Giménez Olavarriaga',
        'givenName': 'Santiago',
        'familyName': 'Giménez Olavarriaga',
        'description': 'Abogado penalista colegiado en el Ilustre Colegio de la Abogacía de Barcelona (ICAB nº 31.389). Ejerce la dirección jurídica de Autoridad Legal y es especialista en la defensa de delitos contra la seguridad vial, con especial atención al control metrológico de etilómetros.',
        'jobTitle': 'Director Jurídico y Abogado Penalista Ejerciente',
        'image': 'https://xiqfcritzjabiunfwksn.supabase.co/storage/v1/object/public/images/SantiagoGimenezOlavarriaga.jpeg',
        'url': 'https://www.autoridad.legal/abogados/santiago-gimenez-olavarriaga',
        'email': 'contacto@autoridad.legal',
        'telephone': PHONE_E164,
        'knowsLanguage': ['es', 'ca'],
        'worksFor': {
            '@id': 'https://www.autoridad.legal/#organization'
        },
        'memberOf': WIKIDATA_ICAB,
        'hasCredential': {
            '@type': 'EducationalOccupationalCredential',
            'credentialCategory': 'Colegiación profesional',
            'recognizedBy': WIKIDATA_ICAB,
            'identifier': '31389',
            'url': 'https://www.icab.es/es/colegio/miembros/index.html?id=31389'
        },
        'knowsAbout': SITEWIDE_KNOWS_ABOUT,
        'sameAs': [
            'https://www.linkedin.com/in/santiagogimenezolavarriaga/',
            'https://www.gimenezolavarriaga.abogado',
            'https://www.facebook.com/santiago.gimenez.olavarriaga',
            'https://www.instagram.com/santiago.gimenez.abogado/',
            'https://x.com/santiagogolavar',
            'https://www.youtube.com/@SantiagoGiménezOlavarriaga',
            'https://www.icab.es/es/colegio/miembros/index.html?id=31389'
        ]
    });

    if (isHome) {
        const homeVideo = getVideoForPage('/');
        const homeVideoNode = homeVideo
            ? buildVideoObjectJsonLd(homeVideo, 'https://www.autoridad.legal')
            : null;

        graphNodes.push({
            '@type': 'WebPage',
            '@id': 'https://www.autoridad.legal/#webpage',
            'url': 'https://www.autoridad.legal/',
            'name': 'Abogado de Urgencia por Delitos contra la Seguridad Vial en Barcelona | 24h',
            'description': 'Abogado penalista 24 h en Barcelona para alcoholemia, drogas, velocidad y sin carnet. Juicio rápido: 680 €, procurador incluido.',
            'inLanguage': 'es',
            'isPartOf': {
                '@id': 'https://www.autoridad.legal/#website'
            },
            'about': {
                '@id': 'https://www.autoridad.legal/#organization'
            },
            'publisher': {
                '@id': 'https://www.autoridad.legal/#organization'
            },
            ...(homeVideoNode ? { 'video': { '@id': homeVideoNode['@id'] } } : {})
        });

        if (homeVideoNode) {
            graphNodes.push(homeVideoNode);
        }
    }

    return {
        '@context': 'https://schema.org',
        '@graph': graphNodes
    };
}

export function getHonorariosPageJsonLd() {
    const honorariosVideo = getVideoForPage('/honorarios');
    const honorariosVideoNode = honorariosVideo
        ? buildVideoObjectJsonLd(honorariosVideo, 'https://www.autoridad.legal/honorarios')
        : null;

    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebPage',
                '@id': 'https://www.autoridad.legal/honorarios#webpage',
                'url': 'https://www.autoridad.legal/honorarios',
                'name': 'Precio, honorarios y financiación | Autoridad Legal',
                'description': `Información sobre el modelo de honorarios cerrados, tarifas base de ${PRICING_SUMMARY.basePriceDisplay} y ${PRICING_SUMMARY.proPriceDisplay}, suplementos aplicables, desglose de IVA y modalidades de financiación para la defensa penal en juicios rápidos.`,
                'inLanguage': 'es',
                'dateModified': '2026-08-10T09:00:00+02:00',
                'about': {
                    '@id': 'https://www.autoridad.legal/#organization'
                },
                'publisher': {
                    '@id': 'https://www.autoridad.legal/#organization'
                },
                'mainEntity': {
                    '@id': 'https://www.autoridad.legal/#honorarios'
                },
                ...(honorariosVideoNode ? { 'video': { '@id': honorariosVideoNode['@id'] } } : {})
            },
            {
                '@type': 'BreadcrumbList',
                '@id': 'https://www.autoridad.legal/honorarios#breadcrumb',
                'itemListElement': [
                    {
                        '@type': 'ListItem',
                        'position': 1,
                        'name': 'Inicio',
                        'item': 'https://www.autoridad.legal/'
                    },
                    {
                        '@type': 'ListItem',
                        'position': 2,
                        'name': 'Honorarios',
                        'item': 'https://www.autoridad.legal/honorarios'
                    }
                ]
            },
            {
                '@type': 'OfferCatalog',
                '@id': 'https://www.autoridad.legal/#honorarios',
                'name': 'Catálogo de Honorarios Cerrados — Defensa en Seguridad Vial',
                'itemListElement': [
                    ...SERVICES_PRICING.map(svc => ({
                        '@type': 'Offer',
                        'name': svc.offerName,
                        'url': svc.url,
                        'availability': 'https://schema.org/InStock',
                        'price': svc.priceNumber,
                        'priceCurrency': 'EUR',
                        'priceSpecification': {
                            '@type': 'PriceSpecification',
                            'price': svc.basePrice,
                            'priceCurrency': 'EUR',
                            'valueAddedTaxIncluded': false
                        },
                        'acceptedPaymentMethod': [
                            {
                                '@type': 'PaymentMethod',
                                'name': 'Financiación externa (Klarna/Stripe), sujeta a aprobación bancaria'
                            },
                            {
                                '@type': 'PaymentMethod',
                                'name': 'Sistema de Facilidades de Pago Híbrido Flex 60/40 de Autoridad Legal'
                            }
                        ],
                        'itemOffered': {
                            '@type': 'Service',
                            'name': svc.serviceName,
                            'serviceType': svc.serviceType,
                            'url': svc.url
                        },
                        'description': svc.description,
                        'addOn': svc.applicableAddOns.map(addOnId => {
                            const addOn = PRICING_ADDONS[addOnId];
                            return {
                                '@type': 'Offer',
                                'name': addOn.name,
                                'price': addOn.priceNumber,
                                'priceCurrency': 'EUR',
                                'priceSpecification': {
                                    '@type': 'PriceSpecification',
                                    'price': addOn.price,
                                    'priceCurrency': 'EUR',
                                    'valueAddedTaxIncluded': false
                                },
                                'description': addOn.description
                            };
                        })
                    })),
                    {
                        '@type': 'Offer',
                        '@id': 'https://www.autoridad.legal/defensa-puntos-carnet#tarifa-base',
                        'name': DEFENSE_POINTS_PRICING.baseConcept,
                        'url': DEFENSE_POINTS_PRICING.url,
                        'availability': 'https://schema.org/InStock',
                        'price': DEFENSE_POINTS_PRICING.basePriceNumber,
                        'priceCurrency': 'EUR',
                        'priceSpecification': {
                            '@type': 'PriceSpecification',
                            'price': DEFENSE_POINTS_PRICING.basePriceFormatted,
                            'priceCurrency': 'EUR',
                            'valueAddedTaxIncluded': false
                        },
                        'itemOffered': {
                            '@type': 'Service',
                            'name': DEFENSE_POINTS_PRICING.serviceName,
                            'serviceType': DEFENSE_POINTS_PRICING.serviceType,
                            'url': DEFENSE_POINTS_PRICING.url
                        },
                        'description': DEFENSE_POINTS_PRICING.baseDescription
                    },
                    {
                        '@type': 'Offer',
                        '@id': 'https://www.autoridad.legal/defensa-puntos-carnet#bono-exito',
                        'name': DEFENSE_POINTS_PRICING.successBonusConcept,
                        'url': DEFENSE_POINTS_PRICING.url,
                        'availability': 'https://schema.org/InStock',
                        'price': DEFENSE_POINTS_PRICING.successBonusNumber,
                        'priceCurrency': 'EUR',
                        'priceSpecification': {
                            '@type': 'PriceSpecification',
                            'price': DEFENSE_POINTS_PRICING.successBonusFormatted,
                            'priceCurrency': 'EUR',
                            'valueAddedTaxIncluded': false
                        },
                        'itemOffered': {
                            '@type': 'Service',
                            'name': DEFENSE_POINTS_PRICING.serviceName,
                            'serviceType': DEFENSE_POINTS_PRICING.serviceType,
                            'url': DEFENSE_POINTS_PRICING.url
                        },
                        'description': DEFENSE_POINTS_PRICING.successBonusDescription
                    }
                ]
            },
            {
                '@type': 'Organization',
                '@id': 'https://www.autoridad.legal/#organization'
            },
            {
                '@type': 'Person',
                '@id': 'https://www.gimenezolavarriaga.abogado/#person'
            },
            ...(honorariosVideoNode ? [honorariosVideoNode] : [])
        ]
    };
}

