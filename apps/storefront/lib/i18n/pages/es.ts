// Spanish — draft translation of the static pages; review before launch.
import type { DictPages } from './types.ts'

export const esPages: DictPages = {
  about: {
    title: 'Acerca de Indikartz',
    intro: 'Exportadores y artesanos verificados de la India, conectados con compradores de todo el mundo — con estimaciones honestas de costos de llegada.',
    sections: [
      {
        title: 'Qué hacemos',
        paragraphs: [
          'Indikartz conecta a exportadores verificados, artesanos y pequeños fabricantes de la India con compradores de todo el mundo — y con empresas dentro de la India. Un mercado, dos formas de comprar: pago directo para pedidos estándar y un escritorio de solicitudes de cotización (RFQ) para volumen, fabricación a medida o operaciones negociadas.',
          'Cada ficha de producto incluye los datos que un comprador transfronterizo realmente necesita: código HS, unidad de medida, cantidad mínima de pedido, estado de cumplimiento de exportación, disponibilidad en el destino y una estimación de costos de llegada en tu moneda antes de confirmar.',
        ],
      },
      {
        title: 'Cómo trabajamos',
        items: [
          {
            label: 'Vendedores verificados.',
            text: 'Los vendedores completan la verificación KYC (certificado GST, PAN, cheque anulado, identidad del firmante) que nuestro equipo de operaciones revisa antes de permitirles operar. El cumplimiento de exportación se verifica por producto y por país de destino.',
          },
          {
            label: 'Dos modelos de cumplimiento.',
            text: 'Los pedidos de marketplace se envían desde el vendedor, con un seguimiento que puedes consultar. Los pedidos de “merchant-exporter” los ejecuta Indikartz, con mercancía de nuestra red de suministro — un único vendedor registrado, una factura, un único punto de responsabilidad.',
          },
          {
            label: 'Precios honestos.',
            text: 'Los precios se muestran en rupias y en la moneda de visualización que elijas, a partir de una instantánea documentada del tipo de cambio. Los aranceles e impuestos son estimaciones, claramente etiquetadas como tales: nunca garantizados.',
          },
        ],
      },
      {
        title: 'Qué vendemos',
        paragraphs: [
          'Primero nuestras categorías patrimoniales: artesanía (latón, madera de sheesham y de rosa), textiles, especias y té, Ayurveda y decoración del hogar — de fabricantes indios, embalados para exportación y documentados para aduanas.',
        ],
      },
      {
        title: 'Hablemos',
        paragraphs: [
          '¿Dudas sobre un producto, un pedido o un volumen? Escribe a [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] — cada mensaje lo lee una persona. Los compradores con cuenta de empresa también pueden enviar una RFQ y recibir cotizaciones del equipo comercial.',
        ],
      },
    ],
  },
  howItWorks: {
    title: 'Cómo funciona',
    intro: 'De la navegación a la entrega: lo que realmente hacen compradores, vendedores y el equipo comercial.',
    sections: [
      {
        title: 'Comprar como particular',
        ordered: true,
        items: [
          {
            text: 'Explora el catálogo y abre un producto. La página muestra el precio unitario, la cantidad mínima, los tramos de precio y una estimación de costos de llegada para tu destino.',
          },
          {
            text: 'Añádelo a la bolsa y pasa al pago. Introduce tu dirección — la estimación se recalcula con los costes reales de envío, manipulación, arancel estimado e impuesto.',
          },
          {
            text: 'Paga y confirma. Recibirás un número de pedido que puedes seguir en cualquier momento con tu correo en la página de seguimiento de pedidos.',
          },
        ],
      },
      {
        title: 'Comprar como empresa',
        ordered: true,
        items: [
          {
            text: 'Crea una cuenta y añade los datos de tu empresa. Una vez aprobado tu perfil se desbloquean los precios mayoristas y el escritorio de solicitudes de cotización.',
          },
          {
            text: 'Para volúmenes o requisitos a medida, envía una RFQ: producto, cantidad, destino y especificaciones. El equipo comercial la dirige a exportadores verificados y recibes cotizaciones (versionadas, con condiciones congeladas en INR).',
          },
          {
            text: 'Acepta una cotización — se convierte en un pedido con las condiciones acordadas y bloqueadas. Sigue los envíos y los documentos desde tu cuenta.',
          },
        ],
        paragraphs: [
          'Empieza por [[el catálogo|/products]] o por la acción “Solicitar cotización” de la ficha de producto.',
        ],
      },
      {
        title: 'Qué ocurre después de tu pedido',
        ordered: true,
        items: [
          {
            label: 'Confirmación.',
            text: 'La instantánea del pedido congela precio, tipo de cambio y condiciones: los cambios posteriores nunca alteran tus pedidos ya realizados.',
          },
          {
            label: 'Tramitación de exportación.',
            text: 'Nuestro equipo de operaciones completa la lista documental (factura comercial, albarán de embalaje, certificado de origen cuando procede) y despacha la aduana.',
          },
          {
            label: 'Envío y seguimiento.',
            text: 'Cada envío tiene transportista, número de seguimiento y una cronología de eventos que puedes seguir desde tu cuenta o desde la página de seguimiento de pedidos.',
          },
          {
            label: 'Entrega y documentos.',
            text: 'Las facturas y albaranes de embalaje se descargan en PDF desde la página de tu pedido.',
          },
        ],
      },
      {
        title: 'Devoluciones y reembolsos',
        paragraphs: [
          'El reembolso sigue un flujo documentado: solicitud → aprobación → procesamiento; los reembolsos procesados reducen los datos financieros de tu pedido y se te envían por correo. Consulta la [[página de devoluciones|/returns]] para los detalles.',
        ],
      },
    ],
  },
  exportShipping: {
    title: 'Exportación y envío',
    intro: 'Destinos, estimaciones de costos de llegada, documentación de exportación, seguimiento y excepciones.',
    sections: [
      {
        title: 'Destinos',
        paragraphs: [
          'Enviamos dentro de la India (nacional) y a nuestros destinos de exportación activos. Cada ficha de producto muestra la disponibilidad para el destino que elijas; algunos productos están restringidos en ciertos países hasta que la verificación de cumplimiento se completa para esa ruta.',
        ],
      },
      {
        title: 'Estimaciones de costos de llegada',
        paragraphs: [
          'Antes de pedir, la estimación del producto y de tu bolsa se desglosa así:',
          'Las autoridades aduaneras del país de destino fijan los aranceles finales. Preparamos documentación honesta (códigos HS, factura comercial, albarán de embalaje) para que el despacho fluya, pero no podemos adelantar ni garantizar los cargos de otro gobierno.',
        ],
        items: [
          { text: 'Subtotal de productos al precio que te corresponde (tramo → mayorista → minorista)' },
          { text: 'Envío y manipulación para el destino' },
          { text: 'Arancel estimado e impuesto — claramente marcados como estimaciones, nunca garantizados' },
          { text: 'Conversión a la moneda de visualización con la instantánea de cambio congelada de tu pedido' },
        ],
      },
      {
        title: 'Documentación de exportación',
        paragraphs: [
          'Cada pedido de exportación pasa por una lista de verificación documentada — factura comercial, albarán de embalaje y certificado de origen cuando la categoría o el destino lo exige — con el estado aduanero seguido por pedido. Tu factura y tu albarán de embalaje se descargan en PDF desde la página del pedido cuando avanza la tramitación.',
        ],
      },
      {
        title: 'Seguimiento',
        paragraphs: [
          'Cada envío lleva transportista, número de seguimiento y una cronología de eventos (preparado → enviado → en tránsito → en reparto → entregado). Sigue cualquier pedido con su número y el correo del pedido en la [[página de seguimiento de pedidos|/order]]; los compradores de empresa ven las mismas cronologías y además las excepciones de envío desde su cuenta.',
        ],
      },
      {
        title: 'Excepciones',
        paragraphs: [
          'Los retrasos, daños, pérdidas y retenciones aduaneras se registran como excepciones del envío. Nuestro equipo de operaciones trabaja cada caso hasta resolverlo; verás la nota de resolución en la cronología de seguimiento y las interrupciones importantes se comunican por correo.',
        ],
      },
    ],
  },
  contact: {
    title: 'Contacto',
    intro: 'Cada mensaje lo lee una persona. Pedidos, requisitos de volumen, cuentas de empresa e incorporación de vendedores.',
    sections: [
      {
        title: 'Escríbenos',
        paragraphs: [
          'Escribe a [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] — cada mensaje lo lee una persona. Incluye tu número de pedido (si lo tienes) y te responderemos pronto.',
        ],
      },
      {
        title: 'En qué podemos ayudarte',
        items: [
          {
            label: 'Pedidos y seguimiento:',
            text: 'estado del envío, retrasos, excepciones de entrega, copias de documentos.',
          },
          {
            label: 'Volumen y a medida:',
            text: 'envía una [[RFQ|/products]] desde cualquier ficha de producto, o escríbenos y el equipo comercial la dirigirá.',
          },
          {
            label: 'Cuentas de empresa:',
            text: 'aprobación de tramos mayoristas, verificación del perfil de empresa, dudas sobre facturas y GST.',
          },
          {
            label: 'Reembolsos:',
            text: 'empieza desde la página de tu pedido o escríbenos; los reembolsos siguen el flujo documentado: solicitud → aprobación → procesamiento.',
          },
          {
            label: 'Vender:',
            text: 'incorporación de vendedores (KYC, categorías, cumplimiento de exportación) — escríbenos desde tu dirección de empresa.',
          },
        ],
      },
      {
        title: 'Tiempos de respuesta',
        paragraphs: [
          'Nos fijamos como objetivo responder en un día hábil. Las preguntas sobre documentación de exportación y aduanas durante las ventanas de tramitación pueden tardar un poco más; los correos relacionados con pedidos se responden por orden de recepción.',
        ],
      },
      {
        title: 'Datos registrales',
        paragraphs: [
          'El nombre legal del vendedor, la dirección, el GSTIN y el IEC que aparecen en tu factura son los datos registrales de tu pedido; aparecen en la factura comercial y en los PDF de factura GST/fiscal que puedes descargar desde la página de tu pedido.',
        ],
      },
    ],
  },
  faq: {
    title: 'FAQ',
    intro: 'Respuestas rápidas sobre pedidos, precios, envíos, aduanas, pagos y cuentas.',
    sections: [
      {
        title: 'Pedidos y precios',
        qa: [
          {
            q: '¿Por qué difiere el precio entre la ficha de producto y el pago?',
            a: 'La ficha de producto muestra tu estimación en la moneda de visualización; el pago recalcula con los costes reales de envío, manipulación, arancel estimado e impuesto para tu dirección. Tu pedido congela el precio y el tipo de cambio al confirmarse: los cambios posteriores nunca alteran un pedido ya realizado.',
          },
          {
            q: '¿Qué es la cantidad mínima de pedido?',
            a: 'La cantidad mínima de pedido — el menor número de unidades que el vendedor acepta por pedido para ese producto. Aparece en todas las fichas de producto.',
          },
          {
            q: '¿Puedo negociar o comprar en volumen?',
            a: 'Sí. Las cuentas de empresa pueden enviar una RFQ (solicitud de cotización) desde cualquier ficha de producto; el equipo comercial la dirige a exportadores verificados y recibes cotizaciones versionadas que puedes aceptar para convertirlas en un pedido.',
          },
        ],
      },
      {
        title: 'Envío y aduanas',
        qa: [
          {
            q: '¿Cuánto tarda la entrega?',
            a: 'Cada producto y destino muestra los días de entrega estimados. Los trayectos de exportación suelen tardar más que los nacionales; la estimación en el pago usa la regla de envío vigente para tu destino.',
          },
          {
            q: '¿Tengo que pagar aranceles aduaneros?',
            a: 'Los aranceles los fija el país de destino. Mostramos una estimación claramente etiquetada en el pago y preparamos documentación completa (código HS, factura comercial, albarán de embalaje) para agilizar el despacho — pero no podemos garantizar ni adelantar los cargos de otro gobierno.',
          },
          {
            q: '¿Puedo seguir mi envío?',
            a: 'Sí. Cada pedido tiene una página de seguimiento (número de pedido + tu correo) con el transportista, el número de seguimiento y una cronología completa de eventos, incluidas las excepciones y sus resoluciones.',
          },
        ],
      },
      {
        title: 'Pagos y reembolsos',
        qa: [
          {
            q: '¿Qué métodos de pago funcionan?',
            a: 'Se están integrando tarjetas internacionales y UPI, tarjetas y banca neta de la India; hasta que un proveedor esté en producción, el pago usa el flujo de confirmación manual de la plataforma y se te contactará para los detalles de liquidación.',
          },
          {
            q: '¿Cómo funcionan los reembolsos?',
            a: 'El reembolso sigue un flujo documentado: solicitud → aprobación → procesamiento. Una vez procesado, el importe vuelve a tu método de pago original (o se liquida manualmente donde el proveedor lo exija) y recibes un correo de confirmación.',
          },
        ],
      },
      {
        title: 'Cuentas',
        qa: [
          {
            q: '¿Necesito una cuenta para comprar?',
            a: 'No — la compra como invitado funciona y puedes seguir cualquier pedido con su número y el correo del pago. Una cuenta añade historial de pedidos, facturas, RFQ y precios de empresa.',
          },
          {
            q: '¿Qué es una cuenta de empresa?',
            a: 'Un perfil de comprador verificado (GSTIN y datos de la empresa) que desbloquea los precios mayoristas y el escritorio de solicitudes de cotización. Solicítalo desde la página de tu cuenta tras registrarte.',
          },
        ],
      },
      {
        title: '¿Sigues con dudas?',
        paragraphs: [
          'Escribe a [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] o lee las páginas de [[exportación y envío|/export-shipping]] y [[devoluciones|/returns]].',
        ],
      },
    ],
  },
  privacy: {
    title: 'Política de privacidad',
    intro: 'Qué recopilamos, por qué lo usamos, quién lo ve y tus derechos.',
    updated: 'Última actualización: 17 de diciembre de 2026.',
    sections: [
      {
        title: '1. Qué recopilamos',
        items: [
          {
            label: 'Datos de la cuenta:',
            text: 'nombre, correo, teléfono y (en cuentas de empresa) nombre de la empresa, GSTIN y la dirección que nos facilitas.',
          },
          {
            label: 'Datos del pedido:',
            text: 'direcciones de envío y facturación, contenido del pedido, precios, moneda y instantánea de cambio, referencias de pago (nunca números completos de tarjeta: los proveedores de pago gestionan los datos de tarjeta).',
          },
          {
            label: 'Datos de uso:',
            text: 'registros básicos del servidor (IP, agente de usuario, marcas de tiempo) usados para prevenir abusos y limitar la tasa.',
          },
          {
            label: 'Datos de comunicación:',
            text: 'los correos que envías a soporte y las notificaciones que te enviamos.',
          },
        ],
      },
      {
        title: '2. Por qué los usamos',
        items: [
          { text: 'Para cursar pedidos: preparación, documentación de exportación, envío, entrega y posventa.' },
          { text: 'Para facturar correctamente (facturas GST/fiscales para la India, facturas comerciales para exportación).' },
          {
            text: 'Para prevenir fraude y abuso (limitación de tasa, verificación de firmas de webhooks, registros de auditoría de las acciones de los operadores).',
          },
          {
            text: 'Para enviar correos transaccionales: confirmaciones de pedido, avisos de envío y entrega, notificaciones de reembolso, mensajes de RFQ y de cotización.',
          },
        ],
        paragraphs: ['No vendemos tus datos personales.'],
      },
      {
        title: '3. Quién los ve',
        items: [
          {
            label: 'Los vendedores:',
            text: 'en pedidos de marketplace, el vendedor correspondiente ve tu nombre, dirección y contenido del pedido para cumplirlo. Los pedidos de “merchant-exporter” los ejecuta Indikartz; los datos de proveedores se mantienen internos.',
          },
          {
            label: 'Logística y aduanas:',
            text: 'el transportista y las autoridades aduaneras reciben la dirección, el contenido y el valor necesarios para el movimiento transfronterizo.',
          },
          {
            label: 'Los proveedores de pago:',
            text: 'el importe y la referencia del pedido necesarios para cobrar.',
          },
          {
            label: 'Los proveedores de servicios:',
            text: 'alojamiento, entrega de correo e infraestructura de búsqueda que actúan bajo contrato.',
          },
        ],
      },
      {
        title: '4. Documentos KYC y de cumplimiento',
        paragraphs: [
          'Los documentos KYC de los vendedores y los certificados de cumplimiento de los productos se guardan de forma privada y nunca son enlazables públicamente; el acceso se controla por rol y los enlaces de documentos van firmados y caducan. Los datos de compradores implicados en controles de cumplimiento se conservan mientras la ley lo exija.',
        ],
      },
      {
        title: '5. Conservación',
        paragraphs: [
          'Los registros de pedidos, facturas y aduanas se conservan según los requisitos fiscales y de exportación de la India. Los datos de la cuenta se mantienen mientras tu cuenta esté activa; puedes solicitar la eliminación de lo que la ley no obliga a conservar.',
        ],
      },
      {
        title: '6. Tus derechos',
        paragraphs: [
          'Puedes acceder a tus datos personales, corregirlos o solicitar su eliminación, y retirar tu consentimiento al marketing (los correos transaccionales son necesarios para cursar tus pedidos). Escribe a [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] y responderemos en un plazo razonable.',
        ],
      },
      {
        title: '7. Seguridad',
        paragraphs: [
          'Contamos con cookies de sesión HttpOnly, control de acceso por rol, limitación de tasa, enlaces privados firmados, registros de auditoría de solo adición y verificación de firmas de webhooks. Ningún sistema es perfectamente seguro; comunica cualquier inquietud a la dirección de soporte.',
        ],
      },
      {
        title: '8. Cambios',
        paragraphs: [
          'Publicaremos los cambios en esta página con una fecha revisada. Los cambios importantes que afecten al uso que hacemos de los datos existentes se comunicarán por correo cuando tengamos una dirección.',
        ],
      },
    ],
  },
  terms: {
    title: 'Términos del servicio',
    intro: 'Las reglas para usar Indikartz como comprador, vendedor o proveedor.',
    updated: 'Última actualización: 17 de diciembre de 2026.',
    sections: [
      {
        title: '1. Sobre estos términos',
        paragraphs: [
          'Indikartz es un mercado de exportación gestionado desde la India. Estos términos rigen el acceso a la plataforma y su uso por compradores, vendedores y proveedores. El vendedor registral de tu pedido (Indikartz o el vendedor correspondiente, según el modelo de cumplimiento indicado en tu factura) aparece en el PDF de la factura. Al realizar un pedido aceptas estos términos.',
        ],
      },
      {
        title: '2. Cuentas',
        paragraphs: [
          'Debes facilitar datos de registro exactos y mantenerlos actualizados. Las cuentas de empresa requieren datos verificados de la sociedad. Eres responsable de la actividad que se realiza con tus credenciales. Podemos suspender cuentas utilizadas para fraude, abuso o comercio ilegal.',
        ],
      },
      {
        title: '3. Pedidos y precios',
        items: [
          {
            text: 'Las fichas de producto, la bolsa y el pago muestran precios, cantidad mínima, reglas de tramos y estimaciones de costos de llegada. Las estimaciones de aranceles e impuestos son orientativas y no están garantizadas: las autoridades aduaneras del destino fijan los cargos definitivos.',
          },
          {
            text: 'Al realizar un pedido, su precio, moneda e instantánea de cambio quedan congelados. Ninguna parte puede modificar unilateralmente un pedido ya realizado.',
          },
          {
            text: 'Podemos cancelar un pedido (con reembolso íntegro de los importes cobrados) por errores de precio, de stock, restricciones de cumplimiento o sospecha de fraude; se te notificará.',
          },
          {
            text: 'Las cotizaciones de RFQ están versionadas y tienen fecha de caducidad: aceptar una cotización la convierte en un pedido con las condiciones congeladas.',
          },
        ],
      },
      {
        title: '4. Pago',
        paragraphs: [
          'El cobro se realiza a través del proveedor configurado para tu destino y tu moneda. Un pedido queda confirmado cuando se captura el pago (o, cuando se ofrece contra reembolso, cuando la obligación se liquida según las condiciones de entrega mostradas). Los pagos fallidos se pueden reintentar desde tu cuenta o contactando con soporte.',
        ],
      },
      {
        title: '5. Envío, aduanas y riesgo',
        items: [
          {
            text: 'Las ventanas de entrega son estimaciones. Los envíos de exportación dependen de los transportistas y del despacho aduanero, fuera de nuestro control.',
          },
          {
            text: 'Eres responsable de facilitar una dirección de envío completa y correcta y de obtener los permisos de importación que exija tu país.',
          },
          {
            text: 'Las excepciones (retraso, daño, pérdida, retención aduanera) se registran y se trabajan hasta su resolución; las interrupciones importantes se comunican por correo.',
          },
        ],
      },
      {
        title: '6. Reembolsos y cancelación',
        paragraphs: [
          'El reembolso sigue el flujo documentado: solicitud → aprobación → procesamiento, y se devuelve al método de pago original cuando el proveedor lo permite. La cancelación antes del envío depende de la etapa de cumplimiento; después del envío se aplica la política de devoluciones.',
        ],
      },
      {
        title: '7. Uso aceptable',
        paragraphs: [
          'No se permite el rastreo de datos, la reventa de datos de la plataforma, los intentos de eludir límites de tasa o controles de seguridad, la falsificación ni los bienes restringidos, ni el comercio que vulnere las normas aplicables de control de exportaciones y sanciones. Los vendedores solo pueden listar bienes cuya exportación tengan verificada y autorizada.',
        ],
      },
      {
        title: '8. Propiedad intelectual',
        paragraphs: [
          'El software, la marca y los contenidos de la plataforma pertenecen a Indikartz. Las fichas de producto, imágenes y descripciones aportadas por los vendedores siguen siendo propiedad de los vendedores correspondientes, que conceden a la plataforma el derecho de mostrarlas con fines comerciales.',
        ],
      },
      {
        title: '9. Responsabilidad',
        paragraphs: [
          'En la máxima medida permitida por la ley, nuestra responsabilidad agregada por cualquier reclamación relacionada con un pedido se limita al importe pagado por ese pedido. Nada en estos términos excluye una responsabilidad que la ley no permita excluir.',
        ],
      },
      {
        title: '10. Legislación aplicable',
        paragraphs: [
          'Estos términos se rigen por la legislación de la India, con competencia exclusiva de los tribunales del domicilio social registrado del vendedor (indicado en tu factura). Las controversias con compradores de empresa pueden dirigirse primero al servicio de soporte para una resolución de buena fe.',
        ],
      },
      {
        title: '11. Cambios',
        paragraphs: [
          'Podemos actualizar estos términos; la fecha revisada arriba refleja la versión vigente. Seguir usando el servicio tras los cambios equivale a aceptarlos. Preguntas: [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]].',
        ],
      },
    ],
  },
  returns: {
    title: 'Devoluciones y reembolsos',
    intro: 'Elegibilidad, cómo solicitar un reembolso, importes y plazos.',
    sections: [
      {
        title: 'Elegibilidad',
        items: [
          {
            label: 'Artículo defectuoso, dañado o incorrecto:',
            text: 'elegible — comunícalo en los 7 días posteriores a la entrega con fotos.',
          },
          {
            label: 'Cambio de opinión:',
            text: 'no elegible en pedidos de exportación (la logística de devolución transfronteriza prohibe su coste y la mayoría de los bienes de exportación se fabrican a medida). Los pedidos dentro de la India pueden ser elegibles en 7 días, sin abrir y en su embalaje original, según las reglas de categoría del vendedor.',
          },
          {
            label: 'Bienes perecederos, hechos a medida y sellados por motivos de higiene',
            text: '(muchos productos de Ayurveda y especias): venta final salvo defecto.',
          },
        ],
      },
      {
        title: 'Cómo solicitarlo',
        ordered: true,
        items: [
          {
            text: 'Escribe a [[indikartzsupport@gmail.com|mailto:indikartzsupport@gmail.com]] con tu número de pedido, el artículo (los artículos) y el motivo (las fotos ayudan).',
          },
          { text: 'Revisamos la solicitud y la aprobamos o la rechazamos: recibirás la decisión por correo.' },
          {
            text: 'Los reembolsos aprobados se procesan al método de pago original (o se liquidan manualmente donde el proveedor lo exija). Recibirás un correo de confirmación una vez procesado.',
          },
        ],
      },
      {
        title: 'Importes de reembolso',
        items: [
          {
            text: 'Artículo defectuoso, dañado o incorrecto: reembolso íntegro del precio del artículo; el reembolso del envío depende de quién causó el problema.',
          },
          {
            text: 'Los reembolsos parciales (por ejemplo, una unidad de un pedido de varias) reducen solo la línea de pedido afectada.',
          },
          {
            text: 'Los reembolsos reducen el registro financiero del pedido y son visibles en tu historial de pedidos y en tus facturas.',
          },
        ],
      },
      {
        title: 'Plazos',
        paragraphs: [
          'Revisión de la solicitud: en 2 días hábiles. Reembolso procesado: aparece en tu extracto según el plazo de tu proveedor (normalmente 5–10 días hábiles en tarjeta, más rápido con UPI). Los aranceles aduaneros pagados al gobierno de destino no son reembolsables por nosotros: podemos aportar la documentación que respalde una reclamación ante tus autoridades aduaneras.',
        ],
      },
      {
        title: 'Excepciones y disputas',
        paragraphs: [
          'Si un envío se registra como perdido o dañado en tránsito, el proceso de reembolso o reclamación se inicia automáticamente a partir del registro de la excepción: no tienes que perseguirlo. Las disputas sobre una decisión pueden escalarse respondiendo al correo de decisión; consulta los [[términos del servicio|/terms]] para la cláusula de disputas.',
        ],
      },
    ],
  },
}
