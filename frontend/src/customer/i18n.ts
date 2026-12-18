import type { Category, OrderStatus } from '../shared/demo-data';

export type Lang = 'en' | 'es';

const LANGUAGE_KEY = 'original-by-kalina:language';

export function loadLang(): Lang {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === 'es' ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    // The switch still works for this visit.
  }
}

export function localeFor(lang: Lang): string {
  return lang === 'es' ? 'es-DO' : 'en-US';
}

const en = {
  categories: {
    Shirts: 'Shirts',
    'T-shirts': 'T-Shirts',
    Shorts: 'Shorts',
    Pants: 'Pants',
    Sneakers: 'Sneakers',
    Shoes: 'Shoes',
    'Flip-flops': 'Flip-Flops',
    Handbags: 'Handbags',
    Caps: "Men's Caps",
  } as Record<Category, string>,
  status: {
    new: 'New',
    preparing: 'Preparing',
    shipped: 'Shipped',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  } as Record<OrderStatus, string>,
  language: {
    switchAria: 'Cambiar a español',
    switchLabel: 'ES',
  },
  common: {
    cancel: 'Cancel',
    close: 'Close',
    back: 'Back',
    saving: 'Saving...',
  },
  productCard: {
    soldOut: 'Sold out',
    onlyLeft: (count: number) => (count === 1 ? 'Only 1 left' : `Only ${count} left`),
    soldOutAria: (name: string) => `${name} is sold out`,
    buyAria: (name: string) => `Buy ${name}`,
  },
  delivery: {
    today: 'today',
    tomorrow: 'tomorrow',
    inDays: (count: number) => `in ${count} days`,
    yesterday: 'yesterday',
  },
  loading: {
    eyebrow: 'Original By Kalina · Customer app',
    title: 'Opening the catalog...',
    errorTitle: 'We could not open the shop.',
    errorDefault: 'Could not load the catalog.',
    tryAgain: 'Try again',
  },
  reminder: {
    single: (code: string, when: string) => `Order ${code} arrives ${when}.`,
    many: (count: number) => `${count} orders arrive soon. Check My orders below.`,
  },
  nav: {
    categoriesAria: 'Catalog categories',
    headerCta: 'Browse the edit',
  },
  hero: {
    mainAltDefault: 'Folded collared shirts in cream and burgundy on a wooden table',
    mainAltCustom: 'Photo from the Original By Kalina studio',
    smallAltDefault: 'A rail of soft neutral clothes in the studio',
    smallAltCustom: 'Another studio photo from Original By Kalina',
    galleryAria: 'More studio photos',
    galleryAlt: (index: number) => `Studio photo ${index + 1}`,
  },
  collection: {
    filtersAria: 'Filter by category',
    all: 'All',
    emptyEyebrow: 'Coming soon',
    emptyTitle: 'Nothing in this edit yet.',
    emptyText: 'Check back soon — new pieces are on their way.',
    viewAll: 'View all pieces',
  },
  orders: {
    accountEyebrow: (email: string) => `Your account · ${email}`,
    title: 'My orders',
    note: 'Your orders also show up in the owner studio.',
    empty: 'No orders yet. Click a piece above to order it.',
    arriving: (when: string) => `Arriving ${when}`,
    ordered: (date: string) => `Ordered ${date}`,
    delivery: (when: string) => `Delivery: ${when}`,
    edit: 'Edit order',
    delete: 'Delete order',
    deleting: 'Deleting...',
    deleteConfirm: (id: string) =>
      `Delete order ${id}? This cannot be undone and the pieces go back to the shop.`,
    deleteError: 'Could not delete the order.',
    bankDetails: 'Bank details',
    bankTitle: 'Bank details',
    bankEyebrow: (id: string) => `Card payment · Order ${id}`,
  },
  footer: {
    categoriesAria: 'Catalog categories',
    note: 'Catalog preview · Original By Kalina',
  },
  login: {
    eyebrow: 'Original By Kalina · Customer app',
    providersAria: 'Sign in with',
    providers: {
      gmail: { label: 'Gmail', hint: 'Google account', addressLabel: 'Gmail address' },
      email: { label: 'Email', hint: 'Any account', addressLabel: 'Email address' },
      apple: { label: 'Apple', hint: 'iCloud account', addressLabel: 'Apple address' },
    },
    welcomeTitle: 'Welcome to the studio.',
    checkTitle: 'Check your email.',
    welcomeLead:
      'You must sign in before you enter. Use your Gmail, email or Apple account.',
    codeLead: (email: string) => `Enter the 6-digit code for ${email}.`,
    codeLabel: 'Verification code',
    demoCodePrefix: 'Demo mode: no real email is sent yet. Your code is',
    sendCode: 'Send my code',
    verify: 'Verify and enter',
    newCode: 'Send a new code',
    otherEmail: 'Use another email',
    hint: 'Your account is based on this email. This demo does not ask for a password and nothing is sent to a server.',
    errors: {
      emptyEmail: 'Enter your Gmail, email or Apple account first.',
      invalidEmail: 'That does not look like an email. For example: you@gmail.com',
      emptyCode: 'Write the code from your email.',
      expiredCode: 'That code expired. Send a new one.',
      wrongCode: 'That code is not right. Check your email and try again.',
    },
    newCodeInfo: 'A new code was made. The old one no longer works.',
  },
  purchase: {
    eyebrowDone: 'Order summary',
    eyebrowDetails: 'Buy a piece',
    eyebrowNext: 'Next step',
    titleCash: 'When and where should we meet?',
    titleCard: 'Pay by card',
    titleDone: 'Thank you!',
    each: 'each',
    yourName: 'Your name',
    namePlaceholder: 'e.g. Ana Pérez',
    nameError: 'Write your name, so the owner knows who ordered.',
    quantityLabel: 'How many do you want?',
    quantityError: 'Choose how many pieces you want.',
    sizeLabel: 'Size',
    colorLabel: 'Color',
    chooseSize: 'Choose a size',
    chooseColor: 'Choose a color',
    noSizes: 'No sizes available yet',
    noColors: 'No colors available yet',
    sizeError: 'Choose a size first.',
    colorError: 'Choose a color first.',
    notReady: 'This piece is not ready to order yet.',
    notReadyNote:
      'The owner still needs to add the available sizes and colors. Check back soon.',
    variant: (size: string, color: string) =>
      [size ? `Size ${size}` : '', color ? `Color ${color}` : ''].filter(Boolean).join(' · '),
    stockLeft: (count: number) =>
      count === 1 ? 'Only 1 left in stock' : `Only ${count} left in stock`,
    stockError: (count: number) =>
      count === 1 ? 'Only 1 left in stock.' : `Only ${count} left in stock.`,
    total: 'Total',
    chooseQuantity: 'Choose a quantity',
    paymentLegend: 'How will you pay?',
    card: 'Card',
    cardHint: 'BHD bank transfer',
    cash: 'Cash',
    cashHint: 'Meet in person',
    continue: 'Continue',
    confirm: 'Confirm',
    understand: 'I understand',
    soldOutError: 'Sorry, this piece just sold out. Close this window and pick another.',
    placeError: 'We could not place the order. Try again.',
    meetDateError: 'Pick the day you want to meet.',
    meetPlaceError: 'Write where you want to meet.',
    meetDate: 'Date',
    meetPlace: 'Place',
    meetPlacePlaceholder: 'e.g. The studio, Santo Domingo',
    cashPayStrong: (amount: string) => `You will pay ${amount} in cash`,
    cashNoteTail: 'when you meet. Pick a day and a place.',
    sendStrong: (amount: string) => `Send ${amount}`,
    bankNoteTail: 'to this BHD account and keep your receipt.',
    bank: 'Bank',
    accountNumber: 'Account number',
    accountName: 'Account name',
    reference: 'Reference',
    orderPrefix: (id: string) => `Order ${id}: `,
    summaryCash: (
      quantity: number,
      name: string,
      variant: string,
      total: string,
      date: string,
      place: string,
    ) =>
      `You chose ${quantity} × ${name}${variant ? ` (${variant})` : ''} for ${total}, to pay in cash on ${date} at ${place}.`,
    summaryCard: (quantity: number, name: string, variant: string, total: string) =>
      `You chose ${quantity} × ${name}${variant ? ` (${variant})` : ''} for ${total}, to pay by card to the BHD account.`,
    demoNote:
      'The order is saved for the owner. No payment was taken online. If you order more pieces, they are added to this order until the owner starts packing it.',
    backToCatalog: 'Back to the catalog',
  },
  orderEdit: {
    eyebrow: 'Your order',
    title: (id: string) => `Edit ${id}`,
    note: 'Change how many you want, or remove a piece. Stock is updated when you save.',
    removedPiece: 'Removed piece',
    eachAvailable: (price: string, available: number) =>
      `${price} each · ${available} available`,
    quantityAria: (name: string) => `Quantity for ${name}`,
    sizeAria: (name: string) => `Size for ${name}`,
    colorAria: (name: string) => `Color for ${name}`,
    sizeError: (name: string) => `Choose a size for ${name}.`,
    colorError: (name: string) => `Choose a color for ${name}.`,
    removeAria: (name: string) => `Remove ${name}`,
    meetDate: 'Date',
    meetPlace: 'Place',
    cardPaymentStrong: 'Payment: card to the BHD account',
    keepOne: 'Keep at least one piece in the order.',
    wholeQuantity: 'Every piece needs a whole quantity of 1 or more.',
    onlyLeft: (count: number, name: string) => `Only ${count} left of ${name}.`,
    saveFailedCheck: 'We could not save the order. Check the quantities and try again.',
    saveFailed: 'We could not save the order. Try again.',
    newTotal: 'New total',
    pieces: (count: number) => (count === 1 ? '1 piece' : `${count} pieces`),
    save: 'Save order',
  },
};

const es: typeof en = {
  categories: {
    Shirts: 'Camisas',
    'T-shirts': 'Camisetas',
    Shorts: 'Shorts',
    Pants: 'Pantalones',
    Sneakers: 'Tenis',
    Shoes: 'Zapatos',
    'Flip-flops': 'Chancletas',
    Handbags: 'Carteras',
    Caps: 'Gorras de Hombre',
  },
  status: {
    new: 'Nuevo',
    preparing: 'Preparando',
    shipped: 'Enviado',
    delivered: 'Entregado',
    cancelled: 'Cancelado',
  },
  language: {
    switchAria: 'Switch to English',
    switchLabel: 'EN',
  },
  common: {
    cancel: 'Cancelar',
    close: 'Cerrar',
    back: 'Atrás',
    saving: 'Guardando...',
  },
  productCard: {
    soldOut: 'Agotado',
    onlyLeft: (count: number) => (count === 1 ? 'Solo queda 1' : `Solo quedan ${count}`),
    soldOutAria: (name: string) => `${name} está agotado`,
    buyAria: (name: string) => `Comprar ${name}`,
  },
  delivery: {
    today: 'hoy',
    tomorrow: 'mañana',
    inDays: (count: number) => `en ${count} días`,
    yesterday: 'ayer',
  },
  loading: {
    eyebrow: 'Original By Kalina · App de clientes',
    title: 'Abriendo el catálogo...',
    errorTitle: 'No pudimos abrir la tienda.',
    errorDefault: 'No se pudo cargar el catálogo.',
    tryAgain: 'Intentar de nuevo',
  },
  reminder: {
    single: (code: string, when: string) => `El pedido ${code} llega ${when}.`,
    many: (count: number) => `${count} pedidos llegan pronto. Revisa Mis pedidos abajo.`,
  },
  nav: {
    categoriesAria: 'Categorías del catálogo',
    headerCta: 'Ver la colección',
  },
  hero: {
    mainAltDefault: 'Camisas de cuello dobladas en crema y burdeos sobre una mesa de madera',
    mainAltCustom: 'Foto del estudio de Original By Kalina',
    smallAltDefault: 'Un perchero de ropa suave en tonos neutros en el estudio',
    smallAltCustom: 'Otra foto del estudio de Original By Kalina',
    galleryAria: 'Más fotos del estudio',
    galleryAlt: (index: number) => `Foto del estudio ${index + 1}`,
  },
  collection: {
    filtersAria: 'Filtrar por categoría',
    all: 'Todo',
    emptyEyebrow: 'Próximamente',
    emptyTitle: 'Todavía no hay nada en esta selección.',
    emptyText: 'Vuelve pronto — vienen piezas nuevas en camino.',
    viewAll: 'Ver todas las piezas',
  },
  orders: {
    accountEyebrow: (email: string) => `Tu cuenta · ${email}`,
    title: 'Mis pedidos',
    note: 'Tus pedidos también aparecen en el estudio del dueño.',
    empty: 'Aún no tienes pedidos. Toca una pieza arriba para pedirla.',
    arriving: (when: string) => `Llega ${when}`,
    ordered: (date: string) => `Pedido el ${date}`,
    delivery: (when: string) => `Entrega: ${when}`,
    edit: 'Editar pedido',
    delete: 'Eliminar pedido',
    deleting: 'Eliminando...',
    deleteConfirm: (id: string) =>
      `¿Eliminar el pedido ${id}? Esto no se puede deshacer y las piezas vuelven a la tienda.`,
    deleteError: 'No se pudo eliminar el pedido.',
    bankDetails: 'Datos bancarios',
    bankTitle: 'Datos bancarios',
    bankEyebrow: (id: string) => `Pago con tarjeta · Pedido ${id}`,
  },
  footer: {
    categoriesAria: 'Categorías del catálogo',
    note: 'Vista previa del catálogo · Original By Kalina',
  },
  login: {
    eyebrow: 'Original By Kalina · App de clientes',
    providersAria: 'Entrar con',
    providers: {
      gmail: { label: 'Gmail', hint: 'Cuenta de Google', addressLabel: 'Correo de Gmail' },
      email: { label: 'Correo', hint: 'Cualquier cuenta', addressLabel: 'Correo electrónico' },
      apple: { label: 'Apple', hint: 'Cuenta de iCloud', addressLabel: 'Correo de Apple' },
    },
    welcomeTitle: 'Bienvenido al estudio.',
    checkTitle: 'Revisa tu correo.',
    welcomeLead:
      'Debes iniciar sesión antes de entrar. Usa tu cuenta de Gmail, correo o Apple.',
    codeLead: (email: string) => `Escribe el código de 6 dígitos para ${email}.`,
    codeLabel: 'Código de verificación',
    demoCodePrefix: 'Modo demo: aún no se envía un correo real. Tu código es',
    sendCode: 'Enviar mi código',
    verify: 'Verificar y entrar',
    newCode: 'Enviar un código nuevo',
    otherEmail: 'Usar otro correo',
    hint: 'Tu cuenta se basa en este correo. Esta demo no pide contraseña y no envía nada a un servidor.',
    errors: {
      emptyEmail: 'Escribe primero tu cuenta de Gmail, correo o Apple.',
      invalidEmail: 'Eso no parece un correo. Por ejemplo: you@gmail.com',
      emptyCode: 'Escribe el código que recibiste en tu correo.',
      expiredCode: 'Ese código expiró. Envía uno nuevo.',
      wrongCode: 'Ese código no es correcto. Revisa tu correo e inténtalo de nuevo.',
    },
    newCodeInfo: 'Se creó un código nuevo. El anterior ya no funciona.',
  },
  purchase: {
    eyebrowDone: 'Resumen del pedido',
    eyebrowDetails: 'Comprar una pieza',
    eyebrowNext: 'Siguiente paso',
    titleCash: '¿Cuándo y dónde nos encontramos?',
    titleCard: 'Pagar con tarjeta',
    titleDone: '¡Gracias!',
    each: 'c/u',
    yourName: 'Tu nombre',
    namePlaceholder: 'ej. Ana Pérez',
    nameError: 'Escribe tu nombre para que el dueño sepa quién hizo el pedido.',
    quantityLabel: '¿Cuántas quieres?',
    quantityError: 'Elige cuántas piezas quieres.',
    sizeLabel: 'Talla',
    colorLabel: 'Color',
    chooseSize: 'Elige una talla',
    chooseColor: 'Elige un color',
    noSizes: 'Aún no hay tallas disponibles',
    noColors: 'Aún no hay colores disponibles',
    sizeError: 'Elige primero una talla.',
    colorError: 'Elige primero un color.',
    notReady: 'Esta pieza aún no está lista para pedirse.',
    notReadyNote:
      'El dueño todavía necesita agregar las tallas y colores disponibles. Vuelve pronto.',
    variant: (size: string, color: string) =>
      [size ? `Talla ${size}` : '', color ? `Color ${color}` : ''].filter(Boolean).join(' · '),
    stockLeft: (count: number) =>
      count === 1 ? 'Solo queda 1 en stock' : `Solo quedan ${count} en stock`,
    stockError: (count: number) =>
      count === 1 ? 'Solo queda 1 en stock.' : `Solo quedan ${count} en stock.`,
    total: 'Total',
    chooseQuantity: 'Elige una cantidad',
    paymentLegend: '¿Cómo vas a pagar?',
    card: 'Tarjeta',
    cardHint: 'Transferencia bancaria BHD',
    cash: 'Efectivo',
    cashHint: 'Encuentro en persona',
    continue: 'Continuar',
    confirm: 'Confirmar',
    understand: 'Entendido',
    soldOutError:
      'Lo sentimos, esta pieza se acaba de agotar. Cierra esta ventana y elige otra.',
    placeError: 'No pudimos hacer el pedido. Inténtalo de nuevo.',
    meetDateError: 'Elige el día que quieres encontrarte.',
    meetPlaceError: 'Escribe dónde quieres encontrarte.',
    meetDate: 'Fecha',
    meetPlace: 'Lugar',
    meetPlacePlaceholder: 'ej. El estudio, Santo Domingo',
    cashPayStrong: (amount: string) => `Pagarás ${amount} en efectivo`,
    cashNoteTail: 'cuando se encuentren. Elige un día y un lugar.',
    sendStrong: (amount: string) => `Envía ${amount}`,
    bankNoteTail: 'a esta cuenta BHD y guarda tu recibo.',
    bank: 'Banco',
    accountNumber: 'Número de cuenta',
    accountName: 'Nombre de la cuenta',
    reference: 'Referencia',
    orderPrefix: (id: string) => `Pedido ${id}: `,
    summaryCash: (
      quantity: number,
      name: string,
      variant: string,
      total: string,
      date: string,
      place: string,
    ) =>
      `Elegiste ${quantity} × ${name}${variant ? ` (${variant})` : ''} por ${total}, para pagar en efectivo el ${date} en ${place}.`,
    summaryCard: (quantity: number, name: string, variant: string, total: string) =>
      `Elegiste ${quantity} × ${name}${variant ? ` (${variant})` : ''} por ${total}, para pagar con tarjeta a la cuenta BHD.`,
    demoNote:
      'El pedido se guarda para el dueño. No se cobró ningún pago en línea. Si pides más piezas, se añaden a este pedido hasta que el dueño empiece a empacarlo.',
    backToCatalog: 'Volver al catálogo',
  },
  orderEdit: {
    eyebrow: 'Tu pedido',
    title: (id: string) => `Editar ${id}`,
    note: 'Cambia cuántas piezas quieres o elimina una pieza. El stock se actualiza al guardar.',
    removedPiece: 'Pieza eliminada',
    eachAvailable: (price: string, available: number) =>
      `${price} c/u · ${available} disponibles`,
    quantityAria: (name: string) => `Cantidad de ${name}`,
    sizeAria: (name: string) => `Talla de ${name}`,
    colorAria: (name: string) => `Color de ${name}`,
    sizeError: (name: string) => `Elige una talla para ${name}.`,
    colorError: (name: string) => `Elige un color para ${name}.`,
    removeAria: (name: string) => `Eliminar ${name}`,
    meetDate: 'Fecha',
    meetPlace: 'Lugar',
    cardPaymentStrong: 'Pago: tarjeta a la cuenta BHD',
    keepOne: 'Deja al menos una pieza en el pedido.',
    wholeQuantity: 'Cada pieza necesita una cantidad entera de 1 o más.',
    onlyLeft: (count: number, name: string) => `Solo quedan ${count} de ${name}.`,
    saveFailedCheck: 'No pudimos guardar el pedido. Revisa las cantidades e inténtalo de nuevo.',
    saveFailed: 'No pudimos guardar el pedido. Inténtalo de nuevo.',
    newTotal: 'Nuevo total',
    pieces: (count: number) => (count === 1 ? '1 pieza' : `${count} piezas`),
    save: 'Guardar pedido',
  },
};

export type Copy = typeof en;

export const STRINGS: Record<Lang, Copy> = { en, es };

export function getCopy(lang: Lang): Copy {
  return STRINGS[lang];
}

export function categoryLabel(category: Category, lang: Lang): string {
  return STRINGS[lang].categories[category];
}

export function statusLabel(status: OrderStatus, lang: Lang): string {
  return STRINGS[lang].status[status];
}

const SERVER_ERRORS_ES: Record<string, string> = {
  'Order not found.': 'Pedido no encontrado.',
  'This order belongs to another email.': 'Este pedido pertenece a otro correo.',
  'This order can no longer be changed.': 'Este pedido ya no se puede cambiar.',
  'One of the products is no longer available.': 'Una de las piezas ya no está disponible.',
};

export function localizeError(message: string, lang: Lang): string {
  if (lang !== 'es') return message;
  const patterns: { pattern: RegExp; make: (match: RegExpMatchArray) => string }[] = [
    {
      pattern: /^Please choose a size for (.+)\.$/,
      make: (match) => `Elige una talla para ${match[1]}.`,
    },
    {
      pattern: /^Please choose a color for (.+)\.$/,
      make: (match) => `Elige un color para ${match[1]}.`,
    },
    {
      pattern: /^Size (.+?) is not available for (.+)\.$/,
      make: (match) => `La talla ${match[1]} no está disponible para ${match[2]}.`,
    },
    {
      pattern: /^Color (.+?) is not available for (.+)\.$/,
      make: (match) => `El color ${match[1]} no está disponible para ${match[2]}.`,
    },
  ];
  for (const { pattern, make } of patterns) {
    const match = message.match(pattern);
    if (match) return make(match);
  }
  return SERVER_ERRORS_ES[message] ?? message;
}
