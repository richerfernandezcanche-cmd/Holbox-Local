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
