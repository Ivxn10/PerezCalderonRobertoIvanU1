# DentalCare JS Local

Versión convertida para funcionar sin XAMPP, PHP ni MySQL.

## Ejecución
1. Abre `index.html` directamente o usa la extensión Live Server de Visual Studio Code.
2. La información se guarda en `localStorage` del navegador.
3. Para publicar, sube todos los archivos a GitHub y activa GitHub Pages desde Settings > Pages.

## Acceso administrativo
- Correo: `admin@dentalcare.com`
- Contraseña: `Admin123!`

## Importante
Esta base local es adecuada para una práctica o demostración. Los datos no se comparten entre computadoras y las contraseñas no deben considerarse seguras para producción. Para una aplicación real se necesita un backend como Firebase, Supabase o una API propia.


## Protección de contraseñas
Las contraseñas se almacenan mediante PBKDF2-SHA-256 (210,000 iteraciones) y un salt criptográfico aleatorio de 16 bytes por cuenta. Dos cuentas con la misma contraseña generan valores almacenados diferentes. El inicio de sesión verifica el hash sin recuperar la contraseña original.
