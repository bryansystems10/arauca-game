/*
 * Arauca_Game — misiones llaneras.
 * Coordenadas: OpenStreetMap (© colaboradores de OSM), ciudad de Arauca, Arauca, Colombia.
 * Cada misión tiene un punto en la ciudad; el jugador debe CAMINAR hasta él
 * (radio de llegada en CONFIG.RADIO_LLEGADA metros) para abrir las preguntas.
 *
 * Para agregar misiones (por ejemplo sobre una familia raizal concreta),
 * copie un bloque, cambie id, lugar, lat/lng y preguntas.
 * "correcta" es el índice (0, 1, 2, 3) de la opción correcta.
 */
window.ARAUCA_DATA = {
  inicio: { lat: 7.085199, lng: -70.757764, heading: 90, nombre: "Parque Simón Bolívar" },

  // Puntos donde Google (sin clave) muestra fotos de interiores; se usa en su lugar
  // un punto cercano con foto oficial de la calle. Probados el 2026-12-09.
  sustitutosVista: [
    // Biblioteca Municipal Raúl Loyo Rojas (recorrido interior de un usuario)
    { lat: 7.08725, lng: -70.75670, radio: 45, alt: { lat: 7.08745, lng: -70.75700 } }
  ],

  // Guías ficticios que acompañan al jugador.
  guias: {
    ceferino: { nombre: "Don Ceferino", rol: "Baquiano y cabrestero", emoji: "🤠" },
    eusebia: { nombre: "Doña Eusebia", rol: "Matrona y cocinera de fogón", emoji: "👒" },
    arpista: { nombre: "El Arpista", rol: "Músico de joropo recio", emoji: "🎶" }
  },

  misiones: [
    {
      id: "catedral",
      titulo: "La Villa de Santa Bárbara",
      lugar: "Catedral Santa Bárbara de Arauca",
      lat: 7.085517, lng: -70.757158,
      categoria: "Raíces",
      guia: "eusebia",
      intro: "Mijo, aquí empezó todo. Antes de que hubiera calles, el padre levantó una ramada que hacía de templo. ¿Se sabe la historia?",
      preguntas: [
        {
          q: "¿Cuál es el nombre virreinal de la ciudad de Arauca?",
          o: ["Villa de Santa Bárbara de Arauca", "San Fernando de Apure", "Santa Rosa de Lima del Arauca", "Villa del Rosario"],
          correcta: 0,
          saber: "La ciudad se llamó Villa de Santa Bárbara de Arauca; por eso su patrona es Santa Bárbara."
        },
        {
          q: "¿En qué fecha se celebra la fundación y las fiestas patronales de Santa Bárbara?",
          o: ["20 de julio", "4 de diciembre", "24 de marzo", "12 de octubre"],
          correcta: 1,
          saber: "El 4 de diciembre de 1780 se reconoce como fecha de fundación; ese día se celebra Santa Bárbara y la araucanidad."
        },
        {
          q: "¿Quién es reconocido como fundador, llegado desde Barinas (Venezuela) en 1780?",
          o: ["Francisco de Paula Santander", "Guadalupe Salcedo", "El presbítero Juan Isidro Daboín", "Nicolás de Federmán"],
          correcta: 2,
          saber: "El presbítero Juan Isidro Daboín construyó la primera parroquia cerca de la actual catedral. Hoy una avenida lleva su nombre."
        }
      ]
    },
    {
      id: "caldas",
      titulo: "Tierra de arawak",
      lugar: "Parque Caldas",
      lat: 7.087414, lng: -70.757942,
      categoria: "Raíces",
      guia: "ceferino",
      intro: "Donde usted pisa ahora hubo un caserío indígena, mucho antes de la villa. El nombre del pueblo viene de por ahí.",
      preguntas: [
        {
          q: "Según la tradición, ¿qué había donde hoy está el Parque Caldas antes de 1780?",
          o: ["Un fuerte español", "Un caserío indígena arawak", "Un puerto petrolero", "Un hato jesuita"],
          correcta: 1,
          saber: "Antes de la fundación existía allí un caserío indígena arawak (arahuaco)."
        },
        {
          q: "Una de las versiones sobre el origen del nombre 'Arauca' dice que viene de…",
          o: ["Un ave llanera llamada «arauco»", "Un río de Chile", "Una palabra francesa", "Un apellido español"],
          correcta: 0,
          saber: "Se habla de dos orígenes: los arawak o arahuacos, y un ave del llano llamada «arauco»."
        },
        {
          q: "¿Cuál de estos pueblos indígenas vive todavía en el departamento de Arauca?",
          o: ["Wayuu", "Emberá", "U'wa", "Kogui"],
          correcta: 2,
          saber: "En Arauca viven pueblos como U'wa, Betoyes, Sikuani, Hitnü, Kuiba, Chiricoa y Piapoco."
        }
      ]
    },
    {
      id: "bolivar",
      titulo: "Capital por cuatro meses",
      lugar: "Parque Simón Bolívar",
      lat: 7.085199, lng: -70.757764,
      categoria: "Historia",
      guia: "ceferino",
      intro: "Por aquí pasaron los patriotas. De estas sabanas salieron lanceros a pie pelao y a caballo.",
      preguntas: [
        {
          q: "En 1816, durante la Independencia, Arauca fue por unos meses…",
          o: ["Capital de Venezuela", "Capital de la Nueva Granada", "Sede del Virrey", "Puerto del Caribe"],
          correcta: 1,
          saber: "En 1816 Arauca fue transitoriamente capital de la Nueva Granada, con Fernando Serrano como presidente."
        },
        {
          q: "¿Qué ruta histórica une a Arauca con el centro del país y con Venezuela?",
          o: ["Ruta del Sol", "Ruta de los Libertadores", "Ruta del Café", "Ruta Caribe"],
          correcta: 1,
          saber: "La Ruta de los Libertadores recuerda la campaña de 1819 que pasó por tierras araucanas."
        },
        {
          q: "En 1916 un levantamiento proclamó brevemente la…",
          o: ["República de Arauca", "República del Orinoco", "Gran Llano", "Provincia de Apure"],
          correcta: 0,
          saber: "En diciembre de 1916 la rebelión de Humberto Gómez proclamó la «República de Arauca», que fue sofocada en 1917."
        }
      ]
    },
    {
      id: "cultura",
      titulo: "Arpa, cuatro y maracas",
      lugar: "Casa de la Cultura",
      lat: 7.085604, lng: -70.758741,
      categoria: "Música",
      guia: "arpista",
      intro: "Compañero, sin cuerdas no hay parranda. Muéstreme que sabe con qué se toca un joropo.",
      preguntas: [
        {
          q: "¿Cuál es el conjunto clásico de la música llanera?",
          o: ["Guitarra, tiple y bandola", "Arpa, cuatro y maracas", "Acordeón, caja y guacharaca", "Gaita, tambor y maracón"],
          correcta: 1,
          saber: "Arpa, cuatro y maracas (capachos) son el corazón del joropo; también se usa la bandola llanera."
        },
        {
          q: "¿Cuántas cuerdas tiene el cuatro llanero?",
          o: ["Seis", "Doce", "Cuatro", "Tres"],
          correcta: 2,
          saber: "Como dice su nombre, el cuatro tiene cuatro cuerdas y marca el rasgueo del joropo."
        },
        {
          q: "¿Cómo se le dice a las maracas en el llano?",
          o: ["Capachos", "Chuchos", "Guaches", "Tamboras"],
          correcta: 0,
          saber: "Las maracas se llaman capachos; se hacen con totumo y semillas de capacho."
        }
      ]
    },
    {
      id: "mercado",
      titulo: "El fogón de la matrona",
      lugar: "Plaza de Mercado",
      lat: 7.084009, lng: -70.75534,
      categoria: "Gastronomía",
      guia: "eusebia",
      intro: "Vamos a ver si usted come como llanero o como turista. Aquí se consigue de todo pa'l fogón.",
      preguntas: [
        {
          q: "¿Qué es la 'mamona' o ternera a la llanera?",
          o: ["Un dulce de leche", "Carne de ternera asada en vara al calor de la leña", "Una sopa de pescado", "Un pan de maíz"],
          correcta: 1,
          saber: "La mamona se asa lentamente en varas clavadas alrededor de la candela, solo con sal."
        },
        {
          q: "¿Con qué se hace la cachapa?",
          o: ["Maíz tierno molido", "Yuca brava", "Harina de trigo", "Plátano verde"],
          correcta: 0,
          saber: "La cachapa es una arepa dulce de maíz tierno; se come con queso llanero."
        },
        {
          q: "El 'pisillo' llanero es…",
          o: ["Un baile de pareja", "Carne seca desmechada y sofrita (de chigüire, res o pescado)", "Un tipo de soga", "Un pájaro de sabana"],
          correcta: 1,
          saber: "El pisillo de chigüire o de pescado seco es plato de Semana Santa y de diario en el llano."
        }
      ]
    },
    {
      id: "heroes",
      titulo: "Cantos de trabajo de llano",
      lugar: "Parque Los Héroes",
      lat: 7.082443, lng: -70.753515,
      categoria: "Trabajo de llano",
      guia: "ceferino",
      intro: "Al ganado no se le grita: se le canta. Eso lo aprendí de mi taita en el hato.",
      preguntas: [
        {
          q: "¿Qué hace el cabrestero en un arreo de ganado?",
          o: ["Va adelante guiando la madrina cantando", "Cuida la cocina del hato", "Marca los becerros", "Toca el arpa en la fiesta"],
          correcta: 0,
          saber: "El cabrestero va delante del ganado y con su canto lo guía por la sabana."
        },
        {
          q: "¿Para qué se canta en el ordeño?",
          o: ["Para espantar zancudos", "Para calmar la vaca y llamarla por su nombre", "Para contar los litros", "Para despertar al patrón"],
          correcta: 1,
          saber: "En el canto de ordeño cada vaca se llama por su nombre y el canto la tranquiliza."
        },
        {
          q: "En 2017 la UNESCO declaró los Cantos de Trabajo de Llano como patrimonio…",
          o: ["Natural de la humanidad", "Cultural inmaterial que requiere medidas urgentes de salvaguardia", "Arquitectónico", "Gastronómico"],
          correcta: 1,
          saber: "Colombia y Venezuela los inscribieron juntos: es una tradición en riesgo que debemos mantener viva."
        }
      ]
    },
    {
      id: "santander",
      titulo: "El hombre de las leyes",
      lugar: "Parque Santander",
      lat: 7.094088, lng: -70.756914,
      categoria: "Historia",
      guia: "ceferino",
      intro: "Santander anduvo por estos llanos organizando la tropa antes de subir la cordillera.",
      preguntas: [
        {
          q: "¿En qué pueblo araucano tuvo Santander su cuartel general antes de la Campaña Libertadora de 1819?",
          o: ["Tame", "Saravena", "Cravo Norte", "Fortul"],
          correcta: 0,
          saber: "Santander estableció su cuartel en Tame; allí se unió con el ejército de Bolívar en 1819."
        },
        {
          q: "¿Qué batallas ganó la campaña que salió de los llanos en 1819?",
          o: ["Ayacucho y Junín", "Pantano de Vargas y Puente de Boyacá", "Carabobo y Pichincha", "Bomboná y Pasto"],
          correcta: 1,
          saber: "Tras cruzar los Andes, el ejército venció en el Pantano de Vargas y en el Puente de Boyacá."
        },
        {
          q: "¿A qué se le dice 'baquiano' en el llano?",
          o: ["Al que conoce los caminos y guía a los demás", "Al que vende ganado", "Al músico de arpa", "Al recién llegado"],
          correcta: 0,
          saber: "El baquiano conoce pasos, caños y sabanas; los ejércitos patriotas dependieron de ellos."
        }
      ]
    },
    {
      id: "malecon",
      titulo: "Río Arauca",
      lugar: "Malecón Ecoturístico",
      lat: 7.091617, lng: -70.748469,
      categoria: "Naturaleza",
      guia: "ceferino",
      intro: "Mire ese río. En invierno se crece y la sabana se vuelve un mar. Hay que saber leer el agua.",
      preguntas: [
        {
          q: "En el llano, ¿qué es el 'invierno'?",
          o: ["Cuando hace frío", "La temporada de lluvias", "Diciembre", "La época de vacaciones"],
          correcta: 1,
          saber: "En el llano 'invierno' es la temporada de lluvias (aprox. marzo a noviembre) y 'verano' la seca."
        },
        {
          q: "¿Qué es un 'bongo'?",
          o: ["Un tambor", "Una embarcación de madera más grande que la canoa", "Un pez", "Un sombrero"],
          correcta: 1,
          saber: "El bongo es una embarcación de madera mayor que la canoa, usada en los ríos llaneros."
        },
        {
          q: "¿Cuál es el roedor más grande del mundo, típico del llano?",
          o: ["La lapa", "El chigüiro", "El picure", "El cachicamo"],
          correcta: 1,
          saber: "El chigüiro (o chigüire) vive en esteros y caños; es el roedor más grande del mundo."
        }
      ]
    },
    {
      id: "joropo",
      titulo: "Joropo recio",
      lugar: "Monumento al Joropo",
      lat: 7.088532, lng: -70.744405,
      categoria: "Música",
      guia: "arpista",
      intro: "Aquí en el malecón se hace la parranda grande. A ver si distingue un golpe de otro.",
      preguntas: [
        {
          q: "¿Qué es el contrapunteo?",
          o: ["Un paso de baile", "Un duelo de coplas improvisadas entre dos cantantes", "Un instrumento", "Una carrera de caballos"],
          correcta: 1,
          saber: "En el contrapunteo dos copleros se responden improvisando versos sobre la marcha del arpa."
        },
        {
          q: "¿Cuál de estos es un golpe de joropo?",
          o: ["Pajarillo", "Cumbia", "Bambuco", "Mapalé"],
          correcta: 0,
          saber: "Pajarillo, seis por derecho, quirpa, gabán y zumba que zumba son golpes del joropo."
        },
        {
          q: "En el baile del joropo, el zapateo de la pareja se llama…",
          o: ["Escobillao y zapateao", "Pogo", "Paso doble", "Mambo"],
          correcta: 0,
          saber: "La mujer escobilla (arrastra los pies) y el hombre zapatea marcando el ritmo."
        }
      ]
    },
    {
      id: "puente",
      titulo: "Puente de dos patrias",
      lugar: "Puente Internacional José Antonio Páez",
      lat: 7.088807, lng: -70.740194,
      categoria: "Frontera",
      guia: "ceferino",
      intro: "De aquel lado está Apure. Allá tenemos compadres, primos y ahijados: el llano no tiene raya.",
      preguntas: [
        {
          q: "¿Qué país está al otro lado del Puente José Antonio Páez?",
          o: ["Brasil", "Venezuela", "Ecuador", "Panamá"],
          correcta: 1,
          saber: "El puente une a Arauca (Colombia) con el estado Apure (Venezuela)."
        },
        {
          q: "José Antonio Páez fue un jefe llanero conocido como…",
          o: ["El Centauro de los Llanos", "El Libertador", "El Hombre de las Leyes", "El Mariscal de Ayacucho"],
          correcta: 0,
          saber: "Páez, lancero apureño, fue llamado «el Centauro de los Llanos»."
        },
        {
          q: "¿Qué idea expresa la 'araucanidad'?",
          o: ["Que Arauca es solo petróleo", "La identidad llanera que comparten Arauca y Apure", "Una ley de impuestos", "Un equipo de fútbol"],
          correcta: 1,
          saber: "La araucanidad es la identidad llanera compartida de los dos lados del río Arauca."
        }
      ]
    },
    {
      id: "obelisco",
      titulo: "Refranes del llano",
      lugar: "Obelisco",
      lat: 7.081895, lng: -70.743467,
      categoria: "Refranes",
      guia: "eusebia",
      intro: "Los viejos hablaban con dichos. Si usted los entiende, entiende al llanero.",
      preguntas: [
        {
          q: "«El ojo del amo engorda el caballo» quiere decir…",
          o: ["Que hay que mirar fijo a los animales", "Que las cosas prosperan cuando el dueño las atiende personalmente", "Que el caballo come mucho", "Que el patrón es bravo"],
          correcta: 1,
          saber: "En el hato se dice que el ganado y la finca rinden cuando el dueño está pendiente."
        },
        {
          q: "«Cada quien sabe dónde le aprieta la cotiza». ¿Qué es la cotiza?",
          o: ["Una silla de montar", "La alpargata o sandalia llanera", "Un sombrero", "Una cobija"],
          correcta: 1,
          saber: "La cotiza es la alpargata del llanero; el dicho significa que cada uno conoce sus propios problemas."
        },
        {
          q: "«Agarrar el toro por los cachos» significa…",
          o: ["Huir del problema", "Enfrentar un problema de frente y con decisión", "Vender el ganado", "Pedir ayuda"],
          correcta: 1,
          saber: "En el trabajo de llano hay que tener valor: el problema se enfrenta de frente."
        }
      ]
    },
    {
      id: "coleo",
      titulo: "¡Coleo, compadre!",
      lugar: "Monumento al Coleo",
      lat: 7.070141, lng: -70.75011,
      categoria: "Coleo",
      guia: "ceferino",
      intro: "Esto nació del trabajo: el toro que se salía del arreo había que tumbarlo. Después se volvió fiesta.",
      preguntas: [
        {
          q: "¿En qué consiste el coleo?",
          o: ["Lazar un caballo", "Derribar un toro halándolo por la cola desde el caballo", "Montar un toro", "Una carrera de burros"],
          correcta: 1,
          saber: "El coleador alcanza al toro a caballo, lo toma por la cola y lo hace rodar."
        },
        {
          q: "¿Cómo se llama el lugar cercado donde se colea?",
          o: ["Manga de coleo", "Plaza de toros", "Corral de ordeño", "Picadero"],
          correcta: 0,
          saber: "La manga de coleo es la pista larga y angosta; en Arauca está la manga Chapín Bello."
        },
        {
          q: "Cuando el toro rueda con las patas para arriba se le dice…",
          o: ["Revolcón", "Gol", "Empate", "Faul"],
          correcta: 0,
          saber: "El revolcón (toro que gira completo) es la coleada que más puntos da."
        }
      ]
    },
    {
      id: "manga",
      titulo: "Faena en la manga",
      lugar: "Manga de Coleo Chapín Bello",
      lat: 7.064759, lng: -70.761067,
      categoria: "Trabajo de llano",
      guia: "ceferino",
      intro: "Aquí se prueba el llanero. Pero antes de la manga hay que saber de soga y de apero.",
      preguntas: [
        {
          q: "¿Qué es la 'soga' del llanero?",
          o: ["Un lazo largo de cuero crudo", "Una hamaca", "Una canción", "Un fogón"],
          correcta: 0,
          saber: "La soga se corta en una sola tira de un cuero de res y puede medir 30 a 40 metros."
        },
        {
          q: "¿Qué es un 'hato'?",
          o: ["Un sombrero viejo", "Una finca ganadera grande en la sabana", "Un pueblo indígena", "Un río pequeño"],
          correcta: 1,
          saber: "El hato es la gran hacienda ganadera; la 'fundación' es una finca más pequeña."
        },
        {
          q: "En la vaquería, la 'madrina' es…",
          o: ["La esposa del patrón", "Un grupo de ganado manso que ayuda a llevar el ganado cimarrón", "Una yegua de carreras", "La cocinera"],
          correcta: 1,
          saber: "La madrina es el lote de ganado manso que se usa para arrear y encerrar el ganado arisco."
        }
      ]
    },
    {
      id: "caballo",
      titulo: "El compañero de faena",
      lugar: "Monumento al Caballo Blanco",
      lat: 7.068007, lng: -70.759833,
      categoria: "Trabajo de llano",
      guia: "eusebia",
      intro: "Un llanero sin caballo es como un arpa sin cuerdas. Aquí se honra al compañero.",
      preguntas: [
        {
          q: "¿Cómo se llama el conjunto de silla, freno y arreos del caballo?",
          o: ["Apero", "Corotos", "Chinchorro", "Totuma"],
          correcta: 0,
          saber: "El apero es todo el equipo de montar del caballo llanero."
        },
        {
          q: "¿Qué es 'amansar' o 'domar' un potro?",
          o: ["Venderlo", "Enseñarlo a dejarse montar y trabajar", "Bañarlo", "Herrarlo"],
          correcta: 1,
          saber: "El amansador o chalán enseña al potro cerrero a trabajar en el llano."
        },
        {
          q: "¿Qué prenda tradicional usa el llanero en las fiestas?",
          o: ["Poncho y ruana de lana", "Liqui-liqui, cotizas y sombrero", "Guayabera y abarcas", "Sombrero vueltiao"],
          correcta: 1,
          saber: "El liqui-liqui con cotizas y sombrero es el traje de gala del llanero."
        }
      ]
    },
    {
      id: "familias",
      titulo: "Familias raizales",
      lugar: "Plaza de mercado barrio Unión",
      lat: 7.087232, lng: -70.744672,
      categoria: "Familias",
      guia: "eusebia",
      intro: "Las familias raizales son las de aquí de siempre: las del hato, la fundación y el fogón. Ellas cuidan la memoria del pueblo.",
      preguntas: [
        {
          q: "¿Qué se entiende por familia raizal araucana?",
          o: ["Una familia recién llegada por el petróleo", "Una familia de raíces antiguas en el territorio y la cultura llanera", "Una familia extranjera", "Una familia indígena del Amazonas"],
          correcta: 1,
          saber: "Los raizales son las familias de generaciones en el llano araucano, que conservan su habla, cocina y trabajo."
        },
        {
          q: "Muchos apellidos clásicos de Arauca se repiten también en…",
          o: ["El Caribe", "El estado Apure (Venezuela)", "Antioquia", "Nariño"],
          correcta: 1,
          saber: "Familias como los Centella, Cadena o Blanco tienen ramas a ambos lados del río Arauca."
        },
        {
          q: "¿Qué cambió en Arauca desde el descubrimiento de Caño Limón (1983-1985)?",
          o: ["Nada", "Llegaron muchas familias de otras regiones por el petróleo y la ciudad creció", "Se dejó de hablar español", "Se acabó la ganadería"],
          correcta: 1,
          saber: "La bonanza petrolera duplicó la población; por eso es tan importante guardar la memoria raizal."
        }
      ]
    },
    {
      id: "aeropuerto",
      titulo: "Del bongo a la avioneta",
      lugar: "Aeropuerto Santiago Pérez Quiroz",
      lat: 7.068054, lng: -70.736992,
      categoria: "Ciudad",
      guia: "ceferino",
      intro: "Antes se llegaba a Arauca por río o a caballo, en días de camino. Hoy se llega en una hora de vuelo.",
      preguntas: [
        {
          q: "¿Cómo se llama el aeropuerto de Arauca?",
          o: ["El Dorado", "Santiago Pérez Quiroz", "Camilo Daza", "Alfonso López"],
          correcta: 1,
          saber: "El Aeropuerto Santiago Pérez Quiroz conecta Arauca con Bogotá, Cúcuta y Bucaramanga."
        },
        {
          q: "¿Qué gran campo petrolero está en el área rural del municipio de Arauca?",
          o: ["Cusiana", "Caño Limón", "Rubiales", "La Cira-Infantas"],
          correcta: 1,
          saber: "Caño Limón empezó a producir en 1985 y transformó la economía de la región."
        },
        {
          q: "Además del petróleo, ¿cuál es la actividad tradicional de la economía araucana?",
          o: ["La minería de oro", "La ganadería", "La pesca de mar", "El cultivo de café"],
          correcta: 1,
          saber: "La ganadería de cría, levante y engorde es la base histórica del llano araucano."
        }
      ]
    }
  ]
};
