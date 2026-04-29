import React, { createContext, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

type Lang = "es" | "en";

const dict = {
  es: {
    appName: "Holbox",
    tagline: "Descubre la isla",
    featured: "Destacados",
    categories: "Categorías",
    taxis: "Taxis",
    tours: "Tours",
    restaurants: "Restaurantes",
    hotels: "Hoteles",
    shops: "Tiendas y Servicios",
    professional: "Servicios Profesionales",
    beauty: "Belleza y Spa",
    explore: "Explora Cerca",
    contactWa: "Contactar por WhatsApp",
    instagram: "Instagram",
    facebook: "Facebook",
    howToGet: "Cómo llegar",
    backHome: "Inicio",
    admin: "Admin",
    login: "Iniciar sesión",
    logout: "Cerrar sesión",
    email: "Correo",
    password: "Contraseña",
    add: "Agregar",
    edit: "Editar",
    delete: "Eliminar",
    save: "Guardar",
    cancel: "Cancelar",
    name: "Nombre",
    description: "Descripción",
    category: "Categoría",
    zone: "Zona",
    type: "Tipo",
    price: "Precio",
    image: "Imagen",
    pickImage: "Elegir de la galería",
    featuredFlag: "Destacado",
    order: "Orden",
    deleteConfirm: "¿Eliminar este negocio?",
    noItems: "Sin resultados todavía.",
    chiquila: "Chiquilá",
    solferino: "Solferino",
    san_angel: "San Ángel",
    kantunilkin: "Kantunilkín",
    holbox: "Isla Holbox",
    welcome: "Bienvenido a",
    seeAll: "Ver todo",
    loading: "Cargando...",
    invalidLogin: "Correo o contraseña inválidos",
    adminPanel: "Panel de Administración",
    addBusiness: "Agregar negocio",
    editBusiness: "Editar negocio",
    addPhotos: "Agregar más fotos",
    removePhoto: "Quitar",
    gallery: "Galería",
    contact: "Contacto",
    registerBusiness: "¿Tienes un negocio en Holbox?",
    registerSub: "Regístralo y aparece en la app",
    registerCta: "Hablar por WhatsApp",
    poweredBy: "Creado por",
    poweredByName: "Creadores Digitales",
    onboardWelcome: "Bienvenido a Holbox",
    onboardSub1: "Descubre la magia de la isla",
    onboardSub2: "Taxis, tours, hoteles y más a un clic",
    onboardSub3: "Contacta directo por WhatsApp",
    chooseLang: "Elige tu idioma",
    continue: "Continuar",
    skip: "Saltar",
    search: "Buscar",
    searchPlaceholder: "Buscar nombre, tipo, zona...",
    favorites: "Favoritos",
    myFavorites: "Mis favoritos",
    noFavorites: "Aún no has guardado favoritos. Toca el ❤ en cualquier negocio.",
    allCategories: "Todos",
    allZones: "Todas",
    loved: "Me encanta",
    statsTitle: "Estadísticas",
    waClicks: "WhatsApp",
    igClicks: "Instagram",
    fbClicks: "Facebook",
    mapClicks: "Mapa",
    totalLoves: "Me encanta",
    offlineNotice: "Sin conexión: mostrando datos guardados",
    hours: "Horario",
    openNow: "Abierto",
    closedNow: "Cerrado",
    closesAt: "Cierra a las",
    opensAt: "Abre a las",
    closedToday: "Cerrado hoy",
    setHours: "Configurar horario",
    hoursHint: "Formato: 09:00-22:00 o 'closed'",
    mon: "Lun",
    tue: "Mar",
    wed: "Mié",
    thu: "Jue",
    fri: "Vie",
    sat: "Sáb",
    sun: "Dom",
    darkMode: "Modo oscuro",
    lightMode: "Modo claro",
    autoMode: "Auto",
    share: "Compartir",
    linkCopied: "¡Enlace copiado al portapapeles!",
    copyLink: "Copia el enlace:",
  },
  en: {
    appName: "Holbox",
    tagline: "Discover the island",
    featured: "Featured",
    categories: "Categories",
    taxis: "Taxis",
    tours: "Tours",
    restaurants: "Restaurants",
    hotels: "Hotels",
    shops: "Shops & Services",
    professional: "Professional Services",
    beauty: "Beauty & Spa",
    explore: "Explore Nearby",
    contactWa: "Contact on WhatsApp",
    instagram: "Instagram",
    facebook: "Facebook",
    howToGet: "How to get there",
    backHome: "Home",
    admin: "Admin",
    login: "Sign in",
    logout: "Sign out",
    email: "Email",
    password: "Password",
    add: "Add",
    edit: "Edit",
    delete: "Delete",
    save: "Save",
    cancel: "Cancel",
    name: "Name",
    description: "Description",
    category: "Category",
    zone: "Zone",
    type: "Type",
    price: "Price",
    image: "Image",
    pickImage: "Pick from gallery",
    featuredFlag: "Featured",
    order: "Order",
    deleteConfirm: "Delete this business?",
    noItems: "No items yet.",
    chiquila: "Chiquilá",
    solferino: "Solferino",
    san_angel: "San Ángel",
    kantunilkin: "Kantunilkín",
    holbox: "Holbox Island",
    welcome: "Welcome to",
    seeAll: "See all",
    loading: "Loading...",
    invalidLogin: "Invalid email or password",
    adminPanel: "Admin Panel",
    addBusiness: "Add business",
    editBusiness: "Edit business",
    addPhotos: "Add more photos",
    removePhoto: "Remove",
    gallery: "Gallery",
    contact: "Contact",
    registerBusiness: "Have a business in Holbox?",
    registerSub: "Register it and appear in the app",
    registerCta: "Chat on WhatsApp",
    poweredBy: "Built by",
    poweredByName: "Creadores Digitales",
    onboardWelcome: "Welcome to Holbox",
    onboardSub1: "Discover the island's magic",
    onboardSub2: "Taxis, tours, hotels & more in one tap",
    onboardSub3: "Contact directly via WhatsApp",
    chooseLang: "Choose your language",
    continue: "Continue",
    skip: "Skip",
    search: "Search",
    searchPlaceholder: "Search name, type, zone...",
    favorites: "Favorites",
    myFavorites: "My favorites",
    noFavorites: "You haven't saved favorites yet. Tap ❤ on any business.",
    allCategories: "All",
    allZones: "All",
    loved: "Loved",
    statsTitle: "Stats",
    waClicks: "WhatsApp",
    igClicks: "Instagram",
    fbClicks: "Facebook",
    mapClicks: "Map",
    totalLoves: "Loves",
    offlineNotice: "Offline: showing cached data",
    hours: "Hours",
    openNow: "Open",
    closedNow: "Closed",
    closesAt: "Closes at",
    opensAt: "Opens at",
    closedToday: "Closed today",
    setHours: "Set hours",
    hoursHint: "Format: 09:00-22:00 or 'closed'",
    mon: "Mon",
    tue: "Tue",
    wed: "Wed",
    thu: "Thu",
    fri: "Fri",
    sat: "Sat",
    sun: "Sun",
    darkMode: "Dark mode",
    lightMode: "Light mode",
    autoMode: "Auto",
    share: "Share",
    linkCopied: "Link copied to clipboard!",
    copyLink: "Copy the link:",
  },
};

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: keyof typeof dict.es) => string;
};

const LangContext = createContext<Ctx>({ lang: "es", setLang: () => {}, t: (k) => k as string });

const KEY = "holbox_lang";

async function loadLang(): Promise<Lang> {
  try {
    if (Platform.OS === "web") {
      return (localStorage.getItem(KEY) as Lang) || "es";
    }
    return ((await SecureStore.getItemAsync(KEY)) as Lang) || "es";
  } catch {
    return "es";
  }
}
async function saveLang(l: Lang) {
  try {
    if (Platform.OS === "web") localStorage.setItem(KEY, l);
    else await SecureStore.setItemAsync(KEY, l);
  } catch {}
}

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("es");

  useEffect(() => {
    loadLang().then(setLangState);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    saveLang(l);
  };

  const t = (k: keyof typeof dict.es) => dict[lang][k] ?? dict.es[k] ?? (k as string);

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}
