# 💸 GastosApp

Aplicación web para registrar y controlar gastos personales, desarrollada como trabajo práctico de la materia de desarrollo web.

## 🚀 Demo

[Ver app en producción](https://gastos-app.vercel.app) <!-- Actualizar con la URL real de Vercel -->

## 📋 Descripción

GastosApp permite a los usuarios registrarse, iniciar sesión y llevar un control de sus gastos personales. Cada usuario solo puede ver y modificar sus propios datos.

## ✨ Funcionalidades

- ✅ Registro de usuario con email y contraseña
- ✅ Inicio y cierre de sesión
- ✅ Agregar nuevos gastos (descripción, monto, categoría, fecha)
- ✅ Ver listado de gastos propios agrupados por mes
- ✅ Editar gastos existentes
- ✅ Eliminar gastos
- ✅ Estadísticas: total gastado, gastos del mes, categoría más usada
- ✅ Filtrar gastos por categoría

## 🛠 Stack tecnológico

| Tecnología | Uso | Justificación |
|------------|-----|---------------|
| **React + Vite** | Frontend | Framework SPA rápido, buena DX |
| **Supabase** | Base de datos + Auth | BaaS gratis, fácil integración, PostgreSQL |
| **Vercel** | Deploy | CI/CD automático, gratis, integración con GitHub |

## 📁 Estructura del proyecto

```
src/
├── components/
│   ├── GastoModal.jsx   # Modal para crear/editar gastos
│   ├── Navbar.jsx       # Barra de navegación
│   ├── StatsCards.jsx   # Tarjetas de estadísticas
│   └── Loading.jsx      # Pantalla de carga
├── context/
│   └── AuthContext.jsx  # Estado global de autenticación
├── lib/
│   └── supabase.js      # Configuración del cliente Supabase
├── pages/
│   ├── AuthPage.jsx     # Página de login / registro
│   └── Dashboard.jsx    # Página principal con CRUD
└── main.jsx
```

## 🗄 Base de datos (Supabase)

**Tabla `gastos`:**
| Columna | Tipo | Descripción |
|---------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | FK a auth.users |
| descripcion | text | Descripción del gasto |
| monto | numeric | Importe |
| categoria | text | Categoría del gasto |
| fecha | date | Fecha del gasto |
| created_at | timestamp | Fecha de registro |

Row Level Security (RLS) habilitado: cada usuario accede solo a sus datos.

## ⚙️ Cómo correrlo localmente

### Requisitos
- Node.js 18+
- Git

### Pasos

```bash
# 1. Clonar el repositorio
git clone https://github.com/TU_USUARIO/gastos-app.git
cd gastos-app

# 2. Instalar dependencias
npm install

# 3. Crear archivo de variables de entorno
cp .env.example .env
# Completar con tus credenciales de Supabase

# 4. Correr en modo desarrollo
npm run dev
```

Abrir en el navegador: http://localhost:5173

### Variables de entorno necesarias

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_clave_anon
```

## 🌿 Ramas del repositorio

| Rama | Descripción |
|------|-------------|
| `main` | Versión estable y desplegada |
| `develop` | Integración de features |
| `alumno1` | Rama de trabajo del alumno 1 |
| `alumno2` | Rama de trabajo del alumno 2 |

## 👥 Equipo

- **Alumno 1** — Layout y diseño de interfaz
- **Alumno 2** — CRUD y conexión con base de datos
