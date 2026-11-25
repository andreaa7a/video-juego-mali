/**
 * Datos de Campaña: 10 Niveles, Biomas, Jefes Yokai, Evoluciones Nv. 1-10 y Diálogos Románticos.
 */
(function (global) {
  'use strict';

  const GEAR_EVOLUTIONS = [
    {
      level: 1,
      inuyashaWeapon: 'Tessaiga Oxidada',
      kagomeOutfit: 'Seifuku Clásico',
      damageMult: 1.0,
      slashScale: 1.0,
      bladeStyle: 'rusty',
      bladeColor: '#b9b4a8',
      bladeGlow: '#ff5d6c',
      armorTier: 0,
      mikoTier: 0
    },
    {
      level: 2,
      inuyashaWeapon: 'Colmillo de Acero',
      kagomeOutfit: 'Seifuku de Viajera',
      damageMult: 1.15,
      slashScale: 1.06,
      bladeStyle: 'steel',
      bladeColor: '#e5ecf5',
      bladeGlow: '#ff707c',
      armorTier: 1, // Hombrera plateada inicial
      mikoTier: 0
    },
    {
      level: 3,
      inuyashaWeapon: 'Tessaiga Templada',
      kagomeOutfit: 'Seifuku Reforzado',
      damageMult: 1.3,
      slashScale: 1.12,
      bladeStyle: 'steel',
      bladeColor: '#f2f7ff',
      bladeGlow: '#ff8a65',
      armorTier: 2, // Doble hombrera de plata
      mikoTier: 1  // Lazo espiritual dorado
    },
    {
      level: 4,
      inuyashaWeapon: 'Tessaiga Roja',
      kagomeOutfit: 'Lazo Sagrado',
      damageMult: 1.48,
      slashScale: 1.18,
      bladeStyle: 'red',
      bladeColor: '#ff5268',
      bladeGlow: '#ff1f44',
      armorTier: 3, // Refuerzos carmesí en pecho y brazaletes
      mikoTier: 1
    },
    {
      level: 5,
      inuyashaWeapon: 'Tessaiga Carmesí',
      kagomeOutfit: 'Manto de Sacerdotisa',
      damageMult: 1.66,
      slashScale: 1.24,
      bladeStyle: 'red',
      bladeColor: '#ff304e',
      bladeGlow: '#ff6e40',
      armorTier: 4, // Hombreras plata + refuerzo carmesí completo
      mikoTier: 2  // Transición a Miko (hakama bermellón)
    },
    {
      level: 6,
      inuyashaWeapon: 'Escamas de Dragón',
      kagomeOutfit: 'Miko del Templo',
      damageMult: 1.85,
      slashScale: 1.3,
      bladeStyle: 'dragon',
      bladeColor: '#66d9ff',
      bladeGlow: '#2998ff',
      armorTier: 5, // Manto celestial + escamas
      mikoTier: 2
    },
    {
      level: 7,
      inuyashaWeapon: 'Colmillo Dracónico',
      kagomeOutfit: 'Miko Purificadora',
      damageMult: 2.05,
      slashScale: 1.35,
      bladeStyle: 'dragon',
      bladeColor: '#8ef5ff',
      bladeGlow: '#00e5ff',
      armorTier: 6, // Manto celestial completo + placas doradas
      mikoTier: 3  // Aura espiritual dorada
    },
    {
      level: 8,
      inuyashaWeapon: 'Tessaiga de Diamante',
      kagomeOutfit: 'Miko Radiante',
      damageMult: 2.28,
      slashScale: 1.4,
      bladeStyle: 'diamond',
      bladeColor: '#d7f9ff',
      bladeGlow: '#8df0ff',
      armorTier: 7, // Armadura plateada/carmesí real
      mikoTier: 3
    },
    {
      level: 9,
      inuyashaWeapon: 'Filo Lunar Meidou',
      kagomeOutfit: 'Miko Celestial',
      damageMult: 2.52,
      slashScale: 1.46,
      bladeStyle: 'meidou',
      bladeColor: '#1f1038',
      bladeGlow: '#c468ff',
      armorTier: 8, // Manto celestial + armadura demoníaca sagrada
      mikoTier: 4  // Halo dorado divino
    },
    {
      level: 10,
      inuyashaWeapon: 'Meidou Zangetsuha Supremo',
      kagomeOutfit: 'Sacerdotisa de Shikon',
      damageMult: 2.8,
      slashScale: 1.54,
      bladeStyle: 'meidou',
      bladeColor: '#130824',
      bladeGlow: '#f29eff',
      armorTier: 9, // Máxima evolución celestial + aura dorada/carmesí
      mikoTier: 4
    }
  ];

  const LEVELS = [
    {
      id: 1,
      roman: 'I',
      name: 'Bosque de Cedros y Río de la Luna Carmesí',
      arch: 'cedar_torii',
      particle: 'fireflies',
      storm: {
        skyTop: '#080510',
        skyBot: '#290e1c',
        moon: '#e83a4f',
        fog: 'rgba(32, 12, 22, 0.42)',
        mtn1: '#170d18',
        mtn2: '#231120',
        mtn3: '#100912',
        ground: '#1a141c',
        groundEdge: '#472836',
        water: '#220b18',
        accent: '#ff4b6b'
      },
      purified: {
        skyTop: '#3e5485',
        skyBot: '#f5b887',
        moon: '#fff1b8',
        fog: 'rgba(255, 220, 175, 0.14)',
        mtn1: '#494e72',
        mtn2: '#6b647d',
        mtn3: '#363b54',
        ground: '#2d3a2f',
        groundEdge: '#7ea87b',
        water: '#3d6b8e',
        accent: '#ffd889'
      },
      boss: {
        type: 'centipede',
        name: 'Mujer Ciempiés',
        title: 'DEVORADORA DEL POZO',
        hp: 420,
        speed: 145,
        damage: 14,
        color: '#8f3a5c',
        glow: '#d442ff',
        introLine: '«¡Ese olor a Shikon... entrégame la Perla, mitad demonio!»'
      },
      minionTypes: ['crawler', 'wisp'],
      minionCount: 5,
      platforms: [
        { x: 420, y: -115, w: 190 },
        { x: 860, y: -165, w: 200 },
        { x: 1320, y: -115, w: 200 },
        { x: 1760, y: -175, w: 185 }
      ]
    },
    {
      id: 2,
      roman: 'II',
      name: 'Aldea Quemada y Ruinas del Templo',
      arch: 'burnt_temple',
      particle: 'embers',
      storm: {
        skyTop: '#0d0708',
        skyBot: '#38150d',
        moon: '#ff7a45',
        fog: 'rgba(46, 18, 12, 0.44)',
        mtn1: '#1d100e',
        mtn2: '#2d1612',
        mtn3: '#120a09',
        ground: '#1e1513',
        groundEdge: '#663426',
        water: '#281210',
        accent: '#ff7847'
      },
      purified: {
        skyTop: '#4c6794',
        skyBot: '#ffd29e',
        moon: '#fff5cc',
        fog: 'rgba(255, 230, 190, 0.13)',
        mtn1: '#535870',
        mtn2: '#7d737d',
        mtn3: '#3e4254',
        ground: '#3a342c',
        groundEdge: '#b89468',
        water: '#4f7a96',
        accent: '#ffe29c'
      },
      boss: {
        type: 'yura',
        name: 'Yura de los Cabellos',
        title: 'TEJEDORA DE FILOS',
        hp: 540,
        speed: 175,
        damage: 16,
        color: '#2c1f3d',
        glow: '#ff4878',
        introLine: '«Mis cabellos cortan acero y hueso. ¡Nadie escapa de mi telar!»'
      },
      minionTypes: ['skeleton', 'wisp'],
      minionCount: 6,
      platforms: [
        { x: 380, y: -120, w: 185 },
        { x: 790, y: -185, w: 175 },
        { x: 1210, y: -130, w: 220 },
        { x: 1680, y: -175, w: 190 }
      ]
    },
    {
      id: 3,
      roman: 'III',
      name: 'Garganta de los Relámpagos y Cascada',
      arch: 'thunder_falls',
      particle: 'rain_sparks',
      storm: {
        skyTop: '#050914',
        skyBot: '#152544',
        moon: '#b8d7ff',
        fog: 'rgba(18, 30, 56, 0.45)',
        mtn1: '#0e1729',
        mtn2: '#182842',
        mtn3: '#09101c',
        ground: '#121926',
        groundEdge: '#3e5e8c',
        water: '#0f2342',
        accent: '#63b8ff'
      },
      purified: {
        skyTop: '#3674b5',
        skyBot: '#ffe0b2',
        moon: '#fffbe0',
        fog: 'rgba(220, 245, 255, 0.14)',
        mtn1: '#42618a',
        mtn2: '#6384a8',
        mtn3: '#2c4666',
        ground: '#2b3b42',
        groundEdge: '#7cb5ba',
        water: '#3384ab',
        accent: '#ffe694'
      },
      boss: {
        type: 'thunder',
        name: 'Hermanos Relámpago',
        title: 'HITEN Y MANTEN',
        hp: 670,
        speed: 195,
        damage: 18,
        color: '#2e4e8c',
        glow: '#ffe047',
        introLine: '«¡El trueno y el relámpago reducirán tu espada a cenizas!»'
      },
      minionTypes: ['flyer', 'skeleton'],
      minionCount: 6,
      platforms: [
        { x: 410, y: -135, w: 180 },
        { x: 850, y: -195, w: 205 },
        { x: 1280, y: -125, w: 195 },
        { x: 1710, y: -190, w: 185 }
      ]
    },
    {
      id: 4,
      roman: 'IV',
      name: 'Pantano de Niebla y Telarañas Ancestrales',
      arch: 'spider_swamp',
      particle: 'spores',
      storm: {
        skyTop: '#060c09',
        skyBot: '#182b20',
        moon: '#a3e8b5',
        fog: 'rgba(20, 42, 30, 0.5)',
        mtn1: '#111f17',
        mtn2: '#1a2e22',
        mtn3: '#0a140f',
        ground: '#141f18',
        groundEdge: '#3c6148',
        water: '#12261c',
        accent: '#6be88c'
      },
      purified: {
        skyTop: '#4c7c7a',
        skyBot: '#f7d8a6',
        moon: '#fff6d6',
        fog: 'rgba(235, 250, 220, 0.14)',
        mtn1: '#496e62',
        mtn2: '#6d917e',
        mtn3: '#314d43',
        ground: '#2f4536',
        groundEdge: '#8bc494',
        water: '#3f7d76',
        accent: '#ffe094'
      },
      boss: {
        type: 'joro',
        name: 'Araña Joro',
        title: 'REINA DE LA SEDA MALDITA',
        hp: 790,
        speed: 170,
        damage: 20,
        color: '#2e1d36',
        glow: '#7eff8e',
        introLine: '«Qué dulce aroma humano... quedarás atrapado en mi red eterna.»'
      },
      minionTypes: ['crawler', 'flyer'],
      minionCount: 7,
      platforms: [
        { x: 430, y: -125, w: 195 },
        { x: 890, y: -180, w: 180 },
        { x: 1330, y: -135, w: 210 },
        { x: 1750, y: -185, w: 185 }
      ]
    },
    {
      id: 5,
      roman: 'V',
      name: 'Caverna Subterránea de Cristales Violeta',
      arch: 'crystal_cave',
      particle: 'crystals',
      storm: {
        skyTop: '#090414',
        skyBot: '#251042',
        moon: '#d28eff',
        fog: 'rgba(34, 15, 62, 0.46)',
        mtn1: '#170b2b',
        mtn2: '#251242',
        mtn3: '#0e071a',
        ground: '#181024',
        groundEdge: '#663da6',
        water: '#220f3d',
        accent: '#c77dff'
      },
      purified: {
        skyTop: '#4e5494',
        skyBot: '#f7c8d8',
        moon: '#fff2fa',
        fog: 'rgba(245, 225, 255, 0.14)',
        mtn1: '#564d85',
        mtn2: '#7a6fa6',
        mtn3: '#39335c',
        ground: '#322b45',
        groundEdge: '#a994d9',
        water: '#51548f',
        accent: '#ffe1b5'
      },
      boss: {
        type: 'tesso',
        name: 'Tesso',
        title: 'COLOSO DE LA PLAGA',
        hp: 930,
        speed: 155,
        damage: 22,
        color: '#46385e',
        glow: '#d478ff',
        introLine: '«¡Mis garras de cristal pulverizarán incluso los huesos de un hanyō!»'
      },
      minionTypes: ['flyer', 'crawler', 'wisp'],
      minionCount: 7,
      platforms: [
        { x: 390, y: -135, w: 190 },
        { x: 820, y: -195, w: 200 },
        { x: 1270, y: -140, w: 190 },
        { x: 1700, y: -185, w: 195 }
      ]
    },
    {
      id: 6,
      roman: 'VI',
      name: 'Acantilados Volcánicos de Fuego',
      arch: 'volcanic_spires',
      particle: 'embers',
      storm: {
        skyTop: '#120505',
        skyBot: '#47130c',
        moon: '#ff5d38',
        fog: 'rgba(65, 18, 10, 0.45)',
        mtn1: '#240b08',
        mtn2: '#38110c',
        mtn3: '#140605',
        ground: '#1f100e',
        groundEdge: '#8a321e',
        water: '#611608',
        accent: '#ff6e30'
      },
      purified: {
        skyTop: '#486094',
        skyBot: '#ffc999',
        moon: '#fff4cf',
        fog: 'rgba(255, 225, 190, 0.13)',
        mtn1: '#524b66',
        mtn2: '#7a6875',
        mtn3: '#383347',
        ground: '#3d302c',
        groundEdge: '#ba896a',
        water: '#48708c',
        accent: '#ffe18f'
      },
      boss: {
        type: 'ryukotsusei',
        name: 'Ryukotsusei',
        title: 'DRAGÓN ANCESTRAL DEL INFIERNO',
        hp: 1120,
        speed: 165,
        damage: 25,
        color: '#6b1c1c',
        glow: '#ff822e',
        introLine: '«¡Ni tu padre pudo destruirme por completo! ¡Arde ante mi aliento!»'
      },
      minionTypes: ['skeleton', 'flyer'],
      minionCount: 8,
      platforms: [
        { x: 400, y: -130, w: 185 },
        { x: 840, y: -195, w: 200 },
        { x: 1290, y: -135, w: 205 },
        { x: 1730, y: -190, w: 190 }
      ]
    },
    {
      id: 7,
      roman: 'VII',
      name: 'Valle de los Cerezos en Flor',
      arch: 'sakura_valley',
      particle: 'petals',
      storm: {
        skyTop: '#120714',
        skyBot: '#3b1530',
        moon: '#ff96c2',
        fog: 'rgba(48, 16, 40, 0.42)',
        mtn1: '#241021',
        mtn2: '#361731',
        mtn3: '#140912',
        ground: '#21131e',
        groundEdge: '#7d3b66',
        water: '#2b1126',
        accent: '#ff82b8'
      },
      purified: {
        skyTop: '#567eb8',
        skyBot: '#ffd4e2',
        moon: '#fff7e6',
        fog: 'rgba(255, 225, 238, 0.14)',
        mtn1: '#5e6b91',
        mtn2: '#898da8',
        mtn3: '#414b66',
        ground: '#3c4a38',
        groundEdge: '#e089ab',
        water: '#5287ad',
        accent: '#ffd1e3'
      },
      boss: {
        type: 'kagura',
        name: 'Kagura',
        title: 'SEÑORA DE LOS VIENTOS',
        hp: 1280,
        speed: 215,
        damage: 25,
        color: '#5c2654',
        glow: '#ff70c8',
        introLine: '«Danza de las cuchillas... ¡el viento decidirá quién es libre!»'
      },
      minionTypes: ['wisp', 'flyer', 'skeleton'],
      minionCount: 8,
      platforms: [
        { x: 420, y: -140, w: 190 },
        { x: 860, y: -195, w: 190 },
        { x: 1300, y: -140, w: 200 },
        { x: 1740, y: -195, w: 190 }
      ]
    },
    {
      id: 8,
      roman: 'VIII',
      name: 'Santuario de los Espejos Helados',
      arch: 'ice_mirrors',
      particle: 'snow',
      storm: {
        skyTop: '#060c17',
        skyBot: '#152d47',
        moon: '#d6f5ff',
        fog: 'rgba(18, 42, 68, 0.44)',
        mtn1: '#102136',
        mtn2: '#1a3352',
        mtn3: '#091421',
        ground: '#162436',
        groundEdge: '#6db2d9',
        water: '#122c45',
        accent: '#99ecff'
      },
      purified: {
        skyTop: '#4a85bf',
        skyBot: '#ffe6c7',
        moon: '#ffffff',
        fog: 'rgba(225, 248, 255, 0.14)',
        mtn1: '#5782a6',
        mtn2: '#80a8c7',
        mtn3: '#3a5c78',
        ground: '#3d5466',
        groundEdge: '#b8e8f5',
        water: '#4f9ac2',
        accent: '#fff0bd'
      },
      boss: {
        type: 'kanna',
        name: 'Kanna',
        title: 'PORTADORA DEL ESPEJO VACÍO',
        hp: 1450,
        speed: 175,
        damage: 27,
        color: '#889fb3',
        glow: '#b5f6ff',
        introLine: '«Tu propia fuerza se volverá contra ti en el reflejo helado...»'
      },
      minionTypes: ['wisp', 'flyer'],
      minionCount: 8,
      platforms: [
        { x: 400, y: -135, w: 195 },
        { x: 850, y: -195, w: 195 },
        { x: 1300, y: -135, w: 200 },
        { x: 1750, y: -190, w: 190 }
      ]
    },
    {
      id: 9,
      roman: 'IX',
      name: 'Puente Imperial sobre el Abismo',
      arch: 'imperial_bridge',
      particle: 'mist',
      storm: {
        skyTop: '#09070f',
        skyBot: '#2e1629',
        moon: '#ff6e7a',
        fog: 'rgba(38, 16, 30, 0.46)',
        mtn1: '#1a0e1a',
        mtn2: '#2b1526',
        mtn3: '#0f0810',
        ground: '#26181c',
        groundEdge: '#8a3e4d',
        water: '#140914',
        accent: '#ff5268'
      },
      purified: {
        skyTop: '#4f6d9e',
        skyBot: '#ffd1a3',
        moon: '#fff4cc',
        fog: 'rgba(255, 232, 200, 0.14)',
        mtn1: '#575c7a',
        mtn2: '#827f96',
        mtn3: '#3a3e54',
        ground: '#4a3d39',
        groundEdge: '#cf9b76',
        water: '#4d7899',
        accent: '#ffe39c'
      },
      boss: {
        type: 'bankotsu',
        name: 'Bankotsu',
        title: 'LÍDER DE LOS SIETE GUERREROS',
        hp: 1680,
        speed: 210,
        damage: 30,
        color: '#4f2033',
        glow: '#ff3b5c',
        introLine: '«¡Banryu tiene sed de batalla! ¡Demuéstrame el filo de Tessaiga!»'
      },
      minionTypes: ['skeleton', 'crawler', 'flyer'],
      minionCount: 9,
      platforms: [
        { x: 390, y: -135, w: 205 },
        { x: 840, y: -190, w: 205 },
        { x: 1310, y: -135, w: 205 },
        { x: 1750, y: -190, w: 195 }
      ]
    },
    {
      id: 10,
      roman: 'X',
      name: 'Castillo Demoníaco del Monte Hakurei',
      arch: 'hakurei_castle',
      particle: 'miasma',
      storm: {
        skyTop: '#040208',
        skyBot: '#21092b',
        moon: '#e87aff',
        fog: 'rgba(32, 8, 46, 0.5)',
        mtn1: '#14061f',
        mtn2: '#230b33',
        mtn3: '#09030f',
        ground: '#160d1c',
        groundEdge: '#7b38a3',
        water: '#180624',
        accent: '#e46eff'
      },
      purified: {
        skyTop: '#5b8ad1',
        skyBot: '#ffe6ad',
        moon: '#fffbe6',
        fog: 'rgba(255, 240, 200, 0.15)',
        mtn1: '#6879a3',
        mtn2: '#98a1bf',
        mtn3: '#475473',
        ground: '#454f43',
        groundEdge: '#f2cc8f',
        water: '#5b92bd',
        accent: '#ffe99e'
      },
      boss: {
        type: 'naraku',
        name: 'Naraku - Forma Final',
        title: 'SEÑOR DEL MIASMA Y LA PERLA',
        hp: 2150,
        speed: 195,
        damage: 34,
        color: '#200b2e',
        glow: '#ef5cff',
        introLine: '«Todos los fragmentos me pertenecen. ¡Sumérgete en la desesperación!»'
      },
      minionTypes: ['skeleton', 'wisp', 'flyer', 'crawler'],
      minionCount: 10,
      platforms: [
        { x: 400, y: -140, w: 195 },
        { x: 840, y: -200, w: 210 },
        { x: 1300, y: -145, w: 210 },
        { x: 1740, y: -195, w: 200 }
      ]
    }
  ];

  const ROMANTIC_LINES = [
    {
      threshold: 20,
      speaker: 'Kagome',
      text: '«No importa cuántos demonios aparezcan, Inuyasha... estaré siempre a tu lado.»'
    },
    {
      threshold: 40,
      speaker: 'Inuyasha',
      text: '«Quédate cerca de mí, Kagome. ¡No dejaré que ningún yokai te toque!»'
    },
    {
      threshold: 60,
      speaker: 'Kagome',
      text: '«Siento tu corazón latir junto al mío... nuestras almas brillan más fuerte que la Perla.»'
    },
    {
      threshold: 80,
      speaker: 'Inuyasha',
      text: '«Cuando protejo tu sonrisa, Tessaiga arde con una fuerza imparable.»'
    },
    {
      threshold: 100,
      speaker: 'Inuyasha & Kagome',
      text: '«¡Vínculo al 100%! Pulsa [X] para desatar la Luna Carmesí / Viento Cortante.»'
    }
  ];

  global.Game = global.Game || {};
  global.Game.Data = {
    GEAR_EVOLUTIONS,
    LEVELS,
    ROMANTIC_LINES
  };
})(window);
