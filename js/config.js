/*
 * Configuración de Arauca_Game.
 *
 * GOOGLE_MAPS_API_KEY: clave de Google Maps JavaScript API (con Street View).
 *   - Con clave: Street View completo e inmersivo; el jugador camina con las
 *     flechas de Google y el juego detecta su posición real.
 *   - Sin clave: el juego usa el Street View embebido de Google y el jugador
 *     camina sobre el minimapa (teclado / clic / botones).
 *   La clave también puede escribirse en la pantalla de inicio (se guarda
 *   solo en este navegador). Restrinja la clave a su dominio en Google Cloud.
 */
window.CONFIG = {
  GOOGLE_MAPS_API_KEY: "AIzaSyDSnCN1AOwDVFIjLd8L3iYJ8Nj1eR_DiUw",  // restringida a bryansystems10.github.io y localhost:8430
  RADIO_LLEGADA: 40,        // metros para "llegar" a una misión
  PASO_METROS: 9,           // lo que avanza cada paso (modo sin clave)
  VELOCIDAD_CABALLO: 28,    // m/s al cabalgar hacia un punto del minimapa
  SALTO_MAX_METROS: 300,    // distancia máxima de un clic en el minimapa (modo con clave)
  PUNTOS_POR_ACIERTO: 100
};
