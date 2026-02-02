
import { GoogleGenerativeAI } from "@google/generative-ai";

const ai = new GoogleGenerativeAI(process.env.API_KEY || '');

export async function getEmergencyProtocol(area: string): Promise<string> {
  try {
    const model = ai.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent(`Genera un protocolo de emergencia extremadamente conciso (máximo 3 puntos) para un "Código Rojo" en el área de: ${area}. El tono debe ser directo y médico.`);
    const response = await result.response;
    return response.text() || "Proceder con protocolo estándar de reanimación.";
  } catch (error) {
    console.error("Error fetching protocol:", error);
    return "Proceder con protocolo estándar de reanimación y estabilización inmediata.";
  }
}

export async function getLocationContext(lat: number, lng: number) {
  try {
    const model = ai.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent(`Proporciona información sobre el centro médico o ubicación en las coordenadas [${lat}, ${lng}] y genera un enlace de mapa para indicaciones.`);
    const response = await result.response;

    return {
      text: response.text(),
      links: [{
        uri: `https://www.google.com/maps?q=${lat},${lng}`,
        title: "Ver en Google Maps"
      }]
    };
  } catch (error) {
    console.error("Error fetching location context:", error);
    return { text: "Ubicación detectada. Proceda al punto de encuentro.", links: [] };
  }
}
