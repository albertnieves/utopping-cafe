function legalContent(page, ca, info = {}) {
  const pick = (es, cat) => (ca ? cat : es);
  const missing = pick("Pendiente de confirmar", "Pendent de confirmar");
  const paragraphs = [
    [
      pick("Titular y contacto", "Titular i contacte"),
      [
        info.owner || missing,
        "NIF · " + (info.nif || missing),
        info.address || missing,
        info.email || missing,
      ].join(" · "),
    ],
  ];
  const title =
    page === "privacidad"
      ? pick("Política de privacidad", "Política de privacitat")
      : page === "cookies"
        ? pick("Cookies y almacenamiento", "Galetes i emmagatzematge")
        : pick("Términos y condiciones", "Termes i condicions");
  if (page === "privacidad")
    paragraphs.push(
      [
        "01 · " + pick("Reservas y atención", "Reserves i atenció"),
        pick(
          "Usamos el alias, los productos, el turno y el estado del ticket para gestionar tu solicitud y los cambios que pidas. El equipo autorizado puede vincular el pedido a una ficha con contacto y preferencias. No incluyas datos sensibles. La finalidad es atender tu solicitud y ejecutar el servicio.",
          "Fem servir l’àlies, els productes, el torn i l’estat del tiquet per gestionar la sol·licitud i els canvis que demanis. L’equip autoritzat pot vincular la comanda a una fitxa amb contacte i preferències. No hi incloguis dades sensibles. La finalitat és atendre la sol·licitud i prestar el servei.",
        ),
      ],
      [
        "02 · " + pick("Reseñas y comunicaciones", "Ressenyes i comunicacions"),
        pick(
          "Si envías una reseña para publicación, el equipo podrá mostrar el texto y las estrellas sin tu alias tras moderarla. Las ofertas por WhatsApp requieren autorización expresa. Puedes retirarla y pedir que retiremos una reseña por el canal de contacto del titular. WhatsApp recibe el número y el mensaje al abrir un borrador.",
          "Si envies una ressenya per publicar-la, l’equip podrà mostrar el text i les estrelles sense l’àlies un cop moderada. Les ofertes per WhatsApp requereixen autorització expressa. Pots retirar-la i demanar que retirem una ressenya pel canal de contacte del titular. WhatsApp rep el número i el missatge en obrir un esborrany.",
        ),
      ],
      [
        "03 · " + pick("Seguridad y conservación", "Seguretat i conservació"),
        pick(
          "Por interés legítimo en evitar abusos, el servidor limita solicitudes por dirección IP en memoria durante intervalos de un minuto con limpieza cada diez segundos. Los pedidos y fichas permanecen en la base de datos hasta su eliminación. Antes de la apertura se deben concretar los plazos, los proveedores de alojamiento, las transferencias internacionales y sus garantías.",
          "Per interès legítim a evitar abusos, el servidor limita sol·licituds per adreça IP en memòria durant intervals d’un minut amb neteja cada deu segons. Les comandes i fitxes romanen a la base de dades fins que s’eliminen. Abans de l’obertura cal concretar els terminis, els proveïdors d’allotjament, les transferències internacionals i les garanties.",
        ),
      ],
      [
        "04 · " + pick("Tus derechos", "Els teus drets"),
        pick(
          "Puedes solicitar acceso, rectificación, supresión, limitación, oposición o portabilidad al titular, retirar tu consentimiento sin efecto retroactivo y reclamar ante la Agencia Española de Protección de Datos (aepd.es).",
          "Pots sol·licitar accés, rectificació, supressió, limitació, oposició o portabilitat al titular, retirar el consentiment sense efecte retroactiu i reclamar davant l’Agència Espanyola de Protecció de Dades (aepd.es).",
        ),
      ],
    );
  if (page === "cookies")
    paragraphs.push(
      [
        pick("Datos necesarios", "Dades necessàries"),
        pick(
          "No instalamos cookies publicitarias. El equipo usa una cookie técnica de sesión (utStaff) durante un máximo de ocho horas. El navegador guarda tu elección de analítica durante 180 días en almacenamiento local. Las claves de tus tickets se guardan en la sesión de la pestaña. Guarda el enlace privado antes de cerrarla. La demo descargable conserva sus datos localmente hasta que los borres.",
          "No instal·lem galetes publicitàries. L’equip utilitza una galeta tècnica de sessió (utStaff) durant un màxim de vuit hores. El navegador desa la teva tria d’analítica durant 180 dies a l’emmagatzematge local. Les claus dels tiquets es desen a la sessió de la pestanya. Desa l’enllaç privat abans de tancar-la. La demo descarregable conserva les dades localment fins que les esborris.",
        ),
      ],
      [
        pick("Analítica opcional", "Analítica opcional"),
        pick(
          "Con tu permiso contamos visitas, aperturas de reserva y confirmaciones por día. Solo guardamos totales, sin identificadores, direcciones IP ni seguimiento entre sitios. Puedes cambiar de opinión en «Configurar cookies» al pie de la portada. Los enlaces a servicios externos se rigen por sus propias políticas.",
          "Amb el teu permís comptem visites, obertures de reserva i confirmacions per dia. Només desem totals, sense identificadors, adreces IP ni seguiment entre llocs. Pots canviar d’opinió a «Configura les galetes» al peu de la portada. Els enllaços a serveis externs es regeixen per les seves polítiques.",
        ),
      ],
    );
  if (page === "terminos")
    paragraphs.push(
      [
        pick("Alcance de la prueba", "Abast de la prova"),
        pick(
          "Esta demostración permite simular reservas y pedidos para Sant Isidre, 14, Viladecans. Usa un alias ficticio. No se celebran ventas ni se realizan cobros o entregas reales. Las imágenes son recreaciones y los importes, horarios y existencias son orientativos.",
          "Aquesta demostració permet simular reserves i comandes per a Sant Isidre, 14, Viladecans. Fes servir un àlies fictici. No es fan vendes, cobraments ni lliuraments reals. Les imatges són recreacions i els imports, horaris i existències són orientatius.",
        ),
      ],
      [
        pick("Cambios y cancelaciones", "Canvis i cancel·lacions"),
        pick(
          "El ticket parte de una solicitud pendiente. El equipo puede confirmar, preparar, entregar o cancelar. Puedes modificar o cancelar desde tu enlace privado hasta el día anterior mientras siga pendiente o confirmada. Un cambio requiere nueva confirmación. Cualquier persona con el enlace puede gestionar la reserva.",
          "El tiquet comença com una sol·licitud pendent. L’equip pot confirmar, preparar, lliurar o cancel·lar. Pots modificar o cancel·lar des de l’enllaç privat fins al dia abans mentre estigui pendent o confirmada. Un canvi requereix una nova confirmació. Qui tingui l’enllaç pot gestionar la reserva.",
        ),
      ],
      [
        pick("Alérgenos y terceros", "Al·lèrgens i tercers"),
        pick(
          "Consulta ingredientes y posibles trazas directamente con la cafetería antes de consumir. Los enlaces de reparto abren plataformas externas con sus propios precios y condiciones. El carrito no se transfiere. Dirige consultas y reclamaciones al titular.",
          "Consulta els ingredients i les possibles traces amb la cafeteria abans de consumir. Els enllaços de repartiment obren plataformes externes amb els seus propis preus i condicions. La cistella no es transfereix. Adreça les consultes i reclamacions al titular.",
        ),
      ],
    );
  return { title, paragraphs };
}
if (typeof module !== "undefined") module.exports = legalContent;
