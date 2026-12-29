# Bingo solidario La Providencia

Es la misma app de la cena, ahora con venta de tablas. Usa tu mismo Firebase, tu mismo usuario y tus dichos ya editados. Los datos de la cena no se tocan.

## Actualizar (en este orden)

1. **Firebase**, Realtime Database, pestaña **Reglas**: borra lo que hay, pega todo el contenido de `reglas-firebase.json` y pulsa Publicar.
2. **GitHub**, tu repositorio del bingo: Add file, Upload files, y arrastra **todo lo que está dentro** de esta carpeta. Reemplaza lo anterior.
   - Aquí no viene `config.js` a propósito: **conserva el que ya tienes** en GitHub, con tu clave.
3. Espera unos 2 minutos y abre `.../#control`. Si ves la versión anterior, recarga con Ctrl + F5.
4. En la pestaña **Evento** escribe fecha, precio y tu WhatsApp, y pulsa Guardar. Con eso se abre la venta.

## Direcciones

| Quién | Dirección |
|---|---|
| Público, para comprar y jugar | tu enlace de siempre |
| Tú, para vender desde el celular | `.../#ventas` |
| Tú, para dirigir el juego en la laptop | `.../#control` |
| Proyector | `.../#pantalla` |

## Vender

- La persona elige sus tablas en el enlace, escribe su nombre y WhatsApp, y quedan separadas.
- Cuando te pague, busca su nombre en **Ventas** y pulsa **Pagó**. Se activan en su celular.
- Efectivo o papel: **Venta rápida**. Marca "Juega en papel" y luego imprime todas desde **Imprimir**.
- ¿Ya tienes gente anotada? **Pegar una lista que ya tengo**, una persona por línea: `Rosa Pérez; 45, 46; pagó; 0991234567`.

## El día del bingo

1. Descarga la lista (CSV) e imprime la lista de compradores como respaldo.
2. En `#control`, pestaña **Juego**: elige cómo se gana, escribe el premio y pulsa **Abrir la ronda**.
3. Pulsa **Empezar el juego**. Las tablas sin pagar no juegan.
4. Celular: el ganador pulsa ¡BINGO! y la app revisa todas sus tablas.
5. Papel: escribe el número en **Verificar tabla** y pulsa **Registrar ganador**. Si una tabla ya está completa y nadie la canta, te sale un aviso que solo ves tú.
6. Lo que se paga con la ronda empezada juega desde la siguiente.

## Si algo falla

- **"No se guardó: alguna tabla se acaba de ocupar"** en todas las ventas: faltó publicar las reglas nuevas.
- **Franja roja "Modo de prueba"**: falta `config.js` en GitHub.
- **Alguien perdió su enlace**: en su ficha pulsa Más y luego Copiar su enlace, o díctale su código.
