# Conexión del panel de No Te Claves

1. En el proyecto de Supabase dedicado a NTC, aplicar una vez `ntc.sql`. La única fila de `ntc_site` contiene texto público. Con un objeto vacío se usan los datos originales de `admin/fields.json`.
2. Crear o invitar al coach desde Authentication. Una vez confirmada su identidad y configurada su contraseña, copiar el UUID de su cuenta. En el editor SQL ejecutar `insert into public.ntc_editors (user_id) values ('UUID_DEL_COACH');` sustituyendo el marcador. Para retirar el permiso, eliminar solo esa fila.
3. En el proyecto de Vercel configurar `NTC_SUPABASE_URL` con la URL HTTPS del proyecto sin barra final y `NTC_SUPABASE_PUBLISHABLE_KEY` con la clave pública que empieza por `sb_publishable_`. Nunca colocar una clave secreta. Volver a desplegar tras cambiar las variables.
4. Entrar en `/admin`, previsualizar y publicar. Confirmar desde una ventana privada que la portada muestra el cambio al recargar. El panel mantiene la sesión y los cambios sin publicar en memoria hasta cerrar o recargar la pestaña. Si hay un conflicto de versión, copiar los cambios locales y abrir la versión reciente antes de volver a publicar.

Vercel sirve la portada con `api/site.mjs`. La plantilla está en `admin/template.html`. Si Supabase no responde en tres segundos se muestra el contenido original. Sin las variables el panel permite únicamente una demostración local. El HTML de la raíz sirve de referencia para el contenido inicial.

## Sitio público y verificación

Usa Node 22 o posterior. Instala con `npm ci`, compila con `npm run build` y verifica con `npm test`. Al cambiar la plantilla o los textos iniciales, sincroniza el HTML de referencia con `node build.mjs --index`. Para alojamiento estático publica la carpeta `dist` generada localmente. En Vercel el build omite el índice de esa carpeta para conservar la ruta dinámica del coach. La compilación genera las miniaturas, las texturas móviles y los módulos del navegador. Los originales permanecen en GitHub.

Las reglas de agentes están en `robots.txt` y `vercel.json`. El proyecto de Vercel también usa la regla administrada AI Bots en modo Deny. Si se migra, revisar esa configuración en el nuevo alojamiento. No incluir imágenes privadas en Git. Para atender una baja de imagen, revisar también el archivo original, el historial y la caché. Los datos de contacto legales se mantienen en `privacidad.html` y `terminos.html`, fuera del editor de textos.

## Protección del acceso

- La plantilla y los campos solo se entregan desde la función del servidor después de verificar la pertenencia del editor con Supabase y sus políticas RLS. Ya no hay demostración pública.
- En Vercel se aplica una ventana fija de 240 solicitudes por IP y minuto por región, incluidos los recursos. La función añade por instancia 60 visitas por IP por minuto y 12 consultas de verificación o de configuración del editor. Superar el límite devuelve 429 y Retry-After durante uno o cinco minutos respectivamente. Los contadores locales se pierden al reciclar la instancia.
- Para activar Turnstile en producción, usar un widget administrado para noteclaves.vercel.app. Configurar NTC_TURNSTILE_SITE_KEY y NTC_TURNSTILE_SECRET_KEY juntas en Vercel y desplegar. Guardar la segunda como variable sensible. Nunca guardar las claves en Git. La autorización dura 30 minutos. Verificar también el dominio en server/guard.mjs si se cambia de dominio.
- Sin ambas variables se usa el firewall de Vercel. Con solo una configurada, el acceso devuelve 503 para impedir que una configuración parcial deje desprotegido el servicio. Las páginas legales y los recursos estáticos permanecen accesibles con los controles de Vercel. El HTML de portada y el panel requieren la verificación cuando está configurada.
