# Stardust Library · beta local final

Esta es la beta local revisada. Se conserva el diseño y las funciones existentes; la portada principal ahora usa la identidad visual de Stardust Library.

## Archivos
- `index.html`: página principal.
- `styles.css`: estilos.
- `app.js`: biblioteca, lector, progreso y administración local.
- `assets/`: portadas y recursos gráficos.

## Funciones incluidas
- Biblioteca horizontal y obras marcadas como Próximamente.
- Crear, editar y eliminar obras; cambiar título, crédito, portada y estado.
- Crear, editar, publicar/despublicar y eliminar capítulos.
- Portada individual por capítulo y carga múltiple de páginas.
- Lector vertical con barra superior que se oculta al leer y reaparece al desplazarse hacia arriba.
- Guardado local del capítulo y posición de lectura, botón Continuar leyendo e indicadores de capítulos completados.
- Tarjetas de capítulo con portada, número y título limitado visualmente a dos líneas.
- Restablecimiento de la contraseña local sin borrar obras ni capítulos.

## Limitación importante antes de publicar en internet
Esta versión sigue siendo una beta local: guarda obras, páginas, contraseña y progreso en el navegador/dispositivo. No incluye autenticación Google real, autorización segura en servidor ni almacenamiento online compartido. Antes de abrirla como servicio web hay que conectar backend, base de datos, almacenamiento de imágenes y control de acceso del lado del servidor.

Abre `index.html` en un navegador moderno. Para pruebas más fiables, sirve esta carpeta con un servidor local estático.
