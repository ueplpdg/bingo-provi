# Bingo La Providencia

**Probar sin configurar:** extrae la carpeta, abre `index.html` en Chrome y entra a **Control** en la barra roja.

## Ponerlo en línea
1. **console.firebase.google.com**: crea un proyecto. Realtime Database > Crear > modo bloqueado.
2. Pestaña **Reglas**: borra todo, pega `reglas-firebase.json` y publica.
3. **Authentication > Método de acceso**: habilita **Anónimo** y **Correo electrónico/contraseña**.
4. **Authentication > Usuarios**: agrega tu correo con una contraseña y copia su **UID**.
5. **Realtime Database > Datos**: crea `admins`, y dentro tu UID con valor `true` (booleano, sin comillas).
6. **Configuración del proyecto > Tus apps > Web**: copia `apiKey` y `databaseURL` en `config.js`.
7. **github.com**: repositorio público, sube todo lo que está dentro de esta carpeta y activa **Settings > Pages** (main, root).
8. Solo para la cena: en Authentication, programa un aumento temporal del límite de creación de cuentas.
   Firebase permite 100 cuentas nuevas por hora desde una misma red.

Direcciones: `https://TU-USUARIO.github.io/TU-REPOSITORIO/` para docentes; con `#control` al final para ti; con `#pantalla` para el proyector.

## Cómo se canta (se cambia en cualquier momento)
- **Solo número**: "En la B, el 8".
- **Especiales**: canta normal y suelta el dicho solo en las bolas con estrella.
- **Con dicho**, **Sorpresa** (uno de cada tres) y **Sin voz**.
- **Soltar el dicho**: lo dice para la última bola. Si hay varios, cada vez sale otro.
- **Picantes: sí/no** empieza apagado cada vez que abres el control. **Animaciones: sí/no** las quita de todas las pantallas.

Teclas: espacio saca, D dicho, R repite, A automático.

## Dichos
En la pestaña Dichos escribe uno por línea. Se guardan en Firebase al salir del cuadro.
Para corregir la voz: `six seven = sics séven`. La animación sale solo si el dicho conserva su palabra clave (taco, navidad, chavo...).

## Línea y luego tabla llena
Cuando alguien gana, usa **Continuar por tabla llena**: siguen las mismas tablas, bolas y marcas.

## Empates
Con **Un solo ganador** gana quien cantó primero, según la hora del servidor. Los demás ven "Ya hay ganador".
Para dar otro premio igual, usa **Buscar otro ganador**. Con **Valen todos** puedes desempatar por bola mayor.

## Si algo falla
- Barra roja "Modo de prueba": falta `apiKey` en `config.js`, o no se subió el archivo cambiado.
- "Firebase rechazó la consulta": falta publicar las reglas.
- "Esta sesión no tiene permiso": el UID de `admins` no coincide o `true` quedó como texto.
- "Falta habilitar el acceso Anónimo": paso 3.
- Página 404: `index.html` no quedó en la raíz del repositorio, o faltan unos minutos.
- No suena: revisa la voz elegida en la pestaña Voz y el volumen de la laptop.

Usa el control en un solo equipo y una sola pestaña. Al terminar: Invitados > Borrar todos los datos del bingo.
Los nombres los ve cualquiera que tenga el enlace; no pongas cédulas ni otros datos.
