# Release 3.2 (borrador, no publicar)
- Ejecutar migration SQL en staging antes de fusionar. No aplicarlo a producción sin autorización.
- Calendario nativo inspirado en FullCalendar (MIT), sin dependencia externa. Festivos según LFT; bloqueos electorales/locales manuales. Recepciones 10 AM–7 PM; devoluciones se coordinan mediante respuesta administrativa, sin nueva reserva.
- Portapapeles nativo + selección manual inspirado en clipboard.js (MIT), sin código copiado. Folio y UUID pegables juntos; no se acorta el secreto.
- Catálogo centralizado, RLS y validación de cupos mediante bloqueo transaccional. El catálogo existente se conserva como semilla; verificar las tarjetas, paquetes y todos los dispositivos.
- Pendiente antes de publicar: migración en entorno aislado, pruebas E2E con navegador móvil, prueba de concurrencia real, cuenta administrativa/MFA, CAPTCHA, cierre de registros públicos y aviso de privacidad. IA generativa no conectada: requeriría proveedor, presupuesto, backend y tratamiento de datos explícito. No poner claves privadas en frontend.
- Referencias: https://github.com/fullcalendar/fullcalendar https://github.com/nager/Nager.Date https://github.com/zenorocha/clipboard.js

- Nova dispone de preguntas libres con detección de intención local; no es un modelo generativo. La agenda utiliza hora de México y los códigos de ticket nunca se envían a un modelo externo.
