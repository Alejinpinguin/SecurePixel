'use client';

import React, { useEffect, useRef } from 'react';
import {
  FaceLandmarker,
  FilesetResolver,
  DrawingUtils,
} from '@mediapipe/tasks-vision';

interface EmotionTrackerProps {
  active: boolean; // control de cámara
  onEmotionChange?: (emotion: string) => void;
}

export default function EmotionTracker({ active, onEmotionChange }: EmotionTrackerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastSentRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);
  const runningRef = useRef<boolean>(false);

  useEffect(() => {
    if (!active) {
      // Apaga cámara y libera recursos
      runningRef.current = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      if (faceLandmarkerRef.current) {
        faceLandmarkerRef.current.close();
        faceLandmarkerRef.current = null;
      }
      // Limpia canvas
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      return;
    }

    runningRef.current = true;
    let cancelled = false;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await new Promise<void>(resolve => {
            videoRef.current!.onloadedmetadata = () => {
              videoRef.current!.play();
              resolve();
            };
          });
        }
      } catch (err) {
        console.error('Error al iniciar cámara:', err);
      }
    }

    async function runFaceMesh() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );

        if (cancelled) return;

        faceLandmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          },
          runningMode: 'VIDEO',
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true,
          numFaces: 1,
        });

        if (cancelled) {
          faceLandmarkerRef.current.close();
          faceLandmarkerRef.current = null;
          return;
        }

        const detect = async () => {
          if (
            cancelled ||
            !videoRef.current ||
            !canvasRef.current ||
            !faceLandmarkerRef.current ||
            !runningRef.current
          ) {
            return;
          }

          const video = videoRef.current;

          if (
            video.readyState < 2 ||
            video.videoWidth === 0 ||
            video.videoHeight === 0
          ) {
            requestAnimationFrame(detect);
            return;
          }

          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            requestAnimationFrame(detect);
            return;
          }

          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;

          try {
            const results = await faceLandmarkerRef.current.detectForVideo(
              video,
              performance.now()
            );

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

            if (results.faceLandmarks.length > 0) {
              const drawingUtils = new DrawingUtils(ctx);
              for (const landmarks of results.faceLandmarks) {
                drawingUtils.drawConnectors(
                  landmarks,
                  FaceLandmarker.FACE_LANDMARKS_TESSELATION,
                  { color: '#C0C0C070', lineWidth: 1 }
                );
                drawingUtils.drawLandmarks(landmarks, {
                  color: '#FF3030',
                  lineWidth: 2,
                });
              }

              const now = Date.now();
              if (now - lastSentRef.current > 1000) {
                lastSentRef.current = now;

                const landmarks = results.faceLandmarks[0].map((pt) => ({
                  x: pt.x,
                  y: pt.y,
                  z: pt.z,
                }));

                if (onEmotionChange) onEmotionChange("Analizando...");

                fetch('http://localhost:8090/api/emotion-analysis/', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ landmarks }),
                }).catch((err) =>
                  console.error('Error enviando landmarks al backend:', err)
                );
              }
            }
          } catch (err) {
            console.error('Error en detectForVideo:', err);
          }

          requestAnimationFrame(detect);
        };

        requestAnimationFrame(detect);
      } catch (err) {
        console.error('Error inicializando FaceLandmarker:', err);
      }
    }

    startCamera().then(() => {
      if (!cancelled) runFaceMesh();
    });

    return () => {
      cancelled = true;
      runningRef.current = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
      if (faceLandmarkerRef.current) {
        faceLandmarkerRef.current.close();
        faceLandmarkerRef.current = null;
      }
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    };
  }, [active]);

  return (
    <div style={{ position: 'relative' }}>
      <video ref={videoRef} style={{ display: 'none' }} />
      <canvas ref={canvasRef} style={{ width: '100%' }} />
    </div>
  );
}
