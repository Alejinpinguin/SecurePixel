"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  Shield,
  ArrowLeft,
  CheckCircle,
  AlertTriangle,
  Clock,
  FileText,
  Camera,
  CameraOff,
} from "lucide-react";
import Link from "next/link";
import { pruebaAPI } from "@/lib/api";
import EmotionTracker from "@/components/EmotionTracker";

interface Respuesta {
  id: number;
  texto: string;
  corecta: boolean;
  ia: boolean;
}

interface Pregunta {
  id: number;
  texto: string;
  respuestas: Respuesta[];
}

interface Prueba {
  id: number;
  tema: number;
  dificultad: number;
  preguntas: Pregunta[];
}

export default function EvaluationPage() {
  const params = useParams();
  const router = useRouter();

  const [prueba, setPrueba] = useState<Prueba | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [respuestasSeleccionadas, setRespuestasSeleccionadas] = useState<{ [preguntaId: number]: number }>({});
  const [tiempoInicio] = useState(Date.now());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [resultados, setResultados] = useState<any>(null);

  // Emotion tracking
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [emotionalState, setEmotionalState] = useState("Analizando...");

  useEffect(() => {
    const loadPrueba = async () => {
      if (!params.module) return;
      setIsLoading(true);
      setError("");
      try {
        const temaId = parseInt(params.module as string);
        const response = await pruebaAPI.getPruebaByTema(temaId);
        if (response.ok) {
          setPrueba(response.data);
        } else {
          setError("Error al cargar la evaluación");
        }
      } catch (error) {
        setError("Error de conexión al servidor");
      } finally {
        setIsLoading(false);
      }
    };
    loadPrueba();
  }, [params.module]);

  useEffect(() => {
    setCameraEnabled(true);
    return () => {
      setCameraEnabled(false); // Apagar cámara al desmontar
    };
  }, []);

  const handleRespuestaChange = (preguntaId: number, respuestaId: number) => {
    setRespuestasSeleccionadas((prev) => ({
      ...prev,
      [preguntaId]: respuestaId,
    }));
  };

  const handleSubmitEvaluacion = async () => {
    if (!prueba) return;

    const preguntasSinResponder = prueba.preguntas.filter((p) => !respuestasSeleccionadas[p.id]);
    if (preguntasSinResponder.length > 0) {
      setError(`Por favor responde todas las preguntas. Faltan ${preguntasSinResponder.length}.`);
      return;
    }

    setIsSubmitting(true);
    setError("");
    setCameraEnabled(false); // Apagar cámara al enviar

    try {
      const tiempoTotal = Math.round((Date.now() - tiempoInicio) / 1000);
      const respuestasEnvio = {
        respuestas: Object.entries(respuestasSeleccionadas).map(([preguntaId, respuestaId]) => ({
          pregunta_id: parseInt(preguntaId),
          respuesta_id: respuestaId,
        })),
        tiempo_total: tiempoTotal,
        emocion_final: emotionalState, // Enviar emoción detectada
      };

      const response = await pruebaAPI.responderPrueba(prueba.id, respuestasEnvio);
      if (response.ok) {
        setResultados(response.data);
        setShowResults(true);
      } else {
        setError("Error al enviar la evaluación");
      }
    } catch (error) {
      setError("Error de conexión al enviar la evaluación");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTiempoTranscurrido = () => {
    const tiempoTranscurrido = Math.round((Date.now() - tiempoInicio) / 1000);
    const minutos = Math.floor(tiempoTranscurrido / 60);
    const segundos = tiempoTranscurrido % 60;
    return `${minutos.toString().padStart(2, "0")}:${segundos.toString().padStart(2, "0")}`;
  };

  useEffect(() => {
    if (showResults) return;
    const interval = setInterval(() => {
      setError((prev) => prev); // Trigger re-render
    }, 1000);
    return () => clearInterval(interval);
  }, [showResults]);

  // ----------- UI Rendering --------------
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando evaluación...</p>
        </div>
      </div>
    );
  }

  if (error && !prueba) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => router.push("/dashboard")}>Volver al Dashboard</Button>
        </div>
      </div>
    );
  }

  if (showResults && resultados) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
        <header className="bg-white border-b shadow-sm">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Shield className="h-6 w-6 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">Resultados de Evaluación</span>
            </div>
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              <CheckCircle className="h-3 w-3 mr-1" />
              Completada
            </Badge>
          </div>
        </header>

        <div className="container mx-auto px-4 py-8">
          <Card className="max-w-2xl mx-auto">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl text-green-600">¡Evaluación Completada!</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {resultados.respuestas_correctas || 0}/{prueba?.preguntas.length || 0}
                  </div>
                  <div className="text-sm text-gray-600">Respuestas Correctas</div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {resultados.porcentaje || 0}%
                  </div>
                  <div className="text-sm text-gray-600">Calificación</div>
                </div>
              </div>

              <div className="text-center space-y-4">
                <p className="text-gray-600">
                  {resultados.aprobado
                    ? "¡Felicitaciones! Has aprobado la evaluación."
                    : "No has alcanzado la calificación mínima. Te recomendamos revisar el tema nuevamente."}
                </p>
                <div className="flex justify-center space-x-4">
                  <Button variant="outline" onClick={() => router.push("/dashboard")}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Volver al Dashboard
                  </Button>
                  {!resultados.aprobado && (
                    <Button
                      onClick={() => router.push(`/learning/${params.module}`)}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Revisar Tema
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/dashboard">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <div className="flex items-center space-x-2">
              <Shield className="h-6 w-6 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">Evaluación</span>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
              <FileText className="h-3 w-3 mr-1" />
              {prueba?.preguntas.length || 0} Preguntas
            </Badge>
            <Badge variant="outline" className="bg-yellow-50 text-yellow-800 border-yellow-200">
              <Clock className="h-3 w-3 mr-1" />
              {getTiempoTranscurrido()}
            </Badge>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Módulo de Emotion Tracking */}
        {cameraEnabled && (
          <div className="mb-6 max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center text-gray-800">
                  {cameraEnabled ? (
                    <Camera className="h-5 w-5 mr-2 text-green-600" />
                  ) : (
                    <CameraOff className="h-5 w-5 mr-2 text-gray-400" />
                  )}
                  Monitoreo de Atención Emocional
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="w-full h-48 bg-gray-200 rounded-lg overflow-hidden relative">
                    <EmotionTracker
                      active={cameraEnabled}
                      onEmotionChange={(emotion) => setEmotionalState(emotion)}
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-gray-600">Estado emocional detectado:</p>
                    <Badge className="bg-green-100 text-green-800">{emotionalState}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Evaluación */}
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle className="text-2xl">Evaluación del Tema</CardTitle>
            <p className="text-gray-600">
              Responde todas las preguntas y presiona "Enviar Evaluación" cuando termines.
            </p>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mt-4">
                <div className="flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2" />
                  {error}
                </div>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-8">
            {prueba?.preguntas.map((pregunta, index) => (
              <div key={pregunta.id} className="border-b pb-6 last:border-b-0">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {index + 1}. {pregunta.texto}
                </h3>
                <RadioGroup
                  value={respuestasSeleccionadas[pregunta.id]?.toString() || ""}
                  onValueChange={(value) => handleRespuestaChange(pregunta.id, parseInt(value))}
                >
                  <div className="space-y-3">
                    {pregunta.respuestas.map((respuesta) => (
                      <div key={respuesta.id} className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50">
                        <RadioGroupItem value={respuesta.id.toString()} id={`respuesta-${respuesta.id}`} />
                        <Label htmlFor={`respuesta-${respuesta.id}`} className="flex-1 cursor-pointer text-gray-700">
                          {respuesta.texto}
                          {respuesta.ia && (
                            <Badge variant="outline" className="ml-2 text-xs bg-purple-50 text-purple-600 border-purple-200">
                              IA
                            </Badge>
                          )}
                        </Label>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
              </div>
            ))}

            {/* Botones */}
            <div className="flex justify-between items-center pt-6 border-t">
              <Button variant="outline" onClick={() => router.push(`/learning/${params.module}`)}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Volver al Tema
              </Button>

              <div className="flex items-center space-x-4">
                <div className="text-sm text-gray-600">
                  {Object.keys(respuestasSeleccionadas).length} de {prueba?.preguntas.length || 0} respondidas
                </div>
                <Button
                  onClick={handleSubmitEvaluacion}
                  disabled={
                    isSubmitting ||
                    Object.keys(respuestasSeleccionadas).length !== (prueba?.preguntas.length || 0)
                  }
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Enviando...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Enviar Evaluación
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
