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

## Cómo se canta (se cambia en cualquier momento, incluso en automático)
- **Solo número**: "En la B, el 8".
- **Con dicho**: siempre con su dicho.
- **Sorpresa**: el dicho sale una de cada tres veces.
- **Sin voz**: canta una persona y la app solo muestra.
- **Soltar el dicho**: lo dice para la bola que acaba de salir. En automático, la cuenta espera a que termine.

Teclas: espacio saca, D dicho, R repite, A automático.

## Si algo falla
- Barra roja "Modo de prueba": falta `apiKey` en `config.js`, o no se subió el archivo cambiado.
- "Firebase rechazó la consulta": falta publicar las reglas.
- "Esta sesión no tiene permiso": el UID de `admins` no coincide o `true` quedó como texto.
- "Falta habilitar el acceso Anónimo": paso 3.
- Página 404: `index.html` no quedó en la raíz del repositorio, o faltan unos minutos.
- No suena: revisa la voz elegida en la pestaña Voz y el volumen de la laptop.

Usa el control en un solo equipo y una sola pestaña. Al terminar: Invitados > Borrar todos los datos del bingo.
Los nombres los ve cualquiera que tenga el enlace; no pongas cédulas ni otros datos.
