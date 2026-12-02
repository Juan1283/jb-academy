# JB Academy

Plataforma de formación en IA para público francófono: cursos en vídeo con cuentas de alumno, pagos con Stripe, generador de prompts para agentes de voz y WhatsApp, y **JB Studio**, un creador de landing pages que las publica en tu propio dominio.

La interfaz de los alumnos está en francés. Esta guía está en español.

## Qué incluye

| Parte | Ruta | Para qué sirve |
|---|---|---|
| Web pública | `/` | Presentación, programa de 6 semanas y precios (39 €/mes y 997 €) |
| Acceso | `/login` | Registro e inicio de sesión con e-mail y contraseña (Supabase Auth) |
| Mis cursos | `/app` | Cursos por módulos: vídeo, teoría, ejercicios, progreso y cursos bloqueados según la fórmula |
| Generador de agentes | `/app/agents` | Prompt completo para Vapi, Retell, ElevenLabs, ManyChat, Twilio… con Claude, o plantilla instantánea |
| JB Studio | `/app/studio` | Genera una landing con Claude, la retoca con una frase y la publica en `/p/nombre-de-la-pagina` |
| Mi cuenta | `/app/compte` | Fórmulas contratadas, compra y portal de facturas de Stripe |
| Gestión | `/admin` | Crear cursos y lecciones, subir vídeos, ver alumnos, progreso y respuestas a los ejercicios |

**Acceso a los cursos.** Cada curso pide una fórmula: gratis, comunidad o programa. El programa incluye también los cursos de la comunidad. Las reglas están en la base de datos (RLS), así que un alumno sin la fórmula no puede leer las lecciones ni los vídeos aunque conozca la dirección.

## Puesta en marcha (unos 30 minutos)

### 1. Supabase (base de datos, cuentas y vídeos)
1. Crea un proyecto en [supabase.com](https://supabase.com) (región UE, por ejemplo París o Frankfurt).
2. En **SQL Editor**, pega y ejecuta `supabase/schema.sql`. Si quieres el curso de ejemplo, ejecuta después `supabase/seed.sql`.
3. En **Authentication > URL Configuration**, pon la URL de tu web en *Site URL* y añade `https://tu-dominio/auth/callback` en *Redirect URLs*.
4. En **Project Settings > API**, copia la URL, la clave `anon` y la clave `service_role`.
5. Si vas a subir vídeos largos, revisa en **Storage > Settings** el tamaño máximo por archivo (el plan gratuito limita a 50 MB). Para cursos con muchos vídeos largos es mejor alojarlos en Vimeo o Bunny Stream y pegar el enlace en la lección.

### 2. Stripe (cobros)
1. En **Products**, crea dos productos: «Communauté» con un precio recurrente de 39 € al mes y «Programme 6 semaines» con un precio único de 997 €. Copia los dos `price_…`.
2. En **Developers > Webhooks**, añade el endpoint `https://tu-dominio/api/stripe/webhook` con los eventos `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted` y `charge.refunded`. Copia el `whsec_…`.
3. En **Settings > Billing > Customer portal**, activa el portal para que los alumnos puedan cancelar y descargar facturas.

### 3. Claude (IA de las herramientas)
Crea una clave en [console.anthropic.com](https://console.anthropic.com). Las herramientas usan `claude-opus-5-5` con reintento automático en otro modelo si una petición es rechazada. Cada alumno tiene un límite diario de generaciones (`AI_DAILY_LIMIT`, 40 por defecto) para controlar el gasto.

### 4. Despliegue en Vercel
1. Importa el repositorio en [vercel.com](https://vercel.com).
2. Copia las variables de `.env.example` en **Settings > Environment Variables** con tus valores.
3. Despliega y conecta tu dominio.

### 5. Hazte administrador
Regístrate en tu web y ejecuta en el SQL Editor de Supabase:

```sql
update public.profiles set role = 'admin' where email = 'tu-email@ejemplo.com';
```

Recarga la página: aparecerá la pestaña **Gestion**.

## Desarrollo local

```bash
cp .env.example .env.local   # y rellena los valores
npm install
npm run dev
```

Para probar los pagos en local: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Seguridad de las páginas de JB Studio

Las páginas publicadas se sirven con una política que bloquea cualquier script. Así, aunque una página generada contuviera código, no podría actuar sobre las cuentas de los alumnos. Los formularios de contacto conviene apuntarlos a WhatsApp, Calendly o Tally.

## Estructura

```
app/            páginas y rutas (Next.js 16, App Router)
  api/ai/       generación con Claude (agentes y landings), en streaming
  api/stripe/   checkout, webhook y portal
  p/[slug]/     landings publicadas con JB Studio
components/     interfaz
lib/            Supabase, Stripe, Claude y lógica de las herramientas
supabase/       esquema SQL con reglas de acceso y curso de ejemplo
```
