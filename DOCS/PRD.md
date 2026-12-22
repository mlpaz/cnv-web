# PRD — Red CNV Argentina

## Funcionalidades (v1)
1. **Login**: email + contraseña o Google. Cuentas de Google se crean como `USER` al primer ingreso (solo emails verificados).
2. **Home / Buscar**: selector **Facilitadores | Actividades** (`?ver=actividades`). Búsqueda por texto (nombre, ciudad, enfoque; en actividades también título, dirección y facilitador), provincia, tipo (taller/práctica), modalidad y **cerca mío** (geolocalización, radio 10–300 km). Resultados paginados de a 4 (en segundo plano, sin recargar) + mapa. En actividades no aparecen los talleres ya terminados.
3. **Perfil de facilitador**: nombre, frase corta, resumen, foto, ubicación, link a carpeta de Drive con materiales, email de contacto y redes (Instagram, Facebook, YouTube), talleres y prácticas publicados con un **mapa de sus actividades**.
4. **Backoffice del facilitador** (`/panel`): editar perfil, subir foto, marcar ubicación en el mapa, publicar/ocultar el perfil, CRUD de **talleres y prácticas** (lugar, valor, link de inscripción, visible/oculto).
   - **Taller**: cantidad finita de encuentros. **Práctica** (círculo de práctica): suele ser recurrente.
   - Programación: **se repite cada semana** (día, hora desde/hasta, fecha de inicio opcional) o **encuentros con fecha** (cantidad de encuentros + fecha y horario de cada uno, con atajo "repetir semanalmente"). Todo en hora de Argentina.
   - La modalidad (presencial / virtual / híbrida) es de cada actividad, no del facilitador.
   - Cada actividad presencial/híbrida tiene su lugar: dirección, ciudad, provincia y punto en el mapa (las virtuales no).
5. **Registrarse como facilitador** (`/sumate`): nombre, email, teléfono, ciudad, provincia, motivación y recorrido. Crea la cuenta en el mismo paso si no hay sesión. Muestra el estado de la solicitud.
6. **Alta por admins** (`/admin/solicitudes`): pendientes / aprobadas / rechazadas, con comentario interno por voto. Preparado para **doble aprobación** (`REQUIRED_APPROVALS=2`).

## Pendiente / próximos pasos
- Verificación de email y recuperación de contraseña (requiere proveedor de email, p. ej. Resend).
- Avisos por email al aprobar/rechazar y a admins por solicitudes nuevas.
- Más filtros: temáticas (familia, educación, trabajo), certificación, talleres próximos.
- Secciones de contenido del boceto (Qué es CNV, programas, Jirafa Viajera).
- Rate limit distribuido si se despliega en varias instancias.
