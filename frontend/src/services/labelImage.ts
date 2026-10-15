const MAX_SIDE = 1600;

/** Dibuja la imagen en un JPEG de como máximo 1600 px por lado. Devuelve el data URL. */
function encodeLabelImage(source: CanvasImageSource, width: number, height: number): string {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No se pudo preparar la foto de la etiqueta.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9);
}

/** Toma el cuadro actual del video del escáner. Devuelve el JPEG, o undefined si el video aún no tiene imagen. */
export function captureLabelFrame(containerId: string): string | undefined {
  const video = document.getElementById(containerId)?.querySelector('video');
  if (!video || !video.videoWidth || !video.videoHeight) return undefined;
  return encodeLabelImage(video, video.videoWidth, video.videoHeight);
}

/** Valida y reduce una foto elegida por el usuario. Devuelve el JPEG listo para enviar a Vision. */
export async function prepareLabelImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Selecciona una foto de la etiqueta.');
  if (file.size > 20_000_000) throw new Error('La foto debe ser menor de 20 MB.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return encodeLabelImage(image, image.naturalWidth, image.naturalHeight);
  } catch {
    throw new Error('No se pudo leer la foto. Utiliza una imagen JPEG, PNG o WebP.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
