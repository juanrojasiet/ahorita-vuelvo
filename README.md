# 🚽 Ahorita Vuelvo

**Letreros QR que cambian en vivo.** Imprime un QR una vez y pégalo en tu monitor, puerta o cartel. Cambia el mensaje desde tu celular cuando quieras: *"Fui a mandar un fax 📠, regreso en 5 min"*. Quien lo escanea lo ve al instante, con sticker, cuenta regresiva y reacciones.

Hecho en Supabase Builder Day (10 dic 2026).

## Funciones
- Letreros con QR fijo y mensaje dinámico (Realtime: el cambio aparece sin recargar)
- Mensajes predefinidos graciosos de oficina y anuncios (rento depa, fiesta, perrito perdido)
- Frecuentes guardados por usuario ⭐
- Cuenta regresiva "regreso en X min" que se burla cuando te tardas 😬
- Visibilidad: 🌍 cualquiera con el QR (sin registro) o 👯 solo amigos registrados
- Amigos por código o QR de invitación
- Reacciones en vivo y contador de vistas
- Imprimir QR

## Supabase
- **Database + RLS**: `profiles`, `signs`, `friendships`, `favorites`, `reactions` (ver `supabase/migrations`)
- **Auth**: inicio de sesión anónimo (sin correo), con perfil de usuario
- **Realtime**: `postgres_changes` en `signs` y `reactions`, respetando RLS

## Correr local
```bash
npm i
cp .env.example .env
npm run dev
```
