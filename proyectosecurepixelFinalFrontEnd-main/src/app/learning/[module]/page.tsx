"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CameraOff,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import { topicAPI } from "@/lib/api";
import EmotionTracker from "@/components/EmotionTracker"; // Ajusta la ruta si es necesario

interface Topic {
  id: number;
  titulo: string;
  contenido: string;
  contenido_formateado: string;
  curso: number;
  orden: number;
}

export default function LearningModulePage() {
  const params = useParams();
  const router = useRouter();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [emotionalState, setEmotionalState] = useState("Analizando...");

  // Cargar el tema al montar
  // Mantén este useEffect para cargar el tema
  useEffect(() => {
    const loadTopic = async () => {
      if (!params.module) return;
      setIsLoading(true);
      setError("");
      try {
        const topicId = parseInt(params.module as string);
        const response = await topicAPI.getTopic(topicId);
        if (response.ok) {
          setTopic(response.data);
        } else {
          setError("Error al cargar el tema");
        }
      } catch {
        setError("Error de conexión al servidor");
      } finally {
        setIsLoading(false);
      }
    };
    loadTopic();
  }, [params.module]);

  // Agrega este nuevo useEffect para controlar la cámara
  useEffect(() => {
    if (topic) {
      setCameraEnabled(true);  // Activa cámara cuando hay topic
    }

    return () => {
      setCameraEnabled(false); // Apaga cámara al desmontar o cambiar topic
    };
  }, [topic?.id]);


  // Función para regresar al dashboard y apagar cámara antes
  const handleReturnToDashboard = () => {
    setCameraEnabled(false); // Apaga la cámara
    // Le damos un pequeño delay para que se cierre la cámara (opcional, por seguridad)
    setTimeout(() => {
      router.push("/dashboard");
    }, 100); 
  };

  // Función para navegar a evaluación y apagar cámara antes
  const handleGoToEvaluation = () => {
    setCameraEnabled(false);
    setTimeout(() => {
      if (topic) {
        router.push(`/evaluation/${topic.id}`);
      }
    }, 100);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Cargando tema...</p>
      </div>
    );
  }

  if (error || !topic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error || "Tema no encontrado"}</p>
          <Button onClick={handleReturnToDashboard}>Volver al Dashboard</Button>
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
            <Button variant="outline" size="sm" onClick={handleReturnToDashboard}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Dashboard
            </Button>
            <div className="flex items-center space-x-2">
              <Shield className="h-6 w-6 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">{topic.titulo}</span>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
              Tema {topic.orden}
            </Badge>
            <div className="flex items-center space-x-2">
              {cameraEnabled ? (
                <Badge className="bg-green-100 text-green-800">
                  <Camera className="h-3 w-3 mr-1" />
                  Cámara Activa
                </Badge>
              ) : (
                <Badge className="bg-yellow-100 text-yellow-800">
                  <CameraOff className="h-3 w-3 mr-1" />
                  Cámara Desactivada
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar - Camera Status */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center">
                  {cameraEnabled ? (
                    <Camera className="h-5 w-5 mr-2 text-green-600" />
                  ) : (
                    <CameraOff className="h-5 w-5 mr-2 text-gray-400" />
                  )}
                  Estado de Cámara
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {/* Video preview */}
                  <div className="w-full h-48 bg-gray-200 rounded-lg overflow-hidden relative">
                    <EmotionTracker
                      active={cameraEnabled}
                      onEmotionChange={(emotion) => {
                        setEmotionalState(emotion);
                      }}
                    />

                  </div>

                  {/* Emotional state */}
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Estado emocional:</span>
                    <Badge
                      className={`${
                        cameraEnabled
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {emotionalState}
                    </Badge>
                  </div>

                  {/* Status info */}
                  <div className="text-xs text-gray-500 bg-blue-50 p-3 rounded border">
                    <div className="flex items-start space-x-2">
                      <Shield className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-blue-800 mb-1">
                          Monitoreo de Aprendizaje
                        </p>
                        <p>
                          La cámara permanecerá activa durante todo el tema para analizar tu atención y mejorar la experiencia de aprendizaje.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Card className="min-h-[600px]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl">{topic.titulo}</CardTitle>
                  <Badge variant="outline">
                    <BookOpen className="h-4 w-4 mr-1" />
                    Tema
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div
                  className="prose max-w-none"
                  dangerouslySetInnerHTML={{ __html: topic.contenido_formateado }}
                />

                <div className="flex justify-between items-center pt-6 border-t">
                  <Button variant="outline" onClick={handleReturnToDashboard}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Volver al Dashboard
                  </Button>

                  <div className="flex space-x-2">
                    <Button
                      className="bg-green-600 hover:bg-green-700"
                      onClick={handleGoToEvaluation}
                    >
                      Tomar Evaluación
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
